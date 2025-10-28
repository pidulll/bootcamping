// app/firebaseConfig.ts
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyDbINb0m7cehRfUC5ctDA8hkBhpnSxgLis",
  authDomain: "bootcamping-f1d26.firebaseapp.com",
  projectId: "bootcamping-f1d26",
  storageBucket: "bootcamping-f1d26.firebasestorage.app",
  messagingSenderId: "256261747651",
  appId: "1:256261747651:web:ed68417226eb8b9d464376",
  measurementId: "G-B3JBQTF8M0"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);