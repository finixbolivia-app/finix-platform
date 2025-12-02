import React, { useRef, useState } from 'react';
import { Download, Upload, AlertTriangle, CheckCircle, Database, Loader2 } from 'lucide-react';
import { getClients, getRecords, saveClient, saveRecord } from '../services/mockDb';

export const ConfigManager: React.FC = () => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [restoreStatus, setRestoreStatus] = useState<'IDLE' | 'LOADING' | 'SUCCESS' | 'ERROR'>('IDLE');

  const handleDownloadBackup = async () => {
    // Fetch from Firebase
    const clients = await getClients();
    const today = new Date();
    const monthKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    const records = await getRecords(monthKey); // In real app, maybe fetch all ranges or allow selection
    
    const backupData = {
      clients: clients,
      records: records,
      timestamp: new Date().toISOString(),
      version: '1.0'
    };

    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `FINIX_CLOUD_BACKUP_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleRestoreBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoreStatus('LOADING');

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        
        // Massive Cloud Upload
        if (json.clients && Array.isArray(json.clients)) {
           for (const c of json.clients) {
               await saveClient(c);
           }
        }
        if (json.records && Array.isArray(json.records)) {
           for (const r of json.records) {
               await saveRecord(r);
           }
        }

        setRestoreStatus('SUCCESS');
        setTimeout(() => window.location.reload(), 2000);

      } catch (error) {
        console.error("Restore Error", error);
        setRestoreStatus('ERROR');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="p-8 bg-finix-black min-h-screen text-finix-white animate-fade-in">
      <div className="mb-8 border-b border-gray-800 pb-6">
        <h1 className="text-3xl font-bold text-finix-gold">Configuración y Seguridad (Nube)</h1>
        <p className="text-gray-400 text-sm mt-1">Gestión de datos en Google Firebase.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-[#1a1a1a] p-8 rounded-xl border border-finix-darkGold/50 hover:border-finix-gold transition">
            <div className="flex items-center space-x-3 mb-4"><Database className="text-finix-gold" size={32} /><h2 className="text-xl font-bold">Copia de Seguridad</h2></div>
            <p className="text-gray-400 mb-6 text-sm">Descarga tus datos de la nube a un archivo local.</p>
            <button onClick={handleDownloadBackup} className="w-full py-4 bg-finix-gold text-black font-bold rounded flex items-center justify-center hover:bg-white transition shadow-lg shadow-finix-gold/20"><Download className="mr-2" size={20} /> DESCARGAR BACKUP</button>
        </div>
        <div className="bg-[#1a1a1a] p-8 rounded-xl border border-gray-700 hover:border-red-500/50 transition">
            <div className="flex items-center space-x-3 mb-4"><Upload className="text-red-500" size={32} /><h2 className="text-xl font-bold text-red-500">Migrar / Restaurar</h2></div>
            <p className="text-gray-400 mb-6 text-sm">Sube un archivo JSON para poblar la base de datos de la nube.</p>
            <input type="file" ref={fileInputRef} className="hidden" accept=".json" onChange={handleRestoreBackup} />
            <button onClick={() => fileInputRef.current?.click()} disabled={restoreStatus === 'LOADING'} className="w-full py-4 bg-gray-800 text-gray-300 font-bold rounded flex items-center justify-center hover:bg-red-900/50 hover:text-white transition border border-gray-600 hover:border-red-500">
                {restoreStatus === 'LOADING' ? <Loader2 className="animate-spin mr-2"/> : <Upload className="mr-2" size={20} />} SUBIR ARCHIVO
            </button>
            {restoreStatus === 'SUCCESS' && <div className="mt-4 bg-green-900/20 text-green-400 p-3 rounded flex items-center justify-center"><CheckCircle size={18} className="mr-2"/><span>Migración exitosa.</span></div>}
            {restoreStatus === 'ERROR' && <div className="mt-4 bg-red-900/20 text-red-400 p-3 rounded text-center">Error al procesar archivo.</div>}
        </div>
      </div>
    </div>
  );
};