import React, { useState } from 'react';
import { authenticateUser } from '../services/mockDb';
import { User, Key, ShieldCheck, ArrowRight, Briefcase, AlertCircle, Loader2 } from 'lucide-react';

interface LoginProps {
  onLogin: () => void;
}

export const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [activeTab, setActiveTab] = useState<'CLIENT' | 'STAFF'>('CLIENT');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const result = await authenticateUser(username, password);

      if (result.success) {
        onLogin();
      } else {
        setError(result.message || "Error de autenticación");
        setLoading(false);
      }
    } catch (e) {
      setError("Error de conexión con el servidor.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-finix-black relative overflow-hidden">
      {/* Background Ambience */}
      <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
         <div className="absolute top-[-50%] left-[-50%] w-[200%] h-[200%] bg-[radial-gradient(circle,rgba(207,181,59,0.3)_0%,transparent_60%)] animate-pulse"></div>
      </div>

      <div className="bg-[#121212] rounded-2xl border border-finix-darkGold/50 shadow-[0_0_60px_rgba(207,181,59,0.1)] w-full max-w-md z-10 overflow-hidden">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-finix-black to-[#1a1a1a] p-8 text-center border-b border-finix-darkGold/30">
           <div className="inline-block p-3 rounded-full border-2 border-finix-gold mb-4">
              <ShieldCheck className="text-finix-gold" size={40} />
           </div>
           <h1 className="text-4xl font-bold text-finix-gold tracking-[0.2em] mb-1">FINIX</h1>
           <p className="text-gray-500 text-xs tracking-widest uppercase">Portal Seguro de Inversiones</p>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-800">
          <button 
            onClick={() => { setActiveTab('CLIENT'); setError(null); setUsername(''); setPassword(''); }}
            className={`flex-1 py-4 text-sm font-bold tracking-wider flex items-center justify-center space-x-2 transition-colors ${activeTab === 'CLIENT' ? 'bg-[#1a1a1a] text-finix-gold border-b-2 border-finix-gold' : 'bg-transparent text-gray-500 hover:text-gray-300'}`}
          >
            <User size={16} />
            <span>CLIENTES</span>
          </button>
          <button 
             onClick={() => { setActiveTab('STAFF'); setError(null); setUsername(''); setPassword(''); }}
             className={`flex-1 py-4 text-sm font-bold tracking-wider flex items-center justify-center space-x-2 transition-colors ${activeTab === 'STAFF' ? 'bg-[#1a1a1a] text-finix-gold border-b-2 border-finix-gold' : 'bg-transparent text-gray-500 hover:text-gray-300'}`}
          >
            <Briefcase size={16} />
            <span>ADMINISTRACIÓN</span>
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-8 space-y-6 bg-[#1a1a1a]">
          
          {error && (
            <div className="bg-red-900/20 border border-red-800 text-red-400 p-3 rounded text-sm flex items-center animate-fade-in">
              <AlertCircle size={16} className="mr-2 flex-shrink-0" />
              {error}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="text-xs text-finix-gold uppercase font-bold mb-1 block pl-1">
                {activeTab === 'CLIENT' ? 'Usuario (Código + Nombre)' : 'Usuario Operativo'}
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <User className="text-gray-500 group-focus-within:text-finix-gold" size={18} />
                </div>
                <input 
                  type="text" 
                  required
                  autoFocus
                  placeholder={activeTab === 'CLIENT' ? 'Ej: C001Juan' : 'Ej: operador1'}
                  className="w-full bg-black border border-gray-700 text-white rounded p-3 pl-10 focus:border-finix-gold outline-none transition-colors"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={loading}
                />
              </div>
            </div>

            <div>
              <label className="text-xs text-finix-gold uppercase font-bold mb-1 block pl-1">
                {activeTab === 'CLIENT' ? 'Contraseña (C.I.)' : 'Contraseña de Acceso'}
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Key className="text-gray-500 group-focus-within:text-finix-gold" size={18} />
                </div>
                <input 
                  type="password" 
                  required
                  placeholder={activeTab === 'CLIENT' ? 'Tu número de carnet' : '••••••••'}
                  className="w-full bg-black border border-gray-700 text-white rounded p-3 pl-10 focus:border-finix-gold outline-none transition-colors"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                />
              </div>
            </div>
          </div>

          <button 
            type="submit"
            disabled={loading}
            className="w-full bg-finix-gold hover:bg-white text-finix-black font-bold py-4 rounded transition-all transform hover:scale-[1.02] flex items-center justify-center shadow-lg shadow-finix-gold/20 disabled:opacity-50 disabled:cursor-wait"
          >
            {loading ? (
              <><Loader2 size={18} className="mr-2 animate-spin"/> Conectando...</>
            ) : (
              <><span>INGRESAR AL SISTEMA</span><ArrowRight size={18} className="ml-2" /></>
            )}
          </button>
          
          <div className="text-center">
            <p className="text-[10px] text-gray-600">
               {activeTab === 'CLIENT' 
                 ? 'Si olvidaste tus credenciales, contacta a tu asesor FINIX.' 
                 : 'Acceso restringido y monitoreado. IP registrada.'}
            </p>
          </div>

        </form>
      </div>
      
      <p className="absolute bottom-4 text-gray-700 text-xs">FINIX Platform v1.0 (Cloud) &copy; 2025</p>
    </div>
  );
};