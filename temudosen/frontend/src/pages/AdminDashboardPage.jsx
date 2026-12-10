import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import Modal from '../components/Modal';
import { useApp } from '../services/AppContext';
import { getInitials } from '../services/formatters';

export default function AdminDashboardPage() {
  const { users, plottings, assignPlotting } = useApp();

  const [quickPlotStudent, setQuickPlotStudent] = useState(null);
  const [selectedDosenId, setSelectedDosenId] = useState('');

  const activeDosen = useMemo(
    () => users.filter((u) => u.role === 'DOSEN' && Number(u.status_aktif) === 1),
    [users],
  );
  const activeMahasiswa = useMemo(
    () => users.filter((u) => u.role === 'MAHASISWA' && Number(u.status_aktif) === 1),
    [users],
  );
  const activeProdi = useMemo(
    () => users.filter((u) => u.role === 'PRODI' && Number(u.status_aktif) === 1),
    [users],
  );

  const plottedMhsIds = useMemo(
    () => new Set(plottings.filter((p) => Number(p.status_aktif) === 1).map((p) => p.mahasiswa_id)),
    [plottings],
  );

  const unassignedStudents = useMemo(
    () => activeMahasiswa.filter((m) => !plottedMhsIds.has(m.user_id)),
    [activeMahasiswa, plottedMhsIds],
  );

  const plottedPercent = activeMahasiswa.length
    ? (((activeMahasiswa.length - unassignedStudents.length) / activeMahasiswa.length) * 100).toFixed(1)
    : '0.0';

  function handleOpenQuickPlot(student) {
    setQuickPlotStudent(student);
    setSelectedDosenId('');
  }

  async function handleSubmitQuickPlot(e) {
    e.preventDefault();
    if (!quickPlotStudent || !selectedDosenId) return;
    const ok = await assignPlotting(quickPlotStudent.user_id, Number(selectedDosenId));
    if (ok) {
      setQuickPlotStudent(null);
      setSelectedDosenId('');
    }
  }

  return (
    <AppLayout pageTitle="Dashboard Admin">
      <div className="max-w-[1180px] w-full mx-auto space-y-6">
        {/* Top Action / Greeting Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-surface-container-lowest p-6 rounded-xl shadow-sm border border-outline-variant/20">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-tertiary-container/10 flex items-center justify-center text-tertiary shrink-0">
              <span className="material-symbols-outlined text-[28px]">admin_panel_settings</span>
            </div>
            <div>
              <span className="text-label-sm text-tertiary uppercase tracking-wider block mb-0.5">
                Pusat Kendali
              </span>
              <h1 className="text-headline-md text-on-surface">Dashboard Admin</h1>
            </div>
          </div>
          <Link
            to="/admin/plotting"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-primary-container hover:bg-primary text-on-primary transition-colors text-label-md font-semibold shadow-sm"
          >
            <span className="material-symbols-outlined text-[18px]">group_add</span>
            <span>Plotting Pembimbing</span>
          </Link>
        </div>

        {/* 4 Key Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-surface-container-lowest p-4 rounded-xl shadow-sm border border-outline-variant/20 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-label-sm uppercase text-on-surface-variant tracking-wider">
                Dosen Aktif
              </span>
              <div className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-on-surface-variant">
                <span className="material-symbols-outlined text-[18px]">badge</span>
              </div>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-display text-on-surface">{activeDosen.length}</span>
              <span className="text-body-sm text-on-surface-variant">dosen</span>
            </div>
            <div className="mt-3 pt-1 flex items-center gap-1 text-body-sm text-secondary">
              <span className="material-symbols-outlined text-[16px]">check_circle</span>
              <span className="text-label-sm">Status pembimbing aktif</span>
            </div>
          </div>

          <div className="bg-surface-container-lowest p-4 rounded-xl shadow-sm border border-outline-variant/20 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-label-sm uppercase text-on-surface-variant tracking-wider">
                Mahasiswa Aktif
              </span>
              <div className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-on-surface-variant">
                <span className="material-symbols-outlined text-[18px]">school</span>
              </div>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-display text-on-surface">{activeMahasiswa.length}</span>
              <span className="text-body-sm text-on-surface-variant">terdaftar</span>
            </div>
            <div className="mt-3 pt-1 flex items-center gap-1.5 text-body-sm text-on-surface-variant">
              <span className="font-code-mono text-code-mono text-tertiary font-semibold">
                {plottedPercent}%
              </span>
              <span className="text-label-sm">sudah terplot</span>
            </div>
          </div>

          <div className="bg-surface-container-lowest p-4 rounded-xl shadow-sm border border-outline-variant/20 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-label-sm uppercase text-on-surface-variant tracking-wider">
                Koordinator Prodi
              </span>
              <div className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-on-surface-variant">
                <span className="material-symbols-outlined text-[18px]">manage_accounts</span>
              </div>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-display text-on-surface">{activeProdi.length}</span>
              <span className="text-body-sm text-on-surface-variant">penanggung jawab</span>
            </div>
            <div className="mt-3 pt-1 flex items-center gap-1 text-body-sm text-on-surface-variant">
              <span className="material-symbols-outlined text-[16px] text-tertiary">
                verified_user
              </span>
              <span className="text-label-sm">Telah disahkan</span>
            </div>
          </div>

          <div className="bg-error-container/40 p-4 rounded-xl shadow-sm border border-error/15 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-label-sm uppercase text-on-error-container tracking-wider font-semibold">
                Belum Diplot
              </span>
              <div className="w-8 h-8 rounded-lg bg-error-container flex items-center justify-center text-error">
                <span className="material-symbols-outlined text-[18px]">warning</span>
              </div>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-display text-error">{unassignedStudents.length}</span>
              <span className="text-body-sm text-on-error-container font-medium">mahasiswa</span>
            </div>
            <div className="mt-3 pt-1 flex items-center gap-1 text-body-sm text-on-error-container font-medium">
              <span className="material-symbols-outlined text-[16px] text-error">
                priority_high
              </span>
              <span className="text-label-sm">
                {unassignedStudents.length > 0 ? 'Perlu tindakan segera' : 'Semua sudah terplot'}
              </span>
            </div>
          </div>
        </div>

        {/* Unassigned Students Queue */}
        <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/20 overflow-hidden">
          <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-surface-container-low/50">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-error" />
                <h2 className="text-title-md text-on-surface font-semibold">
                  Mahasiswa belum punya pembimbing
                </h2>
              </div>
              <p className="text-body-sm text-on-surface-variant mt-0.5">
                Antrean mahasiswa tugas akhir yang belum mendapatkan alokasi dosen pembimbing
              </p>
            </div>
            <Link
              to="/admin/plotting"
              className="inline-flex items-center gap-1 text-label-md text-tertiary hover:underline font-semibold"
            >
              <span>Lihat semua di Plotting</span>
              <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </Link>
          </div>

          <div className="divide-y divide-surface-container-high/60">
            {unassignedStudents.length === 0 ? (
              <div className="px-6 py-10 text-center text-body-md text-on-surface-variant">
                Seluruh mahasiswa aktif sudah memiliki dosen pembimbing.
              </div>
            ) : (
              unassignedStudents.slice(0, 5).map((mhs) => (
                <div
                  key={mhs.user_id}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-surface-container-low/30 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-9 h-9 rounded-full bg-surface-container-high flex items-center justify-center text-label-sm font-semibold text-on-surface-variant">
                      {getInitials(mhs.nama)}
                    </div>
                    <div>
                      <div className="text-label-md font-semibold text-on-surface">{mhs.nama}</div>
                      <div className="font-code-mono text-code-mono text-on-surface-variant">
                        NIM {mhs.no_identitas}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-error-container/70 text-on-error-container text-label-sm font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-error" />
                      Belum Ada Pembimbing
                    </span>
                    <button
                      type="button"
                      onClick={() => handleOpenQuickPlot(mhs)}
                      className="inline-flex items-center gap-1 px-4 py-1.5 rounded-lg bg-surface-container text-tertiary hover:bg-tertiary hover:text-on-tertiary text-label-md font-medium transition-colors"
                    >
                      <span className="material-symbols-outlined text-[16px]">add_task</span>
                      <span>Plot</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Quick Plot Modal */}
      <Modal
        open={Boolean(quickPlotStudent)}
        onClose={() => setQuickPlotStudent(null)}
        title="Plot Pembimbing"
        icon="person_add"
      >
        {quickPlotStudent && (
          <form onSubmit={handleSubmitQuickPlot} className="space-y-4">
            <div className="bg-surface-container-low p-3 rounded-lg">
              <p className="text-body-sm text-on-surface-variant">Mahasiswa:</p>
              <p className="text-title-md text-on-surface font-semibold">
                {quickPlotStudent.nama}
              </p>
              <p className="font-code-mono text-code-mono text-tertiary">
                NIM {quickPlotStudent.no_identitas}
              </p>
            </div>
            <div>
              <label
                htmlFor="quickPlotDosen"
                className="block text-label-sm text-on-surface-variant uppercase mb-1.5"
              >
                Pilih Dosen Pembimbing
              </label>
              <select
                id="quickPlotDosen"
                required
                value={selectedDosenId}
                onChange={(e) => setSelectedDosenId(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-surface border border-outline-variant text-body-md text-on-surface focus:outline-none focus:border-primary"
              >
                <option value="">-- Pilih Dosen Pembimbing --</option>
                {activeDosen.map((d) => (
                  <option key={d.user_id} value={d.user_id}>
                    {d.nama}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setQuickPlotStudent(null)}
                className="px-4 py-2 rounded-lg bg-surface-container text-on-surface-variant hover:bg-surface-container-high text-label-md font-medium"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-primary-container hover:bg-primary text-on-primary text-label-md font-semibold shadow-sm"
              >
                Simpan Plotting
              </button>
            </div>
          </form>
        )}
      </Modal>
    </AppLayout>
  );
}
