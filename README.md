# restoQi (Restoran App)

restoQi adalah aplikasi mobile untuk mengelola restoran, termasuk **menu**, **pesanan/pemesanan**, dan **laporan**. Dibangun menggunakan **Expo + React Native + Expo Router** dan terhubung ke **Firebase (Firestore)**.

> Catatan: Project ini menggunakan struktur `app/` (Expo Router) dan logika bisnis di `src/features/`.

## Fitur

- **Dashboard**: ringkasan informasi restoran
- **Menu**: lihat & kelola daftar menu (termasuk sinkronisasi foto/unsplash jika diaktifkan di UI)
- **Pemesanan**: input/kelola pesanan dan detail item
- **Laporan**: rekap pesanan berdasarkan rentang waktu

## Tech Stack

- **Expo**
- **React Native**
- **Expo Router**
- **Firebase** (Firestore)

## Prasyarat

- Node.js (disarankan LTS)
- Akun Firebase + Firestore
- Android/iOS toolchain (untuk build native). Untuk mulai cepat bisa pakai **Expo Go** atau menjalankan web.

## Setup Lokal

1. Install dependency

```bash
npm install
```

2. Jalankan project

- Web
```bash
npm run web
```

- Android
```bash
npm run android
```

- iOS
```bash
npm run ios
```

Alternatif:
```bash
npx expo start
```

## Konfigurasi Firebase

Firebase diinisialisasi di file:

- `config/firebase.ts`

File tersebut menggunakan `initializeApp` lalu mengekspor `db` sebagai instance Firestore.

### Rekomendasi keamanan
Jika Anda ingin rilis publik, sebaiknya pindahkan konfigurasi sensitif ke environment variables (mis. `.env`) dan pastikan `.env` tidak di-commit (file `.gitignore` sudah mengabaikan `.env`).

## Struktur Folder (ringkas)

- `app/` : routing layar (Expo Router)
- `src/features/` : komponen & screen per modul
  - `dashboard/`
  - `menu/`
  - `orders/`
  - `laporan/`
- `services/` : service untuk akses data (mis. `restaurantService.ts`)
- `types/` : type model aplikasi

## Perintah Penting

- Reset template project (khusus setup awal)
```bash
npm run reset-project
```

- Lint
```bash
npm run lint
```

## Cara Menjalankan (ringkas)

1) `npm install`
2) `npm run android` (atau `npm run ios` / `npm run web`)
3) Scan QR dari terminal Expo untuk membuka aplikasi

---

Jika Anda butuh panduan konfigurasi Firebase sesuai project Anda, edit `config/firebase.ts` sesuai kredensial Firestore Anda (dan pastikan aturan keamanan sesuai kebutuhan). 

