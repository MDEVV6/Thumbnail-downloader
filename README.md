# Thumbnail Downloader Pro

Aplikasi web modern untuk mendownload thumbnail YouTube secara massal.

## Fitur
- **Download Massal**: Masukan banyak link sekaligus dan drowload dalam satu file ZIP.
- **Kualitas Tinggi**: Mengambil thumbnail resolusi tertinggi (MaxResDefault).
- **Desain Modern**: Antarmuka gelap (Dark Mode) dengan efek glassmorphism.
- **Support Shorts**: Mendukung link YouTube video biasa dan Shorts.

## Cara Menggunakan (Local)

### 📌 Cara Paling Mudah (Windows)
1. Cari file bernama **`start_app.bat`** di folder ini.
2. Klik dua kali file tersebut.
3. Aplikasi akan otomatis terbuka di browser Anda!

### Cara Manual (Python)
Jika cara diatas tidak berhasil, gunakan terminal:
1. Buka terminal/cmd di folder ini.
2. Ketik perintah:
   ```bash
   python -m http.server 8000
   ```
3. Buka browser dan kunjungi: [http://localhost:8000](http://localhost:8000)

### Cara Alternatif (Tanpa Server)
1. Klik ganda pada file `index.html`.
2. Aplikasi akan terbuka.
   *(Catatan: Fitur "Download ZIP" mungkin diblokir browser karena alasan keamanan, gunakan cara Server diatas untuk pengalaman terbaik).*

## 🌐 Cara Membuat Online (Live)
Ingin teman Anda bisa mengakses tool ini?
Lihat panduan lengkap di file **[DEPLOY.md](DEPLOY.md)** untuk cara upload ke internet gratis.

## Struktur File
- `index.html`: Struktur utama aplikasi.
- `style.css`: Styling dan desain antarmuka.
- `script.js`: Logika untuk memproses link dan mendownload gambar.
- `start_app.bat`: Script otomatis jalan.
- `DEPLOY.md`: Panduan upload ke internet.
