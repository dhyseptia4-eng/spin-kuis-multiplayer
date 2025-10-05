# Spin Kuis Multiplayer (4 Pemain Tetap)

Aplikasi kuis roda (spin) multiplayer realtime menggunakan Node.js + Socket.IO.
Versi ini menggunakan **4 kolom pemain tetap** (nama, input jawaban, dan skor).

## Cara deploy cepat (Render)

1. Buat repository GitHub baru dan upload semua file dari folder ini.
2. Buka https://dashboard.render.com/new/web-service
3. Pilih "Connect a repository" → isi dengan repository GitHub kamu.
4. Build Command: `npm install`
5. Start Command: `node server.js`
6. Klik deploy dan tunggu sampai aktif.

Setelah server aktif, buka:
- Host: `https://YOUR_APP_URL/?room=main&host=1`
- Pemain: `https://YOUR_APP_URL/?room=main`

## Menjalankan secara lokal

1. Pastikan Node.js terinstal.
2. Jalankan:
```bash
npm install
node server.js
```
3. Buka `http://localhost:3000/?room=main&host=1` untuk host.
4. Buka `http://localhost:3000/?room=main` untuk pemain.
