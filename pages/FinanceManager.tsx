import React, { useState, useEffect } from 'react';
import { getRecords, getClients } from '../services/mockDb';
import { generateExecutiveReport } from '../services/pdfGenerator';
import { DailyRecord, EXCHANGE_RATE } from '../types';
import { Lock, TrendingUp, TrendingDown, DollarSign, PieChart as PieIcon, Download } from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';

export const FinanceManager: React.FC = () => {
  const [monthRecords, setMonthRecords] = useState<DailyRecord[]>([]);
  const [monthKey, setMonthKey] = useState('');
  const [isClosed, setIsClosed] = useState(false);

  useEffect(() => {
    const initFinance = async () => {
        const today = new Date();
        const key = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
        setMonthKey(key);
        
        const records = await getRecords(key);
        setMonthRecords(records);
        
        if (records.length > 0 && records[0].isClosed) {
            setIsClosed(true);
        }
    };
    initFinance();
  }, []);

  // FINANCIAL CALCULATIONS
  const totalLiabilityBs = monthRecords.reduce((sum, r) => sum + r.targetBs, 0);
  const totalLiabilityUsd = monthRecords.reduce((sum, r) => sum + r.targetUsd, 0);
  
  const totalIncomeUsd = monthRecords.reduce((sum, r) => sum + r.actualUsd, 0);
  const totalIncomeBs = totalIncomeUsd * EXCHANGE_RATE;

  const netProfitUsd = totalIncomeUsd - totalLiabilityUsd;
  const netProfitBs = totalIncomeBs - totalLiabilityBs;
  
  const isPositive = netProfitUsd >= 0;

  const chartData = [
      { name: 'Pagos a Clientes (Pasivo)', value: totalLiabilityUsd },
      { name: 'Utilidad Neta Empresa', value: Math.max(0, netProfitUsd) }
  ];
  const COLORS = ['#FF4444', '#00C851'];

  const handleCloseMonth = () => {
      if (confirm("¿Estás seguro de CERRAR EL MES? Esto bloqueará la edición de registros.")) {
          setIsClosed(true);
          alert("MES CERRADO CORRECTAMENTE.");
      }
  };

  const handleDownloadReport = async () => {
    const clients = await getClients();
    generateExecutiveReport(monthKey, monthRecords, clients);
  };

  return (
    <div className="p-8 bg-finix-black min-h-screen text-finix-white animate-fade-in">
        <div className="flex justify-between items-center mb-8 border-b border-gray-800 pb-6">
            <div>
                <h1 className="text-3xl font-bold text-finix-gold">Distribución y Cierre Mensual</h1>
                <p className="text-gray-400 text-sm mt-1">
                    Balance: <span className="font-mono text-white">{monthKey}</span>
                </p>
            </div>
            
            <button 
                onClick={handleCloseMonth}
                disabled={isClosed}
                className={`px-6 py-3 rounded font-bold flex items-center space-x-2 transition ${isClosed ? 'bg-gray-800 text-gray-500 cursor-not-allowed' : 'bg-finix-gold text-black hover:bg-white'}`}
            >
                <Lock size={18} />
                <span>{isClosed ? 'MES CERRADO' : 'CERRAR MES'}</span>
            </button>
        </div>

        {/* FINANCIAL SUMMARY CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-[#1a1a1a] p-6 rounded-lg border border-red-900/30">
                <div className="flex justify-between items-start mb-2">
                    <p className="text-gray-400 text-sm uppercase">Deuda a Clientes (Liability)</p>
                    <TrendingDown className="text-red-500" />
                </div>
                <h3 className="text-3xl font-bold text-white mb-1 font-mono">${totalLiabilityUsd.toLocaleString()}</h3>
                <p className="text-xs text-red-400 font-mono">{totalLiabilityBs.toLocaleString()} Bs</p>
            </div>

            <div className="bg-[#1a1a1a] p-6 rounded-lg border border-green-900/30">
                <div className="flex justify-between items-start mb-2">
                    <p className="text-gray-400 text-sm uppercase">Ingresos Operativos (Real)</p>
                    <TrendingUp className="text-green-500" />
                </div>
                <h3 className="text-3xl font-bold text-white mb-1 font-mono">${totalIncomeUsd.toLocaleString()}</h3>
                <p className="text-xs text-green-400 font-mono">{totalIncomeBs.toLocaleString()} Bs</p>
            </div>

            <div className={`bg-[#1a1a1a] p-6 rounded-lg border ${isPositive ? 'border-finix-gold' : 'border-red-500'}`}>
                <div className="flex justify-between items-start mb-2">
                    <p className="text-gray-400 text-sm uppercase">Utilidad Neta FINIX</p>
                    <DollarSign className={isPositive ? "text-finix-gold" : "text-red-500"} />
                </div>
                <h3 className={`text-3xl font-bold mb-1 font-mono ${isPositive ? 'text-finix-gold' : 'text-red-500'}`}>
                    ${netProfitUsd.toLocaleString()}
                </h3>
                <p className={`text-xs font-mono ${isPositive ? 'text-amber-200' : 'text-red-300'}`}>
                    {netProfitBs.toLocaleString()} Bs
                </p>
            </div>
        </div>

        {/* CHART & REPORTS */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-[#1a1a1a] p-6 rounded-lg border border-gray-800">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2"><PieIcon size={18} /> Distribución de Ingresos</h3>
                <div className="h-64 w-full">
                     <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={chartData}
                                cx="50%"
                                cy="50%"
                                innerRadius={60}
                                outerRadius={80}
                                fill="#8884d8"
                                paddingAngle={5}
                                dataKey="value"
                            >
                                {chartData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip contentStyle={{backgroundColor: '#000', borderColor: '#333'}} itemStyle={{color: '#fff'}} />
                            <Legend />
                        </PieChart>
                     </ResponsiveContainer>
                </div>
            </div>

            <div className="bg-[#1a1a1a] p-6 rounded-lg border border-gray-800 flex flex-col justify-center space-y-4">
                <h3 className="text-lg font-bold mb-2">Documentación de Cierre</h3>
                <button 
                    onClick={handleDownloadReport}
                    className="w-full flex items-center justify-between p-4 bg-gray-900 border border-gray-700 rounded hover:border-finix-gold transition text-left group"
                >
                    <div>
                        <span className="font-bold text-white block group-hover:text-finix-gold">Reporte Ejecutivo Mensual</span>
                        <span className="text-xs text-gray-500">PDF • Balance y KPIs</span>
                    </div>
                    <Download className="text-gray-500 group-hover:text-finix-gold" />
                </button>
                 <button className="w-full flex items-center justify-between p-4 bg-gray-900 border border-gray-700 rounded hover:border-finix-gold transition text-left cursor-not-allowed opacity-50">
                    <div>
                        <span className="font-bold text-white block">Sábana de Pagos (Auditoría)</span>
                        <span className="text-xs text-gray-500">XLSX • Detalle cliente por cliente</span>
                    </div>
                    <Download className="text-gray-500" />
                </button>
            </div>
        </div>

    </div>
  );
};