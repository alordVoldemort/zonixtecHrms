import { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuthStore, useChatNotificationStore } from '../../store';
import { NAVIGATION_CONFIG, ROLE_LABELS } from '../../config/constants';
import { getUserPhoto } from '../../services/profileService';
import { authService } from '../../services/authService';
import ProfileAvatar from '../shared/ProfileAvatar';
import {
  LayoutDashboard, Clock, Calendar, CalendarDays, CheckSquare, Receipt,
  FileText, User, HelpCircle, Users, ClipboardList, CheckCircle,
  BarChart, Shield, Settings, Lock, FileSearch, AlertCircle,
  ChevronRight, Crown, Power, MessageSquare, FolderKanban, TrendingUp, X, LogOut,
  ClipboardEdit, ClipboardCheck, Bot, Gift, Megaphone, UserPlus,
  Contact, CalendarCheck, Smartphone, Mail, GraduationCap
} from 'lucide-react';
import type { UserRole } from '../../types';

// ✅ GLOBAL: Store scroll position outside component to persist across remounts
let globalSidebarScrollPos = 0;

// Custom Rupee Icon Component
const RupeeIcon = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M6 3h12" />
    <path d="M6 8h12" />
    <path d="M6 3v15a3 3 0 0 0 3 3h6" />
    <path d="M6 8h10" />
  </svg>
);

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  LayoutDashboard, Clock, Calendar, CalendarDays, CheckSquare, Receipt,
  FileText, User, HelpCircle, Users, ClipboardList, CheckCircle,
  BarChart, Shield, Settings, Lock, FileSearch, AlertCircle, RupeeIcon, MessageSquare,
  FolderKanban, TrendingUp, ClipboardEdit, ClipboardCheck, Bot, Gift, Megaphone, UserPlus,
  Contact, CalendarCheck, Smartphone, Mail, GraduationCap
};

interface SidebarProps {
  role: UserRole;
}

interface SidebarMobileProps extends SidebarProps {
  isOpen?: boolean;
  setIsOpen?: (open: boolean) => void;
}

const Sidebar = ({ role, isOpen: controlledOpen, setIsOpen: controlledSetOpen }: SidebarMobileProps) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = typeof controlledOpen === 'boolean' ? controlledOpen : internalOpen;
  const setIsOpen = typeof controlledSetOpen === 'function' ? controlledSetOpen : setInternalOpen;
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const location = useLocation();
  const { user, logout } = useAuthStore();
  const { unreadMessageCount } = useChatNotificationStore();

  const navigation = NAVIGATION_CONFIG[role] || [];

  //  FIX: Use ref for DOM element, global variable for scroll position
  const sidebarScrollRef = useRef<HTMLDivElement | null>(null);

  // Restore scroll position immediately when component mounts (before paint)
  useLayoutEffect(() => {
    if (sidebarScrollRef.current && globalSidebarScrollPos > 0) {
      sidebarScrollRef.current.scrollTop = globalSidebarScrollPos;
    }
  }, []);

  // Also restore on pathname change (for safety)
  useEffect(() => {
    if (sidebarScrollRef.current && globalSidebarScrollPos > 0) {
      sidebarScrollRef.current.scrollTop = globalSidebarScrollPos;
    }
  }, [location.pathname]);

  // Save scroll position on unmount
  useEffect(() => {
    return () => {
      if (sidebarScrollRef.current) {
        globalSidebarScrollPos = sidebarScrollRef.current.scrollTop;
      }
    };
  }, []);

  const handleLogoutClick = () => {
    setShowLogoutModal(true);
  };

  const confirmLogout = async () => {
    setShowLogoutModal(false);
    try {
      await authService.logout();
    } catch {
      // proceed with client-side logout even if the API call fails
    }
    logout();
    window.location.href = '/login';
  };

  const getRoleDisplay = () => {
    if (role === 'super_admin') {
      return { label: 'Super Admin', color: 'text-amber-400', icon: <Crown className="w-3 h-3 text-amber-400" /> };
    }
    if (role === 'vp') {
      return { label: 'Vice President', color: 'text-purple-400', icon: <Crown className="w-3 h-3 text-purple-400" /> };
    }
    if (role === 'hr_admin') {
      return { label: 'HR Admin', color: 'text-emerald-400', icon: <Shield className="w-3 h-3 text-emerald-400" /> };
    }
    if (role === 'manager') {
      return { label: 'Manager', color: 'text-emerald-400', icon: <Shield className="w-3 h-3 text-emerald-400" /> };
    }
    if (role === 'team_lead') {
      return { label: 'Team Lead', color: 'text-emerald-400', icon: <Shield className="w-3 h-3 text-emerald-400" /> };
    }
    if (role === 'employee') {
      return { label: 'Employee', color: 'text-blue-400', icon: <User className="w-3 h-3 text-blue-400" /> };
    }
    if (role === 'intern') {
      return { label: 'Intern', color: 'text-purple-400', icon: <User className="w-3 h-3 text-purple-400" /> };
    }
    return { label: ROLE_LABELS[role], color: 'text-gray-400', icon: null };
  };

  const roleDisplay = getRoleDisplay();

  return (
    <>
      {isOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/70 backdrop-blur-md z-40"
          onClick={() => setIsOpen(false)}
        />
      )}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-[280px] bg-[#0f1419] transform transition-all duration-300 lg:transform-none ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } h-screen`}
      >
        <div className="flex flex-col h-full overflow-y-hidden">
          {/* Logo & Brand */}
          <div className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-white shadow-lg flex items-center justify-center">
                <img src="/logo2.png" alt="Zonixtec" className="w-10 h-10 object-contain" />
              </div>
              <div>
                <h1 className="text-white font-bold text-lg tracking-tight">Zonixtec</h1>
                <div className="flex items-center gap-1.5 mt-0.5">
                  {roleDisplay.icon}
                  <span className={`text-xs font-medium ${roleDisplay.color}`}>{roleDisplay.label}</span>
                </div>
              </div>
            </div>
          </div>

          {/* User Card */}
          <div className="mx-4 mb-4">
            <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-indigo-600/20 to-purple-600/20 p-3 border border-white/5">
              <div className="relative flex items-center gap-3">
                <ProfileAvatar
                  photo={getUserPhoto(user)}
                  name={user?.name}
                  size="xs"
                  gradient="from-indigo-500 to-purple-600"
                />
                <div className="flex-1 min-w-0 overflow-hidden">
                  <p className="text-sm text-white font-medium truncate">{user?.first_name || 'User' }</p>
                  <p className="text-xs text-gray-400 truncate">{user?.employeeId || (user as any)?.employee_id || user?.email || 'user@zonixtec.com'}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <div
            ref={sidebarScrollRef}
            className="flex-1 overflow-y-auto px-4 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-[#0f1419] [&::-webkit-scrollbar-thumb]:bg-gray-700 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-gray-600"
          >
            <p className="text-[11px] font-semibold text-gray-500 uppercase tracking-widest mb-3 px-3">Navigation</p>
            <nav className="space-y-1.5">
              {navigation.map((item) => {
                const Icon = iconMap[item.icon];
                const isActive = location.pathname === item.path;

                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    preventScrollReset
                    onClick={() => {
                      // Save scroll position before navigation
                      if (sidebarScrollRef.current) {
                        globalSidebarScrollPos = sidebarScrollRef.current.scrollTop;
                      }
                      setIsOpen(false);
                    }}
                    className={`group relative flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                      isActive
                        ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-500/25'
                        : 'text-gray-400 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    {isActive && (
                      <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-white rounded-r-full"></div>
                    )}
                    {Icon && <Icon className={`h-5 w-5 flex-shrink-0 ${isActive ? 'text-white' : 'group-hover:text-indigo-400'}`} />}
                    <span className="flex-1 font-medium text-sm">{item.name}</span>
                    {/* Show unread badge on Messages nav item */}
                    {item.icon === 'MessageSquare' && unreadMessageCount > 0 && (
                      <span className="min-w-[18px] h-[18px] bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1 animate-pulse">
                        {unreadMessageCount > 99 ? '99+' : unreadMessageCount}
                      </span>
                    )}
                    {isActive && <ChevronRight className="h-4 w-4 opacity-70" />}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Bottom Section */}
          <div className="p-4 mt-auto">
            <button
              onClick={handleLogoutClick}
              className="w-full flex items-center justify-center gap-3 px-4 py-3.5 rounded-xl bg-white/5 text-gray-400 hover:bg-red-500/20 hover:text-red-400 transition-all duration-200 border border-white/5 hover:border-red-500/30 group"
            >
              <Power className="h-5 w-5 group-hover:animate-pulse" />
              <span className="font-medium">Sign Out</span>
            </button>
          </div>

          <div className="px-4 py-3 border-t border-white/5">
            <p className="text-[10px] text-gray-600 text-center">© 2026 Zonixtec IT Servies Pvt.Ltd.</p>
          </div>
        </div>
      </aside>

      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-auto transform animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="relative bg-gradient-to-br from-red-500 to-red-600 px-6 py-5 rounded-t-2xl">
              <button
                onClick={() => setShowLogoutModal(false)}
                className="absolute top-4 right-4 p-1 rounded-full hover:bg-white/20 transition-colors"
                aria-label="Close"
              >
                <X className="w-5 h-5 text-white" />
              </button>
              <div className="flex items-center gap-3">
                <div className="bg-white/20 backdrop-blur-sm p-3 rounded-xl">
                  <LogOut className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">Confirm Logout</h3>
                  <p className="text-red-100 text-sm mt-0.5">Sign out of your account</p>
                </div>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6">
              <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-lg mb-6">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm text-red-800 leading-relaxed font-medium">
                      Are you sure you want to logout from your account? You will need to login again to access the system.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-gray-50 rounded-xl p-4 mb-4">
                <div className="flex items-center gap-3 mb-3">
                  <ProfileAvatar
                    photo={getUserPhoto(user)}
                    name={user?.name}
                    size="xs"
                    gradient="from-indigo-500 to-purple-600"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{user?.name || 'User'}</p>
                    <p className="text-xs text-gray-600 truncate">{user?.employeeId || (user as any)?.employee_id || user?.email || 'user@zonixtec.com'}</p>
                  </div>
                </div>
                <div className="pt-3 border-t border-gray-200">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-600">Role</span>
                    <span className="font-semibold text-gray-900 capitalize">{ROLE_LABELS[role] || role.replace('_', ' ')}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-blue-600" />
                  Before you go:
                </h4>
                <ul className="space-y-2 text-sm text-gray-700">
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold mt-0.5">•</span>
                    <span>Make sure you've saved all your work</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold mt-0.5">•</span>
                    <span>Complete any pending tasks or submissions</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold mt-0.5">•</span>
                    <span>You can login again anytime</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 pb-6 flex gap-3">
              <button
                onClick={() => setShowLogoutModal(false)}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold py-3 px-4 rounded-xl transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98]"
              >
                Cancel
              </button>
              <button
                onClick={confirmLogout}
                className="flex-1 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-semibold py-3 px-4 rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-[1.02] active:scale-[0.98]"
              >
                Yes, Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Sidebar;
