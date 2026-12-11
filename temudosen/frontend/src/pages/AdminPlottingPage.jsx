import { useMemo, useState } from 'react';
import AppLayout from '../components/AppLayout';
import Modal from '../components/Modal';
import Pagination, { DEFAULT_PAGE_SIZE } from '../components/Pagination';
import { useApp } from '../services/AppContext';
import { formatDateInput, formatDateShort, getInitials } from '../services/formatters';

export default function AdminPlottingPage() {
  const { users, plottings, assignPlotting, getUserById, showToast } = useApp();

  const [today] = useState(() => new Date());
  const [activeTab, setActiveTab] = useState('active');
  const [search, setSearch] = useState('');
  const [activePage, setActivePage] = useState(1);
  const [historyPage, setHistoryPage] = useState(1);

  const [modalStudent, setModalStudent] = useState(null);
  const [isReassign, setIsReassign] = useState(false);
  const [selectedDosenId, setSelectedDosenId] = useState('');
  const [confirmConsequence, setConfirmConsequence] = useState(false);

  const activeDosen = useMemo(
    () => users.filter((u) => u.role === 'DOSEN' && Number(u.status_aktif) === 1),
    [users],
  );
  const activeMahasiswa = useMemo(
    () => users.filter((u) => u.role === 'MAHASISWA' && Number(u.status_aktif) === 1),
    [users],
  );

  const activePlottingByMhs = useMemo(() => {
    const map = new Map();
    plottings
      .filter((p) => Number(p.status_aktif) === 1)
      .forEach((p) => map.set(p.mahasiswa_id, p));
    return map;
  }, [plottings]);

  const studentRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeMahasiswa
      .map((mhs) => {
        const plot = activePlottingByMhs.get(mhs.user_id) || null;
        const dosen = plot ? getUserById(plot.dosen_id) : null;
        return { mhs, plot, dosen };
      })
      .sort((a, b) => Number(Boolean(a.plot)) - Number(Boolean(b.plot)))
      .filter(({ mhs, dosen }) => {
        if (!q) return true;
        return (
          mhs.nama.toLowerCase().includes(q) ||
          mhs.no_identitas.toLowerCase().includes(q) ||
          (dosen?.nama || '').toLowerCase().includes(q)
        );
      });
  }, [activeMahasiswa, activePlottingByMhs, getUserById, search]);

  const historyRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return plottings
      .filter((p) => Number(p.status_aktif) === 0)
      .map((oldPlot) => {
        const mhs = getUserById(oldPlot.mahasiswa_id);
        const oldDosen = getUserById(oldPlot.dosen_id);
        const currentPlot = activePlottingByMhs.get(oldPlot.mahasiswa_id);
        const newDosen = currentPlot ? getUserById(currentPlot.dosen_id) : null;
        return {
          id: oldPlot.plotting_id,
          mhs,
          oldDosen,
          newDosen,
          newDate: currentPlot?.tanggal_penetapan || oldPlot.tanggal_penetapan,
        };
      })
      .filter(({ mhs }) => {
        if (!q || !mhs) return true;
        return mhs.nama.toLowerCase().includes(q) || mhs.no_identitas.toLowerCase().includes(q);
      });
  }, [plottings, getUserById, activePlottingByMhs, search]);

  const totalActivePages = Math.max(1, Math.ceil(studentRows.length / DEFAULT_PAGE_SIZE));
  const safeActivePage = Math.min(activePage, totalActivePages);
  const paginatedStudentRows = useMemo(
    () =>
      studentRows.slice(
        (safeActivePage - 1) * DEFAULT_PAGE_SIZE,
        safeActivePage * DEFAULT_PAGE_SIZE,
      ),
    [studentRows, safeActivePage],
  );

  const totalHistoryPages = Math.max(1, Math.ceil(historyRows.length / DEFAULT_PAGE_SIZE));
  const safeHistoryPage = Math.min(historyPage, totalHistoryPages);
  const paginatedHistoryRows = useMemo(
    () =>
      historyRows.slice(
        (safeHistoryPage - 1) * DEFAULT_PAGE_SIZE,
        safeHistoryPage * DEFAULT_PAGE_SIZE,
      ),
    [historyRows, safeHistoryPage],
  );

  const plottedCount = activePlottingByMhs.size;
  const unassignedCount = Math.max(0, activeMahasiswa.length - plottedCount);
  const plottedPct = activeMahasiswa.length
    ? ((plottedCount / activeMahasiswa.length) * 100).toFixed(1)
    : '0.0';

  function openAssign(mhs, currentPlot) {
    setModalStudent(mhs);
    setIsReassign(Boolean(currentPlot));
    setSelectedDosenId(currentPlot ? String(currentPlot.dosen_id) : '');
    setConfirmConsequence(false);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!modalStudent || !selectedDosenId) return;
    if (isReassign && !confirmConsequence) {
      showToast(
        'Mohon centang konfirmasi konsekuensi perpindahan dosen pembimbing terlebih dahulu.',
        'warning',
        'Konfirmasi Diperlukan',
      );
      return;
    }
    const ok = await assignPlotting(
      modalStudent.user_id,
      Number(selectedDosenId),
      formatDateInput(),
    );
    if (ok) {
      setModalStudent(null);
    }
  }

  return (
    <AppLayout pageTitle="Plotting Pembimbing">
      <div className="flex flex-col w-full gap-6">
        {/* Top Banner */}
        <div className="bg-surface-container-lowest rounded-xl p-6 shadow-sm border border-outline-variant/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-headline-lg text-on-surface tracking-tight">
              Plotting Dosen Pembimbing
            </h1>
            <p className="text-body-md text-on-surface-variant max-w-2xl">
              Kelola alokasi pembimbing tunggal untuk mahasiswa semester akhir. Pastikan distribusi beban bimbingan merata sesuai ketentuan program studi.
            </p>
          </div>
          {unassignedCount > 0 && (
            <button
              type="button"
              onClick={() => {
                const firstUnassigned = studentRows.find((r) => !r.plot);
                if (firstUnassigned) openAssign(firstUnassigned.mhs, null);
              }}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-primary-container text-on-primary hover:bg-primary transition-colors text-label-md font-semibold shadow-sm self-start md:self-center"
            >
              <span className="material-symbols-outlined text-[18px]">person_add</span>
              <span>Plot Baru</span>
            </button>
          )}
        </div>

        {/* 4 Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-surface-container-lowest p-4 rounded-xl shadow-sm border border-outline-variant/20 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-label-sm uppercase tracking-wider text-on-surface-variant font-semibold">
                Total Mahasiswa Aktif
              </span>
              <div className="w-8 h-8 rounded-lg bg-surface-container-high flex items-center justify-center text-primary">
                <span className="material-symbols-outlined text-[20px]">groups</span>
              </div>
            </div>
            <div className="mt-4 flex items-baseline gap-1.5">
              <span className="text-display text-on-surface">{activeMahasiswa.length}</span>
              <span className="text-body-sm text-on-surface-variant">Mahasiswa</span>
            </div>
            <div className="mt-2 w-full bg-surface-container rounded-full h-1.5 overflow-hidden">
              <div className="bg-primary h-full rounded-full w-full" />
            </div>
          </div>

          <div className="bg-surface-container-lowest p-4 rounded-xl shadow-sm border border-outline-variant/20 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-label-sm uppercase tracking-wider text-on-surface-variant font-semibold">
                Terplot Aktif
              </span>
              <div className="w-8 h-8 rounded-lg bg-secondary-container flex items-center justify-center text-on-secondary-container">
                <span className="material-symbols-outlined text-[20px]">how_to_reg</span>
              </div>
            </div>
            <div className="mt-4 flex items-baseline gap-1.5">
              <span className="text-display text-secondary">{plottedCount}</span>
              <span className="text-body-sm text-on-surface-variant">
                / {activeMahasiswa.length} ({plottedPct}%)
              </span>
            </div>
            <div className="mt-2 w-full bg-surface-container rounded-full h-1.5 overflow-hidden">
              <div className="bg-secondary h-full rounded-full" style={{ width: `${plottedPct}%` }} />
            </div>
          </div>

          <div className="bg-surface-container-lowest p-4 rounded-xl shadow-sm border border-outline-variant/20 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-label-sm uppercase tracking-wider text-on-surface-variant font-semibold">
                Belum Diplot
              </span>
              <div className="w-8 h-8 rounded-lg bg-surface-container-high flex items-center justify-center text-error">
                <span className="material-symbols-outlined text-[20px]">pending_actions</span>
              </div>
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-display text-error">{unassignedCount}</span>
              {unassignedCount > 0 && (
                <span className="text-label-sm px-1.5 py-0.5 rounded bg-error-container text-on-error-container font-semibold uppercase">
                  Peringatan
                </span>
              )}
            </div>
            <div className="mt-2 w-full bg-surface-container rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-error h-full rounded-full"
                style={{ width: `${(100 - Number(plottedPct)).toFixed(1)}%` }}
              />
            </div>
          </div>

          <div className="bg-surface-container-lowest p-4 rounded-xl shadow-sm border border-outline-variant/20 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-label-sm uppercase tracking-wider text-on-surface-variant font-semibold">
                Riwayat Pergantian
              </span>
              <div className="w-8 h-8 rounded-lg bg-surface-container-high flex items-center justify-center text-tertiary">
                <span className="material-symbols-outlined text-[20px]">swap_horiz</span>
              </div>
            </div>
            <div className="mt-4 flex items-baseline gap-1.5">
              <span className="text-display text-on-surface">{historyRows.length}</span>
              <span className="text-body-sm text-on-surface-variant">Kasus revisi alokasi</span>
            </div>
            <div className="mt-2 w-full bg-surface-container rounded-full h-1.5 overflow-hidden">
              <div className="bg-tertiary h-full rounded-full w-1/4" />
            </div>
          </div>
        </div>

        {/* Rule Note */}
        <div className="bg-primary-fixed/30 rounded-xl p-4 flex items-start gap-3">
          <div className="p-1.5 rounded-lg bg-primary-container text-on-primary-container mt-0.5 shrink-0">
            <span className="material-symbols-outlined text-[20px]">info</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-title-md text-on-surface font-semibold">
              Aturan Penetapan Bimbingan
            </span>
            <p className="text-body-md text-on-surface-variant">
              1 mahasiswa hanya memiliki 1 pembimbing aktif.{' '}
              <strong>Koordinator Prodi (Dr. Siti Rahmawati, M.Cs)</strong> tidak dapat dijadikan
              pembimbing skripsi guna menjaga netralitas dan fokus manajerial prodi.
            </p>
          </div>
        </div>

        {/* Main Workspace Tabs */}
        <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/20 overflow-hidden flex flex-col">
          <div className="px-6 py-4 bg-surface-container-low flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('active')}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-label-md font-semibold transition-all ${
                  activeTab === 'active'
                    ? 'bg-surface-container-lowest text-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">verified_user</span>
                <span>Plotting Aktif ({studentRows.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-label-md font-semibold transition-all ${
                  activeTab === 'history'
                    ? 'bg-surface-container-lowest text-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">history</span>
                <span>Riwayat Pergantian</span>
                <span className="ml-1 px-1.5 py-0.5 rounded-full bg-surface-container-high text-on-surface-variant font-code-mono text-code-mono">
                  {historyRows.length}
                </span>
              </button>
            </div>

            <div className="relative w-full md:w-64">
              <span className="material-symbols-outlined absolute left-2.5 top-2 text-outline text-[18px]">
                search
              </span>
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setActivePage(1);
                  setHistoryPage(1);
                }}
                placeholder="Cari nama atau NIM..."
                className="w-full h-9 pl-9 pr-3 text-body-sm rounded-lg bg-surface-container-lowest text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          {activeTab === 'active' ? (
            <div className="w-full overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-low text-label-sm uppercase tracking-wider text-on-surface-variant">
                    <th className="py-3 px-6">Mahasiswa</th>
                    <th className="py-3 px-4">NIM</th>
                    <th className="py-3 px-4">Dosen Pembimbing Aktif</th>
                    <th className="py-3 px-4">Tanggal Penetapan</th>
                    <th className="py-3 px-6 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-container text-body-md text-on-surface">
                  {paginatedStudentRows.map(({ mhs, plot, dosen }) => (
                    <tr key={mhs.user_id} className="hover:bg-surface-container-low/50 transition-colors">
                      <td className="py-3.5 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary-fixed text-on-primary-fixed flex items-center justify-center font-code-mono text-code-mono font-semibold shrink-0">
                            {getInitials(mhs.nama)}
                          </div>
                          <span className="text-title-md text-on-surface font-semibold">
                            {mhs.nama}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-code-mono text-code-mono text-on-surface-variant">
                        {mhs.no_identitas}
                      </td>
                      <td className="py-3.5 px-4">
                        {dosen ? (
                          <div className="flex items-center gap-1.5">
                            <span className="material-symbols-outlined text-[18px] text-secondary">
                              person_check
                            </span>
                            <span className="text-label-md font-semibold text-on-surface">
                              {dosen.nama}
                            </span>
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-surface-container-high text-on-surface-variant text-label-sm uppercase font-semibold">
                            <span className="w-1.5 h-1.5 rounded-full bg-outline" />
                            Belum Diplot
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-code-mono text-code-mono text-on-surface-variant">
                        {plot ? formatDateShort(plot.tanggal_penetapan) : '-'}
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        {plot ? (
                          <button
                            type="button"
                            onClick={() => openAssign(mhs, plot)}
                            className="px-3.5 py-1.5 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-on-surface text-label-md font-medium transition-colors"
                          >
                            Pindahkan
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openAssign(mhs, null)}
                            className="px-3.5 py-1.5 rounded-lg bg-primary-container hover:bg-primary text-on-primary text-label-md font-semibold transition-colors shadow-sm"
                          >
                            Tetapkan Pembimbing
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Pagination
                totalItems={studentRows.length}
                currentPage={safeActivePage}
                onPageChange={setActivePage}
                itemLabel="mahasiswa aktif"
              />
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-low text-label-sm uppercase tracking-wider text-on-surface-variant">
                    <th className="py-3 px-6">Mahasiswa</th>
                    <th className="py-3 px-4">Dosen Lama</th>
                    <th className="py-3 px-4">Dosen Baru</th>
                    <th className="py-3 px-6 text-right">Tanggal Penetapan Baru</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-container text-body-md text-on-surface">
                  {paginatedHistoryRows.map((row) => (
                    <tr key={row.id} className="hover:bg-surface-container-low/50 transition-colors">
                      <td className="py-3.5 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-surface-container-high flex items-center justify-center font-code-mono text-code-mono font-semibold shrink-0">
                            {getInitials(row.mhs?.nama)}
                          </div>
                          <div className="flex flex-col">
                            <span className="text-title-md text-on-surface font-semibold">
                              {row.mhs?.nama}
                            </span>
                            <span className="font-code-mono text-body-sm text-on-surface-variant">
                              {row.mhs?.no_identitas}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-on-surface-variant">{row.oldDosen?.nama}</td>
                      <td className="py-3.5 px-4 text-label-md font-semibold text-secondary">
                        {row.newDosen?.nama || '-'}
                      </td>
                      <td className="py-3.5 px-6 text-right font-code-mono text-code-mono text-on-surface-variant">
                        {formatDateShort(row.newDate)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Pagination
                totalItems={historyRows.length}
                currentPage={safeHistoryPage}
                onPageChange={setHistoryPage}
                itemLabel="riwayat pergantian"
              />
            </div>
          )}
        </div>

        {/* Active Supervisors Overview */}
        <div className="bg-surface-container-lowest rounded-xl p-5 shadow-sm border border-outline-variant/20">
          <div className="flex items-center justify-between mb-3">
            <span className="text-title-md text-on-surface font-semibold">
              Dosen Pembimbing Aktif Terdaftar
            </span>
            <span className="text-label-sm px-2 py-0.5 rounded bg-secondary-container text-on-secondary-container font-semibold uppercase">
              {activeDosen.length} DOSEN AKTIF
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {activeDosen.map((d, idx) => (
              <div
                key={d.user_id}
                className="p-3 rounded-lg bg-surface-container-low flex items-center gap-3"
              >
                <div className="w-8 h-8 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center font-semibold text-label-md shrink-0">
                  {idx + 1}
                </div>
                <div className="min-w-0">
                  <div className="text-label-md font-semibold text-on-surface truncate">
                    {d.nama}
                  </div>
                  <div className="font-code-mono text-[11px] text-on-surface-variant">
                    NIP. {d.no_identitas}
                  </div>
                  <div className="text-body-sm text-secondary font-medium">
                    Status: Aktif Membimbing
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Assign / Reassign Modal */}
      <Modal
        open={Boolean(modalStudent)}
        onClose={() => setModalStudent(null)}
        title={isReassign ? 'Pindahkan Pembimbing' : 'Penetapan Dosen Pembimbing'}
        icon="assignment_ind"
      >
        {modalStudent && (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="p-3 rounded-lg bg-surface-container-low">
              <span className="text-label-sm text-outline uppercase">Mahasiswa Terpilih</span>
              <div className="text-title-md text-on-surface font-semibold mt-0.5">
                {modalStudent.nama}
              </div>
              <div className="font-code-mono text-code-mono text-on-surface-variant">
                NIM. {modalStudent.no_identitas}
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="pembimbingSelect"
                className="text-label-md text-on-surface font-semibold"
              >
                Pilih Dosen Pembimbing <span className="text-error">*</span>
              </label>
              <select
                id="pembimbingSelect"
                required
                value={selectedDosenId}
                onChange={(e) => setSelectedDosenId(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface text-body-md focus:outline-none focus:border-primary"
              >
                <option value="">Pilih salah satu dosen pembimbing aktif...</option>
                {activeDosen.map((d) => (
                  <option key={d.user_id} value={d.user_id}>
                    {d.nama}
                  </option>
                ))}
              </select>
              <span className="text-body-sm text-on-surface-variant">
                *Daftar hanya menampilkan Dosen Pembimbing aktif. Koordinator Prodi tidak dapat dipilih.
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-label-md text-on-surface font-semibold" htmlFor="tglPenetapan">
                Tanggal Penetapan
              </label>
              <input
                id="tglPenetapan"
                type="text"
                readOnly
                value={formatDateShort(today)}
                className="w-full h-10 px-3 rounded-lg bg-surface-container-low text-on-surface font-code-mono text-code-mono cursor-not-allowed"
              />
            </div>

            {isReassign && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col gap-2">
                <div className="flex items-start gap-2">
                  <span className="material-symbols-outlined text-amber-700 text-[20px] shrink-0 mt-0.5">
                    warning
                  </span>
                  <div className="flex flex-col gap-1">
                    <span className="text-label-md font-semibold text-amber-900">
                      Konfirmasi Akibat Perpindahan Pembimbing
                    </span>
                    <ul className="text-body-sm text-amber-800 list-disc pl-4 space-y-0.5">
                      <li>Plotting pembimbing lama akan dinonaktifkan.</li>
                      <li>
                        Logbook yang <strong>sudah ACC</strong> dari dosen lama{' '}
                        <strong>tetap valid dan dihitung</strong>.
                      </li>
                      <li>
                        Logbook yang <strong>belum di-ACC</strong> tidak dihitung dan{' '}
                        <strong>tidak bisa lagi di-ACC</strong> oleh dosen lama.
                      </li>
                    </ul>
                  </div>
                </div>
                <label className="flex items-start gap-2 pt-1 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={confirmConsequence}
                    onChange={(e) => setConfirmConsequence(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded text-primary-container cursor-pointer"
                  />
                  <span className="text-body-sm text-amber-900 font-medium">
                    Saya memahami konsekuensi perpindahan dosen pembimbing ini.
                  </span>
                </label>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-surface-container">
              <button
                type="button"
                onClick={() => setModalStudent(null)}
                className="px-4 py-2 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-on-surface text-label-md font-medium"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-primary-container hover:bg-primary text-on-primary text-label-md font-semibold shadow-sm flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[18px]">check_circle</span>
                <span>Simpan Plotting</span>
              </button>
            </div>
          </form>
        )}
      </Modal>
    </AppLayout>
  );
}
