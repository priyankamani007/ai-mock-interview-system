import { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import AnimatedAvatar from '../components/AnimatedAvatar';
import VoiceWaveform from '../components/VoiceWaveform';
import EmotionMeter from '../components/EmotionMeter';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import { useEmotionDetection } from '../hooks/useEmotionDetection';
import { interviewAPI } from '../services/api';
import { HiOutlineMicrophone, HiOutlineStop, HiOutlineClock, HiOutlineArrowRight,
         HiOutlineX, HiOutlineVideoCamera } from 'react-icons/hi';

// Fallback demo questions when backend is not available
const demoQuestions = {
  technical: {
    webdev: [
      "Explain the difference between REST and GraphQL APIs. When would you choose one over the other?",
      "What is the Virtual DOM in React and how does it improve performance?",
      "Describe the concept of closures in JavaScript with a practical example.",
      "How would you optimize the performance of a web application?",
      "Explain the SOLID principles and how they apply to frontend development.",
    ],
    aiml: [
      "Explain the difference between supervised and unsupervised learning with examples.",
      "What is backpropagation and how does it work in neural networks?",
      "Describe the bias-variance tradeoff in machine learning.",
      "How would you handle an imbalanced dataset in a classification problem?",
      "Explain transfer learning and when you would use it.",
    ],
    datascience: [
      "What is the difference between correlation and causation?",
      "Explain the concept of p-value in hypothesis testing.",
      "How do you handle missing data in a large dataset?",
      "Describe the difference between L1 and L2 regularization.",
      "What is feature engineering and why is it important?",
    ],
    cybersecurity: [
      "Explain the difference between symmetric and asymmetric encryption.",
      "What is a SQL injection attack and how can it be prevented?",
      "Describe the concept of Zero Trust Architecture.",
      "How does HTTPS work and what role does TLS play?",
      "Explain the OWASP Top 10 vulnerabilities.",
    ],
    cloud: [
      "What is the difference between IaaS, PaaS, and SaaS?",
      "Explain the concept of auto-scaling in cloud computing.",
      "What are containers and how do they differ from virtual machines?",
      "Describe the CAP theorem and its implications for distributed systems.",
      "How would you design a highly available cloud architecture?",
    ],
  },
  hr: {
    webdev: [
      "Tell me about yourself and your background in web development.",
      "Where do you see yourself in the next 5 years?",
      "What are your strengths and weaknesses?",
      "Why should we hire you for this position?",
      "Describe a challenging situation at work and how you handled it.",
    ],
  },
  behavioral: {
    webdev: [
      "Tell me about a time when you had to meet a tight deadline.",
      "Describe a situation where you had a conflict with a team member.",
      "Give an example of a time you showed leadership.",
      "Tell me about a project failure and what you learned from it.",
      "Describe a time when you had to learn a new technology quickly.",
    ],
  },
};

function getLocalQuestions(type, domain, count) {
  const typeQ = demoQuestions[type] || demoQuestions.technical;
  const domainQ = typeQ[domain] || typeQ.webdev || Object.values(typeQ)[0];
  const result = [];
  for (let i = 0; i < count; i++) result.push(domainQ[i % domainQ.length]);
  return result;
}

export default function InterviewRoom() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const type = searchParams.get('type') || 'technical';
  const domain = searchParams.get('domain') || 'webdev';
  const difficulty = searchParams.get('difficulty') || 'medium';
  const count = parseInt(searchParams.get('count') || '5');

  const [interviewId, setInterviewId] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [scores, setScores] = useState([]);
  const [phase, setPhase] = useState('greeting');
  const [timer, setTimer] = useState(0);
  const [showWebcam, setShowWebcam] = useState(true);
  const [currentFeedback, setCurrentFeedback] = useState(null);
  const [displayedText, setDisplayedText] = useState('');
  const [useBackend, setUseBackend] = useState(true);
  const timerRef = useRef(null);
  const webcamRef = useRef(null);
  const emotionSummaryRef = useRef(null);
  const emotionFinalizedRef = useRef(false);
  const completionSentRef = useRef(false);

  const { transcript, interimTranscript, isListening, isSupported: speechRecognitionSupported, error: speechRecognitionError, startListening, stopListening, resetTranscript } = useSpeechRecognition();
  const { speak, isSpeaking, stop: stopSpeaking } = useSpeechSynthesis();
  const { emotions, confidenceScore, hasWebcam, status: emotionStatus, error: emotionError,
    sampleCount: emotionSampleCount, startDetection, stopDetection, finishEmotionAnalysis } = useEmotionDetection();

  // Initialize interview — try backend first, fall back to local questions
  useEffect(() => {
    async function initInterview() {
      try {
        const res = await interviewAPI.start({ type, domain, difficulty, count });
        if (res.data && res.data.questions) {
          setInterviewId(res.data.interview_id);
          setQuestions(res.data.questions);
          setUseBackend(true);
          return;
        }
      } catch (e) {
        console.log('InterviewRoom: using local questions', e);
      }
      setQuestions(getLocalQuestions(type, domain, count));
      setUseBackend(false);
    }
    initInterview();
  }, []);

  // Let the question text finish animating even if speech synthesis ends first.
  useEffect(() => {
    if (questions[currentQ]) {
      const text = questions[currentQ];
      let i = 0;
      setDisplayedText('');
      const interval = setInterval(() => {
        if (i < text.length) { setDisplayedText(text.substring(0, i + 1)); i++; }
        else clearInterval(interval);
      }, 30);
      return () => clearInterval(interval);
    }
  }, [currentQ, questions]);

  // Timer
  useEffect(() => {
    if (phase === 'listening') {
      setTimer(0);
      timerRef.current = setInterval(() => setTimer(t => t + 1), 1000);
    } else clearInterval(timerRef.current);
    return () => clearInterval(timerRef.current);
  }, [phase]);

  // Start greeting after questions load
  useEffect(() => {
    if (questions.length === 0) return;
    const startGreeting = async () => {
      await new Promise(r => setTimeout(r, 1500));
      await speak("Hello! Welcome to your mock interview session. I'll be your AI interviewer today. Let's begin with the first question.");
      setPhase('asking');
      await new Promise(r => setTimeout(r, 500));
      await speak(questions[0]);
      setPhase('listening');
    };
    startGreeting();
    return () => stopSpeaking();
  }, [questions, speak, stopSpeaking]);

  // Webcam emotion detection
  useEffect(() => {
    if (webcamRef.current && showWebcam) startDetection(webcamRef.current);
    return () => stopDetection();
  }, [showWebcam]);

  const handleStartAnswer = () => { resetTranscript(); startListening(); };

  const handleStopAnswer = async () => {
    const completedTranscript = await stopListening();
    const answer = completedTranscript || transcript || "No answer provided";
    setAnswers(prev => [...prev, answer]);
    setPhase('evaluating');

    let feedback;
    if (useBackend && interviewId) {
      try {
        const res = await interviewAPI.submitAnswer(interviewId, {
          answer, question_index: currentQ,
        });
        const ev = res.data.evaluation;
        feedback = {
          score: { ...ev.scores, overall: ev.overall },
          strengths: ev.strengths || [],
          improvements: ev.weaknesses || [],
        };
        setScores(prev => [...prev, ev.scores]);
      } catch (e) { console.log('Evaluation fallback:', e); feedback = null; }
    }

    if (!feedback) {
      await new Promise(r => setTimeout(r, 2000));
      const score = {
        technical: Math.floor(60 + Math.random() * 35),
        communication: Math.floor(65 + Math.random() * 30),
        confidence: confidenceScore ?? 50,
        fluency: Math.floor(60 + Math.random() * 35),
        overall: 0,
      };
      score.overall = Math.round((score.technical + score.communication + score.confidence + score.fluency) / 4);
      feedback = {
        score,
        strengths: ["Good use of technical terminology", "Clear structure in response"],
        improvements: ["Could provide more specific examples", "Consider elaborating on edge cases"],
      };
      setScores(prev => [...prev, score]);
    }

    setCurrentFeedback(feedback);
    setPhase('feedback');
  };

  const handleNext = async () => {
    setCurrentFeedback(null);
    if (currentQ + 1 >= questions.length) {
      emotionSummaryRef.current = finishEmotionAnalysis();
      emotionFinalizedRef.current = true;
      setPhase('completed');
      // Complete interview on backend
      if (useBackend && interviewId) {
        try {
          await interviewAPI.complete(interviewId, { emotion_summary: emotionSummaryRef.current });
          completionSentRef.current = true;
        } catch (e) { console.log('Complete fallback:', e); }
      }
      await speak("That concludes our interview. Great job! Let me generate your performance report.");
      return;
    }
    const nextQ = currentQ + 1;
    setCurrentQ(nextQ);
    setPhase('asking');
    await new Promise(r => setTimeout(r, 500));
    await speak(questions[nextQ]);
    setPhase('listening');
  };

  const handleEndInterview = async () => {
    stopSpeaking(); stopListening();
    if (!emotionFinalizedRef.current) {
      emotionSummaryRef.current = finishEmotionAnalysis();
      emotionFinalizedRef.current = true;
    }
    if (useBackend && interviewId && !completionSentRef.current) {
      try {
        await interviewAPI.complete(interviewId, { emotion_summary: emotionSummaryRef.current });
        completionSentRef.current = true;
      } catch (e) { console.log('Complete fallback:', e); }
    }
    navigate('/reports', { state: { scores, answers, questions, type, domain } });
  };

  const formatTime = (s) => `${Math.floor(s/60).toString().padStart(2,'0')}:${(s%60).toString().padStart(2,'0')}`;

  if (questions.length === 0) {
    return (
      <div className="min-h-screen bg-dark-900 flex items-center justify-center">
        <div className="flex items-center gap-3">
          <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-slate-400">Preparing your interview...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-900 flex flex-col">
      {/* Top Bar */}
      <div className="h-14 glass border-b border-white/5 flex items-center justify-between px-4 sm:px-6 z-50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg gradient-bg flex items-center justify-center">
            <span className="text-white font-bold text-xs">AI</span>
          </div>
          <div>
            <p className="text-sm font-semibold text-white capitalize">{type} Interview</p>
            <p className="text-xs text-slate-500 capitalize">{domain} • {difficulty}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-sm text-slate-400"><HiOutlineClock /><span className="font-mono">{formatTime(timer)}</span></div>
          <div className="text-sm text-slate-400">Q {currentQ + 1}/{questions.length}</div>
          <button onClick={() => setShowWebcam(value => !value)} aria-label={showWebcam ? 'Turn camera off' : 'Turn camera on'} title={showWebcam ? 'Turn camera off' : 'Turn camera on'}
            className={`p-2 rounded-lg transition-all ${showWebcam ? 'bg-indigo-500/20 text-indigo-400' : 'text-slate-500 hover:text-white'}`}>
            <HiOutlineVideoCamera />
          </button>
          <button onClick={handleEndInterview} className="p-2 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-all">
            <HiOutlineX />
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Left Panel */}
        <div className="flex-1 flex flex-col items-center justify-center p-6 lg:p-10 relative">
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <div className="orb orb-blue w-64 h-64 top-[10%] left-[10%]" />
            <div className="orb orb-purple w-48 h-48 bottom-[20%] right-[10%]" />
          </div>
          <div className="relative z-10 mb-8"><AnimatedAvatar isSpeaking={isSpeaking} size="large" /></div>

          <motion.div key={currentQ} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="glass-card p-6 max-w-2xl w-full text-center relative z-10">
            {phase === 'greeting' && <p className="text-slate-300 animate-pulse">Preparing your interview...</p>}
            {(phase === 'asking' || phase === 'listening') && (
              <><p className="text-xs text-indigo-400 mb-2 font-medium">Question {currentQ + 1}</p>
              <p className="text-lg text-white leading-relaxed">{displayedText}{phase === 'asking' && <span className="inline-block w-0.5 h-5 bg-indigo-400 ml-1 animate-pulse" />}</p></>
            )}
            {phase === 'evaluating' && (
              <div className="flex items-center justify-center gap-3">
                <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                <p className="text-slate-300">AI is evaluating your answer...</p>
              </div>
            )}
            {phase === 'feedback' && currentFeedback && (
              <div className="text-left space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-indigo-400">AI Feedback</p>
                  <p className="text-2xl font-bold gradient-text">{currentFeedback.score.overall}%</p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(currentFeedback.score).filter(([k]) => k !== 'overall').map(([key, val]) => (
                    <div key={key} className="bg-dark-700/50 p-2 rounded-lg">
                      <p className="text-xs text-slate-500 capitalize">{key.replace(/_/g, ' ')}</p>
                      <p className={`text-sm font-bold ${val >= 80 ? 'text-green-400' : val >= 60 ? 'text-yellow-400' : 'text-red-400'}`}>{val}%</p>
                    </div>
                  ))}
                </div>
                <div><p className="text-xs text-green-400 font-medium mb-1">✓ Strengths</p>
                  {currentFeedback.strengths.map((s, i) => <p key={i} className="text-xs text-slate-400">• {s}</p>)}</div>
                <div><p className="text-xs text-amber-400 font-medium mb-1">△ Areas to Improve</p>
                  {currentFeedback.improvements.map((s, i) => <p key={i} className="text-xs text-slate-400">• {s}</p>)}</div>
              </div>
            )}
            {phase === 'completed' && (
              <div className="space-y-4">
                <p className="text-xl font-bold text-white">Interview Complete! 🎉</p>
                <p className="text-slate-400">Great job! Your performance report is ready.</p>
                <button onClick={handleEndInterview} className="btn-primary">View Report →</button>
              </div>
            )}
          </motion.div>
          <div className="mt-6 relative z-10"><VoiceWaveform isActive={isListening || isSpeaking} color={isListening ? 'green' : 'indigo'} /></div>
        </div>

        {/* Right Panel */}
        <div className="w-full lg:w-80 glass border-t lg:border-t-0 lg:border-l border-white/5 p-4 flex flex-col gap-4 overflow-y-auto">
          {showWebcam && (
            <div className="glass-card p-3 relative">
              <video ref={webcamRef} autoPlay muted playsInline className="w-full aspect-video rounded-lg bg-dark-800 object-cover" />
              <div className="absolute top-5 right-5 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" /><span className="text-[10px] text-red-400 font-medium">LIVE</span>
              </div>
            </div>
          )}
          <EmotionMeter emotions={emotions} hasWebcam={hasWebcam} status={emotionStatus} sampleCount={emotionSampleCount} error={emotionError} />
          <div className="glass-card p-4 flex-1 min-h-[120px]">
            <h3 className="text-sm font-semibold text-slate-300 mb-2">Your Answer</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              {transcript || interimTranscript || <span className="text-slate-600 italic">Your spoken answer will appear here...</span>}
              {interimTranscript && <span className="text-indigo-400 opacity-60"> {interimTranscript}</span>}
            </p>
          </div>
          {phase === 'listening' && (!speechRecognitionSupported || speechRecognitionError) && (
            <p role="status" className="text-xs text-amber-300" aria-live="polite">
              {speechRecognitionError || 'Speech recognition is not supported in this browser. Try Chrome or Edge.'}
            </p>
          )}
          <div className="flex gap-3">
            {phase === 'listening' && !isListening && (
              <button onClick={handleStartAnswer} className="flex-1 btn-primary flex items-center justify-center gap-2 !py-3" id="mic-btn">
                <HiOutlineMicrophone className="text-lg" /> Start Speaking
              </button>
            )}
            {phase === 'listening' && isListening && (
              <button onClick={handleStopAnswer} className="flex-1 flex items-center justify-center gap-2 !py-3 bg-red-500 hover:bg-red-600 text-white rounded-xl font-semibold transition-all">
                <HiOutlineStop className="text-lg" /> Submit Answer
              </button>
            )}
            {phase === 'feedback' && (
              <button onClick={handleNext} className="flex-1 btn-primary flex items-center justify-center gap-2 !py-3">
                {currentQ + 1 >= questions.length ? 'Finish Interview' : 'Next Question'}<HiOutlineArrowRight />
              </button>
            )}
          </div>
          <div className="glass-card p-3">
            <div className="flex justify-between text-xs text-slate-500 mb-2"><span>Progress</span><span>{currentQ + 1}/{questions.length}</span></div>
            <div className="h-1.5 bg-dark-600 rounded-full overflow-hidden">
              <motion.div className="h-full gradient-bg rounded-full"
                animate={{ width: `${((currentQ + (phase === 'feedback' || phase === 'completed' ? 1 : 0)) / questions.length) * 100}%` }}
                transition={{ duration: 0.5 }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
