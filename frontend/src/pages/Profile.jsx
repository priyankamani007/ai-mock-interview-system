import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Sidebar from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';
import { userAPI, interviewAPI } from '../services/api';
import { HiOutlineUser, HiOutlineMail, HiOutlineCode, HiOutlineAcademicCap, HiOutlineCheckCircle } from 'react-icons/hi';

export default function Profile() {
  const { user } = useAuth();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name || 'Demo User');
  const [bio, setBio] = useState('Aspiring software engineer passionate about AI and web development.');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [stats, setStats] = useState({ interviews: 0, avgScore: 0, streak: 0 });
  const [skills, setSkills] = useState(['React.js', 'Python', 'Node.js', 'TensorFlow', 'SQL', 'Docker']);

  useEffect(() => {
    async function loadStats() {
      try {
        const res = await userAPI.getDashboard();
        if (res.data) {
          setStats({
            interviews: res.data.total_interviews || 0,
            avgScore: res.data.average_score ? `${res.data.average_score}%` : '0%',
            streak: res.data.streak || 0,
          });
        }
      } catch (e) {
        // Fallback to demo data
        setStats({ interviews: 12, avgScore: '82%', streak: 5 });
      }
    }
    loadStats();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await userAPI.updateProfile({ name, bio });
      setSaved(true);
      setEditing(false);
      setTimeout(() => setSaved(false), 3000);
    } catch (e) {
      console.log('Profile save fallback:', e);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-dark-900 navbar-offset">
      <Sidebar />
      <main className="sidebar-content">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mb-8">Profile</h1>
        </motion.div>

        {saved && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
            className="mb-4 p-3 glass-card border-green-500/20 bg-green-500/5 flex items-center gap-2 max-w-3xl">
            <HiOutlineCheckCircle className="text-green-400" />
            <span className="text-sm text-green-400">Profile updated successfully!</span>
          </motion.div>
        )}

        <div className="max-w-3xl space-y-6">
          {/* Profile Card */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="glass-card p-8">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
              <div className="w-24 h-24 rounded-2xl gradient-bg flex items-center justify-center flex-shrink-0 avatar-ring">
                <span className="text-white font-bold text-3xl">
                  {name.charAt(0).toUpperCase()}
                </span>
              </div>
              <div className="flex-1 text-center sm:text-left">
                {editing ? (
                  <input type="text" value={name} onChange={(e) => setName(e.target.value)}
                    className="text-xl font-bold text-white bg-dark-700 border border-white/10 rounded-lg px-3 py-1 mb-2
                             focus:outline-none focus:border-indigo-500/50 w-full sm:w-auto" />
                ) : (
                  <h2 className="text-xl font-bold text-white mb-1">{name}</h2>
                )}
                <p className="text-sm text-slate-400 flex items-center justify-center sm:justify-start gap-1">
                  <HiOutlineMail className="text-slate-500" /> {user?.email || 'demo@interviewai.com'}
                </p>
                {editing ? (
                  <textarea value={bio} onChange={(e) => setBio(e.target.value)}
                    className="mt-3 w-full text-sm text-slate-400 bg-dark-700 border border-white/10 rounded-lg px-3 py-2
                             focus:outline-none focus:border-indigo-500/50 resize-none" rows={2} />
                ) : (
                  <p className="text-sm text-slate-500 mt-3">{bio}</p>
                )}
                <div className="mt-4 flex gap-2">
                  {editing ? (
                    <>
                      <button onClick={handleSave} disabled={saving}
                        className="btn-primary text-sm !py-2 !px-5 disabled:opacity-50">
                        {saving ? (
                          <span className="flex items-center gap-2">
                            <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            Saving...
                          </span>
                        ) : 'Save Changes'}
                      </button>
                      <button onClick={() => setEditing(false)} className="btn-secondary text-sm !py-2 !px-5">Cancel</button>
                    </>
                  ) : (
                    <button onClick={() => setEditing(true)} className="btn-secondary text-sm !py-2 !px-5">Edit Profile</button>
                  )}
                </div>
              </div>
            </div>
          </motion.div>

          {/* Skills */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }} className="glass-card p-6">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <HiOutlineCode className="text-indigo-400" /> Skills
            </h3>
            <div className="flex flex-wrap gap-2">
              {skills.map((skill, i) => (
                <span key={i} className="px-3 py-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-sm">
                  {skill}
                </span>
              ))}
            </div>
          </motion.div>

          {/* Stats */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }} className="glass-card p-6">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <HiOutlineAcademicCap className="text-cyan-400" /> Interview Stats
            </h3>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center p-4 rounded-xl bg-dark-700/50">
                <p className="text-2xl font-bold gradient-text">{typeof stats.interviews === 'number' ? stats.interviews : 0}</p>
                <p className="text-xs text-slate-500 mt-1">Interviews</p>
              </div>
              <div className="text-center p-4 rounded-xl bg-dark-700/50">
                <p className="text-2xl font-bold gradient-text">{stats.avgScore}</p>
                <p className="text-xs text-slate-500 mt-1">Avg Score</p>
              </div>
              <div className="text-center p-4 rounded-xl bg-dark-700/50">
                <p className="text-2xl font-bold gradient-text">{stats.streak}</p>
                <p className="text-xs text-slate-500 mt-1">Day Streak</p>
              </div>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
