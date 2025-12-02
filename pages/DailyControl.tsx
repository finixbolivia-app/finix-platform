import React, { useEffect, useState } from 'react';
import { DailyRecord, UserRole, EXCHANGE_RATE } from '../types';
import { getRecords, saveRecord, getCurrentUser, getClients, recalculateDailyTargets } from '../services/mockDb';
import { Save, Lock, TrendingUp, DollarSign, Wallet, Loader2 } from 'lucide-react';

interface DailyControlProps {
  role: UserRole;
}

export const DailyControl: React.FC<DailyControlProps> = ({ role }) => {
  const [records, setRecords] = useState<DailyRecord[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<{usd: number, notes: string}>({ usd: 0, notes: '' });
  const [loading, setLoading] = useState(true);
  
  const [totalCapital, setTotalCapital] = useState(0);
  const [totalLiabilityBs, setTotalLiabilityBs] = useState(0);
  const [totalLiabilityUsd, setTotalLiabilityUsd] = useState(0);

  const [currentMonthKey, setCurrentMonthKey] = useState('');
  const [daysInMonth, setDaysInMonth] = useState(30);

  useEffect(() => {
    const initData = async () => {
        setLoading(true);
        const todayDate = new Date();
        const year = todayDate.getFullYear();
        const month = todayDate.getMonth();
        const monthKey = `${year}-${String(month + 1).padStart(2, '0')}`;
        
        setCurrentMonthKey(monthKey);
        setDaysInMonth(new Date(year, month + 1, 0).getDate());

        await recalculateDailyTargets(monthKey);
        
        const loadedRecords = await getRecords(monthKey);
        setRecords(loadedRecords);

        const clients = await getClients();
        const currentTotalCap = clients.reduce((sum, c) => sum + c.capitalBs, 0);
        const currentTotalLiabBs = loadedRecords.reduce((sum, r) => sum + r.targetBs, 0);

        setTotalCapital(currentTotalCap);
        setTotalLiabilityBs(currentTotalLiabBs);
        setTotalLiabilityUsd(currentTotalLiabBs / EXCHANGE_RATE);
        setLoading(false);
    };

    initData();
  }, []);

  const handleEdit = (record: DailyRecord) => {
    setEditingId(record.date);
    setEditValues({ usd: record.actualUsd, notes: record.notes });
  };

  const handleSave = async (date: string) => {
    const user = getCurrentUser();
    const recordToUpdate = records.find(r => r.date === date);
    if (!recordToUpdate) return;
    
    const updatedRecord: DailyRecord = {
      ...recordToUpdate,
      actualUsd: Number(editValues.usd),
      actualBs: Number(editValues.usd) * EXCHANGE_RATE,
      notes: editValues.notes,
      recordedBy: user?.role || 'STAFF',
      editedBy: recordToUpdate.recordedBy ? user?.role : undefined
    };

    await saveRecord(updatedRecord);
    
    const newRecords = [...records];
    const idx = newRecords.findIndex(r => r.date === date);
    if (idx >= 0) newRecords[idx] = updatedRecord;
    setRecords(newRecords);
    setEditingId(null);
  };

  const canEdit = (record: DailyRecord) => {
    if (record.isClosed) return false;
    if (role === UserRole.MANAGER) return true;
    const today = new Date().toISOString().split('T')[0];
    if (role === UserRole.OPERATOR || role === UserRole.AUDITOR) {
      return record.date === today; 
    }
    return false;
  };

  const renderTableRows = () => {
    const rows = [];
    for (let i = 1; i <= daysInMonth; i++) {
        const dayStr = `${currentMonthKey}-${String(i).padStart(2, '0')}`;
        
        const record = records.find(r => r.date === dayStr) || {
            date: dayStr,
            targetUsd: 0, targetBs: 0,
            actualUsd: 0, actualBs: 0,
            notes: '', recordedBy: '', isClosed: false
        };

        const isEditing = editingId === record.date;
        const percent = record.targetUsd > 0 ? (record.actualUsd / record.targetUsd) * 100 : 0;
        const isLow = percent < 50;
        const isHigh = percent >= 100;
        const isToday = record.date === new Date().toISOString().split('T')[0];

        rows.push(
            <tr key={dayStr} className={`hover:bg-white/5 transition border-b border-gray-800/50 ${isToday ? 'bg-finix-gold/5' : ''}`}>
            <td className="p-4 font-mono text-gray-400 relative">
                <span className={isToday ? 'text-finix-gold font-bold' : ''}>{dayStr}</span>
                {isToday && <span className="ml-2 text-[10px] bg-finix-gold text-black px-1 rounded font-bold">HOY</span>}
            </td>
            <td className="p-4 text-right font-mono text-finix-gold/70 border-l border-gray-800 font-bold">
                ${record.targetUsd.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
            </td>
            <td className="p-4 text-right border-l border-gray-800">
                {isEditing ? (
                <input type="number" value={editValues.usd} onChange={(e) => setEditValues({...editValues, usd: Number(e.target.value)})} className="bg-black border border-finix-gold text-right p-1 w-24 rounded text-white focus:outline-none focus:ring-1 focus:ring-finix-gold" autoFocus />
                ) : (
                <span className={`font-bold text-lg ${record.actualUsd < record.targetUsd ? 'text-gray-500' : 'text-green-400'}`}>${record.actualUsd.toLocaleString()}</span>
                )}
            </td>
            <td className="p-4 text-right font-mono text-gray-400 border-l border-gray-800">{(isEditing ? editValues.usd * EXCHANGE_RATE : record.actualBs).toLocaleString()} Bs</td>
            <td className="p-4 text-right border-l border-gray-800">
                {record.targetUsd > 0 ? (<span className={`px-2 py-1 rounded text-xs font-bold ${isLow ? 'text-red-400' : isHigh ? 'text-green-400' : 'text-yellow-400'}`}>{isEditing ? ((editValues.usd / record.targetUsd)*100).toFixed(0) : percent.toFixed(0)}%</span>) : <span className="text-gray-600">-</span>}
            </td>
            <td className="p-4 border-l border-gray-800">
                {isEditing ? (<input type="text" value={editValues.notes} onChange={(e) => setEditValues({...editValues, notes: e.target.value})} className="bg-black border border-gray-700 p-1 w-full rounded text-white text-xs focus:border-finix-gold outline-none" placeholder="Observaciones..." />) : <span className="text-gray-500 text-xs truncate max-w-[200px] block">{record.notes}</span>}
            </td>
            <td className="p-4 text-center border-l border-gray-800">
                {isEditing ? (<button onClick={() => handleSave(record.date)} className="text-green-500 hover:text-green-400 bg-green-900/20 p-1 rounded"><Save size={18} /></button>) : (canEdit(record) ? <button onClick={() => handleEdit(record)} className="text-finix-gold hover:text-white transition text-xs border border-finix-gold/30 px-2 py-1 rounded hover:bg-finix-gold/10">Editar</button> : <span className="text-gray-700 cursor-not-allowed"><Lock size={14} className="mx-auto" /></span>)}
            </td>
            </tr>
        );
    }
    return rows;
  };

  return (
    <div className="p-8 bg-finix-black min-h-screen text-finix-white animate-fade-in relative">
      {loading && <div className="absolute top-4 right-4 text-finix-gold flex items-center gap-2"><Loader2 className="animate-spin" /> Cargando Datos...</div>}
      <div className="flex flex-col md:flex-row justify-between items-center mb-8 border-b border-gray-800 pb-6 gap-6">
        <div><h1 className="text-3xl font-bold text-finix-gold">Control Diario (Core)</h1><p className="text-gray-400 text-sm mt-1">Gestión de Metas Diarias y Rendimiento</p></div>
        <div className="flex space-x-4">
            <div className="bg-[#111] px-5 py-3 rounded border border-gray-700 min-w-[140px]"><div className="flex items-center space-x-2 text-gray-500 mb-1"><Wallet size={14} /><span className="text-[10px] uppercase tracking-widest font-bold">Capital Actual</span></div><p className="text-xl font-mono text-white font-bold">{totalCapital.toLocaleString()} <span className="text-sm font-normal">Bs</span></p></div>
            <div className="bg-[#111] px-5 py-3 rounded border border-finix-gold/30 min-w-[140px]"><div className="flex items-center space-x-2 text-finix-gold mb-1"><TrendingUp size={14} /><span className="text-[10px] uppercase tracking-widest font-bold">Interés Mes (Bs)</span></div><p className="text-xl font-mono text-white font-bold">{totalLiabilityBs.toLocaleString()} <span className="text-sm font-normal">Bs</span></p></div>
            <div className="bg-[#111] px-5 py-3 rounded border border-green-900/50 min-w-[140px]"><div className="flex items-center space-x-2 text-green-500 mb-1"><DollarSign size={14} /><span className="text-[10px] uppercase tracking-widest font-bold">Interés Mes (USD)</span></div><p className="text-xl font-mono text-green-400 font-bold">${totalLiabilityUsd.toLocaleString()}</p></div>
        </div>
      </div>
      <div className="bg-[#1a1a1a] rounded-lg border border-finix-darkGold overflow-hidden shadow-2xl">
        <div className="max-h-[600px] overflow-y-auto">
        <table className="w-full text-sm relative">
          <thead className="bg-finix-gold text-finix-black sticky top-0 z-10">
            <tr><th className="p-4 text-left font-bold">Fecha</th><th className="p-4 text-right font-bold border-l border-finix-darkGold/20">Meta (USD)</th><th className="p-4 text-right font-bold border-l border-finix-darkGold/20">Utilidad (USD)</th><th className="p-4 text-right font-bold border-l border-finix-darkGold/20">Utilidad (Bs)</th><th className="p-4 text-right font-bold border-l border-finix-darkGold/20">% Cumpl.</th><th className="p-4 text-left font-bold border-l border-finix-darkGold/20">Notas</th><th className="p-4 text-center font-bold border-l border-finix-darkGold/20">Acción</th></tr>
          </thead>
          <tbody className="divide-y divide-gray-800">{renderTableRows()}</tbody>
        </table>
        </div>
      </div>
    </div>
  );
};