import React, { useState, useEffect } from 'react';
import { Client, DRIVE_PATH_ROOT } from '../types';
import { getClients, saveClient, recalculateDailyTargets, getRate } from '../services/mockDb';
import { DriveIndicator } from '../components/DriveIndicator';
import { UserPlus, FileText, MessageCircle, UploadCloud, Trash2, AlertTriangle, Star, Download, Loader2 } from 'lucide-react';
import { MESSAGE_TEMPLATES } from '../constants';

export const ClientManager: React.FC = () => {
  const [clients, setClients] = useState<Client[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  
  // Form State
  const [newClient, setNewClient] = useState({
    name: '', ci: '', email: '', phone: '', capital: 0, date: '', birthDate: '',
    contractFile: null as File | null,
    ciFile: null as File | null,
    isSpecialRate: false,
    customRatePercent: 0
  });

  // Archive Modal State
  const [archiveModal, setArchiveModal] = useState<{isOpen: boolean, client: Client | null, date: string} | null>(null);

  const loadData = async () => {
    setLoading(true);
    const data = await getClients();
    setClients(data);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    
    try {
        const regDate = new Date(newClient.date + 'T00:00:00');
        const startOps = new Date(regDate);
        startOps.setDate(regDate.getDate() + 3);
        const payDay = startOps.getDate();
        const startOpsStr = startOps.toISOString().split('T')[0];

        const client: Client = {
        id: `C${Math.floor(Math.random() * 10000)}`,
        name: newClient.name,
        ci: newClient.ci,
        birthDate: newClient.birthDate,
        email: newClient.email,
        phone: newClient.phone,
        capitalBs: Number(newClient.capital),
        initialCapitalBs: Number(newClient.capital),
        registrationDate: newClient.date,
        startOperationsDate: startOpsStr,
        paymentDay: payDay,
        driveFolderId: `FOLDER_${newClient.name.replace(/\s/g, '_')}`,
        status: 'ACTIVE',
        isSpecialRate: newClient.isSpecialRate,
        customRate: newClient.isSpecialRate ? (newClient.customRatePercent / 100) : undefined,
        contractFile: newClient.contractFile ? newClient.contractFile.name : undefined,
        ciFile: newClient.ciFile ? newClient.ciFile.name : undefined,
        currentMonthStatus: 'PENDING',
        paymentDecision: 'WAITING',
        capitalHistory: [
            { date: startOpsStr, amount: Number(newClient.capital), reason: 'INITIAL' }
        ]
        };

        await saveClient(client);
        // Refresh local list
        await loadData();
        setShowForm(false);
        setSubmitting(false);
        
        // Simulate Drive Action
        alert(`AUTOMATIZACIÓN EJECUTADA: Carpeta creada en Drive para ${client.name}`);

        const msg = MESSAGE_TEMPLATES.WELCOME(client.name, client.startOperationsDate, client.capitalBs, "bit.ly/contrato", "bit.ly/ci");
        console.log("SENDING WHATSAPP:", msg);
    } catch (e) {
        alert("Error al guardar cliente: " + e);
        setSubmitting(false);
    }
  };

  const handleSendReminder = (client: Client) => {
    const today = new Date();
    let targetYear = today.getFullYear();
    let targetMonth = today.getMonth();

    if (today.getDate() > client.paymentDay) {
      targetMonth++;
      if (targetMonth > 11) {
        targetMonth = 0;
        targetYear++;
      }
    }

    const nextPaymentDate = new Date(targetYear, targetMonth, client.paymentDay);
    const periodDate = new Date(nextPaymentDate);
    periodDate.setMonth(periodDate.getMonth() - 1);

    const dateStr = nextPaymentDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });
    const periodStr = periodDate.toLocaleDateString('es-ES', { month: 'long' });

    const message = MESSAGE_TEMPLATES.PRE_PAYMENT(client.name, dateStr, periodStr);
    alert(`🤖 AUTOMATIZACIÓN WHATSAPP\n\nDestino: ${client.phone}\n\n${message}`);
  };

  const confirmArchive = async () => {
      if (!archiveModal || !archiveModal.client || !archiveModal.date) return;
      const { client, date } = archiveModal;

      const updatedClient: Client = {
          ...client,
          status: 'INACTIVE',
          endOperationsDate: date
      };

      setSubmitting(true);
      await saveClient(updatedClient);
      
      const dateObj = new Date(date);
      const monthKey = `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}`;
      await recalculateDailyTargets(monthKey);

      await loadData();
      setSubmitting(false);
      setArchiveModal(null);
  };

  const handleDownloadFicha = (client: Client) => {
    const nameParts = client.name.split(' ');
    const surname = nameParts.length > 1 ? nameParts.pop() : ''; 
    const firstName = nameParts.join(' ');
    const rate = getRate(client);
    const profitBs = client.capitalBs * rate;
    const profitUsd = profitBs / 10;
    
    const injections = client.capitalHistory?.filter(h => h.reason === 'INJECTION').reduce((sum, h) => sum + h.amount, 0) || 0;
    const reinvestments = client.capitalHistory?.filter(h => h.reason === 'REINVEST').reduce((sum, h) => sum + h.amount, 0) || 0;
    const withdrawalsBase = client.capitalHistory?.filter(h => h.reason === 'WITHDRAW_BASE').reduce((sum, h) => sum + h.amount, 0) || 0;

    const today = new Date();
    let payDate = new Date(today.getFullYear(), today.getMonth(), client.paymentDay);
    if (payDate < today) payDate.setMonth(payDate.getMonth() + 1);
    const payDateStr = payDate.toISOString().split('T')[0];

    const headers = ["Código Cliente", "Nombre", "Apellido", "CI", "Teléfono", "Correo", "Cumpleaños", "Fecha inicio entrega", "Fecha inicio operativa", "Capital inicial", "Aumento capital efectivo", "Aumento capital interés", "Retira interés", "Retiro capital Bs", "% Rentabilidad", "Fecha Pago", "Utilidad Bs", "Utilidad USD", "Total pagar Bs", "Estado Pago", "Capital proyectado", "Observaciones"];

    const row = [
        client.id, firstName, surname, client.ci, client.phone, client.email, client.birthDate || '-',
        client.registrationDate, client.startOperationsDate, client.initialCapitalBs,
        injections, reinvestments, client.paymentDecision === 'WAITING' ? '-' : client.paymentDecision,
        withdrawalsBase, `${(rate * 100).toFixed(0)}%`, payDateStr, profitBs.toFixed(2), profitUsd.toFixed(2), profitBs.toFixed(2),
        client.currentMonthStatus, client.capitalBs, client.paymentObservation || ''
    ];

    const csvContent = "\uFEFF" + headers.join(";") + "\n" + row.map(item => `"${item}"`).join(";");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `Ficha_${client.name.replace(/\s/g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="p-8 bg-finix-black min-h-screen text-finix-white animate-fade-in relative">
      {(loading || submitting) && (
          <div className="absolute top-4 right-4 text-finix-gold flex items-center gap-2"><Loader2 className="animate-spin" /> Sincronizando...</div>
      )}

      {/* ARCHIVE MODAL */}
      {archiveModal && (
          <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4">
              <div className="bg-[#1a1a1a] border border-red-800 p-6 rounded-lg max-w-md w-full shadow-2xl shadow-red-900/20">
                  <div className="flex items-center space-x-3 mb-4 text-red-500">
                      <AlertTriangle size={32} />
                      <h3 className="text-xl font-bold">DAR DE BAJA (Retiro Total)</h3>
                  </div>
                  <p className="text-gray-300 mb-4">
                      Estás a punto de archivar al cliente <span className="text-white font-bold">{archiveModal.client?.name}</span>.
                  </p>
                  <div className="mb-6">
                      <label className="text-xs text-gray-500 uppercase block mb-1">Fecha Efectiva de Salida</label>
                      <input type="date" className="w-full bg-black border border-gray-700 p-2 rounded text-white" value={archiveModal.date} onChange={(e) => setArchiveModal({...archiveModal, date: e.target.value})} />
                  </div>
                  <div className="flex space-x-3">
                      <button onClick={() => setArchiveModal(null)} className="flex-1 py-3 text-gray-400 hover:text-white">Cancelar</button>
                      <button onClick={confirmArchive} className="flex-1 py-3 bg-red-800 hover:bg-red-700 text-white font-bold rounded">CONFIRMAR BAJA</button>
                  </div>
              </div>
          </div>
      )}

      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-finix-gold">Gestión de Clientes</h1>
        <button onClick={() => setShowForm(!showForm)} className="bg-finix-gold text-black font-bold px-4 py-2 rounded hover:bg-yellow-500 transition flex items-center space-x-2">
          <UserPlus size={18} /><span>Nuevo Cliente</span>
        </button>
      </div>

      {showForm && (
        <div className="bg-[#1a1a1a] p-6 rounded-lg border border-finix-gold mb-8 animate-fade-in">
          <h2 className="text-xl mb-4 font-bold text-finix-gold">Registro de Inversionista</h2>
          <form onSubmit={handleRegister} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
               <input required placeholder="Nombre Completo" className="w-full bg-black border border-gray-700 p-3 rounded text-white focus:border-finix-gold outline-none" value={newClient.name} onChange={e => setNewClient({...newClient, name: e.target.value})} />
               <input required placeholder="CI / Documento" className="w-full bg-black border border-gray-700 p-3 rounded text-white focus:border-finix-gold outline-none" value={newClient.ci} onChange={e => setNewClient({...newClient, ci: e.target.value})} />
               <input required placeholder="Email" type="email" className="w-full bg-black border border-gray-700 p-3 rounded text-white focus:border-finix-gold outline-none" value={newClient.email} onChange={e => setNewClient({...newClient, email: e.target.value})} />
               <input required placeholder="WhatsApp" className="w-full bg-black border border-gray-700 p-3 rounded text-white focus:border-finix-gold outline-none" value={newClient.phone} onChange={e => setNewClient({...newClient, phone: e.target.value})} />
               <div className="flex flex-col"><label className="text-xs text-gray-400 mb-1">Fecha de Nacimiento</label><input required type="date" className="w-full bg-black border border-gray-700 p-3 rounded text-white focus:border-finix-gold outline-none" value={newClient.birthDate} onChange={e => setNewClient({...newClient, birthDate: e.target.value})} /></div>
            </div>
            <div className="space-y-4">
              <input required placeholder="Capital Inicial (Bs)" type="number" className="w-full bg-black border border-gray-700 p-3 rounded text-white focus:border-finix-gold outline-none" value={newClient.capital || ''} onChange={e => setNewClient({...newClient, capital: Number(e.target.value)})} />
              <div className="flex flex-col"><label className="text-xs text-gray-400 mb-1">Fecha de Entrega Dinero</label><input required type="date" className="w-full bg-black border border-gray-700 p-3 rounded text-white focus:border-finix-gold outline-none" value={newClient.date} onChange={e => setNewClient({...newClient, date: e.target.value})} /></div>
              <div className="bg-finix-gold/10 border border-finix-gold/30 rounded p-4">
                  <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2 text-finix-gold"><Star size={16} fill={newClient.isSpecialRate ? '#CFB53B' : 'none'} /><span className="font-bold text-sm">Cliente Especial / Familiar</span></div>
                      <input type="checkbox" className="w-5 h-5 accent-finix-gold cursor-pointer" checked={newClient.isSpecialRate} onChange={(e) => setNewClient({...newClient, isSpecialRate: e.target.checked})} />
                  </div>
                  {newClient.isSpecialRate && (
                      <div className="flex items-center space-x-2"><input type="number" className="w-20 bg-black border border-finix-gold p-2 rounded text-white text-right" placeholder="20" value={newClient.customRatePercent || ''} onChange={(e) => setNewClient({...newClient, customRatePercent: Number(e.target.value)})} /><span className="text-sm text-gray-400">% Tasa Personalizada</span></div>
                  )}
              </div>
              <div className="grid grid-cols-2 gap-4 pt-2">
                <div className="relative border border-dashed border-gray-600 rounded p-4 hover:border-finix-gold transition text-center group cursor-pointer"><input type="file" className="opacity-0 absolute inset-0 cursor-pointer" onChange={e => setNewClient({...newClient, ciFile: e.target.files?.[0] || null})} /><UploadCloud className="mx-auto text-gray-500 group-hover:text-finix-gold mb-2" size={24} /><p className="text-xs text-gray-400">{newClient.ciFile ? newClient.ciFile.name : 'Subir CI (PDF/IMG)'}</p></div>
                <div className="relative border border-dashed border-gray-600 rounded p-4 hover:border-finix-gold transition text-center group cursor-pointer"><input type="file" className="opacity-0 absolute inset-0 cursor-pointer" onChange={e => setNewClient({...newClient, contractFile: e.target.files?.[0] || null})} /><FileText className="mx-auto text-gray-500 group-hover:text-finix-gold mb-2" size={24} /><p className="text-xs text-gray-400">{newClient.contractFile ? newClient.contractFile.name : 'Subir Contrato Firmado'}</p></div>
              </div>
            </div>
            <div className="md:col-span-2 pt-4"><button type="submit" disabled={submitting} className="w-full bg-finix-gold hover:bg-finix-darkGold text-black font-bold py-3 rounded transition shadow-lg shadow-finix-gold/20">{submitting ? 'Guardando...' : 'Registrar y Sincronizar Drive'}</button></div>
          </form>
        </div>
      )}

      {loading && <div className="text-center text-finix-gold py-10">Cargando Clientes...</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {clients.map(client => {
          const isInactive = client.status === 'INACTIVE';
          return (
            <div key={client.id} className={`p-5 rounded-lg border transition group relative ${isInactive ? 'bg-gray-900 border-gray-800 opacity-60' : 'bg-[#1a1a1a] border-gray-800 hover:border-finix-gold'}`}>
              <div className="flex justify-between items-start mb-3">
                <h3 className="font-bold text-lg flex items-center gap-2">{client.name} {client.isSpecialRate && <Star size={14} className="text-finix-gold" fill="#CFB53B" />} {isInactive && <span className="text-[10px] bg-red-900 text-red-200 px-1 rounded">BAJA</span>}</h3>
                <span className="text-xs text-gray-500 font-mono">{client.id}</span>
              </div>
              <div className="space-y-1 text-sm text-gray-400 mb-4">
                <p>Capital: <span className="text-white font-mono">{client.capitalBs.toLocaleString()} Bs</span></p>
                <p>Inicio Op: <span className="text-white">{client.startOperationsDate}</span></p>
                {client.isSpecialRate && <p>Tasa Especial: <span className="text-finix-gold font-bold">{(client.customRate! * 100).toFixed(0)}%</span></p>}
              </div>
              <DriveIndicator subfolder={`${client.id}_${client.name}`} />
              <div className="mt-4 flex space-x-2 border-t border-gray-800 pt-3">
                <button onClick={() => handleDownloadFicha(client)} title="Descargar Ficha Excel (.CSV)" className="flex-1 flex items-center justify-center space-x-2 p-2 bg-gray-800 text-gray-300 rounded hover:bg-gray-700 transition"><Download size={16} /><span className="text-xs">Ficha Excel</span></button>
                {!isInactive && <button title="Enviar Recordatorio Pago" onClick={() => handleSendReminder(client)} className="flex-1 flex items-center justify-center space-x-2 p-2 bg-[#25D366] text-black font-bold rounded hover:bg-[#1faa53] transition shadow-lg shadow-green-900/20"><MessageCircle size={16} /><span className="text-xs">WhatsApp</span></button>}
                {!isInactive && <button title="Dar de Baja / Archivar" onClick={() => setArchiveModal({isOpen: true, client, date: new Date().toISOString().split('T')[0]})} className="flex items-center justify-center p-2 bg-red-900/20 text-red-500 rounded hover:bg-red-900 transition border border-red-900"><Trash2 size={16} /></button>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}