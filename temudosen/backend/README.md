# TemuDosen Backend

REST API built with Node.js, Express, MySQL, and `mysql2/promise`.

## Requirements

- Node.js 20 or newer
- MySQL 8.0.16 or newer (the project schema also documents MariaDB 10.5+)

## Local setup

1. Copy `.env.example` to `.env` and set the database credentials.
2. Replace `JWT_SECRET` with a random value of at least 32 characters. Generate one with:

   ```sh
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

3. Create the database tables and seed development accounts:

   ```sh
   mysql -h 127.0.0.1 -P 3306 -u root -p < db/schema.sql
   ```

   Run that command from `cmd.exe` or a MySQL terminal. The schema creates the
   `temudosen` database if it does not exist and never drops existing data.
   Do not run seed data in production.

4. Install packages and start the API:

   ```sh
   npm install
   npm run dev
   ```

5. To seed local development accounts, set `NODE_ENV=development` and
   `SEED_DEMO_PASSWORD` in `.env`, then run:

   ```sh
   npm run db:seed
   ```

   The seed script refuses to run outside development and does not overwrite
   passwords for accounts that already exist.

## Development accounts

The seed creates:

- `admin@temudosen.test`
- `budi@temudosen.test` (DOSEN)
- `siti@temudosen.test` (DOSEN)
- `prodi@temudosen.test` (PRODI)
- `andi@temudosen.test` (MAHASISWA)
- `dina@temudosen.test` (MAHASISWA)
- `rafi@temudosen.test` (MAHASISWA)

The development password is the value of `SEED_DEMO_PASSWORD`. It is not
stored in the repository. Sample accounts and data must not be used in
production.

On a fresh database, the seed also assigns Andi and Dina to Budi and Rafi to
Siti. It does not create slots or logbooks yet; Stage 2 seed data is still
pending.

## API

All responses use JSON. Errors have the shape `{ "pesan": "...", "kode": "..." }`.
Protected requests use `Authorization: Bearer <token>`.

| Method | Path | Role | Purpose |
| --- | --- | --- | --- |
| POST | `/auth/login` | Public | Verify credentials and return an access token |
| POST | `/auth/logout` | Public | End the client-side token session |
| GET | `/auth/me` | Any authenticated user | Return the current account |
| GET | `/admin/users` | ADMIN | List accounts; supports `role`, `status_aktif`, `limit`, and `offset` |
| POST | `/admin/users` | ADMIN | Create a DOSEN, MAHASISWA, or PRODI account |
| PUT | `/admin/users/:id` | ADMIN | Update name, email, and role-specific identity |
| PATCH | `/admin/users/:id/status` | ADMIN | Activate or deactivate an account |
| GET | `/admin/plotting` | ADMIN | List active supervisor assignments |
| POST | `/admin/plotting` | ADMIN | Assign a supervisor for the first time |
| POST | `/admin/plotting/:mhsId/pindah` | ADMIN | Move a student to another supervisor |
| GET | `/admin/plotting/riwayat` | ADMIN | List inactive assignments |
| GET | `/health` | Public | Check API and database connectivity |

Roles cannot be changed through the user update endpoint. Passwords are
provided when an account is created and stored only as bcrypt hashes.

## Tests

```sh
npm test
```

The test suite includes input-validation checks. API flows require a local
MySQL database initialized with `db/schema.sql`.
