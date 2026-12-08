import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Sidebar from '../components/Sidebar';
import { HiOutlineCode, HiOutlineUserGroup, HiOutlineAcademicCap, HiOutlinePuzzle,
         HiOutlineDocumentText, HiOutlineChip, HiOutlineGlobe, HiOutlineDatabase,
         HiOutlineShieldCheck, HiOutlineCloud } from 'react-icons/hi';

const interviewTypes = [
  { id: 'technical', label: 'Technical', icon: HiOutlineCode, desc: 'DSA, System Design, Coding' },
  { id: 'hr', label: 'HR Interview', icon: HiOutlineUserGroup, desc: 'Personal, Situational' },
  { id: 'behavioral', label: 'Behavioral', icon: HiOutlineAcademicCap, desc: 'STAR Method, Scenarios' },
  { id: 'aptitude', label: 'Aptitude', icon: HiOutlinePuzzle, desc: 'Logical, Quantitative' },
  { id: 'resume', label: 'Resume-Based', icon: HiOutlineDocumentText, desc: 'Based on your resume' },
];

const domains = [
  { id: 'aiml', label: 'AI / ML', icon: HiOutlineChip },
  { id: 'webdev', label: 'Web Development', icon: HiOutlineGlobe },
  { id: 'datascience', label: 'Data Science', icon: HiOutlineDatabase },
  { id: 'cybersecurity', label: 'Cybersecurity', icon: HiOutlineShieldCheck },
  { id: 'cloud', label: 'Cloud Computing', icon: HiOutlineCloud },
];

const difficulties = [
  { id: 'easy', label: 'Easy', desc: 'Fresher Level', color: 'from-green-500 to-emerald-500' },
  { id: 'medium', label: 'Medium', desc: '1-3 Years Exp', color: 'from-yellow-500 to-amber-500' },
  { id: 'hard', label: 'Hard', desc: 'Senior Level', color: 'from-red-500 to-rose-500' },
];

export default function InterviewSetup() {
  const [type, setType] = useState('');
  const [domain, setDomain] = useState('');
  const [difficulty, setDifficulty] = useState('medium');
  const [questionCount, setQuestionCount] = useState(5);
  const navigate = useNavigate();

  const canStart = type && domain;

  const handleStart = () => {
    const params = new URLSearchParams({ type, domain, difficulty, count: questionCount });
    navigate(`/interview/room?${params.toString()}`);
  };

  return (
    <div className="min-h-screen bg-dark-900 navbar-offset">
      <Sidebar />
      <main className="sidebar-content">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">Setup Your Interview</h1>
          <p className="text-slate-400 mb-8">Choose your interview type, domain, and difficulty</p>
        </motion.div>

        {/* Interview Type */}
        <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="mb-8">
          <h2 className="text-lg font-semibold text-white mb-4">Interview Type</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {interviewTypes.map((t) => (
              <button key={t.id} onClick={() => setType(t.id)}
                className={`glass-card p-4 text-center transition-all cursor-pointer
                  ${type === t.id ? 'border-indigo-500/50 bg-indigo-500/10 shadow-lg shadow-indigo-500/10' : ''}`}>
                <t.icon className={`text-2xl mx-auto mb-2 ${type === t.id ? 'text-indigo-400' : 'text-slate-500'}`} />
                <p className={`text-sm font-medium ${type === t.id ? 'text-white' : 'text-slate-400'}`}>{t.label}</p>
                <p className="text-xs text-slate-600 mt-1">{t.desc}</p>
              </button>
            ))}
          </div>
        </motion.section>

        {/* Domain */}
        <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="mb-8">
          <h2 className="text-lg font-semibold text-white mb-4">Domain</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {domains.map((d) => (
              <button key={d.id} onClick={() => setDomain(d.id)}
                className={`glass-card p-4 text-center transition-all cursor-pointer
                  ${domain === d.id ? 'border-indigo-500/50 bg-indigo-500/10 shadow-lg shadow-indigo-500/10' : ''}`}>
                <d.icon className={`text-2xl mx-auto mb-2 ${domain === d.id ? 'text-indigo-400' : 'text-slate-500'}`} />
                <p className={`text-sm font-medium ${domain === d.id ? 'text-white' : 'text-slate-400'}`}>{d.label}</p>
              </button>
            ))}
          </div>
        </motion.section>

        {/* Difficulty */}
        <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="mb-8">
          <h2 className="text-lg font-semibold text-white mb-4">Difficulty Level</h2>
          <div className="grid grid-cols-3 gap-4 max-w-xl">
            {difficulties.map((d) => (
              <button key={d.id} onClick={() => setDifficulty(d.id)}
                className={`glass-card p-4 text-center transition-all cursor-pointer
                  ${difficulty === d.id ? 'border-indigo-500/50 bg-indigo-500/10' : ''}`}>
                <div className={`w-3 h-3 rounded-full bg-gradient-to-r ${d.color} mx-auto mb-2`} />
                <p className={`text-sm font-medium ${difficulty === d.id ? 'text-white' : 'text-slate-400'}`}>{d.label}</p>
                <p className="text-xs text-slate-600">{d.desc}</p>
              </button>
            ))}
          </div>
        </motion.section>

        {/* Question Count */}
        <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
          className="mb-8">
          <h2 className="text-lg font-semibold text-white mb-4">Number of Questions</h2>
          <div className="flex gap-3">
            {[5, 10, 15, 20].map((n) => (
              <button key={n} onClick={() => setQuestionCount(n)}
                className={`w-14 h-14 rounded-xl text-sm font-bold transition-all
                  ${questionCount === n
                    ? 'gradient-bg text-white shadow-lg shadow-indigo-500/20'
                    : 'glass-card text-slate-400 hover:text-white'}`}>
                {n}
              </button>
            ))}
          </div>
        </motion.section>

        {/* Start Button */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
          <button onClick={handleStart} disabled={!canStart}
            className={`btn-primary !py-4 !px-12 text-base ${!canStart ? 'opacity-40 cursor-not-allowed' : ''}`}
            id="start-interview-btn">
            🚀 Start Interview
          </button>
          {!canStart && (
            <p className="text-xs text-slate-500 mt-2">Please select interview type and domain to continue</p>
          )}
        </motion.div>
      </main>
    </div>
  );
}
