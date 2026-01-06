// server.js
import { serve, file } from "bun";

const PORT = 3000;
const TOPIC = "global-chat";

const server = serve({
  port: PORT,
  
  // Handler untuk HTTP Requests (Serve file frontend)
  async fetch(req, server) {
    const url = new URL(req.url);

    // Upgrade koneksi HTTP ke WebSocket jika path adalah /ws
    if (url.pathname === "/ws") {
      const success = server.upgrade(req, {
        // Data awal untuk setiap klien (disimpan di ws.data)
        data: { 
          username: "Anonymous", 
          joinedAt: Date.now() 
        },
      });
      return success ? undefined : new Response("WebSocket upgrade failed", { status: 400 });
    }

    // Routing sederhana untuk file statis
    let filePath;
    if (url.pathname === "/") filePath = "./index.html";
    else if (url.pathname === "/style.css") filePath = "./style.css";
    else if (url.pathname === "/client.js") filePath = "./client.js";
    else return new Response("Not Found", { status: 404 });

    return new Response(file(filePath));
  },

  // Handler untuk WebSocket
  websocket: {
    open(ws) {
      // Subscribe client ke topic global
      ws.subscribe(TOPIC);
    },

    message(ws, message) {
      const parsedMessage = JSON.parse(message);

      // Handle tipe pesan
      switch (parsedMessage.type) {
        case "join":
          ws.data.username = parsedMessage.username;
          // Broadcast notifikasi user bergabung
          server.publish(TOPIC, JSON.stringify({
            type: "system",
            content: `${ws.data.username} bergabung ke chat!`,
            timestamp: new Date().toLocaleTimeString()
          }));
          break;

        case "chat":
          // Broadcast pesan chat ke semua user (termasuk pengirim)
          server.publish(TOPIC, JSON.stringify({
            type: "chat",
            username: ws.data.username,
            content: parsedMessage.content,
            timestamp: new Date().toLocaleTimeString(),
            isMe: false // Frontend akan membedakan ini nanti
          }));
          break;
      }
    },

    close(ws) {
      // Broadcast notifikasi user keluar jika user sudah set nama
      if (ws.data.username !== "Anonymous") {
        server.publish(TOPIC, JSON.stringify({
          type: "system",
          content: `${ws.data.username} meninggalkan chat.`,
          timestamp: new Date().toLocaleTimeString()
        }));
      }
      ws.unsubscribe(TOPIC);
    }
  },
});

console.log(`🚀 Server live chat berjalan di http://localhost:${PORT}`);
console.log(`📡 WebSocket server aktif di ws://localhost:${PORT}/ws`);