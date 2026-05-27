import { type ReactNode } from 'react';
import Sidebar from './Sidebar';
import Header from './Header';
import { useState } from 'react';
import Footer from './Footer';
import GlobalChatPoller from './GlobalChatPoller';
import GlobalAnnouncementPoller from './GlobalAnnouncementPoller';
import type { UserRole } from '../../types';

interface DashboardLayoutProps {
  children: ReactNode;
  role: UserRole;
  title: string;
  noPadding?: boolean;
}

const DashboardLayout = ({ children, role, title, noPadding = false }: DashboardLayoutProps) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  return (
    <div className="flex h-screen bg-gray-50 flex-col lg:flex-row">
      {/* Global background pollers */}
      <GlobalChatPoller />
      <GlobalAnnouncementPoller />

      {/* Sidebar - hidden on mobile, fixed on desktop */}
      <div className="hidden lg:block fixed inset-y-0 left-0 z-40 w-[280px]">
        <Sidebar role={role} />
      </div>

      {/* Mobile sidebar - shown on mobile */}
      <div className="lg:hidden">
        <Sidebar role={role} isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
      </div>

      {/* Main content area */}
      <div className="flex-1 flex flex-col overflow-hidden lg:ml-[280px]">
        <Header title={title} sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
        <main className="flex-1 overflow-hidden">
          <div className={`h-full overflow-y-auto ${noPadding ? '' : 'p-4 lg:p-6'}`}>
            {children}
          </div>
        </main>
        <Footer />
      </div>
    </div>
  );
};

export default DashboardLayout;
