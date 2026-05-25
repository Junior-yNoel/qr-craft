// ==============================
// AUTENTICACIÓN (Firebase)
// ==============================

let currentUser = null;

function saveGuestSession() {
    sessionStorage.setItem('qr_craft_guest', 'true');
}
function clearGuestSession() {
    sessionStorage.removeItem('qr_craft_guest');
}
function isGuestSession() {
    return sessionStorage.getItem('qr_craft_guest') === 'true';
}

function switchAuthTab(tab) {
    const isLogin = tab === 'login';
    document.getElementById('form-login').classList.toggle('hidden', !isLogin);
    document.getElementById('form-registro').classList.toggle('hidden', isLogin);
    document.getElementById('tab-login').className = isLogin
        ? 'flex-1 py-2 rounded-lg text-sm font-semibold transition-all bg-white text-slate-900 shadow-sm cursor-pointer'
        : 'flex-1 py-2 rounded-lg text-sm font-semibold transition-all text-slate-500 cursor-pointer';
    document.getElementById('tab-registro').className = !isLogin
        ? 'flex-1 py-2 rounded-lg text-sm font-semibold transition-all bg-white text-slate-900 shadow-sm cursor-pointer'
        : 'flex-1 py-2 rounded-lg text-sm font-semibold transition-all text-slate-500 cursor-pointer';
}

function togglePassword(inputId, btn) {
    const input = document.getElementById(inputId);
    const isHidden = input.type === 'password';
    input.type = isHidden ? 'text' : 'password';
    btn.innerHTML = isHidden ? '<i class="fa-regular fa-eye-slash"></i>' : '<i class="fa-regular fa-eye"></i>';
}

function setButtonLoading(btnId, textId, spinnerId, loading) {
    const btn = document.getElementById(btnId);
    btn.disabled = loading;
    document.getElementById(textId).classList.toggle('opacity-50', loading);
    document.getElementById(spinnerId).classList.toggle('hidden', !loading);
}

function doLogin() {
    const email = document.getElementById('login-email').value.trim().toLowerCase();
    const password = document.getElementById('login-password').value;
    const errorEl = document.getElementById('login-error');

    errorEl.classList.add('hidden');
    if (!email || !password) { showAuthError('login-error', '⚠️ Por favor, completa el correo y contraseña para continuar.'); return; }

    setButtonLoading('btn-login', 'btn-login-text', 'btn-login-spinner', true);

    auth.signInWithEmailAndPassword(email, password)
        .then(() => {
            setButtonLoading('btn-login', 'btn-login-text', 'btn-login-spinner', false);
        })
        .catch(() => {
            setButtonLoading('btn-login', 'btn-login-text', 'btn-login-spinner', false);
            showAuthError('login-error', '❌ Correo o contraseña incorrectos. Verifica tus datos e intenta de nuevo.');
        });
}

function doRegistro() {
    const nombre = document.getElementById('reg-nombre').value.trim();
    const email = document.getElementById('reg-email').value.trim().toLowerCase();
    const password = document.getElementById('reg-password').value;

    if (!nombre || !email || !password) { showAuthError('reg-error', '⚠️ Por favor, completa todos los campos (nombre, correo y contraseña).'); return; }
    if (password.length < 6) { showAuthError('reg-error', '🔐 La contraseña debe tener al menos 6 caracteres por seguridad.'); return; }
    if (!/\S+@\S+\.\S+/.test(email)) { showAuthError('reg-error', '📧 Ingresa un correo electrónico válido (ej: tu@correo.com).'); return; }

    setButtonLoading('btn-registro', 'btn-registro-text', 'btn-registro-spinner', true);

    auth.createUserWithEmailAndPassword(email, password)
        .then((userCredential) => {
            return userCredential.user.updateProfile({ displayName: nombre });
        })
        .then(() => {
            setButtonLoading('btn-registro', 'btn-registro-text', 'btn-registro-spinner', false);
        })
        .catch((error) => {
            setButtonLoading('btn-registro', 'btn-registro-text', 'btn-registro-spinner', false);
            if (error.code === 'auth/email-already-in-use') {
                showAuthError('reg-error', '⚠️ Este correo ya está registrado. ¿Quizás deseas iniciar sesión?');
            } else {
                showAuthError('reg-error', '❌ Ocurrió un error: ' + error.message);
            }
        });
}

function showAuthError(elId, msg) {
    const el = document.getElementById(elId);
    el.textContent = msg;
    el.classList.remove('hidden');
}

function loginSuccess(user) {
    currentUser = user;
    if (user.isGuest) saveGuestSession();
    
    document.getElementById('auth-screen').classList.add('hidden');
    document.getElementById('main-app').classList.remove('hidden');
    document.getElementById('main-app').classList.add('flex');

    if (user.isGuest) {
        document.getElementById('btn-auth-user').classList.add('hidden');
        document.getElementById('btn-auth-login').classList.remove('hidden');
        document.getElementById('qr-count').innerText = "0";
    } else {
        document.getElementById('btn-auth-user').classList.remove('hidden');
        document.getElementById('btn-auth-login').classList.add('hidden');
        // Mostrar nombre e iniciales
        const nombre = user.nombre || user.email.split('@')[0];
        const initials = nombre.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
        document.getElementById('user-avatar').textContent = initials;
        document.getElementById('user-name-display').textContent = nombre.split(' ')[0];
        document.getElementById('user-menu-email').textContent = user.email;
    }

    initApp();
}

function loginAsGuest() {
    loginSuccess({ id: 'guest', isGuest: true, nombre: 'Invitado', email: '' });
}

function doLogout() {
    if (currentUser && !currentUser.isGuest) {
        auth.signOut();
    }
    clearGuestSession();
    currentUser = null;
    document.getElementById('main-app').classList.add('hidden');
    document.getElementById('main-app').classList.remove('flex');
    document.getElementById('auth-screen').classList.remove('hidden');
    document.getElementById('user-menu').classList.add('hidden');
    // Limpiar campos
    ['login-email','login-password','reg-nombre','reg-email','reg-password'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
    });
    ['login-error','reg-error'].forEach(id => document.getElementById(id).classList.add('hidden'));
    switchAuthTab('login');
}

function toggleUserMenu() {
    document.getElementById('user-menu').classList.toggle('hidden');
}
document.addEventListener('click', (e) => {
    if (!e.target.closest('#user-menu') && !e.target.closest('button[onclick="toggleUserMenu()"]')) {
        const menu = document.getElementById('user-menu');
        if (menu) menu.classList.add('hidden');
    }
});

// Verificar sesión activa al cargar
auth.onAuthStateChanged((user) => {
    if (user) {
        loginSuccess({
            id: user.uid,
            isGuest: false,
            nombre: user.displayName || user.email.split('@')[0],
            email: user.email
        });
    } else {
        if (isGuestSession()) {
            loginAsGuest();
        } else {
            document.getElementById('main-app').classList.add('hidden');
            document.getElementById('main-app').classList.remove('flex');
            document.getElementById('auth-screen').classList.remove('hidden');
        }
    }
});

// ==============================
// APP PRINCIPAL
// ==============================

const CLOUDINARY_CLOUD = 'dutaitrko';
const CLOUDINARY_PRESET = 'ml_default';

let dbSavedQRs = [];
let dbSharedFiles = [];
let currentType = '';
let generatedPayload = '';
let currentShareUrl = '';

function getUserKey(suffix) {
    return `qr_craft_${currentUser.id}_${suffix}`;
}

function initApp() {
    if (currentUser.isGuest) {
        dbSavedQRs = [];
        dbSharedFiles = [];
        document.getElementById('qr-count').innerText = "0";
        switchSection('inicio');
    } else {
        const userRef = db.collection('users').doc(currentUser.id);
        
        // Listen to QRs
        userRef.collection('qrs').orderBy('createdAt', 'desc').onSnapshot(snap => {
            dbSavedQRs = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            document.getElementById('qr-count').innerText = dbSavedQRs.length;
            renderInicioPreview();
            renderHistorial();
        });

        // Listen to Shared Files
        userRef.collection('shared').orderBy('createdAt', 'desc').onSnapshot(snap => {
            dbSharedFiles = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            renderShareHistory();
        });

        switchSection('inicio');
    }
}

function switchSection(sectionId) {
    ['sec-inicio','sec-generador','sec-historial','sec-compartir'].forEach(id => {
        document.getElementById(id).classList.add('hidden');
    });
    if (sectionId === 'inicio') {
        document.getElementById('sec-inicio').classList.remove('hidden');
        renderInicioPreview();
    }
    if (sectionId === 'historial') {
        document.getElementById('sec-historial').classList.remove('hidden');
        renderHistorial();
    }
    if (sectionId === 'compartir') {
        if (currentUser && currentUser.isGuest) {
            alert('🔒 Necesitas una cuenta para acceder a la sección de Compartir Archivos.\n\nPor favor, inicia sesión o regístrate.');
            switchSection('inicio');
            return;
        }
        document.getElementById('sec-compartir').classList.remove('hidden');
        renderShareHistory();
        document.getElementById('share-result-zone').classList.add('hidden');
    }
}

// ==============================
// GENERADOR QR BÁSICO
// ==============================

function openGenerator(type) {
    currentType = type;
    const container = document.getElementById('form-container');
    const title = document.getElementById('gen-title');
    document.getElementById('qr-preview-zone').classList.add('hidden');
    document.getElementById('sec-inicio').classList.add('hidden');
    document.getElementById('sec-generador').classList.remove('hidden');

    if (type === 'numero') {
        title.innerHTML = `<i class="fa-solid fa-address-book text-blue-600 mr-2"></i> Contacto a QR`;
        container.innerHTML = `
            <div>
                <label class="block text-sm font-medium text-slate-700 mb-1">Nombre del Contacto</label>
                <input type="text" id="input-name" placeholder="Ej. Carlos Martínez" class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
            </div>
            <div>
                <label class="block text-sm font-medium text-slate-700 mb-1">Número de Teléfono</label>
                <input type="tel" id="input-value" placeholder="+1 809-555-0199" class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
            </div>
            <div class="bg-blue-50 border border-blue-100 rounded-lg p-3 text-xs text-blue-700">
                <i class="fa-solid fa-circle-info mr-1"></i> Al escanear, el teléfono mostrará la pantalla de guardar contacto.
            </div>
            <button id="gen-btn" onclick="processGeneration(this)" class="w-full mt-2 bg-slate-900 text-white py-2.5 rounded-lg font-medium hover:bg-slate-800 cursor-pointer flex items-center justify-center gap-2">
                <span>Generar Código QR</span>
                <i class="fa-solid fa-circle-notch fa-spin hidden gen-spinner"></i>
            </button>
        `;

    } else if (type === 'texto') {
        title.innerHTML = `<i class="fa-solid fa-font text-amber-600 mr-2"></i> Texto a QR`;
        container.innerHTML = `
            <div>
                <label class="block text-sm font-medium text-slate-700 mb-1">Nombre del QR</label>
                <input type="text" id="input-name" placeholder="Ej. Nota Informativa" class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500">
            </div>
            <div>
                <label class="block text-sm font-medium text-slate-700 mb-1 flex items-center justify-between">
                    <span>Mensaje de Texto</span>
                    <span id="word-count-label" class="text-xs font-normal text-slate-400 ml-2">0 / 50 palabras</span>
                </label>
                <textarea id="input-value" rows="4" placeholder="Escribe el texto aquí..."
                    oninput="updateWordCount(this)"
                    class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 resize-none"></textarea>
                <div class="flex justify-between items-center mt-1">
                    <p id="word-limit-warning" class="text-xs text-red-500 hidden">Límite de 50 palabras alcanzado.</p>
                    <div id="word-progress-bar" class="w-full bg-slate-100 rounded-full h-1.5 mt-1">
                        <div id="word-progress" class="bg-amber-400 h-1.5 rounded-full transition-all" style="width:0%"></div>
                    </div>
                </div>
            </div>
            <button id="gen-btn" onclick="processGeneration(this)" class="w-full mt-2 bg-slate-900 text-white py-2.5 rounded-lg font-medium hover:bg-slate-800 cursor-pointer flex items-center justify-center gap-2">
                <span>Generar Código QR</span>
                <i class="fa-solid fa-circle-notch fa-spin hidden gen-spinner"></i>
            </button>
        `;

    } else if (type === 'enlace') {
        title.innerHTML = `<i class="fa-solid fa-link text-indigo-600 mr-2"></i> Enlace Web a QR`;
        container.innerHTML = `
            <div>
                <label class="block text-sm font-medium text-slate-700 mb-1">Nombre de la Web</label>
                <input type="text" id="input-name" placeholder="Ej. Mi Página Web" class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500">
            </div>
            <div>
                <label class="block text-sm font-medium text-slate-700 mb-1">Dirección URL</label>
                <input type="url" id="input-value" placeholder="https://ejemplo.com" class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500">
            </div>
            <button id="gen-btn" onclick="processGeneration(this)" class="w-full mt-2 bg-slate-900 text-white py-2.5 rounded-lg font-medium hover:bg-slate-800 cursor-pointer flex items-center justify-center gap-2">
                <span>Generar Código QR</span>
                <i class="fa-solid fa-circle-notch fa-spin hidden gen-spinner"></i>
            </button>
        `;

    } else if (type === 'ubicacion') {
        title.innerHTML = `<i class="fa-solid fa-location-dot text-red-600 mr-2"></i> Ubicación GPS a QR`;
        container.innerHTML = `
            <div>
                <label class="block text-sm font-medium text-slate-700 mb-1">Nombre del Lugar</label>
                <input type="text" id="input-name" placeholder="Ej. Mi Oficina" class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500">
            </div>
            <div>
                <label class="block text-sm font-medium text-slate-700 mb-1">Coordenadas GPS</label>
                <div class="flex gap-2">
                    <input type="text" id="input-value" placeholder="Esperando coordenadas..." class="flex-grow px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500" readonly>
                    <button onclick="requestRealLocation()" type="button" class="bg-red-50 text-red-600 border border-red-200 px-3 py-2 rounded-lg hover:bg-red-100 font-medium text-sm transition-colors cursor-pointer flex items-center gap-1">
                        <i class="fa-solid fa-location-crosshairs"></i> Obtener GPS
                    </button>
                </div>
            </div>
            <button id="gen-btn" onclick="processGeneration(this)" class="w-full mt-4 bg-slate-900 text-white py-2.5 rounded-lg font-medium hover:bg-slate-800 cursor-pointer flex items-center justify-center gap-2">
                <span>Generar Código QR</span>
                <i class="fa-solid fa-circle-notch fa-spin hidden gen-spinner"></i>
            </button>
        `;
    }
}

// CONTADOR Y BARRA DE PROGRESO de palabras (50 límite)
function updateWordCount(textarea) {
    const raw = textarea.value;
    const words = raw.trim() === '' ? [] : raw.trim().split(/\s+/);
    let count = words.length;
    const label = document.getElementById('word-count-label');
    const warning = document.getElementById('word-limit-warning');
    const bar = document.getElementById('word-progress');

    if (count > 50) {
        // Cortar exactamente en 50 palabras preservando el espaciado del usuario
        const pos50 = findWord50Position(raw);
        textarea.value = raw.substring(0, pos50);
        count = 50;
        warning.classList.remove('hidden');
    } else {
        warning.classList.add('hidden');
    }

    const pct = Math.min((count / 50) * 100, 100);
    label.textContent = `${count} / 50 palabras`;

    // Color de barra según proximidad
    if (count >= 50) {
        bar.style.background = '#ef4444';
    } else if (count >= 40) {
        bar.style.background = '#f59e0b';
    } else {
        bar.style.background = '#f59e0b';
    }
    bar.style.width = pct + '%';

    label.style.color = count >= 50 ? '#ef4444' : count >= 40 ? '#d97706' : '#94a3b8';
}

// Encuentra la posición del carácter justo después de la palabra 50
function findWord50Position(text) {
    let wordCount = 0;
    let inWord = false;
    for (let i = 0; i < text.length; i++) {
        if (/\S/.test(text[i])) {
            if (!inWord) { wordCount++; inWord = true; }
            if (wordCount > 50) return i;
        } else {
            inWord = false;
        }
    }
    return text.length;
}

function requestRealLocation() {
    if (!navigator.geolocation) { alert("📍 Tu dispositivo no soporta geolocalización.\n\nIntenta usar coordenadas manuales."); return; }
    navigator.geolocation.getCurrentPosition(
        (pos) => {
            const lat = pos.coords.latitude.toFixed(6);
            const lng = pos.coords.longitude.toFixed(6);
            document.getElementById('input-value').value = `${lat},${lng}`;
        },
        (err) => {
            alert(err.code === err.PERMISSION_DENIED
                ? "🔒 Permiso denegado. Autoriza el acceso a tu ubicación en la configuración del navegador para continuar."
                : "❌ No se pudo obtener tu ubicación. Verifica que el GPS esté activado e intenta de nuevo.");
        }
    );
}

function processGeneration(btn) {
    const nameInput = document.getElementById('input-name');
    const valueInput = document.getElementById('input-value');
    if (!nameInput || !nameInput.value.trim() || !valueInput || !valueInput.value.trim()) {
        alert("⚠️ Por favor, completa todos los campos antes de generar el código QR.");
        return;
    }

    // Estado de carga en el botón
    const spinner = btn.querySelector('.gen-spinner');
    const span = btn.querySelector('span');
    btn.disabled = true;
    btn.classList.add('opacity-75');
    spinner.classList.remove('hidden');
    span.textContent = 'Generando...';

    const name = nameInput.value.trim();
    const rawVal = valueInput.value.trim();

    if (currentType === 'numero') {
        generatedPayload = `BEGIN:VCARD\nVERSION:3.0\nFN:${name}\nN:${name};;;\nTEL;TYPE=CELL:${rawVal}\nEND:VCARD`;
    } else if (currentType === 'texto') {
        generatedPayload = rawVal;
    } else if (currentType === 'enlace') {
        generatedPayload = rawVal;
    } else if (currentType === 'ubicacion') {
        generatedPayload = `https://www.google.com/maps/search/?api=1&query=$${rawVal}`;
    }

    // Pequeño delay para que el usuario vea el estado de carga
    setTimeout(() => {
        document.getElementById('qrcode-canvas').innerHTML = "";
        new QRCode(document.getElementById('qrcode-canvas'), {
            text: generatedPayload,
            width: 180,
            height: 180,
            colorDark: "#0f172a",
            colorLight: "#ffffff",
            correctLevel: QRCode.CorrectLevel.H
        });

        document.getElementById('qr-preview-zone').classList.remove('hidden');
        document.getElementById('qr-preview-zone').scrollIntoView({ behavior: 'smooth', block: 'nearest' });

        // Ocultar botón de guardar si es invitado
        const btnSave = document.querySelector('button[onclick="saveQR()"]');
        if (btnSave) {
            btnSave.classList.toggle('hidden', currentUser && currentUser.isGuest);
        }

        // Restaurar botón
        btn.disabled = false;
        btn.classList.remove('opacity-75');
        spinner.classList.add('hidden');
        span.textContent = 'Generar Código QR';
    }, 500);
}

function cancelAction() {
    document.getElementById('qr-preview-zone').classList.add('hidden');
    switchSection('inicio');
}

function saveQR() {
    const name = document.getElementById('input-name').value || 'Código QR';
    const now = new Date();
    const qrData = {
        name,
        type: currentType,
        payload: generatedPayload,
        date: now.toLocaleDateString(),
        time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    
    db.collection('users').doc(currentUser.id).collection('qrs').add(qrData)
        .then(() => {
            alert(`✅ ¡"${name}" guardado correctamente en tu historial!\n\nPuedes acceder a él desde la sección de Historial.`);
            switchSection('historial');
        })
        .catch(err => {
            alert("❌ Error al guardar el código QR: " + err.message + "\n\nIntenta de nuevo más tarde.");
        });
}

function deleteQR(id) {
    if (!confirm("🗑️ ¿Estás seguro de que deseas eliminar este código QR?\n\nEsta acción no se puede deshacer.")) return;
    db.collection('users').doc(currentUser.id).collection('qrs').doc(id).delete();
}

// ==============================
// SECCIÓN COMPARTIR ARCHIVOS
// ==============================

function switchCompartirTab(tab) {
    const isArchivo = tab === 'archivo';
    document.getElementById('cpanel-archivo').classList.toggle('hidden', !isArchivo);
    document.getElementById('cpanel-texto').classList.toggle('hidden', isArchivo);
    document.getElementById('share-result-zone').classList.add('hidden');

    document.getElementById('ctab-archivo').className = isArchivo
        ? 'ctab px-4 py-2 rounded-full text-sm font-semibold border transition-all cursor-pointer bg-teal-600 text-white border-teal-600'
        : 'ctab px-4 py-2 rounded-full text-sm font-semibold border transition-all cursor-pointer bg-white text-slate-600 border-slate-300 hover:border-teal-400';
    document.getElementById('ctab-texto').className = !isArchivo
        ? 'ctab px-4 py-2 rounded-full text-sm font-semibold border transition-all cursor-pointer bg-teal-600 text-white border-teal-600'
        : 'ctab px-4 py-2 rounded-full text-sm font-semibold border transition-all cursor-pointer bg-white text-slate-600 border-slate-300 hover:border-teal-400';
}

function getFileIcon(mimeType, fileName) {
    const ext = fileName ? fileName.split('.').pop().toLowerCase() : '';
    if (mimeType.includes('pdf') || ext === 'pdf') return { icon: 'fa-file-pdf', color: 'text-red-500', bg: 'bg-red-50' };
    if (mimeType.includes('word') || ['doc','docx'].includes(ext)) return { icon: 'fa-file-word', color: 'text-blue-500', bg: 'bg-blue-50' };
    if (mimeType.includes('audio') || ['mp3','wav','ogg','m4a','aac'].includes(ext)) return { icon: 'fa-file-audio', color: 'text-purple-500', bg: 'bg-purple-50' };
    if (mimeType.includes('video') || ['mp4','mov','avi','mkv','webm'].includes(ext)) return { icon: 'fa-file-video', color: 'text-pink-500', bg: 'bg-pink-50' };
    if (mimeType.includes('image')) return { icon: 'fa-file-image', color: 'text-amber-500', bg: 'bg-amber-50' };
    if (mimeType.includes('zip') || mimeType.includes('compressed') || ['zip','rar','7z'].includes(ext)) return { icon: 'fa-file-zipper', color: 'text-orange-500', bg: 'bg-orange-50' };
    if (mimeType.includes('text') || ext === 'txt') return { icon: 'fa-file-lines', color: 'text-slate-500', bg: 'bg-slate-50' };
    return { icon: 'fa-file', color: 'text-teal-500', bg: 'bg-teal-50' };
}

function formatBytes(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
}

let selectedFileObj = null;

function handleFileSelect(input) {
    const file = input.files[0];
    if (!file) return;
    selectedFileObj = file;

    const { icon, color, bg } = getFileIcon(file.type, file.name);
    document.getElementById('share-file-placeholder').classList.add('hidden');
    const infoEl = document.getElementById('share-file-info');
    infoEl.classList.remove('hidden');
    infoEl.classList.add('flex');
    document.getElementById('share-file-icon').className = `w-16 h-16 ${bg} rounded-2xl flex items-center justify-center ${color} text-3xl mb-3`;
    document.getElementById('share-file-icon').innerHTML = `<i class="fa-solid ${icon}"></i>`;
    document.getElementById('share-file-fname').textContent = file.name;
    document.getElementById('share-file-fsize').textContent = formatBytes(file.size);

    // Prellenar nombre si está vacío
    if (!document.getElementById('share-file-name').value) {
        document.getElementById('share-file-name').value = file.name.replace(/\.[^/.]+$/, '');
    }
}

function generateFileShare() {
    const name = document.getElementById('share-file-name').value.trim();
    if (!name) { alert('📝 Por favor, asigna un nombre descriptivo al archivo que deseas compartir.'); return; }
    if (!selectedFileObj) { alert('📂 Selecciona un archivo primero antes de continuar.'); return; }

    // Verificar tamaño máximo: 100MB
    if (selectedFileObj.size > 100 * 1024 * 1024) {
        alert('❌ El archivo supera el límite de 100MB.\n\nSelecciona un archivo más pequeño e intenta de nuevo.'); return;
    }

    const btn = document.getElementById('btn-share-file');
    const textEl = document.getElementById('btn-share-file-text');
    const spinner = document.getElementById('btn-share-file-spinner');
    btn.disabled = true;
    textEl.classList.add('opacity-50');
    spinner.classList.remove('hidden');

    // Subir a Cloudinary (upload no firmado)
    const formData = new FormData();
    formData.append('file', selectedFileObj);
    formData.append('upload_preset', CLOUDINARY_PRESET);
    formData.append('folder', `qrcraft/${currentUser.id}`);

    fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/auto/upload`, {
        method: 'POST',
        body: formData
    })
    .then(res => res.json())
    .then(data => {
        if (data.error) throw new Error(data.error.message);

        const downloadURL = data.secure_url;
        const { icon, color } = getFileIcon(selectedFileObj.type, selectedFileObj.name);
        const now = new Date();

        const shareEntry = {
            name,
            type: 'archivo',
            fileType: selectedFileObj.type,
            fileName: selectedFileObj.name,
            fileSize: selectedFileObj.size,
            fileIcon: icon,
            fileColor: color,
            downloadURL: downloadURL,
            cloudinaryPublicId: data.public_id,
            date: now.toLocaleDateString(),
            time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        };

        return db.collection('users').doc(currentUser.id).collection('shared').add(shareEntry)
            .then(docRef => ({ shareId: docRef.id, downloadURL }));
    })
    .then(({ shareId, downloadURL }) => {
        btn.disabled = false;
        textEl.classList.remove('opacity-50');
        spinner.classList.add('hidden');
        showShareResult(name, 'Archivo · ' + selectedFileObj.name, downloadURL, shareId);
    })
    .catch(error => {
        btn.disabled = false;
        textEl.classList.remove('opacity-50');
        spinner.classList.add('hidden');
        alert('❌ Error al subir el archivo: ' + error.message + '\n\nVerifica tu conexión e intenta nuevamente.');
    });
}

function generateTextShare() {
    const name = document.getElementById('share-text-name').value.trim();
    const content = document.getElementById('share-text-content').value.trim();
    if (!name) { alert('📝 Por favor, asigna un nombre al contenido que deseas compartir.'); return; }
    if (!content) { alert('✍️ Escribe o pega el texto que deseas compartir. El campo no puede estar vacío.'); return; }

    const btn = document.getElementById('btn-share-text');
    const textEl = document.getElementById('btn-share-text-text');
    const spinner = document.getElementById('btn-share-text-spinner');
    btn.disabled = true;
    textEl.classList.add('opacity-50');
    spinner.classList.remove('hidden');

    const now = new Date();
    const shareEntry = {
        name,
        type: 'texto',
        content,
        date: now.toLocaleDateString(),
        time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };

    db.collection('users').doc(currentUser.id).collection('shared').add(shareEntry).then(docRef => {
        const shareUrl = window.location.origin + window.location.pathname + "?text=" + docRef.id;

        btn.disabled = false;
        textEl.classList.remove('opacity-50');
        spinner.classList.add('hidden');
        showShareResult(name, 'Texto largo', shareUrl, docRef.id);
    }).catch(err => {
        btn.disabled = false;
        textEl.classList.remove('opacity-50');
        spinner.classList.add('hidden');
        alert("❌ Error al guardar el texto: " + err.message + "\n\nIntenta compartir el contenido nuevamente.");
    });
}

function showShareResult(name, typeLabel, url, shareId) {
    currentShareUrl = url;

    document.getElementById('share-result-name').textContent = name;
    document.getElementById('share-result-type').textContent = typeLabel;
    document.getElementById('share-result-link').value = url;

    // Generar QR del enlace
    document.getElementById('share-qrcode-target').innerHTML = '';
    new QRCode(document.getElementById('share-qrcode-target'), {
        text: url,
        width: 160,
        height: 160,
        colorDark: "#0f172a",
        colorLight: "#ffffff",
        correctLevel: QRCode.CorrectLevel.M
    });

    document.getElementById('share-result-zone').classList.remove('hidden');
    document.getElementById('share-result-zone').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    document.getElementById('copy-feedback').classList.add('hidden');

    renderShareHistory();
}

function copyShareLink() {
    const link = document.getElementById('share-result-link').value;
    navigator.clipboard.writeText(link).then(() => {
        document.getElementById('copy-feedback').classList.remove('hidden');
        setTimeout(() => document.getElementById('copy-feedback').classList.add('hidden'), 2500);
    }).catch(() => {
        document.getElementById('share-result-link').select();
        document.execCommand('copy');
    });
}

function openShareLink() {
    window.open(currentShareUrl, '_blank');
}

function updateShareCharCount(textarea) {
    const count = textarea.value.length;
    const label = document.getElementById('share-char-count');
    label.textContent = count.toLocaleString() + ' caracteres';
}

function renderShareHistory() {
    const section = document.getElementById('share-history-section');
    const lista = document.getElementById('share-history-lista');
    if (dbSharedFiles.length === 0) { section.classList.add('hidden'); return; }
    section.classList.remove('hidden');

    lista.innerHTML = [...dbSharedFiles].reverse().slice(0, 6).map(s => {
        const icon = s.type === 'texto' ? 'fa-align-left' : (s.fileIcon || 'fa-file');
        const color = s.type === 'texto' ? 'text-teal-600' : (s.fileColor || 'text-teal-600');
        return `
        <div class="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3">
            <div class="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center ${color} flex-shrink-0">
                <i class="fa-solid ${icon}"></i>
            </div>
            <div class="flex-1 min-w-0">
                <p class="font-bold text-slate-800 text-sm truncate">${s.name}</p>
                <p class="text-xs text-slate-400">${s.type === 'texto' ? 'Texto' : s.fileName || 'Archivo'} · ${s.date}</p>
            </div>
            <button onclick="viewSharedContent('${s.id}')" class="text-blue-500 hover:text-blue-700 transition-colors cursor-pointer text-sm p-1 mr-1" title="Ver contenido">
                <i class="fa-regular fa-eye"></i>
            </button>
            <button onclick="deleteShared('${s.id}')" class="text-red-400 hover:text-red-600 transition-colors cursor-pointer text-sm p-1" title="Eliminar">
                <i class="fa-regular fa-trash-can"></i>
            </button>
        </div>`;
    }).join('');
}

function deleteShared(id) {
    if (!confirm("🗑️ ¿Estás seguro de que deseas eliminar este elemento compartido?\n\nEsta acción no se puede deshacer.")) return;
    db.collection('users').doc(currentUser.id).collection('shared').doc(id).delete();
}

// ==============================
// MODAL VER QR
// ==============================

function showQRModal(id) {
    const qr = dbSavedQRs.find(item => item.id === id);
    if (!qr) return;
    document.getElementById('modal-qr-title').innerText = qr.name;
    document.getElementById('modal-qr-meta').innerHTML = `<i class="fa-solid fa-calendar"></i> ${qr.date} a las ${qr.time} | <span class="uppercase font-bold text-blue-600">${getTypeName(qr.type)}</span>`;
    document.getElementById('modal-qrcode-target').innerHTML = "";
    new QRCode(document.getElementById('modal-qrcode-target'), {
        text: qr.payload,
        width: 200,
        height: 200,
        colorDark: "#000000",
        colorLight: "#ffffff",
        correctLevel: QRCode.CorrectLevel.H
    });
    document.getElementById('modal-view-qr').classList.remove('hidden');
}

function closeQRModal() {
    document.getElementById('modal-view-qr').classList.add('hidden');
}

// ==============================
// MODAL VER TEXTO COMPARTIDO
// ==============================

function viewSharedContent(id) {
    const s = dbSharedFiles.find(item => item.id === id);
    if (!s) return;

    if (s.type === 'texto') {
        document.getElementById('modal-text-title').innerText = s.name;
        document.getElementById('modal-text-meta').innerHTML = `<i class="fa-solid fa-calendar"></i> ${s.date} a las ${s.time}`;
        document.getElementById('modal-text-content').innerText = s.content;
        document.getElementById('modal-view-text').classList.remove('hidden');
    } else if (s.type === 'archivo') {
        if (s.base64) {
            fetch(s.base64)
                .then(res => res.blob())
                .then(blob => {
                    const url = URL.createObjectURL(blob);
                    window.open(url, '_blank');
                });
        } else if (s.downloadURL) {
            window.open(s.downloadURL, '_blank');
        }
    }
}

function closeTextModal() {
    document.getElementById('modal-view-text').classList.add('hidden');
}

// ==============================
// HELPERS RENDER
// ==============================

function getTypeIcon(type) {
    return { numero:'fa-address-book', texto:'fa-font', enlace:'fa-link', ubicacion:'fa-location-dot' }[type] || 'fa-qrcode';
}
function getTypeColor(type) {
    return { numero:'bg-blue-100 text-blue-600', texto:'bg-amber-100 text-amber-600', enlace:'bg-indigo-100 text-indigo-600', ubicacion:'bg-red-100 text-red-600' }[type] || 'bg-slate-100 text-slate-600';
}
function getTypeName(type) {
    return { numero:'Contacto', texto:'Texto', enlace:'Enlace', ubicacion:'Ubicación' }[type] || type;
}

function renderInicioPreview() {
    const previewSection = document.getElementById('inicio-historial-preview');
    const lista = document.getElementById('inicio-historial-lista');
    if (dbSavedQRs.length === 0) { previewSection.classList.add('hidden'); return; }
    previewSection.classList.remove('hidden');
    const recientes = [...dbSavedQRs].reverse().slice(0, 3);
    lista.innerHTML = recientes.map(qr => `
        <div class="bg-white p-4 rounded-xl border border-slate-200 flex items-center gap-3 shadow-sm hover:shadow-md transition-shadow cursor-pointer" onclick="showQRModal('${qr.id}')">
            <div class="p-2.5 rounded-xl ${getTypeColor(qr.type)} text-xl flex-shrink-0">
                <i class="fa-solid ${getTypeIcon(qr.type)}"></i>
            </div>
            <div class="flex-1 min-w-0">
                <p class="font-bold text-slate-800 text-sm truncate">${qr.name}</p>
                <p class="text-xs text-slate-400">${getTypeName(qr.type)} · ${qr.date}</p>
            </div>
            <i class="fa-solid fa-eye text-slate-300 text-sm flex-shrink-0"></i>
        </div>
    `).join('');
}

function renderHistorial() {
    const container = document.getElementById('historial-lista');
    if (dbSavedQRs.length === 0) {
        container.innerHTML = `
            <div class="col-span-full bg-white border border-dashed border-slate-200 rounded-2xl p-12 text-center text-slate-400">
                <i class="fa-solid fa-folder-open text-4xl mb-3 block"></i>
                <p>📭 Aún no has creado ningún código QR. ¡Comienza ahora generando tu primer QR!</p>
            </div>`;
        return;
    }
    container.innerHTML = [...dbSavedQRs].reverse().map(qr => `
        <div class="bg-white p-5 rounded-xl border border-slate-200 flex flex-col justify-between shadow-sm">
            <div class="flex items-start gap-3">
                <div class="p-3 rounded-xl ${getTypeColor(qr.type)} text-2xl mt-1 flex-shrink-0">
                    <i class="fa-solid ${getTypeIcon(qr.type)}"></i>
                </div>
                <div class="flex-1">
                    <h4 class="font-bold text-slate-900 text-base mb-0.5">${qr.name}</h4>
                    <span class="text-xs font-semibold px-2 py-0.5 bg-slate-100 rounded text-slate-600 inline-block mb-2 uppercase">${getTypeName(qr.type)}</span>
                    <p class="text-xs text-slate-500"><i class="fa-regular fa-clock"></i> ${qr.date} - ${qr.time}</p>
                </div>
            </div>
            <div class="flex gap-2 justify-end border-t border-slate-100 pt-3 mt-4">
                <button onclick="showQRModal('${qr.id}')" class="text-xs font-medium text-slate-700 bg-slate-100 px-3 py-1.5 rounded-lg hover:bg-slate-200 cursor-pointer transition-colors">
                    <i class="fa-solid fa-eye"></i> Ver Código
                </button>
                <button onclick="deleteQR('${qr.id}')" class="text-xs font-medium text-red-500 hover:bg-red-50 px-2.5 py-1.5 rounded-lg cursor-pointer transition-colors">
                    <i class="fa-regular fa-trash-can"></i> Eliminar
                </button>
            </div>
        </div>
    `).join('');
}
