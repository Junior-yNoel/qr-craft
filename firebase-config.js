// Configuración de Firebase proporcionada por el usuario
const firebaseConfig = {
    apiKey: "AIzaSyArwk0eWh2z_xs96UR86heRVXdWCrcNL3g",
    authDomain: "qr-craft-1319f.firebaseapp.com",
    projectId: "qr-craft-1319f",
    storageBucket: "qr-craft-1319f.firebasestorage.app",
    messagingSenderId: "532597465046",
    appId: "1:532597465046:web:4cb5f380ca099bf6b20e77",
    measurementId: "G-RRV4806QDH"
};

// Inicializar Firebase (usando la versión compat que incluimos en el HTML)
firebase.initializeApp(firebaseConfig);

// Instancias de los servicios
const auth = firebase.auth();
const db = firebase.firestore();
