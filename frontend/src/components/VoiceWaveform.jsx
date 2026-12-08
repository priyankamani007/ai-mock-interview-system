import { motion } from 'framer-motion';

export default function VoiceWaveform({ isActive = false, barCount = 12, color = 'indigo' }) {
  const colorMap = {
    indigo: 'from-indigo-500 to-purple-400',
    cyan: 'from-cyan-500 to-blue-400',
    green: 'from-green-500 to-emerald-400',
  };

  return (
    <div className="flex items-center justify-center gap-[3px] h-12">
      {[...Array(barCount)].map((_, i) => (
        <motion.div
          key={i}
          animate={isActive ? {
            height: [8 + Math.random() * 8, 16 + Math.random() * 24, 8 + Math.random() * 8],
          } : { height: 4 }}
          transition={{
            duration: 0.4 + Math.random() * 0.4,
            repeat: isActive ? Infinity : 0,
            delay: i * 0.05,
            ease: 'easeInOut',
          }}
          className={`w-[3px] rounded-full bg-gradient-to-t ${colorMap[color] || colorMap.indigo}`}
          style={{ height: isActive ? undefined : 4 }}
        />
      ))}
    </div>
  );
}
