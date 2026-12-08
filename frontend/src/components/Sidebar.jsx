import { NavLink, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import {
  HiOutlineHome,
  HiOutlinePlay,
  HiOutlineDocumentText,
  HiOutlineChartBar,
  HiOutlineClipboardList,
  HiOutlineCog,
  HiOutlineUser,
  HiOutlineShieldCheck,
  HiOutlineLogout,
  HiOutlineUpload,
} from 'react-icons/hi';

const menuItems = [
  { path: '/dashboard', icon: HiOutlineHome, label: 'Dashboard' },
  { path: '/interview/setup', icon: HiOutlinePlay, label: 'New Interview' },
  { path: '/resume', icon: HiOutlineUpload, label: 'Resume' },
  { path: '/reports', icon: HiOutlineClipboardList, label: 'Reports' },
  { path: '/analytics', icon: HiOutlineChartBar, label: 'Analytics' },
];

const bottomItems = [
  { path: '/profile', icon: HiOutlineUser, label: 'Profile' },
  { path: '/settings', icon: HiOutlineCog, label: 'Settings' },
];

export default function Sidebar() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <motion.aside
      initial={{ x: -280 }}
      animate={{ x: 0 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className="fixed left-0 top-16 bottom-0 w-64 glass border-r border-white/5 z-40
                 hidden lg:flex flex-col py-6"
      id="main-sidebar"
    >
      {/* User Info */}
      <div className="px-5 mb-6">
        <div className="glass-card p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full gradient-bg flex items-center justify-center flex-shrink-0">
            <span className="text-white font-bold text-sm">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">{user?.name || 'User'}</p>
            <p className="text-xs text-slate-500 truncate">{user?.email || 'user@email.com'}</p>
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 px-3 space-y-1">
        <p className="px-3 mb-2 text-xs font-semibold text-slate-600 uppercase tracking-wider">
          Main Menu
        </p>
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200
              ${isActive
                ? 'bg-gradient-to-r from-indigo-500/20 to-purple-500/10 text-white border border-indigo-500/20'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`
            }
          >
            <item.icon className="text-lg flex-shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        ))}

        {isAdmin && (
          <>
            <div className="my-4 border-t border-white/5" />
            <p className="px-3 mb-2 text-xs font-semibold text-slate-600 uppercase tracking-wider">
              Admin
            </p>
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200
                ${isActive
                  ? 'bg-gradient-to-r from-purple-500/20 to-pink-500/10 text-white border border-purple-500/20'
                  : 'text-purple-400 hover:text-purple-300 hover:bg-purple-500/5'
                }`
              }
            >
              <HiOutlineShieldCheck className="text-lg" />
              <span>Admin Panel</span>
            </NavLink>
          </>
        )}
      </nav>

      {/* Bottom Section */}
      <div className="px-3 space-y-1 border-t border-white/5 pt-4">
        {bottomItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200
              ${isActive
                ? 'bg-white/10 text-white'
                : 'text-slate-500 hover:text-slate-300 hover:bg-white/5'
              }`
            }
          >
            <item.icon className="text-lg" />
            <span>{item.label}</span>
          </NavLink>
        ))}
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium
                     text-slate-500 hover:text-red-400 hover:bg-red-500/5 transition-all duration-200 w-full"
        >
          <HiOutlineLogout className="text-lg" />
          <span>Logout</span>
        </button>
      </div>
    </motion.aside>
  );
}
