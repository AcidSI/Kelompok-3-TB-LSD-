# TemuDosen

TemuDosen adalah aplikasi bimbingan akademik yang mengelola penjadwalan
konsultasi, plotting dosen pembimbing, logbook bimbingan, dan validasi
kelayakan sidang dalam satu alur terintegrasi.

Repository ini terdiri dari frontend React, REST API Node.js, database MySQL,
dan konfigurasi deployment berbasis Docker.

## Aplikasi live

Aplikasi TemuDosen yang telah di-deploy dapat diakses di:

**https://kelompok-3-tb-lsd.vercel.app**

> Gunakan akun demo dan password yang telah disiapkan pada environment
> deployment. Jangan gunakan data pribadi atau akademik sungguhan pada demo
> publik.

## Fitur utama

- **Admin:** mengelola akun, mengaktifkan atau menonaktifkan pengguna, plotting
  dosen pembimbing, dan riwayat pemindahan pembimbing.
- **Dosen:** membuka dan membatalkan slot konsultasi, menandai mahasiswa tidak
  hadir, serta menerima atau meminta revisi logbook.
- **Mahasiswa:** melihat slot dari dosen pembimbing, memesan slot, melihat
  jadwal, menulis dan mengirim ulang logbook, serta memantau progres ACC.
- **Prodi:** melihat rekap progres mahasiswa dan menentukan kelayakan sidang.
- API menggunakan autentikasi JWT, kontrol akses berbasis role, bcrypt, dan
  transaksi MySQL untuk pemesanan slot atomik.

## Teknologi

| Bagian | Teknologi |
| --- | --- |
| Frontend | React 19, Vite 8, React Router, Axios, Tailwind CSS |
| Backend | Node.js, Express 5, JWT, bcrypt, `mysql2/promise` |
| Database | MySQL 8 atau MariaDB 10.5+ |
| Deployment | Docker Compose, Caddy, HTTPS |

## Struktur project

```text
Kelompok-3-TB-LSD-/
├── README.md
└── temudosen/
    ├── backend/
    │   ├── db/          # Skema dan seed database
    │   ├── docs/        # Kontrak API
    │   ├── postman/     # Koleksi Postman
    │   ├── src/         # Route, controller, service, dan middleware
    │   └── tests/       # Pengujian unit dan alur API
    ├── frontend/
    │   └── src/
    │       ├── components/
    │       ├── pages/
    │       └── services/
    └── deploy/
        ├── compose.yaml
        ├── Caddyfile
        └── Dockerfile.*
```

## Prasyarat

- Node.js 20 atau lebih baru
- npm
- MySQL 8.0.16 atau lebih baru, atau MariaDB 10.5 atau lebih baru
- Docker dan Docker Compose untuk deployment berbasis container

## Menjalankan secara lokal

### 1. Siapkan database

Salin dan isi konfigurasi backend:

```powershell
cd temudosen/backend
Copy-Item .env.example .env
```

Pada `.env`, isi kredensial MySQL dan buat `JWT_SECRET` acak minimal 32
karakter:

```dotenv
NODE_ENV=development
PORT=3000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=temudosen
JWT_SECRET=ganti-dengan-rahasia-acak
SEED_DEMO_PASSWORD=ganti-password-demo
```

Buat `JWT_SECRET` dengan:

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Inisialisasi skema dari folder `backend`:

```powershell
$mysqlExe = Get-ChildItem 'C:\laragon\bin\mysql' -Filter mysql.exe -Recurse -File |
  Select-Object -First 1 -ExpandProperty FullName
cmd.exe /d /c "`"$mysqlExe`" -h 127.0.0.1 -P 3306 -u root -p < db\schema.sql"
```

Perintah tersebut hanya contoh untuk Laragon. Jika `mysql` sudah tersedia di
`PATH` atau di macOS/Linux, jalankan:

```sh
mysql -h 127.0.0.1 -P 3306 -u root -p < db/schema.sql
```

### 2. Jalankan backend

```powershell
cd temudosen/backend
npm ci
npm run dev
```

Backend tersedia di `http://localhost:3000`. Pemeriksaan kesehatan dapat dibuka
di `http://localhost:3000/health`.

Untuk membuat akun dan data demo lokal:

```powershell
npm run db:seed
```

### 3. Jalankan frontend

Buka terminal baru:

```powershell
cd temudosen/frontend
npm ci
npm run dev
```

Frontend tersedia di alamat yang ditampilkan Vite, biasanya
`http://localhost:5173`.

Untuk backend dengan alamat lain, buat `.env` pada folder `frontend`:

```dotenv
VITE_API_URL=http://localhost:3000
```

## Akun demo

Nilai password akun demo berasal dari `SEED_DEMO_PASSWORD` dan tidak disimpan
di repository. Setelah seed dijalankan, akun berikut tersedia:

| Email | Role |
| --- | --- |
| `admin@temudosen.test` | ADMIN |
| `budi@temudosen.test` | DOSEN |
| `siti@temudosen.test` | DOSEN |
| `prodi@temudosen.test` | PRODI |
| `andi@temudosen.test` | MAHASISWA |
| `dina@temudosen.test` | MAHASISWA |
| `rafi@temudosen.test` | MAHASISWA |

Data demo hanya untuk development dan pengujian, bukan untuk production.

## Pengujian

Dari folder backend:

```sh
npm test
```

Untuk pengujian alur API lengkap, pastikan MySQL, skema, dan seed development
sudah tersedia:

```sh
npm run db:seed
npm run test:api
```

Untuk memeriksa frontend:

```sh
cd temudosen/frontend
npm run lint
npm run build
```

## Dokumentasi tambahan

- [Dokumentasi backend](./temudosen/backend/README.md)
- [Kontrak API](./temudosen/backend/docs/API.md)
- [Koleksi Postman](./temudosen/backend/postman/TemuDosen.postman_collection.json)
- [Dokumentasi frontend](./temudosen/frontend/README.md)
- [Deployment Docker/Caddy](./temudosen/deploy/README.md)
- [Deployment Railway](./temudosen/deploy/README-railway.md)

## Deployment dengan Docker

Konfigurasi deployment menjalankan MySQL, API, dan frontend/Caddy dengan satu
Docker Compose project:

```powershell
cd temudosen/deploy
Copy-Item .env.example .env
# Isi domain dan semua nilai rahasia pada .env
docker compose config --quiet
docker compose up -d --build
```

Skema database dibuat otomatis pada volume MySQL pertama kali. Untuk seed demo:

```sh
docker compose run --rm -e NODE_ENV=development api npm run db:seed
```

Gunakan hanya data sintetis pada deployment publik. Jangan commit file `.env`
atau nilai password ke repository.
