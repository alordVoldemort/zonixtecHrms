import { Card } from '../../../../components/ui';
import { Bell, Calendar, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import type { Notification } from '../../../../types';

interface NotificationsPanelProps {
  notifications: Notification[];
  onMarkAsRead?: (id: number) => void;
  onViewAll?: () => void;
}

const NotificationsPanel = ({ notifications, onMarkAsRead, onViewAll }: NotificationsPanelProps) => {
  const getIcon = (type: string) => {
    switch (type) {
      case 'leave':
        return <Calendar className="h-4 w-4 text-blue-500" />;
      case 'task':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'attendance':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'alert':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Bell className="h-4 w-4 text-gray-500" />;
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  return (
    <Card
      title="Notifications"
      action={
        onViewAll && (
          <button onClick={onViewAll} className="text-sm text-blue-600 hover:underline">
            View All
          </button>
        )
      }
    >
      <div className="space-y-3">
        {notifications.length === 0 ? (
          <p className="text-gray-500 text-center py-4">No new notifications</p>
        ) : (
          notifications.slice(0, 5).map((notification) => (
            <div
              key={notification.id}
              onClick={() => onMarkAsRead?.(notification.id)}
              className={`flex items-start gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                notification.isRead ? 'bg-gray-50' : 'bg-blue-50'
              } hover:bg-gray-100`}
            >
              <div className="mt-0.5">{getIcon(notification.type)}</div>
              <div className="flex-1 min-w-0">
                <p className={`text-sm ${notification.isRead ? 'text-gray-700' : 'text-gray-900 font-medium'}`}>
                  {notification.title}
                </p>
                <p className="text-xs text-gray-500 mt-1 truncate">{notification.message}</p>
              </div>
              <span className="text-xs text-gray-400 whitespace-nowrap">
                {formatTime(notification.createdAt)}
              </span>
            </div>
          ))
        )}
      </div>
    </Card>
  );
};

export default NotificationsPanel;
