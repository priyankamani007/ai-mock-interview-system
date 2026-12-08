import { useState, useEffect, useCallback, useRef } from 'react';

/**
 * Custom hook for browser-native Speech Recognition (Web Speech API)
 * Provides real-time speech-to-text transcription
 */
export function useSpeechRecognition() {
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [error, setError] = useState('');
  const recognitionRef = useRef(null);
  const transcriptRef = useRef('');
  const stopResolveRef = useRef(null);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      setIsSupported(true);
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onresult = (event) => {
        let interim = '';
        let final = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          if (result.isFinal) {
            final += result[0].transcript;
          } else {
            interim += result[0].transcript;
          }
        }
        if (final) {
          transcriptRef.current = `${transcriptRef.current} ${final}`.trim();
          setTranscript(transcriptRef.current);
        }
        setInterimTranscript(interim);
      };

      recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        const messages = {
          'not-allowed': 'Microphone access was blocked. Allow microphone access in your browser settings, then try again.',
          'service-not-allowed': 'Speech recognition is unavailable. Check your browser or network settings.',
          'audio-capture': 'No microphone was found. Connect a microphone and try again.',
          'network': 'Speech recognition needs a network connection. Check your connection and try again.',
          'no-speech': 'No speech was detected. Try speaking closer to your microphone.',
        };
        setError(messages[event.error] || `Speech recognition failed (${event.error}). Try again or use a supported browser.`);
        if (event.error !== 'no-speech') {
          setIsListening(false);
          recognitionRef.current._shouldListen = false;
        }
      };

      recognition.onend = () => {
        // Auto-restart if still supposed to be listening
        if (recognitionRef.current?._shouldListen) {
          try {
            recognition.start();
          } catch (e) {
            // Already started
          }
        } else {
          setIsListening(false);
        }
        if (!recognitionRef.current?._shouldListen && stopResolveRef.current) {
          stopResolveRef.current(transcriptRef.current.trim());
          stopResolveRef.current = null;
        }
      };

      recognitionRef.current = recognition;
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current._shouldListen = false;
        try {
          recognitionRef.current.stop();
        } catch (e) { /* ignore */ }
      }
    };
  }, []);

  const startListening = useCallback(() => {
    if (!recognitionRef.current) {
      setError('Speech recognition is not supported in this browser. Try Chrome or Edge.');
      return;
    }
    if (!isListening) {
      setTranscript('');
      transcriptRef.current = '';
      setInterimTranscript('');
      setError('');
      recognitionRef.current._shouldListen = true;
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch (e) {
        console.error('Failed to start recognition:', e);
        recognitionRef.current._shouldListen = false;
        setIsListening(false);
        setError(e.name === 'NotAllowedError'
          ? 'Microphone access was blocked. Allow microphone access in your browser settings, then try again.'
          : 'Could not start speech recognition. Please try again.');
      }
    }
  }, [isListening]);

  const stopListening = useCallback(() => {
    const recognition = recognitionRef.current;
    if (recognition) {
      recognition._shouldListen = false;
      try {
        const transcriptPromise = new Promise(resolve => { stopResolveRef.current = resolve; });
        recognition.stop();
        setIsListening(false);
        setError('');
        setInterimTranscript('');
        return transcriptPromise;
      } catch (e) {
        stopResolveRef.current = null;
      }
      setIsListening(false);
      setError('');
      setInterimTranscript('');
    }
    return Promise.resolve(transcriptRef.current.trim());
  }, []);

  const resetTranscript = useCallback(() => {
    setTranscript('');
    transcriptRef.current = '';
    setInterimTranscript('');
  }, []);

  return {
    transcript: transcript.trim(),
    interimTranscript,
    isListening,
    isSupported,
    error,
    startListening,
    stopListening,
    resetTranscript,
  };
}

export default useSpeechRecognition;
