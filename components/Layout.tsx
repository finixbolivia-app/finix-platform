import React from 'react';
import { UserRole } from '../types';
import { Sidebar } from './Sidebar';

interface LayoutProps {
  role: UserRole;
  children: React.ReactNode;
  currentView: string;
  setView: (view: string) => void;
  onLogout: () => void;
  refreshTrigger?: number;
}

export const Layout: React.FC<LayoutProps> = ({ role, children, currentView, setView, onLogout, refreshTrigger }) => {
  return (
    <div className="flex bg-finix-black min-h-screen font-sans">
      <Sidebar role={role} currentView={currentView} setView={setView} onLogout={onLogout} />
      <main className="flex-1 ml-64 min-h-screen">
        {children}
      </main>
    </div>
  );
};