# Backend TemuDosen

REST API ini dibangun menggunakan Node.js, Express, MySQL, dan `mysql2/promise`.

## Persyaratan

- Node.js versi 20 atau lebih baru
- MySQL versi 8.0.16 atau lebih baru (skema proyek juga mendukung MariaDB 10.5+)

## Penyiapan lokal

1. Salin `.env.example` menjadi `.env`, lalu isi kredensial database. File
   `.env` tidak dibuat otomatis oleh aplikasi atau perintah seed dan memang
   tidak disimpan di repositori; buat file ini sebelum menjalankan API atau
   seed.
2. Ganti `JWT_SECRET` dengan nilai acak minimal 32 karakter. Buat nilai acak dengan perintah:

   ```sh
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

3. Buat tabel database. Di Windows dengan Laragon, jalankan dari folder
   `backend` di PowerShell. PowerShell tidak mendukung operator input
   redirection `<`; perintah berikut meneruskan redirection ke `cmd.exe` dan
   mencari `mysql.exe` pada instalasi Laragon:

   ```powershell
   $mysqlExe = Get-ChildItem 'C:\laragon\bin\mysql' -Filter mysql.exe -Recurse -File |
     Select-Object -First 1 -ExpandProperty FullName
   if (-not $mysqlExe) { throw 'mysql.exe tidak ditemukan di C:\laragon\bin\mysql' }
   cmd.exe /d /c "`"$mysqlExe`" -h 127.0.0.1 -P 3306 -u root -p < db\schema.sql"
   ```

   Saat diminta, masukkan password MySQL untuk `root` (jika kosong, tekan
   Enter). Jika Laragon dipasang di lokasi lain, sesuaikan direktori pencarian.
   Di macOS/Linux atau jika `mysql` sudah ada di `PATH`, gunakan:

   ```sh
   mysql -h 127.0.0.1 -P 3306 -u root -p < db/schema.sql
   ```

   Skema akan membuat database `temudosen` jika belum ada dan tidak menghapus
   data yang sudah tersimpan. Jangan gunakan data seed demo di lingkungan
   produksi.

4. Pasang dependensi dan jalankan API:

   ```sh
   npm install
   npm run dev
   ```

5. Untuk membuat akun demo lokal, atur `NODE_ENV=development` dan
   `SEED_DEMO_PASSWORD` di `.env`, lalu jalankan:

   ```sh
   npm run db:seed
   ```

   Seed hanya dapat dijalankan di lingkungan development. Seed tidak mengubah
   password akun yang sudah ada.

   Password seed harus memiliki minimal 8 byte. Bungkus seluruh nilai
   `SEED_DEMO_PASSWORD` dengan tanda kutip ganda jika mengandung `#` atau
   spasi. Tanpa kutip, `#` dapat diperlakukan sebagai awal komentar dalam file
   `.env`, sehingga password yang dibaca bisa terpotong. Contoh:

   ```dotenv
   SEED_DEMO_PASSWORD="contoh#password"
   ```

`BCRYPT_ROUNDS` memakai default `12` dan hanya menerima bilangan bulat `10`
sampai `15`.

## Akun demo

Seed membuat akun berikut:

- `admin@temudosen.test` (ADMIN)
- `budi@temudosen.test` (DOSEN)
- `siti@temudosen.test` (DOSEN)
- `prodi@temudosen.test` (PRODI)
- `andi@temudosen.test` (MAHASISWA)
- `dina@temudosen.test` (MAHASISWA)
- `rafi@temudosen.test` (MAHASISWA)

Password akun demo menggunakan nilai `SEED_DEMO_PASSWORD`. Nilai ini tidak
disimpan di repositori. Akun dan data contoh hanya untuk pengujian lokal,
bukan untuk produksi.

Pada database baru, seed memasangkan Andi dan Dina dengan Budi, serta Rafi
dengan Siti. Seed juga membuat delapan logbook berstatus ACC untuk Andi dan
Rafi (masing-masing 8/8), serta dua logbook ACC dan satu REVISI untuk Dina
(2/8). Data progres contoh hanya dibuat jika mahasiswa tersebut belum memiliki
riwayat booking. Seed tidak menimpa slot, logbook, atau password yang sudah
ada.

## API

Semua respons menggunakan JSON. Format respons error adalah
`{ "pesan": "...", "kode": "..." }`. Endpoint yang dilindungi memerlukan header
`Authorization: Bearer <token>`.

Rincian body request, bentuk respons, dan error tiap endpoint tersedia di
[Kontrak API](./docs/API.md).

### Pengujian dengan Postman

Koleksi siap impor tersedia di
[TemuDosen.postman_collection.json](./postman/TemuDosen.postman_collection.json).
Di Postman, pilih **Import** lalu pilih file tersebut. Buka **Variables** pada
koleksi dan isi `demoPassword` dengan password yang digunakan saat menjalankan
seed. Jika API tidak berjalan di `http://localhost:3000`, ubah `baseUrl`.
Request `Buat akun mahasiswa` juga memerlukan `testStudentEmail` dan
`testStudentNim` yang belum pernah dipakai; NIM harus 10 digit.

Jalankan request login untuk setiap role terlebih dahulu. Token dan ID akun
mahasiswa/dosen akan disimpan otomatis sebagai variabel koleksi. Request lain
yang memakai ID hasil data membutuhkan ID terkait; ambil dari respons atau
jalankan request daftar yang relevan. Hindari **Run collection** untuk seluruh
request sekaligus: beberapa aksi memerlukan urutan, data prasyarat, atau waktu
sesi tertentu.

Urutan dasar:

1. Pastikan MySQL, skema, seed development, dan API sudah berjalan. Petunjuk
   tersedia di bagian Penyiapan lokal.
2. Jalankan `Cek kesehatan API dan database`.
3. Login Admin, Dosen, Mahasiswa, dan Prodi.
4. Jalankan request GET untuk melihat data dan mengisi variabel ID.
   `mahasiswaId` mengacu pada mahasiswa yang login (akun demo Andi);
   `testStudentId` dipakai untuk pengujian plotting dan akun mahasiswa baru.
5. Untuk booking, mahasiswa harus memiliki plotting aktif dan slot tersedia
   dari dosen pembimbingnya. Ambil `availableSlotId` dari request slot, lalu
   kirim booking.
6. Logbook hanya bisa dibuat setelah sesi dimulai. ACC/Revisi memerlukan
   logbook berstatus `MENUNGGU_ACC`; kirim ulang hanya menerima status `REVISI`.
7. Validasi `LAYAK_SIDANG` membutuhkan minimal delapan logbook ACC.

Request yang mengubah atau membatalkan data dapat memengaruhi data lokal.
Gunakan database development, bukan database produksi.

| Metode | Endpoint | Role | Keterangan |
| --- | --- | --- | --- |
| POST | `/auth/login` | Publik | Memeriksa kredensial dan mengembalikan token akses |
| POST | `/auth/logout` | Publik | Mengakhiri sesi token di sisi klien |
| GET | `/auth/me` | Semua pengguna terautentikasi | Mengembalikan data akun yang sedang digunakan |
| GET | `/admin/users` | ADMIN | Melihat daftar akun; mendukung filter `role`, `status_aktif`, `limit`, dan `offset` |
| POST | `/admin/users` | ADMIN | Membuat akun DOSEN, MAHASISWA, atau PRODI |
| PUT | `/admin/users/:id` | ADMIN | Mengubah nama, email, dan identitas sesuai role |
| PATCH | `/admin/users/:id/status` | ADMIN | Mengaktifkan atau menonaktifkan akun |
| GET | `/admin/plotting` | ADMIN | Melihat plotting pembimbing yang aktif |
| POST | `/admin/plotting` | ADMIN | Menetapkan dosen pembimbing untuk pertama kali |
| POST | `/admin/plotting/:mhsId/pindah` | ADMIN | Memindahkan mahasiswa ke dosen pembimbing lain |
| GET | `/admin/plotting/riwayat` | ADMIN | Melihat riwayat plotting yang sudah tidak aktif |
| GET | `/admin/plotting/belum-diplot` | ADMIN | Melihat mahasiswa aktif yang belum memiliki plotting aktif |
| GET | `/dosen/slot?status=TERSEDIA` | DOSEN | Melihat slot milik dosen; filter status bersifat opsional |
| POST | `/dosen/slot` | DOSEN | Membuat slot konsultasi mendatang dengan `waktu_mulai` berformat lokal `YYYY-MM-DD HH:mm[:ss]` |
| PATCH | `/dosen/slot/:id/batal` | DOSEN | Membatalkan slot tersedia atau dipesan minimal 2 jam sebelum waktu mulai |
| PATCH | `/dosen/slot/:id/tidak-hadir` | DOSEN | Menandai mahasiswa tidak hadir setelah waktu mulai, jika belum ada logbook dan dosen masih menjadi pembimbing aktif |
| GET | `/dosen/logbook?status_acc=MENUNGGU_ACC` | DOSEN | Melihat logbook dari slot milik dosen; `bisa_review` hanya true untuk logbook yang menunggu dari pembimbing aktif |
| PATCH | `/dosen/logbook/:id/review` | DOSEN | Meninjau logbook dengan keputusan `ACC` atau `REVISI`; ACC menyelesaikan slot |
| GET | `/mahasiswa/slot` | MAHASISWA | Melihat slot mendatang yang tersedia dari pembimbing aktif |
| GET | `/mahasiswa/sesi` | MAHASISWA | Melihat sesi yang sudah dipesan atau telah berlangsung |
| GET | `/mahasiswa/logbook` | MAHASISWA | Melihat riwayat logbook milik sendiri |
| GET | `/mahasiswa/progres` | MAHASISWA | Melihat jumlah logbook ACC dan status validasi Prodi |
| POST | `/mahasiswa/slot/:id/booking` | MAHASISWA | Memesan slot secara atomik |
| GET | `/mahasiswa/notifikasi` | MAHASISWA | Melihat slot yang dibatalkan dosen |
| POST | `/mahasiswa/logbook` | MAHASISWA | Membuat logbook untuk slot miliknya setelah sesi dimulai |
| PUT | `/mahasiswa/logbook/:id` | MAHASISWA | Mengirim ulang logbook berstatus `REVISI` |
| GET | `/prodi/rekap?dosen_id=2&status_validasi_prodi=BELUM_LAYAK` | PRODI | Melihat progres mahasiswa; kedua filter bersifat opsional |
| GET | `/prodi/mahasiswa/:id` | PRODI | Melihat progres mahasiswa dan riwayat logbook |
| PUT | `/prodi/validasi/:mhsId` | PRODI | Mengatur `status_layak`; `LAYAK_SIDANG` memerlukan minimal 8 logbook ACC |
| GET | `/health` | Publik | Memeriksa koneksi API dan database |

Role akun tidak dapat diubah melalui endpoint pembaruan pengguna. Password
akun diberikan saat akun dibuat dan hanya disimpan dalam bentuk hash bcrypt.

Server otomatis menandai slot yang sudah dipesan tetapi belum memiliki logbook
sebagai `TIDAK_HADIR` jika sudah lewat lebih dari 24 jam sejak waktu mulai.
Pemeriksaan dijalankan saat server mulai dan setiap 5 menit. Dosen juga dapat
menandai mahasiswa tidak hadir secara manual setelah waktu sesi dimulai, jika
belum ada logbook dan dosen masih menjadi pembimbing aktif mahasiswa. API tidak
menyediakan endpoint untuk membatalkan status tidak hadir.

Validasi Prodi menerima `catatan_prodi` sebagai isian opsional:

```json
{
  "status_layak": "LAYAK_SIDANG",
  "catatan_prodi": "Persyaratan sidang telah terpenuhi."
}
```

Permintaan `LAYAK_SIDANG` ditolak dengan HTTP 409 jika jumlah logbook berstatus
`ACC` kurang dari delapan. Status `BELUM_LAYAK` tetap dapat disimpan, berapa
pun jumlah logbook ACC mahasiswa.

## Pengujian

Jalankan tes unit/validasi dengan:

```sh
npm test
```

Tes API memerlukan MySQL lokal yang sudah diinisialisasi dengan `db/schema.sql`
serta akun development. Untuk menyiapkan akun dan menjalankan tes alur lengkap:

```powershell
$env:NODE_ENV = 'development'
npm run db:seed
npm run test:api
```

`test:api` menjalankan alur autentikasi, Admin, plotting, slot dan race booking,
logbook, pembatalan, tidak hadir, Prodi, serta pemeriksaan role. Tes membuat
akun mahasiswa sementara dan menghapus data tes setelah selesai. Skrip Prodi
juga mengembalikan status validasi akun demo ke kondisi sebelumnya.

Untuk menguji agar beberapa permintaan booking bersamaan tidak memesan satu
slot lebih dari sekali, buat slot mendatang terlebih dahulu, lalu dapatkan
token mahasiswa. Atur variabel berikut di PowerShell dari folder backend:

```powershell
$env:API_URL = 'http://localhost:3000'
$env:STUDENT_TOKEN = '<token akses mahasiswa>'
$env:SLOT_ID = '<id slot yang tersedia>'
$env:REQUEST_COUNT = '12'
node tests/booking-race.js
```

Tes ini akan menggunakan slot tersebut. Hasil yang diharapkan adalah tepat
satu booking berhasil dan sebelas permintaan lainnya menerima konflik HTTP
`409`.
