// Inicialização modular do Firebase via CDN (SDK v10+) para o projeto thaissap-nails
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyA86eE5s6wX7m4pPkl0KgzgDd0aGqKexSs",
  authDomain: "thaissap-nails.firebaseapp.com",
  projectId: "thaissap-nails",
  storageBucket: "thaissap-nails.firebasestorage.app",
  messagingSenderId: "629851432049",
  appId: "1:629851432049:web:5a6d291bb958208ceee7d0"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);
