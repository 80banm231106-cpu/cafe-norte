import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCfBCn5M4ComzfUbbnY2ICbnOubSByyWKk",
  authDomain: "cafe-norte.firebaseapp.com",
  projectId: "cafe-norte",
  storageBucket: "cafe-norte.firebasestorage.app",
  messagingSenderId: "758652487578",
  appId: "1:758652487578:web:12ee3d78786071076a5c23"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);