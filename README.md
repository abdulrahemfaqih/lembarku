# Lembar

Website pribadi untuk menyimpan jawaban latihan soal SKD dari buku, sehingga halaman buku tetap bersih dan riwayat pengerjaan tidak hilang.

## Fitur Utama
- Login Google menggunakan Better Auth. Jika `ALLOWED_EMAILS` diisi, akses dibatasi ke email tersebut; jika kosong, semua akun Google boleh masuk.
- Manajemen paket soal (TWK, TIU, TKP) dengan jumlah soal 1 sampai 500.
- Lembar pengerjaan ramah HP dan laptop dengan pintasan keyboard (`A`-`E`, panah, `R` ragu) dan grid nomor hingga 500 soal.
- Simpan otomatis lokal terlebih dahulu ke IndexedDB (terpisah per `user_id`), lalu sinkron berkelompok secara idempoten ke Neon PostgreSQL dengan retry otomatis.
- Review manual (TWK/TIU: benar/salah + opsi huruf jawaban benar; TKP: poin 1 sampai 5) dengan filter dan pintasan keyboard (`B`, `S`, `1`-`5`).
- Percobaan ulang tanpa menampilkan jawaban percobaan lama serta riwayat skor.
- Ekspor dan impor seluruh data dalam format JSON.

## Kebutuhan
- Node.js 20+
- Akun Neon PostgreSQL (disarankan region Singapore / `ap-southeast-1`)
- OAuth 2.0 Client ID dari Google Cloud Console

## Cara Menjalankan Lokal
1. Salin environment variable:
   ```bash
   cp .env.example .env.local
   ```
2. Isi nilai di `.env.local`:
   - `DATABASE_URL`: connection string PostgreSQL dari Neon
   - `BETTER_AUTH_SECRET`: string acak minimal 32 karakter (contoh: `openssl rand -base64 32`)
   - `BETTER_AUTH_URL`: `http://localhost:3000`
   - `GOOGLE_CLIENT_ID` dan `GOOGLE_CLIENT_SECRET`: dari Google Cloud Console
   - `ALLOWED_EMAILS`: opsional, daftar email yang diizinkan (dipisahkan koma). Jika kosong, semua akun Google boleh masuk.
3. Daftarkan Redirect URI di Google Cloud Console:
   - Lokal: `http://localhost:3000/api/auth/callback/google`
   - Produksi: `https://domainkamu.vercel.app/api/auth/callback/google`
4. Pasang dependensi:
   ```bash
   npm install
   ```
5. Dorong skema database ke Neon:
   ```bash
   npm run db:push
   ```
6. Jalankan server pengembangan:
   ```bash
   npm run dev
   ```

## Perintah Verifikasi
```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

## Deploy ke Vercel
1. Hubungkan repository ke Vercel. Region fungsi sudah diatur ke `sin1` (Singapura) di `vercel.json` agar dekat dengan database Neon Singapore.
2. Atur seluruh environment variable dari `.env.example` di dashboard Vercel. Pastikan `BETTER_AUTH_URL` menggunakan URL produksi `https://...`.
3. Tambahkan Authorized redirect URI produksi ke Google Cloud Console.
4. Jalankan migrasi atau `npm run db:push` terhadap database produksi Neon sebelum dipakai.
