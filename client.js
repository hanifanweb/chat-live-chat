// client.js
class LiveChat {
  constructor() {
    this.socket = null;
    this.userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
    this.username = `User${Math.floor(Math.random() * 1000)}`;
    this.isConnected = false;
    
    this.init();
  }
  
  init() {
    // Set username
    this.username = localStorage.getItem('chat_username') || this.username;
    document.getElementById('username').value = this.username;
    
    // Setup event listeners
    this.setupEventListeners();
    
    // Connect WebSocket
    this.connectWebSocket();
    
    // Update online status
    this.updateOnlineStatus();
  }
  
  setupEventListeners() {
    // Form kirim pesan
    document.getElementById('chat-form').addEventListener('submit', (e) => {
      e.preventDefault();
      this.sendMessage();
    });
    
    // Input message (enter untuk kirim)
    document.getElementById('message-input').addEventListener('keypress', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.sendMessage();
      }
    });
    
    // Update username
    document.getElementById('username').addEventListener('change', (e) => {
      const newUsername = e.target.value.trim() || this.username;
      this.username = newUsername;
      localStorage.setItem('chat_username', newUsername);
      this.showNotification(`Username diubah menjadi: ${newUsername}`);
    });
    
    // Clear chat
    document.getElementById('clear-chat').addEventListener('click', () => {
      if (confirm('Apakah Anda yakin ingin menghapus semua pesan?')) {
        document.getElementById('messages').innerHTML = '';
        this.showNotification('Chat telah dibersihkan');
      }
    });
    
    // Copy room link
    document.getElementById('copy-link').addEventListener('click', () => {
      navigator.clipboard.writeText(window.location.href)
        .then(() => this.showNotification('Link room disalin ke clipboard!'))
        .catch(err => console.error('Gagal menyalin:', err));
    });
    
    // Reconnect button
    document.getElementById('reconnect-btn').addEventListener('click', () => {
      this.connectWebSocket();
    });
  }
  
  connectWebSocket() {
    // Close existing connection
    if (this.socket) {
      this.socket.close();
    }
    
    // Determine WebSocket protocol (ws:// or wss://)
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    
    console.log(`Connecting to WebSocket: ${wsUrl}`);
    
    this.socket = new WebSocket(wsUrl);
    this.updateConnectionStatus('connecting');
    
    // WebSocket event handlers
    this.socket.onopen = () => {
      console.log('✅ WebSocket connected');
      this.isConnected = true;
      this.updateConnectionStatus('connected');
      this.showNotification('Terhubung ke server chat');
    };
    
    this.socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        this.handleMessage(data);
      } catch (error) {
        console.error('Error parsing message:', error);
      }
    };
    
    this.socket.onclose = (event) => {
      console.log('❌ WebSocket disconnected:', event.code, event.reason);
      this.isConnected = false;
      this.updateConnectionStatus('disconnected');
      
      // Auto-reconnect setelah 3 detik
      setTimeout(() => {
        if (!this.isConnected) {
          this.connectWebSocket();
        }
      }, 3000);
    };
    
    this.socket.onerror = (error) => {
      console.error('WebSocket error:', error);
      this.updateConnectionStatus('error');
    };
  }
  
  sendMessage() {
    if (!this.isConnected) {
      this.showNotification('Tidak terhubung ke server. Menghubungkan kembali...');
      this.connectWebSocket();
      return;
    }
    
    const input = document.getElementById('message-input');
    const message = input.value.trim();
    
    if (!message) return;
    
    // Prepare message data
    const messageData = {
      type: 'message',
      user: this.username,
      message: message,
      userId: this.userId,
      timestamp: new Date().toISOString()
    };
    
    // Send via WebSocket
    this.socket.send(JSON.stringify(messageData));
    
    // Clear input
    input.value = '';
    input.focus();
  }
  
  handleMessage(data) {
    const messagesDiv = document.getElementById('messages');
    
    switch (data.type) {
      case 'message':
        this.addMessageToChat(data);
        break;
        
      case 'system':
        this.addSystemMessage(data);
        break;
        
      case 'notification':
        this.addNotification(data);
        break;
        
      default:
        console.log('Unknown message type:', data);
    }
    
    // Scroll ke bawah
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
  }
  
  addMessageToChat(data) {
    const messagesDiv = document.getElementById('messages');
    const messageElement = document.createElement('div');
    
    // Check if message is from current user
    const isCurrentUser = data.userId === this.userId;
    
    messageElement.className = `message ${isCurrentUser ? 'message-outgoing' : 'message-incoming'}`;
    
    // Format waktu
    const time = new Date(data.timestamp).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
    
    messageElement.innerHTML = `
      <div class="message-header">
        <strong class="message-user">${data.user}</strong>
        <span class="message-time">${time}</span>
      </div>
      <div class="message-content">${this.escapeHtml(data.message)}</div>
    `;
    
    messagesDiv.appendChild(messageElement);
    
    // Notifikasi sound (hanya untuk incoming message)
    if (!isCurrentUser) {
      this.playNotificationSound();
    }
  }
  
  addSystemMessage(data) {
    const messagesDiv = document.getElementById('messages');
    const messageElement = document.createElement('div');
    
    messageElement.className = 'message system';
    messageElement.innerHTML = `
      <div class="system-message">
        <span class="system-icon">ℹ️</span>
        <span class="system-text">${data.message}</span>
      </div>
    `;
    
    messagesDiv.appendChild(messageElement);
  }
  
  addNotification(data) {
    const messagesDiv = document.getElementById('messages');
    const messageElement = document.createElement('div');
    
    messageElement.className = 'message notification';
    messageElement.innerHTML = `
      <div class="notification-message">
        ${data.message}
      </div>
    `;
    
    messagesDiv.appendChild(messageElement);
    this.showNotification(data.message, 3000);
  }
  
  updateConnectionStatus(status) {
    const statusElement = document.getElementById('connection-status');
    const reconnectBtn = document.getElementById('reconnect-btn');
    
    switch (status) {
      case 'connected':
        statusElement.textContent = '🟢 Terhubung';
        statusElement.className = 'status-connected';
        reconnectBtn.style.display = 'none';
        break;
        
      case 'connecting':
        statusElement.textContent = '🟡 Menghubungkan...';
        statusElement.className = 'status-connecting';
        reconnectBtn.style.display = 'none';
        break;
        
      case 'disconnected':
        statusElement.textContent = '🔴 Terputus';
        statusElement.className = 'status-disconnected';
        reconnectBtn.style.display = 'inline-block';
        break;
        
      case 'error':
        statusElement.textContent = '⚠️ Error';
        statusElement.className = 'status-error';
        reconnectBtn.style.display = 'inline-block';
        break;
    }
    
    this.updateOnlineStatus();
  }
  
  updateOnlineStatus() {
    const onlineStatus = document.getElementById('online-status');
    if (onlineStatus) {
      onlineStatus.textContent = this.isConnected ? 'Online' : 'Offline';
    }
  }
  
  showNotification(message, duration = 3000) {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = 'notification-toast';
    notification.textContent = message;
    
    // Add to container
    const container = document.getElementById('notifications') || document.body;
    container.appendChild(notification);
    
    // Remove after duration
    setTimeout(() => {
      notification.classList.add('fade-out');
      setTimeout(() => {
        if (notification.parentNode) {
          notification.parentNode.removeChild(notification);
        }
      }, 300);
    }, duration);
  }
  
  playNotificationSound() {
    // Create a simple notification sound
    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.value = 800;
      oscillator.type = 'sine';
      
      gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.1);
    } catch (error) {
      console.log('Audio context not supported');
    }
  }
  
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}

// Initialize chat when page loads
document.addEventListener('DOMContentLoaded', () => {
  window.chatApp = new LiveChat();
  
  // Focus ke input message
  setTimeout(() => {
    document.getElementById('message-input').focus();
  }, 100);
});