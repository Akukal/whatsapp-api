# WhatsApp API (Baileys)

API server berbasis Node.js + Express yang memanfaatkan library [Baileys](https://github.com/WhiskeySockets/Baileys) untuk menghubungkan akun WhatsApp pribadi melalui protokol WhatsApp Web. Server ini menyediakan endpoint HTTP sederhana untuk:

- Mengelola sesi (status koneksi, QR code pairing, reset sesi).
- Mengirim pesan teks ke nomor tujuan.
- Memantau kesehatan service.

> **Catatan:** Ini memakai akun WhatsApp pribadi. Ikuti aturan penggunaan WhatsApp dan pahami risiko pemblokiran akun.

## Persiapan

1. **Dependency**
   ```powershell
   npm install
   ```
2. **File konfigurasi**
   Gandakan `.env.example` menjadi `.env` lalu sesuaikan:
   ```env
   PORT=3000
   ALLOWED_ORIGINS=http://localhost:5173
   SESSION_FOLDER=sessions
   BAILEYS_LOG_LEVEL=warn
   ```
3. **Jalankan server**
   ```powershell
   npm run dev
   # atau
   npm start
   ```

Saat server start pertama kali, Baileys akan menghasilkan QR code. Ambil QR tersebut melalui endpoint `GET /api/session/qr` atau lihat langsung di terminal, lalu scan dengan aplikasi WhatsApp (Linked Devices).

## Endpoint

| Method | Path | Deskripsi |
| --- | --- | --- |
| `GET` | `/health` | Health check sederhana. |
| `GET` | `/api/session/status` | Status koneksi WhatsApp + metadata QR. |
| `GET` | `/api/session/qr` | Ambil QR code terbaru (string). Gunakan generator QR pihak ketiga untuk men-scan. |
| `DELETE` | `/api/session` | Reset sesi (hapus kredensial & minta scan ulang). |
| `POST` | `/api/messages/send` | Kirim pesan teks. Body: `{ "phoneNumber": "+628123...", "message": "Hallo" }`. |

Respon sukses `POST /api/messages/send` berupa:
```json
{
  "success": true,
  "to": "628123456789@s.whatsapp.net",
  "messageId": "ABCD1234..."
}
```

## Struktur Proyek
```
src/
  config/            # konfigurasi environment & path sesi
  controllers/       # handler untuk request HTTP
  middleware/        # async wrapper, validator, error handler
  routes/            # definisi endpoint Express
  services/          # integrasi Baileys & logika WhatsApp
  utils/             # helper QR dan format nomor
```

## Tips Penggunaan
- **Nomor tujuan** harus mencakup kode negara (format mirip E.164). Contoh: `+6281234567890`.
- Setelah QR berhasil discan, endpoint `/api/session/qr` akan mengembalikan 404 karena sesi sudah aktif.
- Jika halaman Linked Devices menunjukkan perangkat tidak dikenal, gunakan `DELETE /api/session` lalu restart pairing.
- Simpan folder `sessions/` bila ingin mempertahankan login antar restart server.

## Lisensi
Dirilis di bawah lisensi ISC mengikuti `package.json`.
