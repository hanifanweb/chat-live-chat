// client.js
const loginScreen = document.getElementById('login-screen');
const chatScreen = document.getElementById('chat-screen');
const usernameInput = document.getElementById('username-input');
const joinBtn = document.getElementById('join-btn');
const messagesArea = document.getElementById('messages-area');
const messageInput = document.getElementById('message-input');
const sendBtn = document.getElementById('send-btn');
const leaveBtn = document.getElementById('leave-btn');

let socket;
let myUsername = "";

// Fungsi: Bergabung ke Chat
joinBtn.addEventListener('click', () => {
    const username = usernameInput.value.trim();
    if (username) {
        myUsername = username;
        connectWebSocket();
    } else {
        alert("Mohon masukkan nama!");
    }
});

// Fungsi: Koneksi WebSocket
function connectWebSocket() {
    // Gunakan ws:// atau wss:// tergantung protokol halaman
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    socket = new WebSocket(`${protocol}//${window.location.host}/ws`);

    socket.addEventListener('open', () => {
        // Kirim data join
        socket.send(JSON.stringify({ type: 'join', username: myUsername }));
        
        // Ganti tampilan
        loginScreen.classList.add('hidden');
        chatScreen.classList.remove('hidden');
    });

    socket.addEventListener('message', (event) => {
        const data = JSON.parse(event.data);
        renderMessage(data);
    });

    socket.addEventListener('close', () => {
        alert("Koneksi terputus dari server.");
        location.reload();
    });
}

// Fungsi: Kirim Pesan
function sendMessage() {
    const content = messageInput.value.trim();
    if (content && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: 'chat', content: content }));
        messageInput.value = '';
        messageInput.focus();
    }
}

// Event Listeners Input
sendBtn.addEventListener('click', sendMessage);
messageInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendMessage();
});
leaveBtn.addEventListener('click', () => location.reload());

// Fungsi: Render Pesan ke DOM
function renderMessage(data) {
    const msgDiv = document.createElement('div');
    msgDiv.classList.add('message');

    if (data.type === 'system') {
        msgDiv.classList.add('system');
        msgDiv.textContent = data.content;
    } else {
        // Tentukan apakah pesan ini dari 'saya' atau 'orang lain'
        const isMe = data.username === myUsername;
        msgDiv.classList.add(isMe ? 'mine' : 'others');

        const metaDiv = document.createElement('div');
        metaDiv.classList.add('meta');
        metaDiv.innerHTML = `<strong>${data.username}</strong> <span>${data.timestamp}</span>`;

        const textDiv = document.createElement('div');
        textDiv.classList.add('text');
        textDiv.textContent = data.content;

        msgDiv.appendChild(metaDiv);
        msgDiv.appendChild(textDiv);
    }

    messagesArea.appendChild(msgDiv);
    messagesArea.scrollTop = messagesArea.scrollHeight; // Auto scroll ke bawah
}