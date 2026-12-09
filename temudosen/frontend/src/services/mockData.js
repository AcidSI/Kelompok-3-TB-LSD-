// Reference time aligned with Stitch UI designs: Senin, 30 Nov 2026 • 14:00 WIB
export const REFERENCE_NOW = new Date('2026-11-30T14:00:00');

export const INITIAL_USERS = [
  {
    user_id: 1,
    nama: 'Bambang Ardianto, S.Kom',
    email: 'bambang@kampus.ac.id',
    role: 'ADMIN',
    no_identitas: 'ADM-001',
    status_aktif: 1,
  },
  {
    user_id: 2,
    nama: 'Dr. Budi Santoso, M.Kom',
    email: 'budi.santoso@kampus.ac.id',
    role: 'DOSEN',
    no_identitas: '197805122003121002',
    status_aktif: 1,
  },
  {
    user_id: 3,
    nama: 'Dr. Hendra Wicaksono, M.T.',
    email: 'hendra.w@kampus.ac.id',
    role: 'DOSEN',
    no_identitas: '198106202006041001',
    status_aktif: 1,
  },
  {
    user_id: 4,
    nama: 'Dr. Ratna Juwita, M.T.',
    email: 'ratna.j@kampus.ac.id',
    role: 'DOSEN',
    no_identitas: '198511182011012003',
    status_aktif: 1,
  },
  {
    user_id: 5,
    nama: 'Dr. Siti Rahmawati, M.Cs',
    email: 'siti.rahmawati@kampus.ac.id',
    role: 'PRODI',
    no_identitas: '198203152008122001',
    status_aktif: 1,
  },
  {
    user_id: 6,
    nama: 'Hendra Gunawan, S.T.',
    email: 'hendra.g@kampus.ac.id',
    role: 'DOSEN',
    no_identitas: '198001012005011003',
    status_aktif: 0,
  },
  {
    user_id: 10,
    nama: 'Ahmad Fauzi',
    email: 'ahmad.fauzi@mhs.kampus.ac.id',
    role: 'MAHASISWA',
    no_identitas: '2104011912',
    status_aktif: 1,
  },
  {
    user_id: 11,
    nama: 'Nadia Pramesti',
    email: 'nadia.pramesti@mhs.kampus.ac.id',
    role: 'MAHASISWA',
    no_identitas: '2104011918',
    status_aktif: 1,
  },
  {
    user_id: 12,
    nama: 'Siti Aisyah',
    email: 'siti.aisyah@mhs.kampus.ac.id',
    role: 'MAHASISWA',
    no_identitas: '2104011927',
    status_aktif: 1,
  },
  {
    user_id: 13,
    nama: 'Rizky Maulana',
    email: 'rizky.maulana@mhs.kampus.ac.id',
    role: 'MAHASISWA',
    no_identitas: '2104011905',
    status_aktif: 1,
  },
  {
    user_id: 14,
    nama: 'Bagas Prakoso',
    email: 'bagas.prakoso@mhs.kampus.ac.id',
    role: 'MAHASISWA',
    no_identitas: '2104011909',
    status_aktif: 1,
  },
  {
    user_id: 15,
    nama: 'Dewi Lestari',
    email: 'dewi.lestari@mhs.kampus.ac.id',
    role: 'MAHASISWA',
    no_identitas: '2104011901',
    status_aktif: 1,
  },
  {
    user_id: 16,
    nama: 'Fatimah Az-Zahra',
    email: 'fatimah.azzahra@mhs.kampus.ac.id',
    role: 'MAHASISWA',
    no_identitas: '2104011930',
    status_aktif: 1,
  },
  {
    user_id: 17,
    nama: 'Anisa Nurul Aini',
    email: 'anisa.nurul@mhs.kampus.ac.id',
    role: 'MAHASISWA',
    no_identitas: '2104011922',
    status_aktif: 1,
  },
  // Unassigned (Belum Diplot)
  {
    user_id: 18,
    nama: 'Rian Hidayat',
    email: 'rian.hidayat@mhs.kampus.ac.id',
    role: 'MAHASISWA',
    no_identitas: '2104011913',
    status_aktif: 1,
  },
  {
    user_id: 19,
    nama: 'Dhimas Kurniawan',
    email: 'dhimas.k@mhs.kampus.ac.id',
    role: 'MAHASISWA',
    no_identitas: '2104011920',
    status_aktif: 1,
  },
  {
    user_id: 20,
    nama: 'Rendy Wijaya',
    email: 'rendy.w@mhs.kampus.ac.id',
    role: 'MAHASISWA',
    no_identitas: '2104011944',
    status_aktif: 1,
  },
  {
    user_id: 21,
    nama: 'Putri Ananda',
    email: 'putri.ananda@mhs.kampus.ac.id',
    role: 'MAHASISWA',
    no_identitas: '2104011951',
    status_aktif: 1,
  },
  {
    user_id: 22,
    nama: 'Yoga Pratama',
    email: 'yoga.pratama@mhs.kampus.ac.id',
    role: 'MAHASISWA',
    no_identitas: '2104011958',
    status_aktif: 1,
  },
  // Inactive student
  {
    user_id: 23,
    nama: 'Galih Saputra',
    email: 'galih.s@mhs.kampus.ac.id',
    role: 'MAHASISWA',
    no_identitas: '2104011966',
    status_aktif: 0,
  },
];

export const INITIAL_PLOTTINGS = [
  // Active plottings
  { plotting_id: 1, mahasiswa_id: 10, dosen_id: 2, tanggal_penetapan: '2026-09-01', status_aktif: 1 },
  { plotting_id: 2, mahasiswa_id: 11, dosen_id: 2, tanggal_penetapan: '2026-09-01', status_aktif: 1 },
  { plotting_id: 3, mahasiswa_id: 12, dosen_id: 2, tanggal_penetapan: '2026-09-01', status_aktif: 1 },
  { plotting_id: 4, mahasiswa_id: 13, dosen_id: 2, tanggal_penetapan: '2026-09-28', status_aktif: 1 },
  { plotting_id: 5, mahasiswa_id: 14, dosen_id: 3, tanggal_penetapan: '2026-10-15', status_aktif: 1 },
  { plotting_id: 6, mahasiswa_id: 15, dosen_id: 4, tanggal_penetapan: '2026-10-10', status_aktif: 1 },
  { plotting_id: 7, mahasiswa_id: 16, dosen_id: 3, tanggal_penetapan: '2026-09-01', status_aktif: 1 },
  { plotting_id: 8, mahasiswa_id: 17, dosen_id: 4, tanggal_penetapan: '2026-09-01', status_aktif: 1 },
  // Historical (inactive) plottings
  { plotting_id: 9, mahasiswa_id: 14, dosen_id: 2, tanggal_penetapan: '2026-09-01', status_aktif: 0 },
  { plotting_id: 10, mahasiswa_id: 15, dosen_id: 3, tanggal_penetapan: '2026-09-01', status_aktif: 0 },
  { plotting_id: 11, mahasiswa_id: 13, dosen_id: 4, tanggal_penetapan: '2026-09-01', status_aktif: 0 },
];

export const INITIAL_SLOTS = [
  // Current week (30 Nov - 6 Des 2026) for Dr. Budi (user_id: 2) -> 2 active slots (excluding DIBATALKAN)
  { slot_id: 101, dosen_id: 2, mahasiswa_id: 10, waktu_mulai: '2026-11-30 10:00:00', status_slot: 'DIPESAN' },
  { slot_id: 102, dosen_id: 2, mahasiswa_id: 10, waktu_mulai: '2026-12-02 10:00:00', status_slot: 'DIBATALKAN' },
  { slot_id: 103, dosen_id: 2, mahasiswa_id: 10, waktu_mulai: '2026-12-03 13:00:00', status_slot: 'DIPESAN' },
  // Next week available slots for Dr. Budi
  { slot_id: 104, dosen_id: 2, mahasiswa_id: null, waktu_mulai: '2026-12-07 09:00:00', status_slot: 'TERSEDIA' },
  { slot_id: 105, dosen_id: 2, mahasiswa_id: null, waktu_mulai: '2026-12-09 13:00:00', status_slot: 'TERSEDIA' },
  { slot_id: 106, dosen_id: 2, mahasiswa_id: null, waktu_mulai: '2026-12-11 10:00:00', status_slot: 'TERSEDIA' },
  // Pending logbook review slots for Dr. Budi
  { slot_id: 107, dosen_id: 2, mahasiswa_id: 11, waktu_mulai: '2026-11-27 13:00:00', status_slot: 'DIPESAN' },
  { slot_id: 108, dosen_id: 2, mahasiswa_id: 12, waktu_mulai: '2026-11-26 10:00:00', status_slot: 'DIPESAN' },
  // No-show slot
  { slot_id: 109, dosen_id: 2, mahasiswa_id: 13, waktu_mulai: '2026-11-25 09:00:00', status_slot: 'TIDAK_HADIR' },
  // Ahmad Fauzi REVISI slot
  { slot_id: 110, dosen_id: 2, mahasiswa_id: 10, waktu_mulai: '2026-11-23 10:00:00', status_slot: 'DIPESAN' },
  // Ahmad Fauzi 5 ACC / SELESAI slots
  { slot_id: 111, dosen_id: 2, mahasiswa_id: 10, waktu_mulai: '2026-11-16 10:00:00', status_slot: 'SELESAI' },
  { slot_id: 112, dosen_id: 2, mahasiswa_id: 10, waktu_mulai: '2026-11-09 10:00:00', status_slot: 'SELESAI' },
  { slot_id: 113, dosen_id: 2, mahasiswa_id: 10, waktu_mulai: '2026-11-02 10:00:00', status_slot: 'SELESAI' },
  { slot_id: 114, dosen_id: 2, mahasiswa_id: 10, waktu_mulai: '2026-10-26 10:00:00', status_slot: 'SELESAI' },
  { slot_id: 115, dosen_id: 2, mahasiswa_id: 10, waktu_mulai: '2026-10-19 10:00:00', status_slot: 'SELESAI' },
  // Bagas Prakoso (moved advisor from Dr. Budi to Dr. Hendra) - locked pending logbook
  { slot_id: 116, dosen_id: 2, mahasiswa_id: 14, waktu_mulai: '2026-10-13 14:00:00', status_slot: 'DIPESAN' },
  // Nadia Pramesti 8 ACC slots (for Prodi detail)
  { slot_id: 201, dosen_id: 2, mahasiswa_id: 11, waktu_mulai: '2026-11-25 13:00:00', status_slot: 'SELESAI' },
  { slot_id: 202, dosen_id: 2, mahasiswa_id: 11, waktu_mulai: '2026-11-23 13:00:00', status_slot: 'SELESAI' },
  { slot_id: 203, dosen_id: 2, mahasiswa_id: 11, waktu_mulai: '2026-11-20 09:00:00', status_slot: 'SELESAI' },
  { slot_id: 204, dosen_id: 2, mahasiswa_id: 11, waktu_mulai: '2026-11-13 09:00:00', status_slot: 'SELESAI' },
  { slot_id: 205, dosen_id: 2, mahasiswa_id: 11, waktu_mulai: '2026-11-06 09:00:00', status_slot: 'SELESAI' },
  { slot_id: 206, dosen_id: 2, mahasiswa_id: 11, waktu_mulai: '2026-10-30 09:00:00', status_slot: 'SELESAI' },
  { slot_id: 207, dosen_id: 2, mahasiswa_id: 11, waktu_mulai: '2026-10-23 09:00:00', status_slot: 'SELESAI' },
  { slot_id: 208, dosen_id: 2, mahasiswa_id: 11, waktu_mulai: '2026-10-16 09:00:00', status_slot: 'SELESAI' },
];

export const INITIAL_LOGBOOKS = [
  // Pending review under Dr. Budi
  {
    logbook_id: 1,
    slot_id: 107,
    catatan_revisi:
      'Penyempurnaan model ekstraksi fitur citra USG berdasarkan arahan diskusi sebelumnya, penambahan normalisasi data augmentasi, serta pengujian metrik sensitivitas awal.',
    catatan_dosen: null,
    tautan_draf: 'https://docs.google.com/document/d/nadia-skripsi-rev8',
    tanggal_isi: '2026-11-27 15:30:00',
    status_acc: 'MENUNGGU_ACC',
  },
  {
    logbook_id: 2,
    slot_id: 108,
    catatan_revisi:
      'Perbaikan diagram alir sistem dan kuesioner validasi pengguna akhir untuk uji kegunaan instrumen.',
    catatan_dosen: null,
    tautan_draf: 'https://docs.google.com/document/d/siti-aisyah-bab3',
    tanggal_isi: '2026-11-26 12:15:00',
    status_acc: 'MENUNGGU_ACC',
  },
  // Locked pending logbook (Bagas Prakoso moved from Dr. Budi to Dr. Hendra)
  {
    logbook_id: 3,
    slot_id: 116,
    catatan_revisi:
      'Penyusunan rancangan skema relasi basis data dan normalisasi tabel transaksi.',
    catatan_dosen: null,
    tautan_draf: 'https://docs.google.com/document/d/bagas-skema-db',
    tanggal_isi: '2026-10-13 16:00:00',
    status_acc: 'MENUNGGU_ACC',
  },
  // Ahmad Fauzi REVISI
  {
    logbook_id: 4,
    slot_id: 110,
    catatan_revisi:
      'Analisis performa model klasifikasi data sensor dengan variasi hyperparameter XGBoost.',
    catatan_dosen:
      'Perbaiki metodologi segmentasi fitur citra dan analisis korelasi data uji sebelum lanjut ke bab 4.',
    tautan_draf: 'https://docs.google.com/document/d/ahmad-fauzi-rev6',
    tanggal_isi: '2026-11-23 11:20:00',
    status_acc: 'REVISI',
  },
  // Ahmad Fauzi 5 ACC
  {
    logbook_id: 5,
    slot_id: 111,
    catatan_revisi: 'Implementasi pipeline pra-pemrosesan data sensor dan validasi silang.',
    catatan_dosen: 'Metode pra-pemrosesan data sudah valid dan disetujui.',
    tautan_draf: 'https://docs.google.com/document/d/ahmad-fauzi-bab3',
    tanggal_isi: '2026-11-16 10:45:00',
    status_acc: 'ACC',
  },
  {
    logbook_id: 6,
    slot_id: 112,
    catatan_revisi: 'Penyusunan kerangka studi literatur bab 2 dan evaluasi arsitektur awal.',
    catatan_dosen: 'Perumusan masalah dan batasan studi telah disesuaikan.',
    tautan_draf: null,
    tanggal_isi: '2026-11-09 11:10:00',
    status_acc: 'ACC',
  },
  {
    logbook_id: 7,
    slot_id: 113,
    catatan_revisi: 'Desain skema integrasi sensor IoT dan akuisisi data lapangan.',
    catatan_dosen: 'Kajian pustaka dan telaah penelitian terdahulu memadai.',
    tautan_draf: null,
    tanggal_isi: '2026-11-02 10:35:00',
    status_acc: 'ACC',
  },
  {
    logbook_id: 8,
    slot_id: 114,
    catatan_revisi: 'Studi literatur dan perumusan matriks komparasi algoritma.',
    catatan_dosen: 'Identifikasi variabel penelitian sudah lengkap.',
    tautan_draf: null,
    tanggal_isi: '2026-10-26 11:00:00',
    status_acc: 'ACC',
  },
  {
    logbook_id: 9,
    slot_id: 115,
    catatan_revisi: 'Perumusan ruang lingkup masalah dan batasan penelitian Tugas Akhir.',
    catatan_dosen: 'Inisiasi outline tugas akhir disetujui.',
    tautan_draf: null,
    tanggal_isi: '2026-10-19 10:15:00',
    status_acc: 'ACC',
  },
  // Nadia Pramesti 8 ACC
  {
    logbook_id: 21,
    slot_id: 201,
    catatan_revisi: 'Penyempurnaan model ekstraksi fitur citra USG.',
    catatan_dosen: 'Metode segmentasi sudah tepat, disetujui untuk pengujian.',
    tautan_draf: 'https://docs.google.com/document/d/nadia-bab4',
    tanggal_isi: '2026-11-25 14:30:00',
    status_acc: 'ACC',
  },
  {
    logbook_id: 22,
    slot_id: 202,
    catatan_revisi: 'Pengujian parameter model segmentasi citra medis.',
    catatan_dosen: 'Hasil validasi silang sudah konsisten, lanjutkan ke naskah.',
    tautan_draf: null,
    tanggal_isi: '2026-11-23 14:15:00',
    status_acc: 'ACC',
  },
  {
    logbook_id: 23,
    slot_id: 203,
    catatan_revisi: 'Penyesuaian preprocessing data dataset medis.',
    catatan_dosen: 'Pembersihan artefak citra sudah sesuai.',
    tautan_draf: null,
    tanggal_isi: '2026-11-20 10:15:00',
    status_acc: 'ACC',
  },
  {
    logbook_id: 24,
    slot_id: 204,
    catatan_revisi: 'Implementasi arsitektur jaringan konvolusi.',
    catatan_dosen: 'Hyperparameter tuning sudah dicatat baik.',
    tautan_draf: null,
    tanggal_isi: '2026-11-13 10:20:00',
    status_acc: 'ACC',
  },
  {
    logbook_id: 25,
    slot_id: 205,
    catatan_revisi: 'Evaluasi metrik sensitivitas & spesifisitas.',
    catatan_dosen: 'Perhitungan confusion matrix telah valid.',
    tautan_draf: null,
    tanggal_isi: '2026-11-06 10:05:00',
    status_acc: 'ACC',
  },
  {
    logbook_id: 26,
    slot_id: 206,
    catatan_revisi: 'Kajian literatur deep learning terkini.',
    catatan_dosen: 'Pustaka primer memadai.',
    tautan_draf: null,
    tanggal_isi: '2026-10-30 10:30:00',
    status_acc: 'ACC',
  },
  {
    logbook_id: 27,
    slot_id: 207,
    catatan_revisi: 'Perumusan hipotesis dan batasan masalah.',
    catatan_dosen: 'Batasan penelitian disepakati.',
    tautan_draf: null,
    tanggal_isi: '2026-10-23 10:10:00',
    status_acc: 'ACC',
  },
  {
    logbook_id: 28,
    slot_id: 208,
    catatan_revisi: 'Rancangan alur metodologi eksperimen awal.',
    catatan_dosen: 'Alur kerja terstruktur logis dan dapat dimulai.',
    tautan_draf: null,
    tanggal_isi: '2026-10-16 10:00:00',
    status_acc: 'ACC',
  },
];

// Supplemental ACC counts for students whose individual historical logbooks are summarized in Prodi Rekap
export const EXTRA_ACC_COUNTS = {
  15: 10, // Dewi Lestari
  14: 8,  // Bagas Prakoso
  17: 9,  // Anisa Nurul Aini
  16: 8,  // Fatimah Az-Zahra
  12: 4,  // Siti Aisyah
  13: 3,  // Rizky Maulana
};

export const INITIAL_VALIDATIONS = [
  {
    validasi_id: 1,
    mahasiswa_id: 15,
    prodi_id: 5,
    status_layak: 'LAYAK_SIDANG',
    catatan_prodi: 'Seluruh 10 sesi bimbingan telah di-ACC. Layak mendaftar sidang.',
    tanggal_validasi: '2026-11-20',
  },
  {
    validasi_id: 2,
    mahasiswa_id: 14,
    prodi_id: 5,
    status_layak: 'LAYAK_SIDANG',
    catatan_prodi: 'Memenuhi 8 logbook ACC termasuk riwayat dari pembimbing sebelumnya.',
    tanggal_validasi: '2026-11-22',
  },
];

// Date formatting helpers
const DAYS_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const DAYS_SHORT = ['MIN', 'SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export function parseDateTime(str) {
  if (!str) return null;
  return new Date(str.replace(' ', 'T'));
}

export function formatSlotDate(str) {
  const d = parseDateTime(str);
  if (!d || Number.isNaN(d.getTime())) return str || '-';
  return `${DAYS_ID[d.getDay()]}, ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatSlotTime(str) {
  const d = parseDateTime(str);
  if (!d || Number.isNaN(d.getTime())) return '-';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm} WIB`;
}

export function formatDateShort(str) {
  if (!str) return '-';
  const d = new Date(str.length === 10 ? `${str}T00:00:00` : str.replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) return str;
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}

export function getDayParts(str) {
  const d = parseDateTime(str);
  if (!d || Number.isNaN(d.getTime())) return { dayShort: '-', dayNum: '-', monthShort: '-' };
  return {
    dayShort: DAYS_SHORT[d.getDay()],
    dayNum: String(d.getDate()).padStart(2, '0'),
    monthShort: MONTHS_SHORT[d.getMonth()].toUpperCase(),
  };
}

export function getInitials(name = '') {
  const clean = name.replace(/^(Dr\.|Prof\.|Ir\.)\s*/gi, '').split(',')[0].trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '??';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}
