import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import { interviewAPI, reportAPI, userAPI } from '../services/api';
import { HiOutlinePlay, HiOutlineDocumentText, HiOutlineTrendingUp, HiOutlineClock,
         HiOutlineChartBar } from 'react-icons/hi';
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer,
         AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';

const fadeUp = { hidden: { opacity: 0, y: 20 }, visible: (i) => ({ opacity: 1, y: 0, transition: { delay: i * 0.1 } }) };

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [interviews, setInterviews] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const [d, h, r] = await Promise.allSettled([userAPI.getDashboard(), interviewAPI.getHistory(), reportAPI.getAll()]);
        if (d.status === 'fulfilled') setStats(d.value.data);
        if (h.status === 'fulfilled') setInterviews(h.value.data);
        if (r.status === 'fulfilled') setReports(r.value.data);
        if (d.status === 'rejected' && h.status === 'rejected' && r.status === 'rejected') setLoadError('Could not load your dashboard data. Please sign in again and retry.');
      } catch (e) { setLoadError('Could not load your dashboard data. Please try again.'); }
      finally { setLoading(false); }
    }
    load();
  }, []);

  const total = stats?.total_interviews ?? interviews.length;
  const completed = stats?.completed_interviews ?? interviews.filter(i => i.status === 'completed').length;
  const avg = completed > 0 && stats?.average_score != null ? `${stats.average_score}%` : '—';
  const inProgress = Math.max(0, total - completed);
  const progress = interviews
    .filter(i => i.overall_score !== null && i.overall_score !== undefined && Number.isFinite(Number(i.overall_score)))
    .sort((a, b) => new Date(a.started_at) - new Date(b.started_at))
    .map(i => ({
      week: i.started_at ? new Date(i.started_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : `#${i.id}`,
      score: Number(i.overall_score),
    }));
  const recent = interviews.slice(0, 5).map(i => ({ id: i.id, type: i.type?.charAt(0).toUpperCase()+i.type?.slice(1), domain: i.domain?.charAt(0).toUpperCase()+i.domain?.slice(1), score: i.overall_score, date: i.started_at ? new Date(i.started_at).toLocaleDateString() : 'N/A', status: i.status }));
  const scoreFields = [
    ['technical_score', 'Technical'], ['communication_score', 'Communication'],
    ['confidence_score', 'Confidence'], ['problem_solving_score', 'Problem Solving'], ['fluency_score', 'Fluency'],
  ];
  const skillData = scoreFields.flatMap(([key, subject]) => {
    const values = reports.map(report => report[key])
      .filter(value => value !== null && value !== undefined && Number.isFinite(Number(value)))
      .map(Number);
    return values.length ? [{ subject, score: Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) }] : [];
  });
  const weakSkills = [...skillData].sort((a, b) => a.score - b.score).slice(0, 3);

  return (
    <div className="min-h-screen bg-dark-900 navbar-offset">
      <Sidebar />
      <main className="sidebar-content">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-white">
            Welcome back, <span className="gradient-text">{user?.name || 'User'}</span>
          </h1>
          <p className="text-slate-400 mt-1">Here's your interview preparation overview</p>
        </motion.div>

        {loading && (
          <div className="flex items-center gap-3 mb-6">
            <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            <span className="text-sm text-slate-500">Loading your data...</span>
          </div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            { icon: HiOutlinePlay, label: 'Total Interviews', value: String(total), color: 'from-indigo-500 to-purple-500' },
            { icon: HiOutlineTrendingUp, label: 'Avg Score', value: avg, color: 'from-green-500 to-emerald-500' },
            { icon: HiOutlineClock, label: 'Completed', value: String(completed), color: 'from-cyan-500 to-blue-500' },
            { icon: HiOutlinePlay, label: 'In Progress', value: String(inProgress), color: 'from-amber-500 to-orange-500' },
          ].map((s, i) => (
            <motion.div key={i} initial="hidden" animate="visible" custom={i} variants={fadeUp} className="glass-card p-5">
              <div className={`w-10 h-10 rounded-lg bg-gradient-to-r ${s.color} flex items-center justify-center mb-3`}>
                <s.icon className="text-white text-lg" />
              </div>
              <p className="text-2xl font-bold text-white">{s.value}</p>
              <p className="text-xs text-slate-500 mt-1">{s.label}</p>
            </motion.div>
          ))}
        </div>
        {loadError && <p role="status" className="mb-6 text-sm text-amber-300">{loadError}</p>}

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="glass-card p-6">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <HiOutlineChartBar className="text-indigo-400" /> Progress Over Time
              </h3>
              {progress.length ? (
                <ResponsiveContainer width="100%" height={220}>
                  <AreaChart data={progress}>
                    <defs><linearGradient id="scoreGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} /><stop offset="95%" stopColor="#6366f1" stopOpacity={0} /></linearGradient></defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="week" stroke="#64748b" fontSize={12} />
                    <YAxis domain={[0, 100]} stroke="#64748b" fontSize={12} />
                    <Tooltip contentStyle={{ background: '#1a1a35', border: '1px solid rgba(99,102,241,0.2)', borderRadius: 12, fontSize: 13 }} itemStyle={{ color: '#a5b4fc' }} />
                    <Area type="monotone" dataKey="score" stroke="#6366f1" strokeWidth={2} fill="url(#scoreGradient)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[220px] flex items-center justify-center text-sm text-slate-500 text-center">
                  Complete an interview to see your scored progress here.
                </div>
              )}
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="glass-card p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white">Recent Interviews</h3>
                <Link to="/reports" className="text-sm text-indigo-400 hover:text-indigo-300">View All →</Link>
              </div>
              <div className="space-y-3">
                {recent.map((iv) => (
                  <div key={iv.id} className="flex items-center justify-between p-4 rounded-xl bg-dark-700/50 hover:bg-dark-600/50 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg gradient-bg flex items-center justify-center"><HiOutlineDocumentText className="text-white" /></div>
                      <div><p className="text-sm font-medium text-white">{iv.type} Interview</p><p className="text-xs text-slate-500">{iv.domain} • {iv.date}</p></div>
                    </div>
                    {iv.score == null ? <p className="text-xs text-slate-500">{iv.status === 'in_progress' ? 'In progress' : 'No score'}</p> : <p className={`text-lg font-bold ${iv.score >= 80 ? 'text-green-400' : iv.score >= 60 ? 'text-yellow-400' : 'text-red-400'}`}>{iv.score}%</p>}
                  </div>
                ))}
                {!recent.length && <p className="text-sm text-slate-500">No interviews started yet.</p>}
              </div>
            </motion.div>
          </div>

          <div className="space-y-6">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="glass-card p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Skill Analysis</h3>
              {skillData.length ? <ResponsiveContainer width="100%" height={220}>
                <RadarChart data={skillData}><PolarGrid stroke="rgba(255,255,255,0.1)" /><PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 11 }} /><Radar dataKey="score" stroke="#6366f1" fill="#6366f1" fillOpacity={0.2} strokeWidth={2} /></RadarChart>
              </ResponsiveContainer> : <div className="h-[220px] flex items-center justify-center text-center text-sm text-slate-500">Skill scores will appear after an evaluated interview.</div>}
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="glass-card p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Areas to Improve</h3>
              {weakSkills.length ? <div className="space-y-4">
                {weakSkills.map(item => (
                  <div key={item.subject}><div className="flex justify-between text-sm mb-1"><span className="text-slate-400">{item.subject}</span><span className="text-slate-500">{item.score}% avg.</span></div>
                    <div className="h-2 bg-dark-600 rounded-full overflow-hidden"><motion.div initial={{ width: 0 }} animate={{ width: `${item.score}%` }} transition={{ duration: 1 }} className="h-full bg-gradient-to-r from-red-500 to-amber-500 rounded-full" /></div></div>
                ))}
              </div> : <p className="text-sm text-slate-500">Areas to improve will appear after an evaluated interview.</p>}
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }} className="glass-card p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Quick Actions</h3>
              <div className="space-y-3">
                <Link to="/interview/setup" className="flex items-center gap-3 p-3 rounded-xl bg-gradient-to-r from-indigo-500/10 to-purple-500/10 border border-indigo-500/20 hover:border-indigo-500/40 transition-all group">
                  <HiOutlinePlay className="text-indigo-400 text-lg" /><span className="text-sm font-medium text-slate-300 group-hover:text-white">Start New Interview</span>
                </Link>
                <Link to="/resume" className="flex items-center gap-3 p-3 rounded-xl bg-dark-700/50 hover:bg-dark-600/50 transition-all group">
                  <HiOutlineDocumentText className="text-slate-400 text-lg" /><span className="text-sm font-medium text-slate-400 group-hover:text-white">Upload Resume</span>
                </Link>
              </div>
            </motion.div>
          </div>
        </div>
      </main>
    </div>
  );
}
