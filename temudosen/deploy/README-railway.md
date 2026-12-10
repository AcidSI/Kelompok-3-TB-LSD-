# Deploy TemuDosen ke Railway

Deploy ini memakai tiga service dalam satu project Railway:

- `mysql`: MySQL 8 dengan skema dimuat otomatis saat volume database pertama kali dibuat.
- `api`: backend Express.
- `web`: frontend Vite yang disajikan Caddy; Caddy meneruskan permintaan API lewat jaringan privat Railway.

Gunakan hanya data sintetis. Jangan memasukkan data pribadi/akademik sungguhan ke demo publik.

## Batas paket gratis

Railway Free saat ini membatasi project hingga tiga service dan memberi batas penggunaan serta penyimpanan. Service dapat tidur saat tidak aktif. Periksa [harga Railway](https://railway.com/pricing) sebelum deploy; batas paket dapat berubah. Tetap di Free, jangan menambahkan metode pembayaran atau upgrade jika tidak ingin berpotensi ditagih.

## Buat service MySQL

1. Buat project Railway dan tambahkan service baru dari repository GitHub ini.
2. Atur **Root Directory** ke `temudosen` dan Dockerfile ke `deploy/Dockerfile.mysql`.
3. Beri nama service `mysql`.
4. Tambahkan persistent volume dengan mount path `/var/lib/mysql` sebelum deployment pertama.
5. Tambahkan variabel berikut pada service:

   | Variable | Value |
   | --- | --- |
   | `MYSQL_DATABASE` | `temudosen` |
   | `MYSQL_USER` | `temudosen_app` |
   | `MYSQL_PASSWORD` | Password acak yang kuat |
   | `MYSQL_ROOT_PASSWORD` | Password acak lain yang kuat |

Image resmi MySQL menjalankan `backend/db/schema.sql` saat volume database masih kosong. Jangan hapus volume setelah data dibuat; skrip inisialisasi tidak dijalankan ulang pada volume yang sudah berisi data.

## Buat service API

1. Tambahkan service dari repository yang sama.
2. Atur **Root Directory** ke `temudosen` dan Dockerfile ke `deploy/Dockerfile.backend`.
3. Beri nama service `api`.
4. Atur variabel berikut. Pastikan ekspresi referensi service memakai nama service persis `mysql`.

   | Variable | Value |
   | --- | --- |
   | `NODE_ENV` | `production` |
   | `PORT` | `3000` |
   | `DB_HOST` | `${{mysql.RAILWAY_PRIVATE_DOMAIN}}` |
   | `DB_PORT` | `3306` |
   | `DB_USER` | `${{mysql.MYSQL_USER}}` |
   | `DB_PASSWORD` | `${{mysql.MYSQL_PASSWORD}}` |
   | `DB_NAME` | `temudosen` |
   | `JWT_SECRET` | Nilai acak minimal 32 byte |
   | `CORS_ORIGIN` | URL publik service `web`, diisi setelah domain dibuat |
   | `SEED_DEMO_PASSWORD` | Password kuat untuk akun demo |

Buat nilai rahasia, misalnya dengan `openssl rand -hex 32`. Jangan mengirimkannya melalui chat atau menyimpannya di Git.

Deploy MySQL terlebih dahulu dan tunggu sampai siap, baru deploy API. Backend melakukan koneksi database saat startup, sehingga MySQL perlu sudah aktif.

## Buat service frontend

1. Tambahkan service dari repository yang sama.
2. Atur **Root Directory** ke `temudosen` dan Dockerfile ke `deploy/Dockerfile.web.railway`.
3. Beri nama service `web`.
4. Tambahkan variable:

   | Variable | Value |
   | --- | --- |
   | `API_URL` | `http://${{api.RAILWAY_PRIVATE_DOMAIN}}:3000` |

5. Buat public domain Railway untuk service `web`. Caddy mendengarkan pada port Railway (`PORT`) dan Railway menangani HTTPS.
6. Salin domain publik tersebut ke `CORS_ORIGIN` pada service `api`, misalnya `https://web-production-xxxx.up.railway.app`, lalu redeploy API.

Frontend dibangun dengan base API `/`, sehingga browser menggunakan origin yang sama. Caddy hanya meneruskan path API ke service privat `api`; service API dan MySQL tidak perlu diberi public domain.

## Isi akun demo dan verifikasi

Setelah MySQL dan API siap, jalankan seed satu kali dari terminal lokal:

```sh
npm install --global @railway/cli
railway login
railway link
railway service api
railway ssh
```

Di shell container API, jalankan:

```sh
npm run db:seed
```

Perintah ini memakai `SEED_DEMO_PASSWORD` dari environment service dan menambahkan data sintetis.

Buka URL publik `web` dan cek `https://<domain-web>/health`. Endpoint tersebut meneruskan pemeriksaan kesehatan ke API dan database.

## Catatan data

- Database disimpan di volume Railway pada `/var/lib/mysql`.
- Jangan hapus volume untuk sekadar redeploy.
- Backup data sebelum menghapus service atau volume.
- Akun demo adalah untuk pengujian; ganti password dan jangan gunakan data nyata.
