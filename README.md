# Business Operations Workspace

Aplikasi full-stack Next.js untuk monitoring pekerjaan mingguan dan KPI Dept. Business Operation, PT Anemone Educipta Investa. Mencakup dashboard eksekutif, weekly board Senin–Sabtu, daftar tugas dengan validasi SPV, serta monitoring dan ekspor KPI.

## Stack

- Next.js 14 (App Router) + TypeScript
- Tailwind CSS + Lucide React
- Neon Serverless PostgreSQL (`@neondatabase/serverless`)
- Drizzle ORM + Drizzle Kit
- Autentikasi sesi cookie (HMAC-signed, password di-hash dengan scrypt)

## Menjalankan Aplikasi

```bash
npm install
```

Salin `.env.example` menjadi `.env.local`, lalu isi:

```env
DATABASE_URL="postgresql://user:password@host/database?sslmode=require"
AUTH_SECRET="ganti-dengan-secret-acak"
```

`DATABASE_URL` dapat diambil dari dashboard project Neon. Next.js memprioritaskan `.env.local` di atas `.env`. Di Vercel, isi variabel yang sama melalui **Project Settings → Environment Variables**.

```bash
npm run dev
```

Buka `http://localhost:3000/login`.

1. Klik **Reset / Seed Data Awal** untuk membuat tabel dan mengisi data demo.
2. Gunakan **Quick Demo Login**, atau login manual dengan password `123456`.
3. Setelah data ada, tombol seed akan meminta konfirmasi sekali lagi jika ingin reset total.

Opsional, tabel juga bisa dibuat lebih dulu dengan:

```bash
npm run db:push
```

## Akun Demo

Semua password: `123456`

| Role | Nama | Email | Cakupan |
| --- | --- | --- | --- |
| HOD | Bapak Hendra Wijaya | hendra.wijaya@corp.id | Semua Sub-Dept |
| SPV | Ibu Clarissa Putri | clarissa.fin@corp.id | Finance & Tax |
| SPV | Bapak Dimas Pratama | dimas.acc@corp.id | Accounting |
| SPV | Bapak Bagus Santoso | bagus.wh@corp.id | Warehouse |
| Staff | Sari Rahmawati | sari.fin@corp.id | Finance |
| Staff | Rizky Ramadhan | rizky.fin@corp.id | Finance |
| Staff | Nadia Kusuma | nadia.tax@corp.id | Tax |
| Staff | Kevin Tanuwijaya | kevin.acc@corp.id | Accounting |
| Staff | Maya Lestari | maya.acc@corp.id | Accounting |
| Staff | Mr Angga | angga.wh@corp.id | Warehouse |
| Staff | Mr Ron | ron.wh@corp.id | Warehouse |
| Staff | Mr Rexa | rexa.wh@corp.id | Warehouse |

## Fitur

- `/login` — form email/password, quick demo login per role, seed data.
- `/dashboard` — metrik mingguan, perbandingan KPI Sub-Dept untuk HOD, tugas prioritas Deep Work, antrean review.
- `/weekly` — matriks staff × Senin–Sabtu, penambahan tugas per sel oleh SPV/HOD, update status/catatan/bukti oleh staff.
- `/tasks` — filter minggu, Sub-Dept, prioritas, status, pencarian, serta modal validasi dan penilaian.
- `/kpi` — skor KPI otomatis dan ekspor CSV.

## Rumus KPI

```text
Skor Akhir = (50% × Completion Rate)
           + (30% × On-Time Delivery)
           + (20% × Quality Score)
```

- Completion per status: Approved = 100, Submitted = 80, In Progress = 35, To Do = 0. Revisi dihitung 35.
- On-Time dan Quality dihitung dari tugas yang sudah direview SPV.

## API

- `GET /api/health` — cek koneksi `SELECT 1` ke Neon.
- `GET /api/seed` dan `POST /api/seed` — seed idempotent (wajib login sebagai HOD, kecuali database masih kosong untuk bootstrap awal). Reset total: `/api/seed?reset=true` atau body `{ "reset": true }`.
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `POST /api/tasks`
- `PATCH /api/tasks/:id`
- `GET /api/kpi/export`

Middleware hanya membatasi halaman aplikasi (`/dashboard`, `/weekly`, `/tasks`, `/kpi`). `/login` dan `/api/health` sengaja tetap dapat diakses; `/api/seed` dilindungi oleh sesi HOD di dalam route-nya.

## Build & Lint

```bash
npm run lint
npm run build
```

> Catatan: seed/reset hanya dapat dijalankan oleh HOD yang login (atau saat database masih kosong). `AUTH_SECRET` wajib diset di production; tanpa itu aplikasi menolak membuat/verifikasi sesi.
