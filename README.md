# Nabung Nisha

Aplikasi PWA (*Progressive Web App*) mobile-first untuk memantau pengeluaran rekening **Bank Mandiri (Livin')** secara otomatis dari email notifikasi transaksi (`noreply.livin@bankmandiri.co.id`) dan mengawal tabungan nikah dari **Rp 0** hingga target tercapai — dengan biaya server **Rp 0/bulan**.

---

## Fitur Utama

1. **Auto-Parser Email Livin' by Mandiri:**
   - Mendukung **Transfer BI Fast**, **QRIS**, **Top-up E-Wallet**, dan **Transfer Sesama Mandiri**.
   - **Otomatis melewati** email transaksi gagal (`Tidak Berhasil`).
   - **Anti-dobel** berdasarkan `No. Referensi` unik.
   - Memisahkan nominal pokok dan **biaya admin** (`Biaya Transfer` / `Biaya Transaksi`) untuk mendeteksi "bocor halus".
2. **Auto-Deteksi Tabungan Nikah (misal ke Superbank):**
   - Transfer keluar dari Mandiri ke tujuan yang mengandung kata kunci tabungan (default: `superbank`, `tabungan nikah`, `deposito`) otomatis dicatat sebagai **Setoran Tabungan Nikah**, bukan pengeluaran.
3. **1-Klik Gajian Masuk & Jatah Harian (*Daily Safe-to-Spend*):**
   - Karena gaji masuk Mandiri tidak punya notifikasi email, tersedia tombol cepat **Gajian Masuk** dengan nominal gaji default yang bisa diedit kalau ada lembur/bonus.
   - Menghitung **Jatah Harian** otomatis sampai tanggal gajian berikutnya dan mendukung mode **Siklus Gajian** maupun **Bulan Kalender**.
4. **Budget Kategori, Milestone Pos Nikah & Export CSV:**
   - Pasang pagu budget per kategori pengeluaran, pecah target nikah menjadi pos-pos biaya (*Mahar, KUA, Catering, dll.*), dan ekspor transaksi ke file CSV.
5. **UI/UX iPhone Native:**
   - Dilengkapi **Dark Mode**, **Sensor Saldo (Privacy Mode)**, **Layar PIN Numpad**, **Input Nominal Bertitik**, serta *incremental sync* cepat untuk Vercel.
6. **Siap Jalan Lokal & Cloud Gratis:**
   - Tanpa env Supabase, aplikasi otomatis memakai database JSON lokal (`data/local-db.json`) agar langsung bisa dicoba di laptop.
   - Siap di-deploy gratis ke **Vercel + Supabase + cron-job.org**.

---

## 1. Menjalankan Secara Lokal (Windows / Laragon)

```bash
npm install
npm test
npm run dev
```

Buka `http://localhost:3000` di browser (aktifkan mode mobile/iPhone di DevTools untuk tampilan terbaik).

> **Tip:** Kamu bisa langsung mengetes parser email tanpa koneksi Gmail dengan membuka menu **Transaksi → Tambah / Paste → Paste Email** lalu menempelkan teks email dari Livin' by Mandiri.

---

## 2. Setup Database Gratis di Supabase

1. Buat project gratis di [supabase.com](https://supabase.com).
2. Buka menu **SQL Editor → New Query**:
   - Jika database baru: salin seluruh isi [`supabase/schema.sql`](supabase/schema.sql) lalu **Run**.
   - Jika memperbarui dari v1 ke v2: salin seluruh isi [`supabase/migration_v2.sql`](supabase/migration_v2.sql) lalu **Run**.
3. Buka **Project Settings → API**, salin:
   - `Project URL` → isi ke `NEXT_PUBLIC_SUPABASE_URL`
   - `service_role` secret key → isi ke `SUPABASE_SERVICE_ROLE_KEY`
   Jm5XCzJYPKDKJbRv

   sandi app : misz rljc vahv byrm
---

## 3. Setup Gmail App Password (Untuk Auto-Sync Email Mandiri)

1. Buka akun Google (`myaccount.google.com`) → **Security (Keamanan)**.
2. Pastikan **2-Step Verification (Verifikasi 2 Langkah)** sudah aktif.
3. Cari menu **App passwords (Sandi aplikasi)**, buat baru dengan nama `Nabung Nisha`.
4. Salin 16 karakter sandi yang muncul (tanpa spasi) ke `GMAIL_APP_PASSWORD`, dan alamat Gmail-mu ke `GMAIL_USER`.

---

## 4. Deploy Gratis ke Vercel & Pasang Cron Otomatis

1. Push repository ini ke GitHub (pastikan `.env.local` tidak ikut ter-push).
2. Import repository di [vercel.com](https://vercel.com), lalu isi **Environment Variables**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `GMAIL_USER`
   - `GMAIL_APP_PASSWORD`
   - `APP_PIN` *(opsional, misal 6 digit PIN agar app tidak dibuka orang lain)*
   - `CRON_SECRET` *(acak panjang, untuk keamanan endpoint cron)*
3. Deploy. Setelah dapat domain `https://nama-app.vercel.app`:
   - Daftar gratis di [cron-job.org](https://cron-job.org).
   - Buat cronjob setiap 30 menit ke URL:
     `https://nama-app.vercel.app/api/sync/mandiri?secret=ISI_CRON_SECRET_KAMU`

---

## 5. Pasang di Home Screen iPhone (Seperti Aplikasi Asli)

1. Buka URL Vercel-mu di **Safari** iPhone.
2. Tap ikon **Share** (kotak dengan panah ke atas di bagian bawah).
3. Pilih **Add to Home Screen (Tambah ke Layar Utama)**.
4. Ikon **Nabung Nisha** akan muncul permanen di layar iPhone-mu dan terbuka *full-screen* tanpa bar Safari.
