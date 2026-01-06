# Bun Live Chat

Aplikasi chat real-time sederhana yang dibangun di atas runtime Bun menggunakan WebSocket native.

## Fitur
- 🚀 Performa tinggi dengan `Bun.serve`
- 📡 WebSocket untuk komunikasi real-time
- 💬 Chat Publik (Broadcast ke semua user)
- 🔔 Notifikasi Join/Leave
- 📱 Tampilan Responsif

## Cara Menjalankan

1.  **Pastikan Bun terinstal**
    Jika belum, jalankan:
    ```bash
    curl -fsSL [https://bun.sh/install](https://bun.sh/install) | bash
    ```

2.  **Jalankan Server**
    Di terminal, arahkan ke folder proyek dan jalankan:
    ```bash
    bun run server.js
    ```

3.  **Buka Aplikasi**
    Buka browser dan akses:
    `http://localhost:3000`

## Struktur File
- `server.js`: Backend (HTTP & WebSocket server).
- `client.js`: Logika frontend (WebSocket client).
- `index.html` & `style.css`: UI aplikasi.