import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Sidebar from '../components/Sidebar';
import { adminAPI } from '../services/api';
import { HiOutlineUsers, HiOutlineChartBar, HiOutlineCollection, HiOutlineClock,
         HiOutlineTrash, HiOutlinePencil, HiOutlinePlus, HiOutlineSearch } from 'react-icons/hi';

export default function Admin() {
  const [tab, setTab] = useState('users');
  const [search, setSearch] = useState('');
  
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total_users: 0, total_interviews: 0, total_questions: 0, active_today: 0 });
  const [users, setUsers] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [sessions, setSessions] = useState([]);

  useEffect(() => {
    async function loadData() {
      try {
        const [aRes, uRes, qRes, sRes] = await Promise.allSettled([
          adminAPI.getAnalytics(),
          adminAPI.getUsers(),
          adminAPI.getQuestions(),
          adminAPI.getSessions()
        ]);
        if (aRes.status === 'fulfilled') setStats(aRes.value.data);
        if (uRes.status === 'fulfilled') setUsers(uRes.value.data);
        if (qRes.status === 'fulfilled') setQuestions(qRes.value.data);
        if (sRes.status === 'fulfilled') setSessions(sRes.value.data);
      } catch (e) {
        console.error('Failed to load admin data', e);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const tabs = [
    { id: 'users', label: 'Users', icon: HiOutlineUsers },
    { id: 'analytics', label: 'Analytics', icon: HiOutlineChartBar },
    { id: 'questions', label: 'Question Bank', icon: HiOutlineCollection },
    { id: 'sessions', label: 'Sessions', icon: HiOutlineClock },
  ];

  return (
    <div className="min-h-screen bg-dark-900 navbar-offset">
      <Sidebar />
      <main className="sidebar-content">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">Admin Panel</h1>
          <p className="text-slate-400 mb-6">Manage users, questions, and monitor the platform</p>
        </motion.div>

        {loading && (
          <div className="flex items-center gap-3 mb-6">
            <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            <span className="text-sm text-slate-500">Loading admin data...</span>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Total Users', value: stats.total_users, icon: HiOutlineUsers, color: 'from-indigo-500 to-purple-500' },
            { label: 'Total Interviews', value: stats.total_interviews, icon: HiOutlineChartBar, color: 'from-cyan-500 to-blue-500' },
            { label: 'Questions', value: stats.total_questions, icon: HiOutlineCollection, color: 'from-green-500 to-emerald-500' },
            { label: 'Active Today', value: stats.active_today, icon: HiOutlineClock, color: 'from-amber-500 to-orange-500' },
          ].map((s, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }} className="glass-card p-5">
              <div className={`w-10 h-10 rounded-lg bg-gradient-to-r ${s.color} flex items-center justify-center mb-3`}>
                <s.icon className="text-white" />
              </div>
              <p className="text-2xl font-bold text-white">{s.value}</p>
              <p className="text-xs text-slate-500">{s.label}</p>
            </motion.div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto">
          {tabs.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all
                ${tab === t.id ? 'gradient-bg text-white' : 'glass-card text-slate-400 hover:text-white'}`}>
              <t.icon /> {t.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {tab === 'users' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card overflow-hidden">
            <div className="p-4 flex items-center gap-3 border-b border-white/5">
              <div className="relative flex-1 max-w-sm">
                <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 rounded-lg bg-dark-700 border border-white/10 text-white text-sm
                           focus:outline-none focus:border-indigo-500/50" placeholder="Search users..." />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/5">
                    <th className="text-left p-4 text-xs font-semibold text-slate-500 uppercase">User</th>
                    <th className="text-left p-4 text-xs font-semibold text-slate-500 uppercase">Role</th>
                    <th className="text-left p-4 text-xs font-semibold text-slate-500 uppercase">Interviews</th>
                    <th className="text-left p-4 text-xs font-semibold text-slate-500 uppercase">Registered</th>
                  </tr>
                </thead>
                <tbody>
                  {users.filter(u => u.name?.toLowerCase().includes(search.toLowerCase())).map((user) => (
                    <tr key={user.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full gradient-bg flex items-center justify-center">
                            <span className="text-white text-xs font-bold">{user.name?.charAt(0) || 'U'}</span>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-white">{user.name}</p>
                            <p className="text-xs text-slate-500">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <span className={`px-2 py-1 rounded-md text-xs font-medium
                          ${user.role === 'admin' ? 'bg-purple-500/10 text-purple-400' : 'bg-blue-500/10 text-blue-400'}`}>
                          {user.role}
                        </span>
                      </td>
                      <td className="p-4 text-sm text-slate-400">{user.interview_count}</td>
                      <td className="p-4 text-sm text-slate-500">
                        {user.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A'}
                      </td>
                    </tr>
                  ))}
                  {users.length === 0 && !loading && (
                    <tr><td colSpan="4" className="p-4 text-center text-slate-500 text-sm">No users found</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {tab === 'questions' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            <button className="btn-primary text-sm flex items-center gap-2">
              <HiOutlinePlus /> Add Question
            </button>
            {questions.map((q) => (
              <div key={q.id} className="glass-card p-4 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-white">{q.question_text}</p>
                  <div className="flex gap-2 mt-1">
                    <span className="text-xs px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400">{q.category}</span>
                    <span className="text-xs px-2 py-0.5 rounded bg-purple-500/10 text-purple-400">{q.domain}</span>
                    <span className="text-xs px-2 py-0.5 rounded bg-amber-500/10 text-amber-400">{q.difficulty}</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button className="p-1.5 rounded-lg hover:bg-red-500/10 text-slate-500 hover:text-red-400"><HiOutlineTrash /></button>
                </div>
              </div>
            ))}
            {questions.length === 0 && !loading && (
              <div className="glass-card p-8 text-center text-slate-500 text-sm">No questions in the bank.</div>
            )}
          </motion.div>
        )}

        {tab === 'sessions' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card overflow-hidden">
             <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/5">
                    <th className="text-left p-4 text-xs font-semibold text-slate-500 uppercase">User</th>
                    <th className="text-left p-4 text-xs font-semibold text-slate-500 uppercase">Interview</th>
                    <th className="text-left p-4 text-xs font-semibold text-slate-500 uppercase">Score</th>
                    <th className="text-left p-4 text-xs font-semibold text-slate-500 uppercase">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.map((s) => (
                    <tr key={s.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                      <td className="p-4">
                        <p className="text-sm font-medium text-white">{s.user_name}</p>
                        <p className="text-xs text-slate-500">{s.user_email}</p>
                      </td>
                      <td className="p-4">
                        <p className="text-sm font-medium text-slate-300 capitalize">{s.type}</p>
                        <p className="text-xs text-slate-500 capitalize">{s.domain} • {s.difficulty}</p>
                      </td>
                      <td className="p-4">
                        <span className={`font-bold ${s.overall_score >= 80 ? 'text-green-400' : s.overall_score >= 60 ? 'text-yellow-400' : 'text-red-400'}`}>
                          {s.overall_score ? `${s.overall_score}%` : '-'}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className={`text-xs px-2 py-1 rounded-full ${s.status === 'completed' ? 'bg-green-500/10 text-green-400' : 'bg-amber-500/10 text-amber-400'}`}>
                          {s.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {sessions.length === 0 && !loading && (
                    <tr><td colSpan="4" className="p-4 text-center text-slate-500 text-sm">No recent sessions</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {tab === 'analytics' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-12 text-center">
            <p className="text-slate-400">Detailed advanced analytics visualization coming soon in v2.0</p>
          </motion.div>
        )}
      </main>
    </div>
  );
}
