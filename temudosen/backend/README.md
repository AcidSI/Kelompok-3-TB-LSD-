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
| GET | `/dosen/slot?status=TERSEDIA` | DOSEN | List own slots; status filter is optional |
| POST | `/dosen/slot` | DOSEN | Create a future slot using `waktu_mulai` in local `YYYY-MM-DD HH:mm[:ss]` format |
| PATCH | `/dosen/slot/:id/batal` | DOSEN | Cancel an available or booked slot at least 2 hours before start |
| PATCH | `/dosen/slot/:id/tidak-hadir` | DOSEN | Mark own booked slot absent after start if it has no logbook and the student is still assigned to this active supervisor |
| GET | `/dosen/logbook?status_acc=MENUNGGU_ACC` | DOSEN | List logbooks for own slots; `bisa_acc` is false when the student has moved |
| PATCH | `/dosen/logbook/:id/review` | DOSEN | Review a pending logbook as `ACC` or `REVISI`; ACC completes its slot |
| GET | `/mahasiswa/slot` | MAHASISWA | List future available slots from the active supervisor |
| POST | `/mahasiswa/slot/:id/booking` | MAHASISWA | Atomically book an available slot |
| GET | `/mahasiswa/notifikasi` | MAHASISWA | List cancelled booked slots |
| POST | `/mahasiswa/logbook` | MAHASISWA | Create a logbook for an owned booked slot after its start |
| PUT | `/mahasiswa/logbook/:id` | MAHASISWA | Resubmit a logbook that has `REVISI` status |
| GET | `/health` | Public | Check API and database connectivity |

Roles cannot be changed through the user update endpoint. Passwords are
provided when an account is created and stored only as bcrypt hashes.

The server automatically marks booked slots without a logbook as `TIDAK_HADIR`
when they are more than 24 hours past their start time; this check runs at
startup and every 5 minutes. A supervisor may mark a slot absent manually
after its start time if it has no logbook and the supervisor remains the
student's active supervisor. The API does not provide an endpoint to reverse
an absent status.

## Tests

```sh
npm test
```

The test suite includes input-validation checks. API flows require a local
MySQL database initialized with `db/schema.sql`.

To verify that concurrent booking requests cannot reserve one slot more than
once, first create a future slot, then obtain a student token and set these
PowerShell variables in the backend directory:

```powershell
$env:API_URL = 'http://localhost:3000'
$env:STUDENT_TOKEN = '<student access token>'
$env:SLOT_ID = '<available slot id>'
$env:REQUEST_COUNT = '12'
node tests/booking-race.js
```

The test consumes the available slot. It should report exactly one successful
booking and eleven `409` conflicts.
