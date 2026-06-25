import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCmpCJqPqV1ZjpWNvEYs_v9AiQHNrz8tU8",
  authDomain: "restoran-7dec5.firebaseapp.com",
  projectId: "restoran-7dec5",
  storageBucket: "restoran-7dec5.firebasestorage.app",
  messagingSenderId: "365689260014",
  appId: "1:365689260014:web:55d08b6e35c2ffb79c30ff",
  measurementId: "G-7YWZC385BT"
};

const app = initializeApp(firebaseConfig); 
export const db = getFirestore(app); 