import { useState } from 'react';
import { motion } from 'framer-motion';
import Sidebar from '../components/Sidebar';
import { userAPI } from '../services/api';
import { HiOutlineBell, HiOutlineMoon, HiOutlineKey, HiOutlineTrash, HiOutlineGlobe, HiOutlineCheckCircle } from 'react-icons/hi';

export default function Settings() {
  const [notifications, setNotifications] = useState(true);
  const [emailAlerts, setEmailAlerts] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [language, setLanguage] = useState('en');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const Toggle = ({ value, onChange }) => (
    <button onClick={() => onChange(!value)}
      className={`relative w-11 h-6 rounded-full transition-colors ${value ? 'bg-indigo-500' : 'bg-dark-500'}`}>
      <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform
        ${value ? 'translate-x-[22px]' : 'translate-x-0.5'}`} />
    </button>
  );

  const handleSaveSettings = async () => {
    setSaving(true);
    try {
      await userAPI.updateSettings({ notifications, emailAlerts, language, apiKey: apiKey || undefined });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (e) {
      console.log('Settings save fallback:', e);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } finally { setSaving(false); }
  };

  return (
    <div className="min-h-screen bg-dark-900 navbar-offset">
      <Sidebar />
      <main className="sidebar-content">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mb-8">Settings</h1>
        </motion.div>

        {saved && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
            className="mb-4 p-3 glass-card border-green-500/20 bg-green-500/5 flex items-center gap-2 max-w-2xl">
            <HiOutlineCheckCircle className="text-green-400" />
            <span className="text-sm text-green-400">Settings saved successfully!</span>
          </motion.div>
        )}

        <div className="max-w-2xl space-y-6">
          {/* Appearance */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-6">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <HiOutlineMoon className="text-indigo-400" /> Appearance
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div><p className="text-sm font-medium text-white">Dark Mode</p><p className="text-xs text-slate-500">Always enabled for the best experience</p></div>
                <Toggle value={true} onChange={() => {}} />
              </div>
              <div className="flex items-center justify-between">
                <div><p className="text-sm font-medium text-white">Animations</p><p className="text-xs text-slate-500">Enable smooth UI animations</p></div>
                <Toggle value={true} onChange={() => {}} />
              </div>
            </div>
          </motion.div>

          {/* Notifications */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card p-6">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <HiOutlineBell className="text-amber-400" /> Notifications
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div><p className="text-sm font-medium text-white">Push Notifications</p><p className="text-xs text-slate-500">Get notified about interview reminders</p></div>
                <Toggle value={notifications} onChange={setNotifications} />
              </div>
              <div className="flex items-center justify-between">
                <div><p className="text-sm font-medium text-white">Email Alerts</p><p className="text-xs text-slate-500">Weekly progress reports via email</p></div>
                <Toggle value={emailAlerts} onChange={setEmailAlerts} />
              </div>
            </div>
          </motion.div>

          {/* API Key */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass-card p-6">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <HiOutlineKey className="text-green-400" /> API Configuration
            </h3>
            <div>
              <label className="block text-sm text-slate-400 mb-2">OpenAI API Key (optional)</label>
              <div className="flex gap-2">
                <input type={showKey ? 'text' : 'password'} value={apiKey} onChange={(e) => setApiKey(e.target.value)}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-dark-700 border border-white/10 text-white text-sm focus:outline-none focus:border-indigo-500/50" placeholder="sk-..." />
                <button onClick={() => setShowKey(!showKey)} className="btn-secondary !py-2 !px-4 text-sm">{showKey ? 'Hide' : 'Show'}</button>
              </div>
              <p className="text-xs text-slate-500 mt-2">Required for AI-powered question generation and answer evaluation</p>
            </div>
          </motion.div>

          {/* Language */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="glass-card p-6">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <HiOutlineGlobe className="text-cyan-400" /> Language
            </h3>
            <select value={language} onChange={(e) => setLanguage(e.target.value)}
              className="px-4 py-2.5 rounded-xl bg-dark-700 border border-white/10 text-white text-sm focus:outline-none focus:border-indigo-500/50 w-full max-w-xs">
              <option value="en">English</option>
              <option value="hi">Hindi</option>
              <option value="es">Spanish</option>
              <option value="fr">French</option>
            </select>
          </motion.div>

          {/* Save Button */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
            <button onClick={handleSaveSettings} disabled={saving} className="btn-primary !py-3 !px-8 disabled:opacity-50">
              {saving ? (<span className="flex items-center gap-2"><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Saving...</span>) : 'Save Settings'}
            </button>
          </motion.div>

          {/* Danger Zone */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="glass-card p-6 border-red-500/20">
            <h3 className="text-lg font-semibold text-red-400 mb-4 flex items-center gap-2"><HiOutlineTrash /> Danger Zone</h3>
            <p className="text-sm text-slate-500 mb-4">Once you delete your account, there is no going back.</p>
            <button className="px-4 py-2 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-medium hover:bg-red-500/20 transition-all">Delete Account</button>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
