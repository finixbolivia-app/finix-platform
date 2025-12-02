import { Client, DailyRecord, UserRole, EXCHANGE_RATE } from '../types';
import { db } from './firebaseConfig';
import { 
  collection, 
  getDocs, 
  doc, 
  setDoc, 
  query, 
  where, 
  writeBatch,
  orderBy
} from "firebase/firestore";

// Local Auth State (Session) remains local for speed, but validates against Cloud
const STORAGE_KEYS = {
  USER: 'finix_current_user'
};

// --- Clients (CLOUD) ---
export const getClients = async (): Promise<Client[]> => {
  try {
    const querySnapshot = await getDocs(collection(db, "clients"));
    const clients: Client[] = [];
    querySnapshot.forEach((doc) => {
      clients.push(doc.data() as Client);
    });
    return clients;
  } catch (e) {
    console.error("Error fetching clients:", e);
    return [];
  }
};

export const saveClient = async (client: Client): Promise<void> => {
  try {
    await setDoc(doc(db, "clients", client.id), client);
  } catch (e) {
    console.error("Error saving client:", e);
    throw e;
  }
};

// --- Daily Records (CLOUD) ---
export const getRecords = async (month: string): Promise<DailyRecord[]> => {
  // Firestore stores records. We fetch all for simplicity in this V1 or filter by ID prefix if structured that way.
  // Best practice: Store date as field and query.
  // Current structure: ID is date (YYYY-MM-DD)
  try {
    // Fetch range query for month
    const start = `${month}-01`;
    const end = `${month}-31`;
    const q = query(
      collection(db, "daily_records"), 
      where("date", ">=", start),
      where("date", "<=", end)
    );
    
    const querySnapshot = await getDocs(q);
    const records: DailyRecord[] = [];
    querySnapshot.forEach((doc) => {
      records.push(doc.data() as DailyRecord);
    });
    
    return records.sort((a, b) => a.date.localeCompare(b.date));
  } catch (e) {
    console.error("Error fetching records:", e);
    return [];
  }
};

export const saveRecord = async (record: DailyRecord): Promise<void> => {
  try {
    await setDoc(doc(db, "daily_records", record.date), record);
  } catch (e) {
    console.error("Error saving record:", e);
    throw e;
  }
};

// --- Financial Logic ---

export const getRate = (clientOrCapital: Client | number, historicalCapital?: number): number => {
    if (typeof clientOrCapital === 'object') {
        const client = clientOrCapital;
        if (client.isSpecialRate && client.customRate) {
            return client.customRate;
        }
        const cap = historicalCapital !== undefined ? historicalCapital : client.capitalBs;
        return getStandardRate(cap);
    }
    return getStandardRate(clientOrCapital);
};

const getStandardRate = (capital: number) => {
    if (capital >= 71000) return 0.16;
    if (capital >= 21000) return 0.12;
    return 0.08;
};

// THE TIME MACHINE (Cloud Version)
export const recalculateDailyTargets = async (monthKey: string) => {
  const [yearStr, monthStr] = monthKey.split('-');
  const year = parseInt(yearStr);
  const month = parseInt(monthStr);
  const daysInMonth = new Date(year, month, 0).getDate();

  // 1. Fetch Data Needed (Async)
  const clients = await getClients();
  const existingRecords = await getRecords(monthKey);
  const existingMap = new Map(existingRecords.map(r => [r.date, r]));

  const batch = writeBatch(db);
  let hasUpdates = false;

  for (let d = 1; d <= daysInMonth; d++) {
    const dayStr = `${monthKey}-${String(d).padStart(2, '0')}`;
    let dailyLiabilityBs = 0;

    clients.forEach(client => {
      if (client.status === 'INACTIVE' && client.endOperationsDate && dayStr > client.endOperationsDate) {
          return;
      }

      if (client.startOperationsDate <= dayStr) {
          let capitalAtDate = client.capitalBs;

          if (client.capitalHistory && client.capitalHistory.length > 0) {
              const history = [...client.capitalHistory].sort((a, b) => a.date.localeCompare(b.date));
              let foundHistoryCapital = -1;
              for (const entry of history) {
                  if (entry.date <= dayStr) {
                      foundHistoryCapital = entry.amount;
                  }
              }
              if (foundHistoryCapital !== -1) {
                  capitalAtDate = foundHistoryCapital;
              } else {
                 capitalAtDate = client.initialCapitalBs;
              }
          }

          if (capitalAtDate > 0) {
              const rate = getRate(client, capitalAtDate);
              dailyLiabilityBs += (capitalAtDate * rate) / daysInMonth;
          }
      }
    });

    const existing = existingMap.get(dayStr);
    const newRecord: DailyRecord = {
      date: dayStr,
      targetBs: Number(dailyLiabilityBs.toFixed(2)),
      targetUsd: Number((dailyLiabilityBs / EXCHANGE_RATE).toFixed(2)),
      actualUsd: existing ? existing.actualUsd : 0,
      actualBs: existing ? existing.actualBs : 0,
      notes: existing ? existing.notes : '',
      recordedBy: existing ? existing.recordedBy : '',
      isClosed: existing ? existing.isClosed : false
    };

    const ref = doc(db, "daily_records", dayStr);
    batch.set(ref, newRecord);
    hasUpdates = true;
  }

  if (hasUpdates) {
      await batch.commit();
  }
};

// --- AUTHENTICATION ---

export interface AuthResult {
    success: boolean;
    role?: UserRole;
    clientId?: string;
    message?: string;
}

export const authenticateUser = async (username: string, password: string): Promise<AuthResult> => {
    const cleanUser = username.trim();
    const cleanPass = password.trim();
    const userLower = cleanUser.toLowerCase();

    // 1. STAFF (Hardcoded for V1, could be moved to DB later)
    if (userLower.startsWith('gerencia')) {
        if (cleanUser === cleanPass) {
             login(UserRole.MANAGER);
             return { success: true, role: UserRole.MANAGER };
        }
        return { success: false, message: "Credenciales de Gerencia inválidas." };
    }
    if (userLower.startsWith('operador')) {
         if (cleanUser === cleanPass) {
             login(UserRole.OPERATOR);
             return { success: true, role: UserRole.OPERATOR };
        }
        return { success: false, message: "Credenciales de Operador inválidas." };
    }

    // 2. CLIENTS (Check DB)
    const clients = await getClients();
    
    const foundClient = clients.find(c => {
        const dbUser = `${c.id}${c.name}`.replace(/\s/g, '').toLowerCase();
        const inputUser = cleanUser.replace(/\s/g, '').toLowerCase();
        return dbUser === inputUser;
    });

    if (foundClient) {
        if (foundClient.ci === cleanPass) {
            login(UserRole.CLIENT, foundClient.id);
            return { success: true, role: UserRole.CLIENT, clientId: foundClient.id };
        } else {
            return { success: false, message: "Contraseña (CI) incorrecta." };
        }
    }

    return { success: false, message: "Usuario no encontrado en base de datos." };
};

export const login = (role: UserRole, clientId?: string) => {
  localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify({ role, clientId }));
};

export const getCurrentUser = () => {
  const u = localStorage.getItem(STORAGE_KEYS.USER);
  return u ? JSON.parse(u) : null;
};

export const logout = () => {
  localStorage.removeItem(STORAGE_KEYS.USER);
};

export const seedDatabase = async () => {
   // Cloud DB is persistent, no seeding needed on load
};