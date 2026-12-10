# Pemetaan Status Validasi di UI

Status yang disimpan backend bersifat kanonis: `LAYAK_SIDANG` dan
`BELUM_LAYAK`. Label seperti **Siap Divalidasi** dan **Menunggu Validasi**
adalah representasi UI, bukan nilai status tambahan di database.

| Label UI | Kondisi yang digunakan |
| --- | --- |
| Layak Sidang | `status_validasi_prodi === LAYAK_SIDANG` |
| Siap Divalidasi (rekap Prodi) | Belum berstatus `LAYAK_SIDANG` dan `total_logbook_acc >= 8` |
| Belum Memenuhi (rekap Prodi) | Belum berstatus `LAYAK_SIDANG` dan `total_logbook_acc < 8` |
| Menunggu Validasi (halaman Mahasiswa) | Status bukan `LAYAK_SIDANG`, tanpa membedakan jumlah ACC atau apakah Prodi pernah menyimpan keputusan |

Karena label **Menunggu Validasi** saat ini mencakup juga mahasiswa yang
berstatus `BELUM_LAYAK` atau belum mencapai delapan ACC, label tersebut tidak
selalu berarti belum pernah ditinjau Prodi. Untuk membedakan keadaan itu secara
akurat, UI perlu memakai indikator riwayat validasi seperti `prodi_id` atau
`tanggal_validasi`, bukan hanya membandingkan `status_validasi_prodi` dengan
`LAYAK_SIDANG`.

Sumber pemetaan: `status_validasi_prodi` dan `total_logbook_acc` dari API
Prodi/Mahasiswa, serta pengelompokan pada halaman dashboard dan rekap Prodi.
