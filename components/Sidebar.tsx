import React from 'react';
import { UserRole } from '../types';
import { 
  LayoutDashboard, 
  Users, 
  Calendar, 
  Settings, 
  LogOut, 
  PieChart,
  TableProperties,
  MessageCircle
} from 'lucide-react';

interface SidebarProps {
  role: UserRole;
  currentView: string;
  setView: (view: string) => void;
  onLogout: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ role, currentView, setView, onLogout }) => {
  const isClient = role === UserRole.CLIENT;

  return (
    <div className={`h-screen w-64 flex flex-col ${isClient ? 'bg-finix-white border-r border-gray-200' : 'bg-finix-black text-finix-gold'} fixed left-0 top-0 z-50 shadow-xl`}>
      <div className="p-6 border-b border-finix-darkGold/30">
        <h1 className={`text-2xl font-bold tracking-widest ${isClient ? 'text-finix-black' : 'text-finix-gold'}`}>FINIX</h1>
        <p className={`text-xs mt-1 opacity-70 ${isClient ? 'text-gray-500' : 'text-finix-white'}`}>
          {isClient ? 'CLIENTE' : 'PLATAFORMA INTEGRAL'}
        </p>
      </div>

      <nav className="flex-1 p-4 space-y-2">
        {isClient ? (
          <button 
            onClick={() => setView('dashboard')}
            className="w-full flex items-center space-x-3 p-3 rounded-lg bg-finix-gold text-white font-medium"
          >
            <LayoutDashboard size={20} />
            <span>Mi Capital</span>
          </button>
        ) : (
          <>
            <button 
              onClick={() => setView('dashboard')}
              className={`w-full flex items-center space-x-3 p-3 rounded-lg transition-colors ${currentView === 'dashboard' ? 'bg-finix-gold text-finix-black font-bold' : 'hover:bg-finix-darkGold/20'}`}
            >
              <LayoutDashboard size={20} />
              <span>Dashboard Staff</span>
            </button>
            <button 
              onClick={() => setView('control')}
              className={`w-full flex items-center space-x-3 p-3 rounded-lg transition-colors ${currentView === 'control' ? 'bg-finix-gold text-finix-black font-bold' : 'hover:bg-finix-darkGold/20'}`}
            >
              <Calendar size={20} />
              <span>Control Diario</span>
            </button>
            <button 
              onClick={() => setView('clients')}
              className={`w-full flex items-center space-x-3 p-3 rounded-lg transition-colors ${currentView === 'clients' ? 'bg-finix-gold text-finix-black font-bold' : 'hover:bg-finix-darkGold/20'}`}
            >
              <Users size={20} />
              <span>Clientes</span>
            </button>
            {(role === UserRole.MANAGER) && (
              <>
                <button 
                  onClick={() => setView('payments')}
                  className={`w-full flex items-center space-x-3 p-3 rounded-lg transition-colors ${currentView === 'payments' ? 'bg-finix-gold text-finix-black font-bold' : 'hover:bg-finix-darkGold/20'}`}
                >
                  <TableProperties size={20} />
                  <span>Planilla Pagos</span>
                </button>
                <button 
                  onClick={() => setView('messages')}
                  className={`w-full flex items-center space-x-3 p-3 rounded-lg transition-colors ${currentView === 'messages' ? 'bg-finix-gold text-finix-black font-bold' : 'hover:bg-finix-darkGold/20'}`}
                >
                  <MessageCircle size={20} />
                  <span>Centro Mensajes</span>
                </button>
                <button 
                  onClick={() => setView('finance')}
                  className={`w-full flex items-center space-x-3 p-3 rounded-lg transition-colors ${currentView === 'finance' ? 'bg-finix-gold text-finix-black font-bold' : 'hover:bg-finix-darkGold/20'}`}
                >
                  <PieChart size={20} />
                  <span>Distribución (Cierre)</span>
                </button>
              </>
            )}
            
            {/* Configuración accesible para Staff y Gerentes */}
            <button 
              onClick={() => setView('config')}
              className={`w-full flex items-center space-x-3 p-3 rounded-lg transition-colors ${currentView === 'config' ? 'bg-finix-gold text-finix-black font-bold' : 'hover:bg-finix-darkGold/20'}`}
            >
              <Settings size={20} />
              <span>Configuración</span>
            </button>
          </>
        )}
      </nav>

      <div className="p-4 border-t border-finix-darkGold/30">
        <div className={`text-xs mb-4 ${isClient ? 'text-gray-400' : 'text-gray-500'}`}>
          Loggeado como: <br/>
          <span className="font-bold uppercase">{role}</span>
        </div>
        <button 
          onClick={onLogout}
          className={`w-full flex items-center justify-center space-x-2 p-2 rounded border ${isClient ? 'border-gray-300 text-gray-600 hover:bg-gray-100' : 'border-finix-darkGold text-finix-gold hover:bg-finix-darkGold/20'}`}
        >
          <LogOut size={16} />
          <span>Cerrar Sesión</span>
        </button>
      </div>
    </div>
  );
};