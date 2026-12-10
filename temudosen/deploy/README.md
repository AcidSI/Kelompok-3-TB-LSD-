# Deployment Demo Gratis

Konfigurasi ini menjalankan frontend, API Node.js, dan MySQL pada satu VM
Ubuntu. Caddy melayani frontend, meneruskan permintaan API, dan mengurus HTTPS.
Gunakan hanya data sintetis untuk deployment publik ini.

Untuk deployment tiga service di Railway, ikuti [README-railway.md](./README-railway.md).

## 1. Siapkan layanan gratis

1. Buat akun Oracle Cloud Free Tier dan VM Ubuntu ARM yang ditandai **Always
   Free**. Jangan beralih ke Pay-As-You-Go atau membuat resource berbayar.
2. Buat subdomain gratis di DuckDNS, lalu arahkan ke alamat IPv4 publik VM.
   Simpan nama subdomainnya; nilainya akan dipakai untuk `PUBLIC_DOMAIN`.
3. Pada aturan jaringan VM, izinkan TCP `80` dan `443` dari internet. Batasi SSH
   TCP `22` hanya dari alamat IP kamu. Jangan membuka port MySQL `3306`.

Oracle dapat meminta kartu untuk verifikasi dan mungkin melakukan penahanan
otorisasi sementara. Ikuti halaman Free Tier dan pastikan semua resource VM
menunjukkan label Always Free.

## 2. Pasang Docker di VM

Sambungkan melalui SSH, lalu jalankan:

```sh
sudo apt-get update
sudo apt-get install -y docker.io docker-compose-v2 git
sudo systemctl enable --now docker
```

Clone branch `main`:

```sh
sudo git clone --depth 1 --branch main \
  https://github.com/AcidSI/Kelompok-3-TB-LSD-.git /opt/temudosen
cd /opt/temudosen/temudosen/deploy
sudo cp .env.example .env
sudo nano .env
```

Isi `PUBLIC_DOMAIN` dengan subdomain DuckDNS. Ganti semua nilai `replace-...`
dan password demo dengan nilai acak milikmu. Contoh untuk menghasilkan nilai
hex yang aman digunakan di file `.env`:

```sh
openssl rand -hex 32
```

Jangan kirim nilai rahasia ke chat atau commit file `.env`. File tersebut sudah
diabaikan Git.

## 3. Jalankan aplikasi

Validasi konfigurasi tanpa mencetak nilai rahasia, lalu bangun dan jalankan:

```sh
sudo docker compose config --quiet
sudo docker compose up -d --build
```

Skema MySQL otomatis dibuat saat volume database pertama kali dibuat. Untuk
mengisi data sintetis dan akun demo:

```sh
sudo docker compose run --rm -e NODE_ENV=development api npm run db:seed
```

Seed demo memakai password dari `SEED_DEMO_PASSWORD`. Akun demo dicantumkan di
`backend/db/seed.js`. Ganti password demo sebelum membagikan URL.

Setelah DNS DuckDNS mengarah ke VM dan Caddy mendapatkan sertifikat HTTPS, buka:

```text
https://your-subdomain.duckdns.org
```

Periksa API dan log:

```sh
curl -fsS https://your-subdomain.duckdns.org/health
sudo docker compose logs --tail=100 web api db
```

## Pembaruan dan data

Untuk mengambil perubahan terbaru:

```sh
cd /opt/temudosen
sudo git pull --ff-only
cd temudosen/deploy
sudo docker compose up -d --build
```

MySQL hanya dapat diakses dari jaringan Docker internal. Volume `mysql_data`
menyimpan database saat container diperbarui. Jangan gunakan `docker compose
down -v` kecuali memang ingin menghapus semua data demo. Buat backup sebelum
menghentikan atau menghapus VM.
