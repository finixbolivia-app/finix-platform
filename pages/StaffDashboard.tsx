import React, { useEffect, useState } from 'react';
import { getClients, getRecords } from '../services/mockDb';
import { Client, DailyRecord, EXCHANGE_RATE } from '../types';
import { Users, DollarSign, Activity, AlertCircle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { analyzePerformance } from '../services/geminiService';

export const StaffDashboard: React.FC = () => {
  const [clients, setClients] = useState<Client[]>([]);
  const [monthRecords, setMonthRecords] = useState<DailyRecord[]>([]);
  const [aiSummary, setAiSummary] = useState<string>('');
  const [loadingAi, setLoadingAi] = useState(false);

  useEffect(() => {
    setClients(getClients());
    const today = new Date();
    const monthKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    setMonthRecords(getRecords(monthKey));
  }, []);

  const totalCapitalBs = clients.reduce((sum, c) => sum + c.capitalBs, 0);
  const totalCapitalUsd = totalCapitalBs / EXCHANGE_RATE;
  
  const totalProfitUsd = monthRecords.reduce((sum, r) => sum + r.actualUsd, 0);
  const targetProfitUsd = monthRecords.reduce((sum, r) => sum + r.targetUsd, 0);
  const compliance = targetProfitUsd > 0 ? (totalProfitUsd / targetProfitUsd) * 100 : 0;

  const handleAiAnalysis = async () => {
    setLoadingAi(true);
    const summary = await analyzePerformance(monthRecords, 'Mes Actual');
    setAiSummary(summary || 'No se pudo generar análisis.');
    setLoadingAi(false);
  };

  const chartData = monthRecords.slice(-7).map(r => ({
    day: r.date.split('-')[2],
    Utilidad: r.actualUsd,
    Meta: r.targetUsd
  }));

  return (
    <div className="p-8 bg-finix-black min-h-screen text-finix-white">
      <h1 className="text-3xl font-bold text-finix-gold mb-8">Dashboard General</h1>

      {/* Top Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-[#1a1a1a] p-5 rounded-lg border border-finix-darkGold/50">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-gray-400 text-sm">Capital Total (USD)</p>
              <p className="text-2xl font-bold text-white">${totalCapitalUsd.toLocaleString()}</p>
            </div>
            <DollarSign className="text-finix-gold" />
          </div>
          <p className="text-xs text-gray-500 mt-2">{totalCapitalBs.toLocaleString()} Bs</p>
        </div>

        <div className="bg-[#1a1a1a] p-5 rounded-lg border border-finix-darkGold/50">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-gray-400 text-sm">Clientes Activos</p>
              <p className="text-2xl font-bold text-white">{clients.length}</p>
            </div>
            <Users className="text-finix-gold" />
          </div>
        </div>

        <div className="bg-[#1a1a1a] p-5 rounded-lg border border-finix-darkGold/50">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-gray-400 text-sm">Utilidad Mes (USD)</p>
              <p className="text-2xl font-bold text-green-400">${totalProfitUsd.toLocaleString()}</p>
            </div>
            <Activity className="text-green-400" />
          </div>
          <div className="w-full bg-gray-700 h-1 mt-3 rounded-full overflow-hidden">
            <div className="bg-green-500 h-full" style={{ width: `${Math.min(compliance, 100)}%` }}></div>
          </div>
          <p className="text-xs text-gray-400 mt-1">{compliance.toFixed(1)}% de la meta</p>
        </div>

        <div className="bg-[#1a1a1a] p-5 rounded-lg border border-finix-darkGold/50">
           <div className="flex justify-between items-start">
            <div>
              <p className="text-gray-400 text-sm">Meta Acumulada</p>
              <p className="text-2xl font-bold text-gray-300">${targetProfitUsd.toLocaleString()}</p>
            </div>
            <Activity className="text-gray-500" />
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Chart */}
        <div className="lg:col-span-2 bg-[#1a1a1a] p-6 rounded-lg border border-finix-darkGold/30">
          <h2 className="text-xl font-bold text-finix-gold mb-4">Rendimiento Diáiro (Últimos 7 días)</h2>
          <div className="h-80 w-full">
             <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="day" stroke="#555" />
                <YAxis stroke="#555" />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0D0D0D', border: '1px solid #CFB53B' }}
                  cursor={{fill: '#333'}}
                />
                <Bar dataKey="Utilidad" fill="#CFB53B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Meta" fill="#333" stroke="#555" strokeDasharray="3 3" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* AI Analysis Section */}
        <div className="bg-[#1a1a1a] p-6 rounded-lg border border-finix-darkGold/30 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-finix-gold">Gemini Insight</h2>
            <Activity size={18} className="text-purple-400" />
          </div>
          
          <div className="flex-1 bg-black/40 p-4 rounded text-sm text-gray-300 overflow-y-auto mb-4 border border-finix-darkGold/10">
            {aiSummary ? (
              <p className="leading-relaxed">{aiSummary}</p>
            ) : (
              <p className="text-gray-600 italic text-center py-10">Solicita un análisis de los datos actuales.</p>
            )}
          </div>

          <button 
            onClick={handleAiAnalysis}
            disabled={loadingAi}
            className={`w-full py-3 rounded font-bold transition-all ${loadingAi ? 'bg-gray-700 text-gray-500' : 'bg-gradient-to-r from-purple-900 to-indigo-900 hover:from-purple-800 hover:to-indigo-800 text-white border border-purple-500/30'}`}
          >
            {loadingAi ? 'Analizando...' : 'Analizar Rendimiento con AI'}
          </button>
        </div>
      </div>
    </div>
  );
};