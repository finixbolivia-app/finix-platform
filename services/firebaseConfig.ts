import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// Configuración Oficial FINIX Bolivia
const firebaseConfig = {
  apiKey: "AIzaSyDPTvcmIduyHXD_DtMr0S4ghXgDR53-TQI",
  authDomain: "finix-bolivia.firebaseapp.com",
  projectId: "finix-bolivia",
  storageBucket: "finix-bolivia.firebasestorage.app",
  messagingSenderId: "894718502164",
  appId: "1:894718502164:web:d01ba16b7079b7c97b8e01"
};

// Inicializar la App y la Base de Datos
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);