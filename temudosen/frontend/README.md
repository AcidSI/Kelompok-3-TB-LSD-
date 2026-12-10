# TemuDosen Frontend

Frontend React/Vite ini memakai API TemuDosen. Jalankan backend terlebih dahulu
sesuai petunjuk di `../backend/README.md`, kemudian dari folder `frontend`:

```sh
npm ci
npm run dev
```

Secara default frontend mengakses `http://localhost:3000`. Untuk alamat backend
lain, buat file `.env` dengan variabel:

```text
VITE_API_URL=http://localhost:3000
```

Kontrak endpoint dan format request/response berada di
[`../backend/docs/API.md`](../backend/docs/API.md). Semua fitur memerlukan akun
backend yang valid; login preview lokal tanpa token tidak tersedia.
