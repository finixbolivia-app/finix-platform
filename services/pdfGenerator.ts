import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { Client, DailyRecord, EXCHANGE_RATE } from "../types";
import { getRate } from "./mockDb";

const COLORS = {
  GOLD: "#CFB53B",
  DARK_GOLD: "#786540",
  BLACK: "#0D0D0D",
  GRAY: "#F2F2F2",
  WHITE: "#FFFFFF",
};

// --- DIBUJADO DE LOGO GEOMÉTRICO FINIX ---
const drawLogo = (doc: jsPDF, x: number, y: number, size: number) => {
  doc.setDrawColor(COLORS.GOLD);
  doc.setLineWidth(1.5);
  
  // Círculo Exterior
  doc.circle(x, y, size, 'S'); // S = Stroke only

  // Triángulo Principal (Apuntando arriba)
  const triangleSize = size * 0.7;
  doc.triangle(
    x, y - triangleSize, // Top
    x - triangleSize, y + triangleSize, // Bottom Left
    x + triangleSize, y + triangleSize, // Bottom Right
    'S'
  );

  // Círculo Interno
  doc.setLineWidth(0.5);
  doc.circle(x, y, size * 0.3, 'S');

  // Texto FINIX debajo
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(COLORS.GOLD);
  doc.text("FINIX", x, y + size + 8, { align: "center" });
};

const drawHeader = (doc: jsPDF, title: string) => {
  // Fondo Header Negro
  doc.setFillColor(COLORS.BLACK);
  doc.rect(0, 0, 210, 40, "F");

  // Logo Izquierda
  drawLogo(doc, 25, 20, 10);

  // Título Derecha
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.setTextColor(COLORS.GOLD);
  doc.text(title, 190, 25, { align: "right" });

  doc.setFontSize(10);
  doc.setTextColor(200, 200, 200);
  doc.text("PLATAFORMA INTEGRAL DE INVERSIÓN", 190, 32, { align: "right" });
};

const drawFooter = (doc: jsPDF) => {
  const pageHeight = doc.internal.pageSize.height;
  doc.setDrawColor(COLORS.GOLD);
  doc.line(10, pageHeight - 15, 200, pageHeight - 15);
  
  doc.setFontSize(8);
  doc.setTextColor(100);
  doc.text("Generado automáticamente por Sistema FINIX. Documento Confidencial.", 10, pageHeight - 10);
  doc.text(new Date().toLocaleString(), 200, pageHeight - 10, { align: "right" });
};

// --- 1. EXTRACTO DE CUENTA (CLIENTE) ---
export const generateClientStatement = (client: Client) => {
  const doc = new jsPDF();

  // Header
  drawHeader(doc, "ESTADO DE CUENTA");

  // Info Cliente Box
  doc.setDrawColor(COLORS.GOLD);
  doc.setFillColor(250, 250, 250);
  doc.roundedRect(15, 50, 180, 35, 3, 3, "FD");

  doc.setFontSize(12);
  doc.setTextColor(COLORS.BLACK);
  doc.setFont("helvetica", "bold");
  doc.text("INFORMACIÓN DEL INVERSIONISTA", 20, 60);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  
  // Columna 1
  doc.text(`Nombre: ${client.name}`, 20, 70);
  doc.text(`CI / ID: ${client.ci}`, 20, 78);
  
  // Columna 2
  doc.text(`Código: ${client.id}`, 110, 70);
  doc.text(`Inicio Operativa: ${client.startOperationsDate}`, 110, 78);

  // CAPITAL GRANDE
  doc.setFontSize(16);
  doc.setTextColor(COLORS.DARK_GOLD);
  doc.text(`Capital Actual: ${client.capitalBs.toLocaleString()} Bs`, 190, 65, { align: "right" });

  // Tabla de Movimientos
  const historyData = client.capitalHistory ? [...client.capitalHistory].reverse() : [];
  
  const tableBody = historyData.map(entry => [
      entry.date,
      entry.reason === 'INITIAL' ? 'Apertura de Cuenta' :
      entry.reason === 'INJECTION' ? 'Aporte de Capital (+)' :
      entry.reason === 'REINVEST' ? 'Reinversión Utilidad (+)' :
      entry.reason === 'WITHDRAW_BASE' ? 'Retiro de Capital (-)' :
      entry.reason === 'WITHDRAW' ? 'Cobro de Utilidad' : 'Movimiento',
      `${entry.amount.toLocaleString()} Bs`
  ]);

  autoTable(doc, {
    startY: 95,
    head: [['Fecha', 'Concepto / Operación', 'Saldo Resultante']],
    body: tableBody,
    theme: 'grid',
    headStyles: { fillColor: COLORS.BLACK, textColor: COLORS.GOLD, fontStyle: 'bold' },
    styles: { fontSize: 10, cellPadding: 5 },
    columnStyles: {
        2: { halign: 'right', fontStyle: 'bold' }
    }
  });

  // Footer
  drawFooter(doc);

  // Descarga
  doc.save(`Extracto_FINIX_${client.name.replace(/\s/g, '_')}.pdf`);
};

// --- 2. REPORTE EJECUTIVO (GERENCIA) ---
export const generateExecutiveReport = (monthKey: string, records: DailyRecord[], clients: Client[]) => {
  const doc = new jsPDF();
  
  drawHeader(doc, "REPORTE MENSUAL");

  // Resumen Financiero
  doc.setFontSize(14);
  doc.setTextColor(COLORS.BLACK);
  doc.text(`Período de Cierre: ${monthKey}`, 15, 55);

  const totalLiabilityBs = records.reduce((sum, r) => sum + r.targetBs, 0);
  const totalLiabilityUsd = records.reduce((sum, r) => sum + r.targetUsd, 0);
  const totalIncomeUsd = records.reduce((sum, r) => sum + r.actualUsd, 0);
  const netProfitUsd = totalIncomeUsd - totalLiabilityUsd;

  // Cuadros de Mando
  const drawCard = (x: number, title: string, value: string, subvalue: string, color: string) => {
      doc.setFillColor(245, 245, 245);
      doc.setDrawColor(200, 200, 200);
      doc.roundedRect(x, 65, 55, 30, 2, 2, "FD");
      
      doc.setFontSize(8);
      doc.setTextColor(100);
      doc.text(title, x + 5, 72);

      doc.setFontSize(14);
      doc.setTextColor(color);
      doc.text(value, x + 5, 82);

      doc.setFontSize(8);
      doc.setTextColor(150);
      doc.text(subvalue, x + 5, 90);
  };

  drawCard(15, "TOTAL DEUDA (LIABILITY)", `$${totalLiabilityUsd.toLocaleString()}`, `${totalLiabilityBs.toLocaleString()} Bs`, "#CC0000");
  drawCard(75, "INGRESO OPERATIVO", `$${totalIncomeUsd.toLocaleString()}`, "Generado Real", "#007E33");
  drawCard(135, "UTILIDAD NETA", `$${netProfitUsd.toLocaleString()}`, "Balance Final", netProfitUsd >= 0 ? COLORS.DARK_GOLD : "#CC0000");

  // Tabla Detallada
  doc.text("Detalle Diario de Operaciones", 15, 110);

  const tableBody = records.map(r => [
      r.date,
      `$${r.targetUsd.toFixed(2)}`,
      `$${r.actualUsd.toFixed(2)}`,
      `${((r.actualUsd / (r.targetUsd || 1)) * 100).toFixed(0)}%`,
      r.notes || '-'
  ]);

  autoTable(doc, {
    startY: 115,
    head: [['Fecha', 'Meta (USD)', 'Real (USD)', '% Cumpl.', 'Notas']],
    body: tableBody,
    theme: 'striped',
    headStyles: { fillColor: COLORS.BLACK, textColor: COLORS.GOLD },
    styles: { fontSize: 8 },
    columnStyles: {
        1: { halign: 'right' },
        2: { halign: 'right' },
        3: { halign: 'center' }
    }
  });

  drawFooter(doc);
  doc.save(`Reporte_FINIX_${monthKey}.pdf`);
};