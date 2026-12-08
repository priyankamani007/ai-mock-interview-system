import { motion } from 'framer-motion';

const expressionList = [
  { key: 'neutral', label: 'Neutral', color: 'bg-slate-400' },
  { key: 'happy', label: 'Happy', color: 'bg-cyan-500' },
  { key: 'sad', label: 'Sad', color: 'bg-blue-500' },
  { key: 'angry', label: 'Angry', color: 'bg-red-500' },
  { key: 'fearful', label: 'Fearful', color: 'bg-yellow-500' },
  { key: 'disgusted', label: 'Disgusted', color: 'bg-purple-500' },
  { key: 'surprised', label: 'Surprised', color: 'bg-amber-400' },
];

export default function EmotionMeter({ emotions, hasWebcam = false, status = 'idle', sampleCount = 0, error = '' }) {
  const statusText = error || (status === 'loading'
    ? 'Starting the camera and loading the local expression model…'
    : status === 'no-face'
      ? 'Camera is on. Center your face in the frame to see estimates.'
      : status === 'idle'
        ? 'The interview camera is off. Use the camera button in the top bar to enable it.'
      : status === 'submitted'
        ? 'No clear expression estimates were collected during this interview.'
        : 'Facial-expression analysis is unavailable.');

  return (
    <div className="glass-card p-4 space-y-4">
      <h3 className="text-sm font-semibold text-slate-300 flex items-center gap-2">
        <span className={`w-2 h-2 rounded-full ${hasWebcam && status === 'ready' ? 'bg-green-400 animate-pulse' : 'bg-slate-500'}`} />
        {status === 'submitted' ? 'Interview-wide Expression Summary' : 'Facial Expression Estimates'}
      </h3>
      <p className="text-[11px] text-slate-500">Estimates visible expressions; they do not determine how someone feels.</p>
      {!emotions ? (
        <p className="text-xs text-slate-400 text-center" role="status" aria-live="polite">{statusText}</p>
      ) : (
        <div className="space-y-2">
          {expressionList.map(({ key, label, color }) => {
            const value = emotions[key] || 0;
            return (
              <div key={key}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-400">{label}</span>
                  <span className="text-slate-500">{Math.round(value * 100)}%</span>
                </div>
                <div className="h-1.5 bg-dark-600 rounded-full overflow-hidden">
                  <motion.div className={`h-full ${color} rounded-full`} animate={{ width: `${value * 100}%` }} transition={{ duration: 0.35 }} />
                </div>
              </div>
            );
          })}
          {status === 'submitted' && (
            <p className="pt-2 text-xs text-green-300" role="status" aria-live="polite">
              Interview-wide average submitted from {sampleCount} camera samples.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
