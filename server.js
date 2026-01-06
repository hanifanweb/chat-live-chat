// server.js
console.log("🚀 Starting Bun Live Chat Server...");

// Port dari environment variable (Railway akan set otomatis)
const PORT = process.env.PORT || 3000;
const HOSTNAME = "0.0.0.0"; // Penting untuk Railway

// Simpan semua koneksi WebSocket aktif
const clients = new Set();

const server = Bun.serve({
  port: PORT,
  hostname: HOSTNAME,
  
  fetch(req, server) {
    const url = new URL(req.url);
    
    // Handle WebSocket upgrade
    if (url.pathname === "/ws") {
      console.log("🔌 WebSocket connection requested");
      
      // Upgrade ke WebSocket
      const success = server.upgrade(req, {
        data: {
          id: Date.now() + Math.random().toString(36).substr(2, 9),
          joinedAt: new Date().toISOString()
        }
      });
      
      if (success) {
        console.log("✅ WebSocket upgrade successful");
        return undefined; // Upgrade berhasil, tidak perlu response HTTP
      }
      
      return new Response("WebSocket upgrade failed", { status: 400 });
    }
    
    // Serve file statis berdasarkan path
    switch (url.pathname) {
      case "/":
        return new Response(Bun.file("index.html"), {
          headers: { "Content-Type": "text/html" }
        });
        
      case "/client.js":
        return new Response(Bun.file("client.js"), {
          headers: { "Content-Type": "application/javascript" }
        });
        
      case "/style.css":
        return new Response(Bun.file("style.css"), {
          headers: { "Content-Type": "text/css" }
        });
        
      case "/health":
        return new Response(JSON.stringify({
          status: "healthy",
          clients: clients.size,
          uptime: process.uptime()
        }), {
          headers: { "Content-Type": "application/json" }
        });
        
      default:
        return new Response("404 - Not Found", { status: 404 });
    }
  },
  
  websocket: {
    // Ketika message diterima
    message(ws, message) {
      try {
        const data = JSON.parse(message);
        const broadcastData = JSON.stringify({
          ...data,
          id: ws.data.id,
          timestamp: new Date().toISOString()
        });
        
        // Broadcast ke semua client kecuali sender
        for (const client of clients) {
          if (client !== ws && client.readyState === WebSocket.OPEN) {
            client.send(broadcastData);
          }
        }
        
        console.log(`📨 Message from ${ws.data.id}: ${data.message}`);
      } catch (error) {
        console.error("❌ Error parsing message:", error);
      }
    },
    
    // Ketika koneksi terbuka
    open(ws) {
      clients.add(ws);
      console.log(`✅ Client connected: ${ws.data.id}`);
      console.log(`👥 Total clients: ${clients.size}`);
      
      // Kirim welcome message ke client baru
      const welcomeMsg = JSON.stringify({
        type: "system",
        user: "System",
        message: `Selamat datang! Anda adalah user #${clients.size}`,
        timestamp: new Date().toISOString()
      });
      ws.send(welcomeMsg);
      
      // Notifikasi ke semua client bahwa user baru bergabung
      const joinNotification = JSON.stringify({
        type: "notification",
        user: "System",
        message: `🟢 User ${ws.data.id.slice(0, 8)} bergabung ke chat`,
        timestamp: new Date().toISOString()
      });
      
      broadcast(joinNotification, ws);
    },
    
    // Ketika koneksi ditutup
    close(ws, code, reason) {
      clients.delete(ws);
      console.log(`❌ Client disconnected: ${ws.data.id}`);
      console.log(`👥 Total clients: ${clients.size}`);
      
      // Notifikasi ke semua client bahwa user keluar
      if (clients.size > 0) {
        const leaveNotification = JSON.stringify({
          type: "notification",
          user: "System",
          message: `🔴 User ${ws.data.id.slice(0, 8)} meninggalkan chat`,
          timestamp: new Date().toISOString()
        });
        
        broadcast(leaveNotification);
      }
    },
    
    // Handle WebSocket error
    drain(ws) {
      console.log(`⚠️ WebSocket backpressure: ${ws.data.id}`);
    }
  }
});

// Fungsi helper untuk broadcast message
function broadcast(message, excludeWs = null) {
  for (const client of clients) {
    if (client !== excludeWs && client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  }
}

// Tangani process shutdown
process.on('SIGINT', () => {
  console.log('🛑 Shutting down server...');
  
  // Tutup semua koneksi WebSocket
  for (const client of clients) {
    client.close(1001, "Server shutdown");
  }
  
  server.stop();
  process.exit(0);
});

console.log(`🚀 Server running at http://${server.hostname}:${server.port}`);
console.log(`🌐 WebSocket endpoint: ws://${server.hostname}:${server.port}/ws`);
console.log(`📡 Health check: http://${server.hostname}:${server.port}/health`);