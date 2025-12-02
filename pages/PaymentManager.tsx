
import React, { useState, useEffect } from 'react';
import { Client, TransactionRecord, DailyRecord, EXCHANGE_RATE } from '../types';
import { getClients, saveClient, recalculateDailyTargets, getRate } from '../services/mockDb';
import { CheckCircle, AlertTriangle, Save, ArrowRight, Send, Loader2, TrendingUp, TrendingDown, Calendar, XCircle, Star } from 'lucide-react';

interface PaymentManagerProps {
  onDataChange: () => void;
}

export const PaymentManager: React.FC<PaymentManagerProps> = ({ onDataChange }) => {
  const [clients, setClients] = useState<Client[]>([]);
  
  // Modals State
  const [observationModal, setObservationModal] = useState<{isOpen: boolean, clientId: string, note: string} | null>(null);
  const [confirmModal, setConfirmModal] = useState<{isOpen: boolean, client: Client, summary: any} | null>(null);
  const [errorModal, setErrorModal] = useState<string | null>(null);
  
  const [isUpdating, setIsUpdating] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    const loadClients = async () => {
        // Load clients and initialize local state fields if missing
        const today = new Date().toISOString().split('T')[0];
        const result = await getClients();
        const loaded = result.map(c => ({
            ...c,
            transactionDate: c.transactionDate || today,
            paymentDecision: c.paymentDecision || 'WAITING'
        }));
        setClients(loaded);
    };
    loadClients();
  }, []);

  const updateClientField = (id: string, field: keyof Client, value: any) => {
    const updatedClients = clients.map(c => {
      if (c.id === id) {
        return { ...c, [field]: value };
      }
      return c;
    });
    setClients(updatedClients);
  };

  const handleDecisionChange = (client: Client, decision: string) => {
    let newStatus = client.currentMonthStatus;
    if (decision === 'REINVEST') {
        newStatus = 'PROCESSING';
    }
    const updatedClients = clients.map(c => {
        if (c.id === client.id) {
            return { ...c, paymentDecision: decision as any, currentMonthStatus: newStatus as any };
        }
        return c;
    });
    setClients(updatedClients);
  };

  const handleStatusChange = (client: Client, newStatus: string) => {
    updateClientField(client.id, 'currentMonthStatus', newStatus);
    if (newStatus === 'ON_HOLD') {
      setObservationModal({
        isOpen: true, 
        clientId: client.id, 
        note: client.paymentObservation || ''
      });
    }
  };

  // 1. PRIMER PASO: VALIDAR Y PREPARAR DATOS (Sin Alertas Nativas)
  const prepareTransaction = (client: Client) => {
    console.log("Preparing transaction for:", client.name);

    // A. Handle Observation (Non-Financial)
    if (client.currentMonthStatus === 'ON_HOLD') {
        saveClient(client); 
        onDataChange(); 
        setSuccessMessage("OBSERVACIÓN GUARDADA");
        setTimeout(() => setSuccessMessage(null), 1500);
        return; 
    }

    // B. Validate Decision
    if (!client.paymentDecision || client.paymentDecision === 'WAITING') {
        setErrorModal("⚠️ ERROR: Debes seleccionar una DECISIÓN (Reinvertir, Retiro, etc) antes de aplicar.");
        return;
    }

    // C. Validate Date (Auto-fix)
    let effectiveDate = client.transactionDate;
    if (!effectiveDate) {
        const today = new Date().toISOString().split('T')[0];
        effectiveDate = today;
        updateClientField(client.id, 'transactionDate', today);
    }

    // D. Calculate Math - IMPORTANT: Pass full client for VIP check
    const rate = getRate(client); 
    const profit = client.capitalBs * rate;
    
    const injection = client.capitalInjection || 0;
    const withdrawalBase = client.capitalWithdrawal || 0;

    let withdrawalProfit = 0;
    let reinvestedProfit = 0;
    
    if (client.paymentDecision === 'WITHDRAW') {
        withdrawalProfit = profit;
    } else if (client.paymentDecision === 'REINVEST') {
        reinvestedProfit = profit;
    } else if (client.paymentDecision === 'PARTIAL') {
        const partial = client.partialWithdrawalAmount || 0;
        withdrawalProfit = partial;
        reinvestedProfit = profit - partial;
    }

    const newCapital = client.capitalBs + reinvestedProfit + injection - withdrawalBase;

    if (newCapital < 0) {
        setErrorModal("⛔ ERROR FATAL: El capital resultante no puede ser negativo.");
        return;
    }

    // E. Open Confirmation Modal instead of window.confirm
    setConfirmModal({
        isOpen: true,
        client: { ...client, transactionDate: effectiveDate }, // Pass with fixed date
        summary: {
            oldCapital: client.capitalBs,
            newCapital: newCapital,
            profit: profit,
            injection: injection,
            withdrawalBase: withdrawalBase,
            reinvestedProfit: reinvestedProfit,
            transactionRecord: {
                date: effectiveDate,
                type: client.paymentDecision,
                profitGenerated: profit,
                amountWithdrawn: withdrawalProfit,
                amountReinvested: reinvestedProfit,
                capitalInjection: injection,
                capitalWithdrawal: withdrawalBase,
                oldCapital: client.capitalBs,
                newCapital: newCapital
            }
        }
    });
  };

  // 2. SEGUNDO PASO: EJECUTAR REALMENTE
  const executeTransaction = () => {
    if (!confirmModal) return;
    const { client, summary } = confirmModal;
    
    setConfirmModal(null); // Close confirm
    setIsUpdating(true); // Show Loading

    try {
        // Update History for Timeline Logic
        const newHistory = [...(client.capitalHistory || [])];
        if (newHistory.length === 0) {
            newHistory.push({
                date: client.startOperationsDate,
                amount: client.initialCapitalBs,
                reason: 'INITIAL'
            });
        }
        
        newHistory.push({
            date: summary.transactionRecord.date,
            amount: summary.newCapital,
            reason: client.paymentDecision
        });

        const updatedClient: Client = {
            ...client,
            capitalBs: summary.newCapital,
            currentMonthStatus: 'PAID',
            lastPaymentDate: summary.transactionRecord.date,
            lastTransaction: summary.transactionRecord,
            capitalHistory: newHistory,
            capitalInjection: 0,
            capitalWithdrawal: 0,
            partialWithdrawalAmount: 0
        };

        setTimeout(() => {
            // A. Save Client Data
            saveClient(updatedClient);
            
            // B. FORCE RECALCULATION (The Time Machine)
            const txDate = new Date(summary.transactionRecord.date);
            const monthKey = `${txDate.getFullYear()}-${String(txDate.getMonth() + 1).padStart(2, '0')}`;
            recalculateDailyTargets(monthKey);

            // C. Update Local View
            setClients(prev => prev.map(c => c.id === client.id ? updatedClient : c));

            setIsUpdating(false);
            setSuccessMessage("SISTEMA ACTUALIZADO CORRECTAMENTE");
            
            // D. Trigger Global Refresh
            onDataChange();
            
            setTimeout(() => setSuccessMessage(null), 2500);
        }, 1000); 

    } catch (e) {
        setIsUpdating(false);
        setErrorModal("ERROR CRÍTICO AL GUARDAR: " + e);
    }
  };

  const saveObservation = () => {
    if (!observationModal) return;
    const updatedClients = clients.map(c => {
      if (c.id === observationModal.clientId) {
        return { ...c, paymentObservation: observationModal.note };
      }
      return c;
    });
    setClients(updatedClients);
    const client = clients.find(c => c.id === observationModal.clientId);
    if (client) {
      saveClient({ ...client, paymentObservation: observationModal.note, currentMonthStatus: 'ON_HOLD' });
      onDataChange();
    }
    setObservationModal(null);
  };

  return (
    <div className="p-8 bg-finix-black min-h-screen text-finix-white relative animate-fade-in">
      
      {/* --- MODAL DE CARGA / ÉXITO --- */}
      {(isUpdating || successMessage) && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-[100] flex items-center justify-center">
          <div className="bg-[#1a1a1a] border border-finix-gold p-8 rounded-xl shadow-2xl flex flex-col items-center max-w-sm text-center">
            {isUpdating ? (
              <>
                <Loader2 size={48} className="text-finix-gold animate-spin mb-4" />
                <h3 className="text-xl font-bold text-white mb-2">GUARDANDO CAMBIOS...</h3>
                <p className="text-gray-400 text-sm">Recalculando línea de tiempo y metas.</p>
              </>
            ) : (
              <>
                <CheckCircle size={48} className="text-green-500 mb-4" />
                <h3 className="text-xl font-bold text-white mb-2">¡ACTUALIZADO!</h3>
                <p className="text-gray-400 text-sm">Todo sincronizado correctamente.</p>
              </>
            )}
          </div>
        </div>
      )}

      {/* --- MODAL DE ERROR --- */}
      {errorModal && (
        <div className="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center p-4">
             <div className="bg-[#2a0a0a] border-2 border-red-600 p-6 rounded-xl max-w-md w-full shadow-2xl relative">
                <button onClick={() => setErrorModal(null)} className="absolute top-4 right-4 text-gray-400 hover:text-white"><XCircle /></button>
                <div className="flex items-center space-x-3 mb-4">
                    <AlertTriangle className="text-red-500" size={32} />
                    <h3 className="text-xl font-bold text-red-500">NO SE PUEDE APLICAR</h3>
                </div>
                <p className="text-white mb-6">{errorModal}</p>
                <button onClick={() => setErrorModal(null)} className="w-full bg-red-800 hover:bg-red-700 text-white font-bold py-3 rounded">ENTENDIDO</button>
             </div>
        </div>
      )}

      {/* --- MODAL DE CONFIRMACIÓN DE PAGO --- */}
      {confirmModal && (
          <div className="fixed inset-0 bg-black/80 z-[90] flex items-center justify-center p-4">
              <div className="bg-[#1a1a1a] border border-finix-gold p-6 rounded-xl max-w-lg w-full shadow-2xl">
                  <h3 className="text-xl font-bold text-finix-gold mb-4 border-b border-gray-700 pb-2">CONFIRMAR TRANSACCIÓN</h3>
                  
                  <div className="space-y-3 mb-6 text-sm">
                      <div className="flex justify-between text-gray-400">
                          <span>Cliente:</span>
                          <span className="text-white font-bold text-lg">{confirmModal.client.name}</span>
                      </div>
                      <div className="flex justify-between text-gray-400">
                          <span>Fecha Efectiva:</span>
                          <span className="text-white font-mono">{confirmModal.summary.transactionRecord.date}</span>
                      </div>
                      {confirmModal.client.isSpecialRate && (
                          <div className="flex justify-between text-finix-gold">
                             <span>Tasa Aplicada (VIP):</span>
                             <span className="font-bold">{(confirmModal.client.customRate! * 100).toFixed(0)}%</span>
                          </div>
                      )}
                      <div className="border-t border-gray-800 my-2"></div>
                      <div className="flex justify-between">
                          <span className="text-gray-400">Capital Anterior:</span>
                          <span className="text-gray-300">{confirmModal.summary.oldCapital.toLocaleString()} Bs</span>
                      </div>
                      <div className="flex justify-between text-green-400/80">
                          <span>+ Utilidad Generada:</span>
                          <span>+{confirmModal.summary.profit.toLocaleString()} Bs</span>
                      </div>
                      {confirmModal.summary.reinvestedProfit > 0 && (
                          <div className="flex justify-between text-green-400 font-bold bg-green-900/10 px-1 rounded">
                              <span>↳ Reinversión al Capital:</span>
                              <span>+{confirmModal.summary.reinvestedProfit.toLocaleString()} Bs</span>
                          </div>
                      )}
                      {confirmModal.summary.injection > 0 && (
                          <div className="flex justify-between text-green-400">
                              <span>+ Inyección Capital:</span>
                              <span>+{confirmModal.summary.injection.toLocaleString()} Bs</span>
                          </div>
                      )}
                      {confirmModal.summary.withdrawalBase > 0 && (
                          <div className="flex justify-between text-red-400">
                              <span>- Retiro Capital:</span>
                              <span>-{confirmModal.summary.withdrawalBase.toLocaleString()} Bs</span>
                          </div>
                      )}
                      <div className="border-t border-gray-700 my-2 pt-2 flex justify-between items-center bg-finix-gold/10 p-2 rounded">
                          <span className="text-finix-gold font-bold uppercase">Nuevo Capital Final:</span>
                          <span className="text-finix-gold font-bold text-xl">{confirmModal.summary.newCapital.toLocaleString()} Bs</span>
                      </div>
                  </div>

                  <div className="flex space-x-3">
                      <button onClick={() => setConfirmModal(null)} className="flex-1 py-3 bg-gray-800 text-gray-300 hover:bg-gray-700 rounded font-bold">CANCELAR</button>
                      <button onClick={executeTransaction} className="flex-1 py-3 bg-finix-gold text-black hover:bg-white rounded font-bold flex items-center justify-center">
                          <CheckCircle size={18} className="mr-2" />
                          CONFIRMAR Y APLICAR
                      </button>
                  </div>
              </div>
          </div>
      )}


      <div className="mb-6 flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-finix-gold">Planilla Maestra de Pagos</h1>
          <p className="text-gray-400 text-sm mt-1">Gestión de utilidades, inyecciones y retiros de capital.</p>
        </div>
      </div>

      <div className="bg-[#1a1a1a] rounded-lg border border-finix-darkGold shadow-2xl overflow-x-auto pb-20">
        <table className="w-full text-xs whitespace-nowrap">
          <thead className="bg-finix-gold text-finix-black">
            <tr>
              <th className="p-3 text-left font-bold w-12">Cod</th>
              <th className="p-3 text-left font-bold border-l border-finix-darkGold/20 w-32">Fecha Efectiva</th>
              <th className="p-3 text-left font-bold border-l border-finix-darkGold/20 w-48">Cliente</th>
              <th className="p-3 text-center font-bold border-l border-finix-darkGold/20">Inicio Op.</th>
              <th className="p-3 text-center font-bold border-l border-finix-darkGold/20">Día Pago</th>
              <th className="p-3 text-right font-bold border-l border-finix-darkGold/20">Cap. Actual</th>
              <th className="p-3 text-center font-bold border-l border-finix-darkGold/20">%</th>
              <th className="p-3 text-right font-bold border-l border-finix-darkGold/20 text-green-900">Utilidad</th>
              <th className="p-3 text-center font-bold border-l border-finix-darkGold/20 w-32">Decisión</th>
              <th className="p-3 text-right font-bold border-l border-finix-darkGold/20 w-24">Retiro Util.</th>
              <th className="p-3 text-center font-bold border-l border-finix-darkGold/20 bg-green-900/10 text-green-900 w-24">(+) Inyección</th>
              <th className="p-3 text-center font-bold border-l border-finix-darkGold/20 bg-red-900/10 text-red-900 w-24">(-) Retiro Cap.</th>
              <th className="p-3 text-right font-bold bg-finix-black/10 border-l border-finix-darkGold/20">Nuevo Capital</th>
              <th className="p-3 text-center font-bold border-l border-finix-darkGold/20">Estado</th>
              <th className="p-3 text-center font-bold border-l border-finix-darkGold/20">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800">
            {clients.map((client) => {
              // IMPORTANT: Pass full client object to respect VIP status
              const rate = getRate(client);
              const profit = client.capitalBs * rate;
              
              const partialWithdraw = client.partialWithdrawalAmount || 0;
              const injection = client.capitalInjection || 0;
              const withdrawBase = client.capitalWithdrawal || 0;
              let profitWithdrawn = 0;
              let profitReinvested = 0;

              if (client.paymentDecision === 'WITHDRAW') profitWithdrawn = profit;
              else if (client.paymentDecision === 'REINVEST') profitReinvested = profit;
              else if (client.paymentDecision === 'PARTIAL') {
                profitWithdrawn = partialWithdraw;
                profitReinvested = profit - partialWithdraw;
              }

              const newCapital = client.capitalBs + profitReinvested + injection - withdrawBase;
              const isOnHold = client.currentMonthStatus === 'ON_HOLD';

              return (
                <tr key={client.id} className={`hover:bg-white/5 transition group ${isOnHold ? 'bg-amber-900/10' : ''}`}>
                  <td className="p-3 font-mono text-gray-500">{client.id}</td>
                  
                  <td className="p-3 border-l border-gray-800">
                    <div className="flex items-center space-x-1">
                        <Calendar size={12} className="text-finix-gold"/>
                        <input 
                            type="date" 
                            className="bg-black text-white border border-gray-700 rounded p-1 w-28 text-[10px]"
                            value={client.transactionDate}
                            onChange={(e) => updateClientField(client.id, 'transactionDate', e.target.value)}
                        />
                    </div>
                  </td>

                  <td className="p-3 font-bold text-white border-l border-gray-800 flex items-center gap-1">
                      {client.name}
                      {client.isSpecialRate && <Star size={10} className="text-finix-gold" fill="#CFB53B"/>}
                  </td>
                  <td className="p-3 text-center text-gray-400 border-l border-gray-800">{client.startOperationsDate}</td>
                  <td className="p-3 text-center font-bold text-finix-gold border-l border-gray-800">Día {client.paymentDay}</td>
                  <td className="p-3 text-right font-mono text-gray-300 border-l border-gray-800">{client.capitalBs.toLocaleString()}</td>
                  <td className="p-3 text-center text-finix-gold border-l border-gray-800">{(rate * 100).toFixed(0)}%</td>
                  <td className="p-3 text-right font-bold text-green-400 border-l border-gray-800">{profit.toLocaleString()}</td>
                  
                  <td className="p-3 text-center border-l border-gray-800">
                    <select 
                      value={client.paymentDecision}
                      onChange={(e) => handleDecisionChange(client, e.target.value)}
                      className="bg-black border border-gray-700 rounded p-1 text-white outline-none focus:border-finix-gold w-full cursor-pointer"
                    >
                      <option value="WAITING">Seleccionar...</option>
                      <option value="WITHDRAW">Cobro Total</option>
                      <option value="REINVEST">Reinvertir</option>
                      <option value="PARTIAL">Retiro Parcial</option>
                    </select>
                  </td>

                  <td className="p-3 text-right border-l border-gray-800">
                    {client.paymentDecision === 'PARTIAL' ? (
                      <input 
                        type="number"
                        placeholder="Monto"
                        value={client.partialWithdrawalAmount || ''}
                        onChange={(e) => updateClientField(client.id, 'partialWithdrawalAmount', Number(e.target.value))}
                        className="bg-gray-900 border border-finix-gold rounded p-1 text-right text-white w-full outline-none"
                      />
                    ) : (
                      <span className="text-gray-600 font-mono block text-right">
                        {profitWithdrawn > 0 ? profitWithdrawn.toLocaleString() : '-'}
                      </span>
                    )}
                  </td>

                  <td className="p-3 text-center border-l border-gray-800 bg-green-900/5">
                      <input 
                          type="number"
                          placeholder="0"
                          value={client.capitalInjection || ''}
                          onChange={(e) => updateClientField(client.id, 'capitalInjection', Number(e.target.value))}
                          className="bg-gray-900/50 border border-gray-700 rounded p-1 text-right text-green-300 w-20 outline-none focus:border-green-500"
                      />
                  </td>

                  <td className="p-3 text-center border-l border-gray-800 bg-red-900/5">
                       <input 
                          type="number"
                          placeholder="0"
                          value={client.capitalWithdrawal || ''}
                          onChange={(e) => updateClientField(client.id, 'capitalWithdrawal', Number(e.target.value))}
                          className="bg-gray-900/50 border border-gray-700 rounded p-1 text-right text-red-300 w-20 outline-none focus:border-red-500"
                      />
                  </td>

                  <td className="p-3 text-right font-mono border-l border-gray-800 bg-finix-gold/5">
                    <span className={`font-bold ${newCapital !== client.capitalBs ? 'text-finix-gold' : 'text-gray-300'}`}>
                      {newCapital.toLocaleString()}
                    </span>
                  </td>

                  <td className="p-3 border-l border-gray-800">
                     <div className="flex items-center justify-center space-x-2">
                        <select 
                          value={client.currentMonthStatus}
                          onChange={(e) => handleStatusChange(client, e.target.value)}
                          className={`cursor-pointer rounded text-[10px] font-bold uppercase tracking-wider p-1 outline-none border border-transparent focus:border-white
                            ${client.currentMonthStatus === 'PAID' ? 'bg-green-900 text-green-400' : 
                              client.currentMonthStatus === 'ON_HOLD' ? 'bg-amber-700 text-amber-100' : 
                              client.currentMonthStatus === 'PROCESSING' ? 'bg-blue-900 text-blue-200' : 'bg-red-900 text-red-400'}
                          `}
                        >
                          <option value="PENDING">PENDIENTE</option>
                          <option value="PROCESSING">PROCESO</option>
                          <option value="ON_HOLD">OBSERVADO</option>
                          <option value="PAID">PAGADO</option>
                        </select>
                        {client.currentMonthStatus === 'ON_HOLD' && (
                          <button onClick={() => setObservationModal({isOpen: true, clientId: client.id, note: client.paymentObservation || ''})} className="text-amber-500 hover:text-amber-300 animate-pulse">
                            <AlertTriangle size={16} />
                          </button>
                        )}
                     </div>
                  </td>

                  <td className="p-3 text-center border-l border-gray-800">
                    <button 
                      onClick={() => prepareTransaction(client)}
                      className={`p-1.5 rounded transition shadow-lg flex items-center justify-center mx-auto w-24 ${isOnHold ? 'bg-gray-600 hover:bg-gray-500 text-white shadow-none' : 'bg-finix-gold hover:bg-white text-black shadow-finix-gold/20'}`}
                    >
                      <Save size={14} className="mr-1" />
                      <span className="text-xs font-bold">{isOnHold ? 'Guardar Obs.' : 'Aplicar'}</span>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {observationModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-[#1a1a1a] border border-amber-600 p-6 rounded-lg w-full max-w-md shadow-2xl shadow-amber-900/50">
             <textarea 
              className="w-full bg-black border border-gray-700 text-white p-3 rounded h-32 focus:border-amber-500 outline-none resize-none mb-4"
              value={observationModal.note}
              onChange={(e) => setObservationModal({...observationModal, note: e.target.value})}
            />
            <div className="flex justify-end space-x-3">
              <button onClick={() => setObservationModal(null)} className="px-4 py-2 text-gray-400 hover:text-white">Cancelar</button>
              <button onClick={saveObservation} className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded flex items-center"><Send size={16} className="mr-2" /> Guardar y Notificar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}