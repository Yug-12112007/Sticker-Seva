
const firebaseConfig = {
    apiKey: "AIzaSyB7wh5Y-F7Lc1whj5QfBPqz6xxA6OPuOoo",
    authDomain: "sticker-donation-system.firebaseapp.com",
    projectId: "sticker-donation-system",
    storageBucket: "sticker-donation-system.firebasestorage.app",
    messagingSenderId: "255637037135",
    appId: "1:255637037135:web:8d5802d8140ec014c8ca3a"
};

firebase.initializeApp(firebaseConfig);

console.log("Firebase Connected Successfully!");

const db = firebase.firestore();

console.log("Firestore Connected Successfully!");

const auth = firebase.auth();

console.log("Firebase Authentication Connected Successfully!");
