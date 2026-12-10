# Kontrak API TemuDosen

Dokumen ini menjelaskan request, autentikasi, respons, dan error yang dipakai
frontend. Semua endpoint menggunakan awalan `http://localhost:3000` saat
dijalankan secara lokal, menerima dan mengembalikan JSON, kecuali jika
disebutkan lain.

## Autentikasi dan format respons

Login mengembalikan access token JWT. Sertakan token itu pada semua endpoint
terlindungi:

```http
Authorization: Bearer <token>
Content-Type: application/json
```

Sebagian besar respons sukses memakai properti `data`. Respons error memakai
format berikut:

```json
{
  "pesan": "Slot sudah dipesan mahasiswa lain.",
  "kode": "SLOT_ALREADY_BOOKED"
}
```

Kode HTTP yang umum:

| HTTP | Arti |
| --- | --- |
| 200 | Request berhasil |
| 201 | Data baru berhasil dibuat |
| 400 | Format atau nilai input tidak valid, atau aturan waktu tidak terpenuhi |
| 401 | Belum login, kredensial salah, atau token tidak valid/kedaluwarsa |
| 403 | Role tidak berhak mengakses data atau tindakan tersebut |
| 404 | Endpoint atau data tidak ditemukan |
| 409 | Konflik dengan status atau data saat ini, termasuk slot yang sudah dipesan |
| 422 | Relasi role ditolak oleh aturan database |
| 500 | Kesalahan server yang tidak terduga |

ID pada path adalah bilangan bulat positif. Role yang tersedia: `ADMIN`,
`DOSEN`, `MAHASISWA`, dan `PRODI`.

## Autentikasi

### `POST /auth/login` — publik

Request:

```json
{
  "email": "andi@temudosen.test",
  "password": "<password>"
}
```

Respons `200`:

```json
{
  "data": {
    "token": "<access-token>",
    "user": {
      "user_id": 12,
      "nama": "Andi Pratama",
      "email": "andi@temudosen.test",
      "role": "MAHASISWA",
      "no_identitas": "2211521001"
    }
  }
}
```

Error umum: `400 INVALID_EMAIL` atau `INVALID_PASSWORD`; `401
INVALID_CREDENTIALS`.

### `POST /auth/logout` — publik

Tidak memerlukan body atau token. JWT bersifat stateless, jadi klien harus
menghapus token dari penyimpanannya setelah menerima respons.

Respons `200`:

```json
{ "pesan": "Logout berhasil. Hapus token dari penyimpanan klien." }
```

### `GET /auth/me` — semua role, perlu token

Respons `200`: `{ "data": { "user_id", "nama", "email", "role", "no_identitas" } }`.
Token tidak berlaku jika akun dinonaktifkan atau role akun berubah.

## Admin

Semua endpoint di bagian ini memerlukan role `ADMIN`.

### `GET /admin/users`

Query opsional: `role`, `status_aktif`, `limit` (1–100, default 50), dan
`offset` (default 0). `status_aktif` menerima `0` atau `1`.

Respons `200`:

```json
{
  "data": [
    {
      "user_id": 12,
      "nama": "Andi Pratama",
      "email": "andi@temudosen.test",
      "role": "MAHASISWA",
      "no_identitas": "2211521001",
      "status_aktif": 1,
      "dibuat_pada": "2026-12-01T10:00:00.000Z"
    }
  ],
  "pagination": { "limit": 50, "offset": 0 }
}
```

Error umum: `400 INVALID_ROLE`, `INVALID_STATUS`, `INVALID_LIMIT`, atau
`INVALID_OFFSET`.

### `POST /admin/users`

Request:

```json
{
  "nama": "Nama Mahasiswa",
  "email": "mahasiswa@example.test",
  "role": "MAHASISWA",
  "no_identitas": "2211521099",
  "password": "<password-minimal-8-byte>"
}
```

`role` yang dapat dibuat: `DOSEN`, `MAHASISWA`, atau `PRODI`. NIM harus 10
digit; NIP (DOSEN/PRODI) harus 18 digit.

Respons `201`: `{ "data": { "user_id", "nama", "email", "role",
"no_identitas", "status_aktif", "dibuat_pada" } }`. Hash password tidak pernah
dikirim ke klien.

Error umum: `400 INVALID_NAME`, `INVALID_EMAIL`, `INVALID_ROLE`,
`INVALID_IDENTITY`, `INVALID_PASSWORD`; `409 EMAIL_ALREADY_EXISTS` atau
`IDENTITY_ALREADY_EXISTS`.

### `PUT /admin/users/:id`

Memperbarui nama, email, dan identitas akun. Role tidak dapat diubah.

Request:

```json
{
  "nama": "Nama Baru",
  "email": "baru@example.test",
  "no_identitas": "2211521099"
}
```

Respons `200`: `{ "data": { "user_id", "nama", "email", "role",
"no_identitas", "status_aktif", "dibuat_pada" } }`.

Error umum: `400 ROLE_IMMUTABLE` atau error validasi; `403
ADMIN_ACCOUNT_PROTECTED`; `404 USER_NOT_FOUND`; `409` jika email atau
identitas sudah dipakai.

### `PATCH /admin/users/:id/status`

Request:

```json
{ "status_aktif": 0 }
```

`status_aktif` menerima `0`/`1`, `false`/`true`, atau string `"0"`/`"1"`.
Respons `200`: `{ "data": { ...user } }`.

Error umum: `400 INVALID_STATUS`; `403 ADMIN_ACCOUNT_PROTECTED`; `404
USER_NOT_FOUND`; `409 CANNOT_DEACTIVATE_SELF`.

### Endpoint plotting

`GET /admin/plotting` menampilkan plotting aktif; `GET
/admin/plotting/riwayat` menampilkan plotting lama. Keduanya mengembalikan
`{ "data": [...] }`. Setiap item berisi `plotting_id`, `mahasiswa_id`,
`nama_mahasiswa`, `nim`, `dosen_id`, `nama_dosen`, `nip`,
`tanggal_penetapan`, dan `status_aktif`.

`GET /admin/plotting/belum-diplot` mengembalikan mahasiswa aktif yang belum
memiliki plotting aktif. Respons `200`: `{ "data": [...] }`; item berisi
`user_id`, `nama`, `email`, dan `nim`.

`POST /admin/plotting` membuat plotting pertama kali. `POST
/admin/plotting/:mhsId/pindah` memindahkan mahasiswa ke dosen baru.

Request untuk membuat plotting:

```json
{
  "mahasiswa_id": 12,
  "dosen_id": 7,
  "tanggal_penetapan": "2026-12-06"
}
```

Request pindah pembimbing memakai body yang sama tanpa `mahasiswa_id` (ID
mahasiswa berada di path). `tanggal_penetapan` harus berformat `YYYY-MM-DD`.
Respons membuat plotting adalah `201`; pindah pembimbing mengembalikan `200`.
Keduanya memakai `{ "data": { ...item-plotting } }`.

Error umum: `400 INVALID_ID` atau `INVALID_DATE`; `404 USER_NOT_FOUND`;
`409 ACTIVE_PLOTTING_EXISTS`, `ACTIVE_PLOTTING_NOT_FOUND`, `SAME_SUPERVISOR`,
atau `INACTIVE_ACCOUNT`; `422 ROLE_MISMATCH`.

## Dosen

Semua endpoint di bagian ini memerlukan role `DOSEN`.

### Endpoint slot

`GET /dosen/slot` menerima query opsional `status`, dengan nilai
`TERSEDIA`, `DIPESAN`, `DIBATALKAN`, `SELESAI`, atau `TIDAK_HADIR`.
Respons `200`: `{ "data": [...] }`; item berisi `slot_id`, `dosen_id`,
`mahasiswa_id`, `waktu_mulai`, `status_slot`, `nama_mahasiswa`, dan `nim`.

`POST /dosen/slot` membuat slot baru.

Request:

```json
{ "waktu_mulai": "2026-12-10 09:30:00" }
```

Gunakan waktu lokal tanpa akhiran zona waktu. Respons `201`:

```json
{
  "data": {
    "slot_id": 41,
    "dosen_id": 7,
    "mahasiswa_id": null,
    "waktu_mulai": "2026-12-10T02:30:00.000Z",
    "status_slot": "TERSEDIA"
  },
  "jumlah_slot_minggu_ini": 2,
  "peringatan_kurang_dari_3": true
}
```

`PATCH /dosen/slot/:id/batal` dan `PATCH
/dosen/slot/:id/tidak-hadir` tidak memerlukan body. Keduanya mengembalikan
`{ "data": { "slot_id", "dosen_id", "mahasiswa_id", "waktu_mulai",
"status_slot" } }`. Pembatalan harus dilakukan minimal dua jam sebelum sesi.
Penandaan tidak hadir manual hanya berlaku setelah sesi dimulai, tanpa
logbook, dan oleh pembimbing aktif.

Error umum pembuatan slot: `400 INVALID_DATETIME` atau `SLOT_TIME_NOT_FUTURE`;
`409 SLOT_TIME_CONFLICT`. Error pembatalan: `400 CANCELLATION_TOO_LATE`;
`409 SLOT_CANNOT_BE_CANCELLED`. Error tidak hadir: `400 SESSION_NOT_STARTED`,
`403 NOT_ACTIVE_SUPERVISOR`, atau `409 LOGBOOK_ALREADY_EXISTS`.

### Endpoint logbook

`GET /dosen/logbook` menerima query opsional `status_acc` dengan nilai
`MENUNGGU_ACC`, `ACC`, atau `REVISI`. Respons `200`: `{ "data": [...] }`.
Item berisi `logbook_id`, `slot_id`, `mahasiswa_id`, `nama_mahasiswa`, `nim`,
`waktu_mulai`, `status_slot`, `catatan_revisi`, `catatan_dosen`, `tautan_draf`,
`tanggal_isi`, `status_acc`, dan `bisa_review`. `bisa_review` bernilai true
hanya jika logbook masih berstatus `MENUNGGU_ACC`, slot masih `DIPESAN`, dan
dosen tersebut merupakan pembimbing aktif mahasiswa. Nilai ini dapat dipakai
frontend untuk mengaktifkan tombol ACC dan Revisi.

`PATCH /dosen/logbook/:id/review` meninjau logbook yang masih menunggu.

Request ACC:

```json
{ "status_acc": "ACC" }
```

Request revisi:

```json
{
  "status_acc": "REVISI",
  "catatan_dosen": "Mohon lengkapi bagian metode."
}
```

Respons `200`:

```json
{
  "data": {
    "logbook_id": 52,
    "slot_id": 41,
    "catatan_revisi": "Catatan bimbingan",
    "catatan_dosen": null,
    "tautan_draf": "https://example.test/draf",
    "tanggal_isi": "2026-12-10T02:30:00.000Z",
    "status_acc": "ACC"
  }
}
```

`catatan_dosen` wajib diisi untuk `REVISI`. ACC juga mengubah status slot
menjadi `SELESAI`. Error umum: `400 INVALID_REVIEW_STATUS` atau
`INVALID_REVIEW_NOTE`; `403 NOT_ACTIVE_SUPERVISOR`; `404 LOGBOOK_NOT_FOUND`;
`409 LOGBOOK_ALREADY_REVIEWED` atau `SLOT_CHANGED`.

## Mahasiswa

Semua endpoint di bagian ini memerlukan role `MAHASISWA`.

### Slot, booking, dan notifikasi

`GET /mahasiswa/slot` mengembalikan slot `TERSEDIA` yang akan datang dari
pembimbing aktif mahasiswa. Respons `200`: `{ "data": [...] }`; item berisi
`slot_id`, `dosen_id`, `nama_dosen`, `nip`, `waktu_mulai`, dan `status_slot`.
Jika belum memiliki pembimbing aktif, responsnya `409 NO_ACTIVE_SUPERVISOR`.

`GET /mahasiswa/sesi` menampilkan sesi milik mahasiswa yang berstatus
`DIPESAN`, `SELESAI`, atau `TIDAK_HADIR`. Sesi mendatang yang masih dipesan
diurutkan lebih dulu. Respons `200`: `{ "data": [...] }`; setiap item berisi
`slot_id`, `dosen_id`, `nama_dosen`, `nip`, `waktu_mulai`, `status_slot`,
`logbook_id`, `status_acc`, `catatan_dosen`, dan `tautan_draf`. Kolom logbook
bernilai `null` bila belum ada logbook.

`POST /mahasiswa/slot/:id/booking` tidak memerlukan body. Respons `200`:
`{ "data": { "slot_id", "dosen_id", "mahasiswa_id", "waktu_mulai",
"status_slot" } }`. Booking bersifat atomik; slot hanya dapat dipesan satu
mahasiswa.

`GET /mahasiswa/notifikasi` menampilkan slot yang dibatalkan dosen.
Respons `200`: `{ "data": [{ "slot_id", "dosen_id", "nama_dosen",
"waktu_mulai", "status_slot" }] }`.

Error booking umum: `404 SLOT_NOT_FOUND`; `409 SLOT_NOT_AVAILABLE`,
`SLOT_ALREADY_BOOKED`, atau `SLOT_TIME_PASSED`.

### Progres dan logbook

`GET /mahasiswa/logbook` menampilkan seluruh logbook milik mahasiswa yang
sedang login, terbaru lebih dulu. Respons `200`: `{ "data": [...] }`; setiap
item berisi `logbook_id`, `slot_id`, `mahasiswa_id`, `dosen_id`, `nama_dosen`,
`nip`, `waktu_mulai`, `status_slot`, `catatan_revisi`, `catatan_dosen`,
`tautan_draf`, `tanggal_isi`, dan `status_acc`.

`GET /mahasiswa/progres` mengembalikan:

```json
{
  "data": {
    "mahasiswa_id": 12,
    "nama_mahasiswa": "Andi Pratama",
    "nim": "2211521001",
    "nama_dosen": "Dr. Budi Santoso, M.Kom.",
    "total_logbook_acc": 5,
    "hasil_evaluasi": "BELUM_MEMENUHI",
    "status_validasi_prodi": "BELUM_LAYAK",
    "prodi_id": null,
    "catatan_prodi": null,
    "tanggal_validasi": null
  }
}
```

`POST /mahasiswa/logbook` membuat logbook untuk slot milik mahasiswa yang
sudah dimulai dan masih dalam 24 jam setelah waktu mulai sesi.

Request:

```json
{
  "slot_id": 41,
  "catatan_revisi": "Membahas rancangan penelitian.",
  "tautan_draf": "https://example.test/draf"
}
```

`tautan_draf` opsional; jika diisi, harus berupa URL HTTP/HTTPS maksimal 255
karakter. `catatan_revisi` wajib diisi (1–10000 karakter). Respons `201`:
`{ "data": { "logbook_id", "slot_id", "catatan_revisi", "catatan_dosen",
"tautan_draf", "tanggal_isi", "status_acc" } }`.

`PUT /mahasiswa/logbook/:id` memakai body yang sama tanpa `slot_id`. Endpoint
ini hanya menerima logbook berstatus `REVISI`, lalu mengembalikan status ke
`MENUNGGU_ACC` dan mengosongkan `catatan_dosen`. Respons `200` memakai bentuk
data logbook yang sama.

Error umum logbook: `400 SESSION_NOT_STARTED`, `INVALID_LOGBOOK`, atau
`INVALID_DRAFT_LINK`; `403 SLOT_NOT_OWNED` atau `LOGBOOK_NOT_OWNED`; `404
SLOT_NOT_FOUND` atau `LOGBOOK_NOT_FOUND`; `409 LOGBOOK_ALREADY_EXISTS` atau
`LOGBOOK_NOT_REVISION`; `LOGBOOK_DEADLINE_PASSED` jika batas 24 jam pengisian
telah lewat.

## Prodi

Semua endpoint di bagian ini memerlukan role `PRODI`.

### `GET /prodi/rekap`

Query opsional:

- `dosen_id`: ID dosen pembimbing aktif.
- `status_validasi_prodi`: `BELUM_LAYAK` atau `LAYAK_SIDANG`.

Contoh: `/prodi/rekap?dosen_id=7&status_validasi_prodi=BELUM_LAYAK`

Respons `200`: `{ "data": [...] }`; item berisi `mahasiswa_id`,
`nama_mahasiswa`, `nim`, `nama_dosen`, `total_logbook_acc`, `hasil_evaluasi`,
dan `status_validasi_prodi`.

### `GET /prodi/mahasiswa/:id`

Melihat progres serta seluruh riwayat logbook mahasiswa (read-only).
Respons `200`:

```json
{
  "data": {
    "mahasiswa": {
      "mahasiswa_id": 12,
      "nama_mahasiswa": "Andi Pratama",
      "nim": "2211521001",
      "total_logbook_acc": 5,
      "hasil_evaluasi": "BELUM_MEMENUHI",
      "status_validasi_prodi": "BELUM_LAYAK"
    },
    "riwayat_logbook": [
      {
        "logbook_id": 52,
        "slot_id": 41,
        "dosen_id": 7,
        "nama_dosen": "Dr. Budi Santoso, M.Kom.",
        "waktu_mulai": "2026-12-10T02:30:00.000Z",
        "status_slot": "SELESAI",
        "catatan_revisi": "Membahas rancangan penelitian.",
        "catatan_dosen": null,
        "tautan_draf": "https://example.test/draf",
        "tanggal_isi": "2026-12-10T02:30:00.000Z",
        "status_acc": "ACC"
      }
    ]
  }
}
```

### `PUT /prodi/validasi/:mhsId`

Request:

```json
{
  "status_layak": "LAYAK_SIDANG",
  "catatan_prodi": "Persyaratan sidang telah terpenuhi."
}
```

`status_layak` wajib bernilai `LAYAK_SIDANG` atau `BELUM_LAYAK`.
`catatan_prodi` opsional. `LAYAK_SIDANG` hanya dapat disimpan jika mahasiswa
memiliki minimal delapan logbook berstatus `ACC`; `BELUM_LAYAK` dapat disimpan
berapa pun jumlah ACC-nya.

Respons `200`: `{ "data": { ...progres-mahasiswa, "prodi_id",
"catatan_prodi", "tanggal_validasi" } }`.

Error umum: `400 INVALID_VALIDATION_STATUS` atau `INVALID_VALIDATION_NOTE`;
`404 STUDENT_NOT_FOUND`; `409 INSUFFICIENT_LOGBOOK_ACC` jika status
`LAYAK_SIDANG` diminta sebelum ambang terpenuhi.

## Health check

### `GET /health` — publik

Memeriksa koneksi ke database. Respons `200`: `{ "status": "ok" }`. Jika
database tidak dapat diakses, server mengembalikan error `500`.
