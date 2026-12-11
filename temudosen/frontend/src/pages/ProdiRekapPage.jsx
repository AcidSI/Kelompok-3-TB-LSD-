import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import Modal from '../components/Modal';
import Pagination, { DEFAULT_PAGE_SIZE } from '../components/Pagination';
import { useApp } from '../services/AppContext';
import { getInitials } from '../services/formatters';

export default function ProdiRekapPage() {
  const {
    currentUser,
    users,
    validations,
    getActivePlottingForStudent,
    getAccCountForStudent,
    getUserById,
    validateStudent,
  } = useApp();

  const [search, setSearch] = useState('');
  const [dosenFilter, setDosenFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);

  const [modalRow, setModalRow] = useState(null);
  const [catatanProdi, setCatatanProdi] = useState('');

  const activeDosen = useMemo(
    () => users.filter((u) => u.role === 'DOSEN' && Number(u.status_aktif) === 1),
    [users],
  );

  const allRows = useMemo(() => {
    return users
      .filter((u) => u.role === 'MAHASISWA' && Number(u.status_aktif) === 1)
      .map((mhs) => {
        const plot = getActivePlottingForStudent(mhs.user_id);
        const dosen = plot ? getUserById(plot.dosen_id) : null;
        const accCount = getAccCountForStudent(mhs.user_id);
        const val = validations.find((v) => v.mahasiswa_id === mhs.user_id) || null;
        const isLayak = val?.status_layak === 'LAYAK_SIDANG';
        const statusGroup = isLayak ? 'LAYAK' : accCount >= 8 ? 'VALIDASI' : 'BELUM';
        return { mhs, dosen, accCount, val, statusGroup };
      })
      .sort((a, b) => b.accCount - a.accCount);
  }, [users, validations, getActivePlottingForStudent, getAccCountForStudent, getUserById]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allRows.filter((row) => {
      const matchSearch =
        !q ||
        row.mhs.nama.toLowerCase().includes(q) ||
        row.mhs.no_identitas.toLowerCase().includes(q);
      const matchDosen =
        dosenFilter === 'ALL' || String(row.dosen?.user_id || '') === dosenFilter;
      const matchStatus = statusFilter === 'ALL' || row.statusGroup === statusFilter;
      return matchSearch && matchDosen && matchStatus;
    });
  }, [allRows, search, dosenFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / DEFAULT_PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRows = useMemo(
    () =>
      filteredRows.slice(
        (safePage - 1) * DEFAULT_PAGE_SIZE,
        safePage * DEFAULT_PAGE_SIZE,
      ),
    [filteredRows, safePage],
  );

  const counts = useMemo(
    () => ({
      total: allRows.length,
      validasi: allRows.filter((r) => r.statusGroup === 'VALIDASI').length,
      layak: allRows.filter((r) => r.statusGroup === 'LAYAK').length,
      belum: allRows.filter((r) => r.statusGroup === 'BELUM').length,
    }),
    [allRows],
  );

  function openQuickValidate(row) {
    setModalRow(row);
    setCatatanProdi(
      'Mahasiswa telah memenuhi syarat minimal 8 logbook ACC dan disahkan untuk pendaftaran sidang.',
    );
  }

  async function handleConfirmValidate(e) {
    e.preventDefault();
    if (!modalRow) return;
    const ok = await validateStudent(
      modalRow.mhs.user_id,
      'LAYAK_SIDANG',
      catatanProdi,
    );
    if (ok) setModalRow(null);
  }

  return (
    <AppLayout pageTitle="Rekap Kelayakan Sidang">
      <div className="flex flex-col w-full space-y-6">
        {/* Header */}
        <div className="flex flex-col space-y-1">
          <div className="flex items-center gap-2 text-outline text-label-sm uppercase tracking-wider">
            <span>Monitoring Skripsi</span>
            <span>&bull;</span>
            <span>Semester Ganjil 2026/2027</span>
          </div>
          <h1 className="text-headline-lg text-on-surface tracking-tight">
            Rekap Kelayakan Sidang Mahasiswa
          </h1>
          <p className="text-body-md text-on-surface-variant max-w-2xl">
            Pemantauan pemenuhan batas ambang minimum 8 logbook bimbingan berstatus ACC serta
            verifikasi berkas kelayakan pendaftaran sidang skripsi mahasiswa.
          </p>
        </div>

        {/* 4 Stat Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-surface-container-lowest p-4 rounded-xl border border-outline-variant/30 flex items-center justify-between shadow-sm">
            <div>
              <span className="text-label-sm text-on-surface-variant uppercase">Total Mahasiswa</span>
              <div className="text-headline-md text-on-surface mt-1">{counts.total}</div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-surface-container-low flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[22px]">groups</span>
            </div>
          </div>
          <div className="bg-surface-container-lowest p-4 rounded-xl border border-outline-variant/30 flex items-center justify-between shadow-sm">
            <div>
              <span className="text-label-sm text-on-surface-variant uppercase">Siap Divalidasi</span>
              <div className="text-headline-md text-primary-container mt-1">{counts.validasi}</div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-surface-container-low flex items-center justify-center text-primary-container">
              <span className="material-symbols-outlined text-[22px]">assignment_turned_in</span>
            </div>
          </div>
          <div className="bg-surface-container-lowest p-4 rounded-xl border border-outline-variant/30 flex items-center justify-between shadow-sm">
            <div>
              <span className="text-label-sm text-on-surface-variant uppercase">Layak Sidang</span>
              <div className="text-headline-md text-secondary mt-1">{counts.layak}</div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-surface-container-low flex items-center justify-center text-secondary">
              <span className="material-symbols-outlined text-[22px]">verified</span>
            </div>
          </div>
          <div className="bg-surface-container-lowest p-4 rounded-xl border border-outline-variant/30 flex items-center justify-between shadow-sm">
            <div>
              <span className="text-label-sm text-on-surface-variant uppercase">Belum Memenuhi</span>
              <div className="text-headline-md text-outline mt-1">{counts.belum}</div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-surface-container-low flex items-center justify-center text-outline">
              <span className="material-symbols-outlined text-[22px]">pending</span>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/30 p-4 shadow-sm grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[20px]">
              search
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari nama atau NIM mahasiswa..."
              className="w-full pl-10 pr-3 h-10 rounded-lg bg-surface border border-outline-variant/40 text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
            />
          </div>
          <div className="md:col-span-3">
            <select
              value={dosenFilter}
              onChange={(e) => {
                setDosenFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter dosen pembimbing"
              className="w-full h-10 px-3 rounded-lg bg-surface border border-outline-variant/40 text-label-md text-on-surface focus:outline-none focus:border-primary"
            >
              <option value="ALL">Semua Dosen</option>
              {activeDosen.map((d) => (
                <option key={d.user_id} value={d.user_id}>
                  {d.nama}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter status kelayakan"
              className="w-full h-10 px-3 rounded-lg bg-surface border border-outline-variant/40 text-label-md text-on-surface focus:outline-none focus:border-primary"
            >
              <option value="ALL">Semua Status</option>
              <option value="VALIDASI">Siap Divalidasi</option>
              <option value="LAYAK">Layak Sidang</option>
              <option value="BELUM">Belum Memenuhi</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/30 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low border-b border-outline-variant/30 text-outline text-label-sm uppercase tracking-wider">
                  <th className="py-3 px-6 font-semibold">Mahasiswa &amp; NIM</th>
                  <th className="py-3 px-6 font-semibold">Dosen Pembimbing</th>
                  <th className="py-3 px-6 font-semibold">Logbook ACC</th>
                  <th className="py-3 px-6 font-semibold">Status Kelayakan</th>
                  <th className="py-3 px-6 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-container text-body-md text-on-surface">
                {paginatedRows.map((row) => {
                  const pct = Math.min(100, (row.accCount / 8) * 100);
                  const met = row.accCount >= 8;
                  return (
                    <tr key={row.mhs.user_id} className="hover:bg-surface-container-low/40 transition-colors">
                      <td className="py-3.5 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-label-md font-semibold text-primary shrink-0">
                            {getInitials(row.mhs.nama)}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="text-title-md text-on-surface truncate">
                              {row.mhs.nama}
                            </span>
                            <span className="font-code-mono text-code-mono text-outline">
                              NIM {row.mhs.no_identitas}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-6 text-label-md text-on-surface-variant">
                        {row.dosen?.nama || <span className="italic text-outline">Belum diplot</span>}
                      </td>
                      <td className="py-3.5 px-6">
                        <div className="flex flex-col space-y-1.5 max-w-[180px]">
                          <div className="flex justify-between items-center text-label-sm">
                            <span
                              className={`font-code-mono font-semibold ${
                                met ? 'text-secondary' : 'text-outline'
                              }`}
                            >
                              {row.accCount} ACC
                            </span>
                            {!met && <span className="text-outline">{Math.round(pct)}% Target</span>}
                          </div>
                          <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
                            <div
                              className={`h-full rounded-full ${met ? 'bg-secondary' : 'bg-outline'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-6">
                        {row.statusGroup === 'LAYAK' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-label-sm font-semibold uppercase">
                            <span className="material-symbols-outlined text-[14px]">
                              check_circle
                            </span>
                            Layak Sidang
                          </span>
                        )}
                        {row.statusGroup === 'VALIDASI' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-100 text-amber-800 border border-amber-200 text-label-sm font-semibold uppercase">
                            <span className="material-symbols-outlined text-[14px]">
                              hourglass_empty
                            </span>
                            Siap Divalidasi
                          </span>
                        )}
                        {row.statusGroup === 'BELUM' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-surface-container text-on-surface-variant border border-outline-variant/40 text-label-sm font-semibold uppercase">
                            <span className="material-symbols-outlined text-[14px]">cancel</span>
                            Belum Memenuhi
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-6 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          {row.statusGroup === 'VALIDASI' && (
                            <button
                              type="button"
                              onClick={() => openQuickValidate(row)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary-container hover:bg-primary text-on-primary text-label-md font-semibold transition-colors shadow-xs"
                            >
                              <span className="material-symbols-outlined text-[16px]">
                                how_to_reg
                              </span>
                              <span>Validasi</span>
                            </button>
                          )}
                          <Link
                            to={`/prodi/validasi/${row.mhs.user_id}`}
                            className="inline-flex items-center justify-center px-3 py-1.5 rounded-lg border border-outline-variant/40 bg-surface-container-lowest hover:bg-surface-container-low text-on-surface-variant text-label-md font-medium transition-colors"
                          >
                            Lihat Detail
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredRows.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-outline">
                      Data mahasiswa tidak ditemukan sesuai kriteria pencarian.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            totalItems={filteredRows.length}
            currentPage={safePage}
            onPageChange={setCurrentPage}
            itemLabel="mahasiswa skripsi aktif"
          />
          <div className="px-6 py-2.5 bg-surface-container-low/40 border-t border-outline-variant/20 flex items-center justify-end text-outline text-label-sm">
            <span className="font-code-mono text-code-mono text-on-surface-variant">
              Koor. Prodi: {currentUser?.nama}
            </span>
          </div>
        </div>
      </div>

      {/* Quick Validate Modal */}
      <Modal
        open={Boolean(modalRow)}
        onClose={() => setModalRow(null)}
        title="Validasi Kelayakan Sidang"
        icon="verified"
      >
        {modalRow && (
          <form onSubmit={handleConfirmValidate} className="space-y-4">
            <div className="bg-surface-container-low p-4 rounded-lg space-y-2 text-body-sm">
              <div className="flex justify-between">
                <span className="text-outline">Mahasiswa</span>
                <span className="font-semibold text-on-surface">{modalRow.mhs.nama}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-outline">NIM</span>
                <span className="font-code-mono text-on-surface">{modalRow.mhs.no_identitas}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-outline">Dosen Pembimbing</span>
                <span className="font-medium text-on-surface">{modalRow.dosen?.nama || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-outline">Logbook ACC</span>
                <span className="font-semibold text-secondary">
                  {modalRow.accCount} ACC (Memenuhi)
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-label-md font-medium text-on-surface block" htmlFor="quickProdiNote">
                Catatan Koordinator (Opsional)
              </label>
              <textarea
                id="quickProdiNote"
                rows={3}
                value={catatanProdi}
                onChange={(e) => setCatatanProdi(e.target.value)}
                placeholder="Tambahkan catatan persetujuan atau konfirmasi berkas..."
                className="w-full p-2.5 rounded-lg bg-surface border border-outline-variant/40 text-body-md text-on-surface focus:outline-none focus:border-primary resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalRow(null)}
                className="px-4 py-2 rounded-lg border border-outline-variant/40 text-label-md font-medium text-on-surface-variant hover:bg-surface-container-low"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-primary-container hover:bg-primary text-on-primary text-label-md font-semibold shadow-sm"
              >
                Setujui &amp; Sahkan Layak Sidang
              </button>
            </div>
          </form>
        )}
      </Modal>
    </AppLayout>
  );
}
