import React, { useEffect, useState } from 'react';
import { Client, DRIVE_PATH_ROOT } from '../types';
import { getClients, getCurrentUser, getRate } from '../services/mockDb';
import { generateClientStatement } from '../services/pdfGenerator';
import { Download, FileText, TrendingUp, Clock, DollarSign, History } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

export const ClientDashboard: React.FC = () => {
  const [client, setClient] = useState<Client | null>(null);
  const [daysUntilPayment, setDaysUntilPayment] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      const user = getCurrentUser();
      const clients = await getClients();
      const found = clients.find(c => c.id === user.clientId);
      setClient(found || clients[0] || null);

      if (found) {
          calculateDaysLeft(found);
      }
    };
    fetchData();
  }, []);

  const calculateDaysLeft = (c: Client) => {
    const today = new Date();
    today.setHours(0,0,0,0);
    
    // Logic similar to MessageCenter but simpler for display
    let nextPaymentDate = new Date(today.getFullYear(), today.getMonth(), c.paymentDay);
    if (nextPaymentDate < today) {
        nextPaymentDate.setMonth(nextPaymentDate.getMonth() + 1);
    }
    
    const diffTime = nextPaymentDate.getTime() - today.getTime();
    setDaysUntilPayment(Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
  };

  if (!client) return <div className="p-10 text-center">Cargando datos de cliente...</div>;

  // Prepare Chart Data from History
  const chartData = client.capitalHistory ? client.capitalHistory.map(entry => ({
      date: entry.date,
      capital: entry.amount
  })) : [{ date: client.startOperationsDate, capital: client.initialCapitalBs }];

  // Sort chart data
  chartData.sort((a,b) => a.date.localeCompare(b.date));

  // Determine active rate (Standard or VIP)
  const clientRate = getRate(client);

  return (
    <div className="p-8 bg-gray-50 min-h-screen font-sans text-gray-800">
      {/* Header */}
      <div className="mb-8 flex justify-between items-end border-b border-finix-gold pb-4">
        <div>
          <h1 className="text-3xl font-light text-finix-black">Hola, <span className="font-bold text-finix-gold">{client.name}</span></h1>
          <p className="text-sm text-gray-500 mt-1">Socio Inversionista FINIX</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-400">Inicio Operativa</p>
          <p className="font-mono text-lg">{client.startOperationsDate}</p>
        </div>
      </div>

      {/* Main Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-xl shadow-sm border-l-4 border-finix-gold">
          <div className="flex items-center space-x-3 mb-2">
            <DollarSign className="text-finix-gold" />
            <span className="text-sm font-semibold uppercase text-gray-400">Capital Actual</span>
          </div>
          <p className="text-4xl font-bold text-finix-black">{client.capitalBs.toLocaleString('es-BO')} <span className="text-lg font-normal">Bs</span></p>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border-l-4 border-gray-300">
          <div className="flex items-center space-x-3 mb-2">
            <TrendingUp className="text-gray-400" />
            <span className="text-sm font-semibold uppercase text-gray-400">Rendimiento Estimado</span>
          </div>
          <p className="text-4xl font-bold text-green-600">{(client.capitalBs * clientRate).toLocaleString('es-BO')} <span className="text-lg font-normal">Bs</span></p>
          <p className="text-xs text-green-600 mt-1">Mensual ({(clientRate * 100).toFixed(0)}%)</p>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border-l-4 border-gray-300">
           <div className="flex items-center space-x-3 mb-2">
            <Clock className="text-gray-400" />
            <span className="text-sm font-semibold uppercase text-gray-400">Próximo Pago</span>
           </div>
           <div className="flex items-baseline space-x-2">
                <p className="text-4xl font-bold text-finix-black">{daysUntilPayment}</p>
                <span className="text-gray-500">días restantes</span>
           </div>
           <p className="text-xs text-gray-400 mt-1">Fecha Corte: Día {client.paymentDay}</p>
        </div>
      </div>

      {/* Chart & Docs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
        <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm">
          <h3 className="text-lg font-bold mb-4 text-finix-black flex items-center gap-2">
              <TrendingUp size={18} />
              Evolución de Capital Real
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <XAxis dataKey="date" stroke="#9ca3af" tick={{fontSize: 12}} />
                <YAxis stroke="#9ca3af" tick={{fontSize: 12}} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#fff', border: '1px solid #CFB53B' }} 
                  itemStyle={{ color: '#0D0D0D' }}
                  formatter={(value: number) => [`${value.toLocaleString()} Bs`, 'Capital']}
                />
                <Line type="stepAfter" dataKey="capital" stroke="#CFB53B" strokeWidth={3} dot={{ r: 4, fill: '#0D0D0D' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-gray-200 p-6 rounded-xl shadow-sm">
          <h3 className="text-lg font-bold mb-6 text-finix-black">Documentos Legales</h3>
          <div className="space-y-4">
            
            {/* REAL PDF GENERATOR */}
            <button 
              onClick={() => generateClientStatement(client)}
              className="w-full flex items-center justify-between p-3 bg-finix-gold text-black rounded hover:bg-yellow-500 transition shadow-lg shadow-finix-gold/20"
            >
              <div className="flex items-center space-x-3">
                <FileText size={18} />
                <span className="font-bold">Extracto Oficial (PDF)</span>
              </div>
              <Download size={16} />
            </button>

            {/* MOCKED DOWNLOADS (Simulating Drive) */}
            <button 
              onClick={() => alert(`Simulando descarga: ${DRIVE_PATH_ROOT}\\${client.id}_${client.name}\\Contrato.pdf`)}
              className="w-full flex items-center justify-between p-3 bg-gray-50 rounded hover:bg-gray-100 transition border border-gray-200"
            >
              <div className="flex items-center space-x-3">
                <FileText size={18} className="text-gray-500" />
                <span>Contrato Digital</span>
              </div>
              <Download size={16} />
            </button>
            <button 
              onClick={() => alert(`Simulando descarga: ${DRIVE_PATH_ROOT}\\${client.id}_${client.name}\\CI.pdf`)}
              className="w-full flex items-center justify-between p-3 bg-gray-50 rounded hover:bg-gray-100 transition border border-gray-200"
            >
              <div className="flex items-center space-x-3">
                <FileText size={18} className="text-gray-500" />
                <span>Cédula Identidad</span>
              </div>
              <Download size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Transaction History Table */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-200">
          <div className="bg-finix-black text-white p-4 border-b border-finix-gold">
              <h3 className="font-bold flex items-center gap-2">
                  <History size={18} className="text-finix-gold"/>
                  Historial de Movimientos
              </h3>
          </div>
          <table className="w-full text-sm text-left">
              <thead className="bg-gray-100 text-gray-600 uppercase text-xs">
                  <tr>
                      <th className="p-4">Fecha</th>
                      <th className="p-4">Concepto / Acción</th>
                      <th className="p-4 text-right">Monto Operación</th>
                      <th className="p-4 text-right">Saldo Capital</th>
                  </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                  {client.capitalHistory?.slice().reverse().map((entry, idx) => {
                      return (
                        <tr key={idx} className="hover:bg-gray-50">
                            <td className="p-4 font-mono text-gray-500">{entry.date}</td>
                            <td className="p-4 font-medium">
                                {entry.reason === 'INITIAL' && <span className="bg-gray-200 text-gray-700 px-2 py-1 rounded text-xs">CAPITAL INICIAL</span>}
                                {entry.reason === 'INJECTION' && <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs">APORTE EXTRA</span>}
                                {entry.reason === 'REINVEST' && <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs">REINVERSIÓN UTILIDAD</span>}
                                {entry.reason === 'WITHDRAW_BASE' && <span className="bg-red-100 text-red-700 px-2 py-1 rounded text-xs">RETIRO DE CAPITAL</span>}
                                {entry.reason === 'WITHDRAW' && <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded text-xs">COBRO UTILIDAD</span>}
                            </td>
                            <td className="p-4 text-right font-bold">
                                <span className="text-gray-400">-</span>
                            </td>
                            <td className="p-4 text-right font-mono font-bold text-finix-black">
                                {entry.amount.toLocaleString()} Bs
                            </td>
                        </tr>
                      );
                  })}
              </tbody>
          </table>
      </div>

    </div>
  );
};