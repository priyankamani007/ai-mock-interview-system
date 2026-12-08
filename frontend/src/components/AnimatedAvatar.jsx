import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

/**
 * Animated AI Avatar Component
 * Renders a futuristic holographic AI interviewer face with blinking, speaking animations
 */
export default function AnimatedAvatar({ isSpeaking = false, size = 'large', className = '' }) {
  const [isBlinking, setIsBlinking] = useState(false);
  const [headTilt, setHeadTilt] = useState(0);

  // Natural blinking every 3-5 seconds
  useEffect(() => {
    const blinkInterval = setInterval(() => {
      setIsBlinking(true);
      setTimeout(() => setIsBlinking(false), 150);
    }, 3000 + Math.random() * 2000);
    return () => clearInterval(blinkInterval);
  }, []);

  // Subtle head movement
  useEffect(() => {
    const moveInterval = setInterval(() => {
      setHeadTilt(Math.random() * 6 - 3);
    }, 4000);
    return () => clearInterval(moveInterval);
  }, []);

  const sizeClasses = {
    small: 'w-24 h-24',
    medium: 'w-40 h-40',
    large: 'w-56 h-56',
    xl: 'w-72 h-72',
  };

  return (
    <div className={`relative ${className}`}>
      {/* Outer glow rings */}
      <motion.div
        animate={isSpeaking ? {
          scale: [1, 1.15, 1],
          opacity: [0.3, 0.6, 0.3],
        } : {
          scale: [1, 1.05, 1],
          opacity: [0.2, 0.3, 0.2],
        }}
        transition={{ duration: isSpeaking ? 1 : 3, repeat: Infinity, ease: 'easeInOut' }}
        className={`absolute inset-0 ${sizeClasses[size]} rounded-full mx-auto
                    bg-gradient-to-r from-indigo-500/30 via-purple-500/30 to-pink-500/30 blur-xl`}
        style={{ margin: 'auto' }}
      />

      {/* Second glow ring */}
      <motion.div
        animate={isSpeaking ? {
          scale: [1.1, 1.25, 1.1],
          opacity: [0.15, 0.35, 0.15],
        } : {
          scale: [1.05, 1.1, 1.05],
          opacity: [0.1, 0.2, 0.1],
        }}
        transition={{ duration: isSpeaking ? 1.5 : 4, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
        className={`absolute inset-0 ${sizeClasses[size]} rounded-full mx-auto
                    bg-gradient-to-r from-cyan-500/20 via-indigo-500/20 to-purple-500/20 blur-2xl`}
        style={{ margin: 'auto' }}
      />

      {/* Avatar Container */}
      <motion.div
        animate={{ rotate: headTilt }}
        transition={{ duration: 2, ease: 'easeInOut' }}
        className={`relative ${sizeClasses[size]} mx-auto`}
      >
        {/* Avatar Circle */}
        <div className={`${sizeClasses[size]} rounded-full relative overflow-hidden
                        bg-gradient-to-br from-dark-700 to-dark-800
                        border-2 border-indigo-500/30`}
        >
          {/* Holographic scan line */}
          <motion.div
            animate={{ y: [-100, 300] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
            className="absolute left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-400/40 to-transparent"
          />

          {/* Face SVG */}
          <svg viewBox="0 0 200 200" className="w-full h-full p-4">
            {/* Head outline */}
            <ellipse cx="100" cy="95" rx="60" ry="70" fill="none"
                     stroke="url(#avatarGradient)" strokeWidth="1.5" opacity="0.6" />
            
            {/* Left Eye */}
            <motion.g animate={isBlinking ? { scaleY: 0.1 } : { scaleY: 1 }}
                      transition={{ duration: 0.1 }}
                      style={{ transformOrigin: '75px 80px' }}>
              <ellipse cx="75" cy="80" rx="12" ry="8" fill="none"
                       stroke="#818cf8" strokeWidth="1.5" />
              <motion.circle
                cx="75" cy="80" r="4"
                fill="#a5b4fc"
                animate={isSpeaking ? { r: [4, 5, 4] } : {}}
                transition={{ duration: 0.5, repeat: Infinity }}
              />
              <circle cx="73" cy="78" r="1.5" fill="#e0e7ff" />
            </motion.g>

            {/* Right Eye */}
            <motion.g animate={isBlinking ? { scaleY: 0.1 } : { scaleY: 1 }}
                      transition={{ duration: 0.1 }}
                      style={{ transformOrigin: '125px 80px' }}>
              <ellipse cx="125" cy="80" rx="12" ry="8" fill="none"
                       stroke="#818cf8" strokeWidth="1.5" />
              <motion.circle
                cx="125" cy="80" r="4"
                fill="#a5b4fc"
                animate={isSpeaking ? { r: [4, 5, 4] } : {}}
                transition={{ duration: 0.5, repeat: Infinity }}
              />
              <circle cx="123" cy="78" r="1.5" fill="#e0e7ff" />
            </motion.g>

            {/* Nose */}
            <line x1="100" y1="88" x2="100" y2="100" stroke="#6366f1" strokeWidth="1" opacity="0.4" />

            {/* Mouth */}
            <motion.path
              d={isSpeaking ? "M 80 115 Q 100 130 120 115" : "M 82 115 Q 100 122 118 115"}
              fill="none"
              stroke="#818cf8"
              strokeWidth="2"
              strokeLinecap="round"
              animate={isSpeaking ? {
                d: [
                  "M 80 115 Q 100 125 120 115",
                  "M 80 115 Q 100 135 120 115",
                  "M 80 115 Q 100 120 120 115",
                  "M 80 115 Q 100 130 120 115",
                ],
              } : {}}
              transition={{ duration: 0.4, repeat: Infinity, ease: 'easeInOut' }}
            />

            {/* Eyebrows */}
            <line x1="62" y1="65" x2="88" y2="68" stroke="#6366f1" strokeWidth="1.5" strokeLinecap="round" opacity="0.5" />
            <line x1="112" y1="68" x2="138" y2="65" stroke="#6366f1" strokeWidth="1.5" strokeLinecap="round" opacity="0.5" />

            {/* Circuit patterns on the sides */}
            <circle cx="45" cy="95" r="2" fill="#6366f1" opacity="0.3" />
            <line x1="45" y1="95" x2="45" y2="115" stroke="#6366f1" strokeWidth="0.5" opacity="0.3" />
            <circle cx="155" cy="95" r="2" fill="#6366f1" opacity="0.3" />
            <line x1="155" y1="95" x2="155" y2="115" stroke="#6366f1" strokeWidth="0.5" opacity="0.3" />

            {/* Gradient definition */}
            <defs>
              <linearGradient id="avatarGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#6366f1" />
                <stop offset="50%" stopColor="#a855f7" />
                <stop offset="100%" stopColor="#ec4899" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        {/* Speaking Indicator */}
        {isSpeaking && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute -bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1"
          >
            {[...Array(5)].map((_, i) => (
              <motion.div
                key={i}
                animate={{ height: [8, 20, 8] }}
                transition={{
                  duration: 0.6,
                  repeat: Infinity,
                  delay: i * 0.1,
                  ease: 'easeInOut',
                }}
                className="w-1 bg-gradient-to-t from-indigo-500 to-purple-400 rounded-full"
                style={{ height: 8 }}
              />
            ))}
          </motion.div>
        )}

        {/* Status dot */}
        <div className="absolute top-2 right-2">
          <motion.div
            animate={{ scale: [1, 1.3, 1], opacity: [1, 0.7, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="w-3 h-3 rounded-full bg-green-400 shadow-lg shadow-green-400/50"
          />
        </div>
      </motion.div>

      {/* Label */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="text-center mt-4"
      >
        <p className="text-sm font-semibold text-slate-300">AI Interviewer</p>
        {isSpeaking && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 1.5, repeat: Infinity }}
            className="text-xs text-indigo-400 mt-1"
          >
            Speaking...
          </motion.p>
        )}
      </motion.div>
    </div>
  );
}
