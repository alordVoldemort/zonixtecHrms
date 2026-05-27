import { Bell, MessageSquare } from 'lucide-react';
import { useNotificationStore, useChatNotificationStore, useAnnouncementNotificationStore } from '../../store';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store';

// Chat path mapping per role
const CHAT_PATHS: Record<string, string> = {
  employee: '/employee/chat',
  team_lead: '/team-lead/chat',
  manager: '/manager/chat',
  hr_admin: '/hr-admin/chat',
  super_admin: '/super-admin/chat',
  vp: '/vp/chat',
};

const ANNOUNCEMENT_PATHS: Record<string, string> = {
  employee: '/employee/announcements',
  team_lead: '/team-lead/announcements',
  manager: '/manager/announcements',
  hr_admin: '/hr/announcements',
  super_admin: '/admin/announcements',
  vp: '/vp/announcements',
};

interface HeaderProps {
  title: string;
  sidebarOpen?: boolean;
  setSidebarOpen?: (open: boolean) => void;
}

const Header = ({ title, sidebarOpen, setSidebarOpen }: HeaderProps) => {
  const { unreadCount } = useNotificationStore();
  const { unreadMessageCount } = useChatNotificationStore();
  const { unreadAnnouncementCount, clearUnread: clearAnnouncementUnread } = useAnnouncementNotificationStore();
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const handleChatClick = () => {
    if (user?.role) {
      const path = CHAT_PATHS[user.role];
      if (path) navigate(path);
    }
  };

  const handleBellClick = () => {
    clearAnnouncementUnread();
    if (user?.role) {
      const path = ANNOUNCEMENT_PATHS[user.role];
      if (path) navigate(path);
    }
  };

  // Total bell badge = unread announcements + other notifications
  const totalBellCount = unreadAnnouncementCount + unreadCount;

  return (
    <header className="bg-white border-b border-gray-200 px-3 sm:px-6 py-2 sm:py-4 sticky top-0 z-30 shadow-sm">
      <div className="flex items-center justify-between min-h-[48px]">
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Mobile sidebar toggle */}
          {typeof setSidebarOpen === 'function' && (
            <button
              className="lg:hidden p-2 rounded-lg text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              aria-label="Open sidebar"
            >
              {sidebarOpen ? (
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
          )}
          <h1 className="text-lg sm:text-2xl font-semibold text-gray-900 leading-tight">{title}</h1>
        </div>

        <div className="flex items-center gap-2 sm:gap-4">

          {/* Message Notification */}
          <button
            onClick={handleChatClick}
            className="relative p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
            title="Messages"
          >
            <MessageSquare className="h-5 w-5" />
            {unreadMessageCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-blue-600 text-white text-xs rounded-full flex items-center justify-center animate-bounce">
                {unreadMessageCount > 9 ? '9+' : unreadMessageCount}
              </span>
            )}
          </button>

          {/* Notifications / Announcements bell */}
          <button
            onClick={handleBellClick}
            className="relative p-2 text-gray-400 hover:text-yellow-500 hover:bg-yellow-50 rounded-lg transition-colors"
            title="Announcements"
          >
            <Bell className={`h-5 w-5 ${totalBellCount > 0 ? 'text-yellow-500' : ''}`} />
            {totalBellCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[16px] h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center px-0.5 animate-bounce">
                {totalBellCount > 9 ? '9+' : totalBellCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
