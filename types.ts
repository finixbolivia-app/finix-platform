
export enum UserRole {
  CLIENT = 'CLIENT',
  OPERATOR = 'OPERATOR',
  AUDITOR = 'AUDITOR',
  MANAGER = 'MANAGER'
}

export interface CapitalHistoryEntry {
  date: string; // YYYY-MM-DD
  amount: number;
  reason: string; // 'INITIAL' | 'INJECTION' | 'REINVEST' | 'WITHDRAW_BASE'
}

export interface TransactionRecord {
  date: string;
  type: 'WITHDRAW' | 'REINVEST' | 'PARTIAL';
  profitGenerated: number;
  amountWithdrawn: number;
  amountReinvested: number;
  capitalInjection: number; // New: Added money
  capitalWithdrawal: number; // New: Removed base capital
  oldCapital: number;
  newCapital: number;
}

export interface Client {
  id: string;
  name: string;
  ci: string;
  birthDate?: string; // New field
  email: string;
  phone: string;
  capitalBs: number;
  initialCapitalBs: number;
  registrationDate: string;
  startOperationsDate: string; // Reg + 3 days
  endOperationsDate?: string; // New field: When client leaves
  paymentDay: number; // Day of month
  driveFolderId: string;
  status: 'ACTIVE' | 'INACTIVE';
  
  // Special Rate Logic (VIPs / Family)
  isSpecialRate?: boolean;
  customRate?: number; // stored as decimal (e.g. 0.20)

  // Timeline Memory
  capitalHistory: CapitalHistoryEntry[];

  // File References (Mocked names for now)
  contractFile?: string; 
  ciFile?: string;

  // Monthly Payment State (For the Manager Table)
  currentMonthStatus: 'PENDING' | 'PAID' | 'PROCESSING' | 'ON_HOLD';
  paymentObservation?: string; // Reason why it is ON_HOLD
  paymentDecision: 'WITHDRAW' | 'REINVEST' | 'PARTIAL' | 'WAITING';
  partialWithdrawalAmount?: number; // New field for partial logic
  
  // Capital Adjustments during payment cycle
  capitalInjection?: number;
  capitalWithdrawal?: number;
  transactionDate?: string; // UI State: The effective date of the change

  lastPaymentDate?: string;

  // The "Digital Receipt" for the client dashboard
  lastTransaction?: TransactionRecord;
}

export interface DailyRecord {
  date: string; // YYYY-MM-DD
  targetUsd: number;
  targetBs: number;
  actualUsd: number;
  actualBs: number; // actualUsd * 10
  notes: string;
  recordedBy: string;
  editedBy?: string;
  isClosed: boolean;
}

export interface MonthSummary {
  monthId: string; // YYYY-MM
  totalUsd: number;
  totalBs: number;
  targetUsd: number;
  compliancePercentage: number;
  isClosed: boolean;
}

// Fixed Constants
export const EXCHANGE_RATE = 10;
export const DRIVE_PATH_ROOT = String.raw`C:\Users\Pato\Desktop\FINIX\CLIENTES`;

export const FINIX_COLORS = {
  gold: '#CFB53B',
  darkGold: '#786540',
  black: '#0D0D0D',
  gray: '#F2F2F2',
  white: '#FFFFFF',
};
