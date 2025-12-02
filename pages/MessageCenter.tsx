
import React, { useState, useEffect } from 'react';
import { getClients } from '../services/mockDb';
import { Client } from '../types';
import { MESSAGE_TEMPLATES } from '../constants';
import { MessageCircle, CheckCircle, Clock, Calendar, Send } from 'lucide-react';

export const MessageCenter: React.FC = () => {
  const [clients, setClients] = useState<Client[]>([]);
  const [activeTab, setActiveTab] = useState<'WELCOME' | 'REMINDER' | 'CONFIRMATION'>('WELCOME');

  useEffect(() => {
    setClients(getClients());
  }, []);

  const openWhatsApp = (phone: string, text: string) => {
    const cleanPhone = phone.replace(/\D/g, '');
    const url = `https://web.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  /**
   * LÓGICA DE FECHAS MAESTRA
   * Calcula la fecha EXACTA del próximo pago.
   * Si el cliente inició el 01/12, su primer pago es 01/01.
   * No debe generar recordatorio para el 01/12.
   */
  const getNextPaymentDate = (client: Client): Date => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Fecha base de inicio de operaciones (timezone safe)
    const startOpsParts = client.startOperationsDate.split('-');
    const startOps = new Date(parseInt(startOpsParts[0]), parseInt(startOpsParts[1]) - 1, parseInt(startOpsParts[2]));
    
    // El PRIMER pago posible es 1 mes después del inicio
    const firstPaymentDate = new Date(startOps);
    firstPaymentDate.setMonth(firstPaymentDate.getMonth() + 1);

    // Calculamos la fecha de pago para el mes actual y el siguiente
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth();

    // Candidato 1: Pago de este mes
    const candidateThisMonth = new Date(currentYear, currentMonth, client.paymentDay);
    
    // Candidato 2: Pago del próximo mes
    const candidateNextMonth = new Date(currentYear, currentMonth + 1, client.paymentDay);

    // Lógica de Selección:
    // 1. Si el candidato de este mes ya pasó (ayer), el próximo pago es el del siguiente mes.
    // 2. Si el candidato de este mes es hoy o futuro, ese es el próximo.
    let nextDate = candidateThisMonth < today ? candidateNextMonth : candidateThisMonth;

    // REGLA DE ORO: El pago nunca puede ser antes del "Primer Pago Oficial"
    if (nextDate < firstPaymentDate) {
        return firstPaymentDate;
    }

    return nextDate;
  };

  const renderWelcomeList = () => {
    // Filtro: Solo mostrar clientes cuyo Inicio de Operaciones fue hace menos de 7 días
    // Y que NO sean futuros (casos raros)
    const today = new Date();
    today.setHours(0,0,0,0);

    const recentClients = clients.filter(client => {
        const startOpsParts = client.startOperationsDate.split('-');
        const startOps = new Date(parseInt(startOpsParts[0]), parseInt(startOpsParts[1]) - 1, parseInt(startOpsParts[2]));
        
        // Diferencia en días
        const diffTime = today.getTime() - startOps.getTime();
        const diffDays = diffTime / (1000 * 3600 * 24);

        // Mostrar si inició hoy, en el futuro cercano, o hace máximo 7 días
        return diffDays <= 7 && diffDays >= -3; 
    }).sort((a, b) => b.registrationDate.localeCompare(a.registrationDate));

    if (recentClients.length === 0) return <div className="text-gray-500 text-center py-10 italic">No hay clientes nuevos esta semana.</div>;

    return recentClients.map(client => {
      const msg = MESSAGE_TEMPLATES.WELCOME(
        client.name, 
        client.startOperationsDate, 
        client.capitalBs, 
        "bit.ly/contrato", 
        "bit.ly/ci"
      );

      return (
        <div key={client.id} className="bg-[#1a1a1a] p-4 rounded-lg border border-gray-800 flex justify-between items-center mb-3 hover:border-finix-gold transition group">
          <div>
            <div className="flex items-center gap-2">
                <h3 className="text-white font-bold">{client.name}</h3>
                <span className="text-[10px] bg-finix-gold text-black px-2 rounded font-bold">NUEVO</span>
            </div>
            <p className="text-gray-500 text-xs mt-1">Inicio Op: {client.startOperationsDate}</p>
          </div>
          <button 
            onClick={() => openWhatsApp(client.phone, msg)}
            className="bg-finix-gold hover:bg-white text-black px-4 py-2 rounded font-bold flex items-center text-sm shadow-lg shadow-finix-gold/20"
          >
            <Send size={14} className="mr-2" />
            Enviar Bienvenida
          </button>
        </div>
      );
    });
  };

  const renderReminderList = () => {
    const today = new Date();
    today.setHours(0,0,0,0);

    const upcoming = clients.filter(c => {
        const nextPayment = getNextPaymentDate(c);
        
        // Calcular diferencia en días
        const diffTime = nextPayment.getTime() - today.getTime();
        const daysUntil = Math.ceil(diffTime / (1000 * 3600 * 24));

        // MOSTRAR SOLO SI: Faltan 2 días o menos (o si se pasó por poco y olvidamos enviar)
        // Y asegurarnos que no sea un pago lejano (ej: Vane que le faltan 30 días)
        return daysUntil <= 2 && daysUntil >= -5; 
    }).sort((a, b) => getNextPaymentDate(a).getTime() - getNextPaymentDate(b).getTime());

    if (upcoming.length === 0) return <div className="text-gray-500 text-center py-10 italic">No hay pagos próximos (próximos 48hrs).</div>;

    return upcoming.map(client => {
      const nextPayment = getNextPaymentDate(client);
      const diffTime = nextPayment.getTime() - today.getTime();
      const daysLeft = Math.ceil(diffTime / (1000 * 3600 * 24));

      const dateStr = nextPayment.toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });
      // Periodo es el mes anterior al pago
      const periodDate = new Date(nextPayment);
      periodDate.setMonth(periodDate.getMonth() - 1);
      const periodStr = periodDate.toLocaleDateString('es-ES', { month: 'long' });

      const msg = MESSAGE_TEMPLATES.PRE_PAYMENT(client.name, dateStr, periodStr);

      return (
        <div key={client.id} className="bg-[#1a1a1a] p-4 rounded-lg border border-gray-800 flex justify-between items-center mb-3 hover:border-amber-500 transition">
          <div>
             <div className="flex items-center space-x-2">
                <h3 className="text-white font-bold">{client.name}</h3>
                <span className={`text-[10px] px-2 rounded font-bold ${daysLeft <= 0 ? 'bg-red-900 text-red-200 animate-pulse' : 'bg-blue-900 text-blue-200'}`}>
                    {daysLeft === 0 ? 'HOY' : daysLeft < 0 ? `Hace ${Math.abs(daysLeft)} días` : `En ${daysLeft} días`}
                </span>
             </div>
            <p className="text-gray-500 text-xs mt-1">Fecha Pago: {dateStr}</p>
          </div>
          <button 
            onClick={() => openWhatsApp(client.phone, msg)}
            className="bg-[#25D366] hover:bg-green-400 text-black px-4 py-2 rounded font-bold flex items-center text-sm shadow-lg shadow-green-900/20"
          >
            <MessageCircle size={14} className="mr-2" />
            Recordar Pago
          </button>
        </div>
      );
    });
  };

  const renderConfirmationList = () => {
    // Show clients marked as PAID or PROCESSING
    const paidClients = clients.filter(c => c.currentMonthStatus === 'PAID' || c.currentMonthStatus === 'PROCESSING');

    if (paidClients.length === 0) return <div className="text-gray-500 text-center py-10 italic">No hay pagos procesados en planilla aún.</div>;

    return paidClients.map(client => {
      const amount = client.lastTransaction ? client.lastTransaction.profitGenerated : 0;
      const msg = MESSAGE_TEMPLATES.PAYMENT(client.name, "Este Mes", amount, "bit.ly/extracto");

      return (
        <div key={client.id} className="bg-[#1a1a1a] p-4 rounded-lg border border-gray-800 flex justify-between items-center mb-3 hover:border-green-500 transition">
          <div>
            <h3 className="text-white font-bold">{client.name}</h3>
            <p className="text-gray-500 text-xs">Estado: <span className="text-green-400">{client.currentMonthStatus}</span> | Utilidad: {amount.toLocaleString()} Bs</p>
          </div>
          <button 
            onClick={() => openWhatsApp(client.phone, msg)}
            className="bg-gray-800 hover:bg-gray-700 text-finix-gold border border-finix-gold px-4 py-2 rounded font-bold flex items-center text-sm"
          >
            <CheckCircle size={14} className="mr-2" />
            Enviar Comprobante
          </button>
        </div>
      );
    });
  };

  return (
    <div className="p-8 bg-finix-black min-h-screen text-finix-white animate-fade-in">
      <h1 className="text-3xl font-bold text-finix-gold mb-2">Centro de Mensajería</h1>
      <p className="text-gray-400 mb-8">Automatización inteligente de WhatsApp según ciclo de vida del cliente.</p>

      {/* TABS */}
      <div className="flex space-x-4 mb-6 border-b border-gray-800 pb-1">
        <button 
            onClick={() => setActiveTab('WELCOME')}
            className={`pb-3 px-4 text-sm font-bold flex items-center space-x-2 transition ${activeTab === 'WELCOME' ? 'text-finix-gold border-b-2 border-finix-gold' : 'text-gray-500 hover:text-white'}`}
        >
            <Calendar size={16} />
            <span>Bienvenidas (Nuevos)</span>
        </button>
        <button 
            onClick={() => setActiveTab('REMINDER')}
            className={`pb-3 px-4 text-sm font-bold flex items-center space-x-2 transition ${activeTab === 'REMINDER' ? 'text-finix-gold border-b-2 border-finix-gold' : 'text-gray-500 hover:text-white'}`}
        >
            <Clock size={16} />
            <span>Recordatorios (Cobros)</span>
        </button>
        <button 
            onClick={() => setActiveTab('CONFIRMATION')}
            className={`pb-3 px-4 text-sm font-bold flex items-center space-x-2 transition ${activeTab === 'CONFIRMATION' ? 'text-finix-gold border-b-2 border-finix-gold' : 'text-gray-500 hover:text-white'}`}
        >
            <CheckCircle size={16} />
            <span>Comprobantes (Pagos)</span>
        </button>
      </div>

      <div className="max-w-4xl">
        {activeTab === 'WELCOME' && renderWelcomeList()}
        {activeTab === 'REMINDER' && renderReminderList()}
        {activeTab === 'CONFIRMATION' && renderConfirmationList()}
      </div>
    </div>
  );
};
