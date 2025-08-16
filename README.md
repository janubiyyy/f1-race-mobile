# F1 Race (Expo / React Native) + Drag & Drop Container
# Technical Test Tasya Khaerani Janubiya
Simulasi balapan F1 berbasis **data OpenF1** + halaman **Drag & Drop** untuk simulasi penyusunan barang di mobil kontainer. Dibangun dengan **Expo (React Native + TypeScript)**.

## ✨ Fitur

- Ambil 3 pembalap acak dari `GET https://api.openf1.org/v1/drivers?session_key=latest`
- Update kecepatan tiap detik via polling `car_data` (fallback 150–350 km/h jika kosong)
- Track 5000 m, progress real-time, hasil berdasarkan waktu tercepat
- Pit Stop realistis (10% tiap 10 detik, berhenti 3–5 detik)
- Replay setelah finish
- Halaman Drag & Drop: mencegah overlap & simpan posisi (AsyncStorage)
- State global: **Context API + hooks**, TypeScript strict, cleanup interval aman

## 📦 Tech Stack

- Expo / React Native (TypeScript)
- Context API (tanpa state lib pihak ketiga)
- Fetch OpenF1 API

## 🚀 Menjalankan di Android Emulator (Windows)

**Prasyarat:**

- Node 18+
- Android Studio + Android Virtual Device (AVD)
- Expo CLI (opsional)

**Langkah:**

```bash
npm install
# jalankan emulator Android via Android Studio terlebih dahulu
npm run android
```
