import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Sidebar from '../components/Sidebar';
import { reportAPI, userAPI } from '../services/api';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
         BarChart, Bar, RadarChart, Radar, PolarGrid, PolarAngleAxis, PieChart, Pie, Cell } from 'recharts';

const tooltipStyle = {
  contentStyle: { background: '#1a1a35', border: '1px solid rgba(99,102,241,0.2)', borderRadius: 12, fontSize: 13 },
  itemStyle: { color: '#a5b4fc' },
};

function buildWeeklyActivity(interviews) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const buckets = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (6 - index));
    return {
      key: `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`,
      day: date.toLocaleDateString(undefined, { weekday: 'short' }),
      interviews: 0,
    };
  });

  interviews.forEach(interview => {
    if (!interview.started_at) return;
    const date = new Date(interview.started_at);
    if (Number.isNaN(date.getTime())) return;
    const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
    const bucket = buckets.find(item => item.key === key);
    if (bucket) bucket.interviews += 1;
  });

  return buckets.map(({ day, interviews: count }) => ({ day, interviews: count }));
}

function buildProgress(reports) {
  return reports
    .filter(report => Number.isFinite(Number(report.overall)))
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
    .slice(-8)
    .map(report => ({
      month: report.created_at
        ? new Date(report.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
        : `Interview ${report.interview_id}`,
      score: Number(report.overall),
    }));
}

function buildSkillAverages(reports) {
  const categories = [
    ['technical_score', 'Technical'],
    ['communication_score', 'Communication'],
    ['confidence_score', 'Confidence'],
    ['fluency_score', 'Fluency'],
    ['problem_solving_score', 'Problem Solving'],
  ];
  return categories.flatMap(([key, subject]) => {
    const values = reports
      .map(report => report[key])
      .filter(value => value !== null && value !== undefined && Number.isFinite(Number(value)))
      .map(Number);
    return values.length ? [{ subject, A: Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) }] : [];
  });
}

function buildEmotionAverages(reports) {
  const colors = {
    neutral: '#6366f1', happy: '#06b6d4', sad: '#3b82f6', angry: '#ef4444',
    fearful: '#f59e0b', disgusted: '#a855f7', surprised: '#f97316',
  };
  const totals = {};
  const weights = {};
  reports.forEach(report => {
    const summary = report.emotion_summary;
    if (!summary?.expressions) return;
    const weight = Math.max(1, Number(summary.sample_count) || 1);
    Object.entries(summary.expressions).forEach(([name, value]) => {
      if (!Number.isFinite(Number(value))) return;
      totals[name] = (totals[name] || 0) + Number(value) * weight;
      weights[name] = (weights[name] || 0) + weight;
    });
  });
  return Object.entries(totals).map(([name, total]) => ({
    name: `${name[0].toUpperCase()}${name.slice(1)}`,
    value: Math.round((total / weights[name]) * 100),
    color: colors[name] || '#94a3b8',
  }));
}

export default function Analytics() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: '—', completed: '—', avg: '—', best: '—' });
  const [weeklyData, setWeeklyData] = useState(() => buildWeeklyActivity([]));
  const [progressData, setProgressData] = useState([]);
  const [skillData, setSkillData] = useState([]);
  const [emotionData, setEmotionData] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      const [dashboardResult, analyticsResult, reportsResult] = await Promise.allSettled([
        userAPI.getDashboard(), userAPI.getAnalytics(), reportAPI.getAll(),
      ]);
      if (!active) return;

      const dashboard = dashboardResult.status === 'fulfilled' ? dashboardResult.value.data : null;
      const interviews = analyticsResult.status === 'fulfilled'
        ? analyticsResult.value.data?.interviews || []
        : [];
      const reports = reportsResult.status === 'fulfilled' && Array.isArray(reportsResult.value.data)
        ? reportsResult.value.data
        : [];

      setWeeklyData(buildWeeklyActivity(interviews));
      const progress = buildProgress(reports);
      const skills = buildSkillAverages(reports);
      const emotions = buildEmotionAverages(reports);
      setProgressData(progress);
      setSkillData(skills);
      setEmotionData(emotions);

      const scoredReports = reports.map(report => Number(report.overall)).filter(Number.isFinite);
      const bestScore = scoredReports.length ? Math.max(...scoredReports) : null;
      const hasScores = reports.length > 0 || interviews.some(interview => interview.overall_score !== null && interview.overall_score !== undefined);
      setStats({
        total: dashboard ? String(dashboard.total_interviews ?? 0) : String(interviews.length),
        completed: dashboard ? String(dashboard.completed_interviews ?? 0) : String(interviews.filter(i => i.status === 'completed').length),
        avg: dashboard && hasScores ? `${dashboard.average_score}%` : '—',
        best: bestScore == null ? '—' : `${bestScore}%`,
      });

      const weakest = [...skills].sort((a, b) => a.A - b.A)[0];
      setRecommendations(weakest ? [{
        title: `Practice ${weakest.subject}`,
        desc: `Your saved reports average ${weakest.A}% in ${weakest.subject}. Review the answers in your reports and practice this area.`,
      }] : []);

      if (dashboardResult.status === 'rejected' && analyticsResult.status === 'rejected') {
        setLoadError('Could not load your interview analytics. Please sign in again and retry.');
      } else if (reportsResult.status === 'rejected') {
        setLoadError('Interview activity loaded, but saved score reports could not be loaded.');
      }
      setLoading(false);
    }
    load();
    return () => { active = false; };
  }, []);

  const summaryCards = [
    { label: 'Total Interviews', value: stats.total },
    { label: 'Completed', value: stats.completed },
    { label: 'Average Score', value: stats.avg },
    { label: 'Best Score', value: stats.best },
  ];

  return (
    <div className="min-h-screen bg-dark-900 navbar-offset">
      <Sidebar />
      <main className="sidebar-content">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">Performance Analytics</h1>
          <p className="text-slate-400 mb-8">Your saved interview activity and results</p>
        </motion.div>

        {loading && <div className="flex items-center gap-3 mb-6"><div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" /><span className="text-sm text-slate-500">Loading analytics...</span></div>}
        {loadError && <p role="status" className="mb-6 text-sm text-amber-300">{loadError}</p>}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {summaryCards.map((card, index) => (
            <motion.div key={card.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }} className="glass-card p-5">
              <p className="text-xs text-slate-500 mb-1">{card.label}</p>
              <p className="text-2xl font-bold text-white">{card.value}</p>
            </motion.div>
          ))}
        </div>

        <div className="grid lg:grid-cols-2 gap-6 mb-6">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="glass-card p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Progress Over Time</h3>
            {progressData.length ? (
              <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={progressData}>
                  <defs><linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} /><stop offset="95%" stopColor="#6366f1" stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
                  <YAxis domain={[0, 100]} stroke="#64748b" fontSize={12} />
                  <Tooltip {...tooltipStyle} />
                  <Area type="monotone" dataKey="score" stroke="#6366f1" strokeWidth={2} fill="url(#areaGrad)" dot={{ r: 3 }} />
                </AreaChart>
              </ResponsiveContainer>
            ) : <div className="h-[240px] flex items-center justify-center text-sm text-slate-500">Complete an interview to see scored progress.</div>}
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="glass-card p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Skill Distribution</h3>
            {skillData.length ? (
              <ResponsiveContainer width="100%" height={240}>
                <RadarChart data={skillData}><PolarGrid stroke="rgba(255,255,255,0.1)" /><PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 11 }} /><Radar dataKey="A" stroke="#a855f7" fill="#a855f7" fillOpacity={0.2} strokeWidth={2} /></RadarChart>
              </ResponsiveContainer>
            ) : <div className="h-[240px] flex items-center justify-center text-sm text-slate-500">Skill scores will appear after an interview is evaluated.</div>}
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="glass-card p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Weekly Activity</h3>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="day" stroke="#64748b" fontSize={12} />
                <YAxis allowDecimals={false} stroke="#64748b" fontSize={12} />
                <Tooltip {...tooltipStyle} />
                <Bar dataKey="interviews" name="Interviews" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="glass-card p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Facial Expression Summary</h3>
            {emotionData.length ? (
              <div className="flex items-center justify-center gap-8">
                <ResponsiveContainer width={180} height={180}>
                  <PieChart><Pie data={emotionData} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={3} dataKey="value" strokeWidth={0}>{emotionData.map(entry => <Cell key={entry.name} fill={entry.color} />)}</Pie></PieChart>
                </ResponsiveContainer>
                <div className="space-y-3">
                  {emotionData.map(item => <div key={item.name} className="flex items-center gap-2"><div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} /><span className="text-sm text-slate-400">{item.name}</span><span className="text-sm text-slate-500 ml-2">{item.value}%</span></div>)}
                </div>
              </div>
            ) : <div className="h-[180px] flex items-center justify-center text-sm text-slate-500 text-center">No saved camera expression summaries yet.</div>}
          </motion.div>
        </div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }} className="glass-card p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Recommendations from Your Scores</h3>
          {recommendations.length ? recommendations.map(item => (
            <div key={item.title} className="p-4 rounded-xl bg-gradient-to-br from-indigo-500/5 to-purple-500/5 border border-indigo-500/10">
              <p className="text-sm font-semibold text-white mb-1">{item.title}</p><p className="text-xs text-slate-400">{item.desc}</p>
            </div>
          )) : <p className="text-sm text-slate-500">Recommendations will appear after scored interviews are saved.</p>}
        </motion.div>
      </main>
    </div>
  );
}
