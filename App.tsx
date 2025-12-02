import React, { useState, useEffect } from 'react';
import { Login } from './pages/Login';
import { Layout } from './components/Layout';
import { ClientDashboard } from './pages/ClientDashboard';
import { StaffDashboard } from './pages/StaffDashboard';
import { DailyControl } from './pages/DailyControl';
import { ClientManager } from './pages/ClientManager';
import { PaymentManager } from './pages/PaymentManager';
import { MessageCenter } from './pages/MessageCenter'; // New Import
import { FinanceManager } from './pages/FinanceManager'; // New Import
import { ConfigManager } from './pages/ConfigManager'; // New Import
import { getCurrentUser, logout } from './services/mockDb';
import { UserRole } from './types';

function App() {
  const [user, setUser] = useState<{ role: UserRole } | null>(null);
  const [currentView, setCurrentView] = useState('dashboard');
  const [isInitialized, setIsInitialized] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  useEffect(() => {
    // Check for existing session on load
    const u = getCurrentUser();
    if (u) setUser(u);
    setIsInitialized(true);
  }, []);

  const handleLogin = () => {
    const u = getCurrentUser();
    setUser(u);
    setCurrentView('dashboard');
    triggerRefresh();
  };

  const handleLogout = () => {
    logout();
    setUser(null);
    setCurrentView('dashboard');
  };

  const triggerRefresh = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  // Prevent flash of content while checking session
  if (!isInitialized) return null;

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  const renderContent = () => {
    if (user.role === UserRole.CLIENT) {
      return <ClientDashboard key={`client-dashboard-${refreshTrigger}`} />;
    }

    // The 'key' prop here is CRITICAL. It forces React to destroy and recreate 
    // the component when the view changes OR when refreshTrigger increments.
    // This ensures useEffect hooks run again and fetch the freshest data from localStorage.
    switch (currentView) {
      case 'dashboard':
        return <StaffDashboard key={`staff-dashboard-${refreshTrigger}`} />;
      case 'control':
        return <DailyControl key={`daily-control-${refreshTrigger}`} role={user.role} />;
      case 'clients':
        return <ClientManager key={`client-manager-${refreshTrigger}`} />;
      case 'payments':
        return <PaymentManager key={`payment-manager-${refreshTrigger}`} onDataChange={triggerRefresh} />;
      case 'messages':
        return <MessageCenter key={`message-center-${refreshTrigger}`} />;
      case 'finance':
        return <FinanceManager key={`finance-manager-${refreshTrigger}`} />;
      case 'config':
        return <ConfigManager key={`config-manager-${refreshTrigger}`} />;
      default:
        return <StaffDashboard key={`default-${refreshTrigger}`} />;
    }
  };

  return (
    <Layout 
      role={user.role} 
      currentView={currentView} 
      setView={setCurrentView} 
      onLogout={handleLogout}
      refreshTrigger={refreshTrigger}
    >
      {renderContent()}
    </Layout>
  );
}

export default App;