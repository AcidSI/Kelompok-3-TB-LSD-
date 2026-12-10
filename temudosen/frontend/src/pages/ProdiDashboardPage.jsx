import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import { useApp } from '../services/AppContext';
import { getInitials } from '../services/formatters';

export default function ProdiDashboardPage() {
  const { users, validations, getActivePlottingForStudent, getAccCountForStudent, getUserById } =
    useApp();

  const studentRecap = useMemo(() => {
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
      });
  }, [users, validations, getActivePlottingForStudent, getAccCountForStudent, getUserById]);

  const readyToValidate = studentRecap.filter((r) => r.statusGroup === 'VALIDASI');
  const layakList = studentRecap.filter((r) => r.statusGroup === 'LAYAK');
  const belumList = studentRecap.filter((r) => r.statusGroup === 'BELUM');

  return (
    <AppLayout pageTitle="Portal Koordinator">
      <div className="flex flex-col w-full space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-headline-lg text-on-surface tracking-tight">
            Ringkasan Validasi Skripsi
          </h1>
          <p className="text-body-md text-on-surface-variant mt-0.5">
            Monitoring progress bimbingan dan validasi kelayakan sidang mahasiswa program studi.
          </p>
        </div>

        {/* 4 KPI Counter Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-surface-container-lowest rounded-xl p-5 shadow-sm border border-outline-variant/20 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-label-sm text-outline uppercase font-semibold tracking-wider">
                Total Mahasiswa
              </span>
              <div className="w-10 h-10 rounded-lg bg-surface-container flex items-center justify-center text-primary">
                <span className="material-symbols-outlined text-[22px]">groups</span>
              </div>
            </div>
            <div className="mt-5">
              <div className="flex items-baseline gap-1.5">
                <span className="text-display text-on-surface font-bold">
                  {studentRecap.length}
                </span>
                <span className="text-label-md text-on-surface-variant">mahasiswa</span>
              </div>
              <p className="text-body-sm text-outline mt-1">Terdaftar aktif skripsi</p>
            </div>
          </div>

          <div className="bg-primary-container text-on-primary rounded-xl p-5 shadow-md flex flex-col justify-between relative overflow-hidden">
            <div className="flex items-center justify-between relative z-10">
              <span className="text-label-sm text-white/90 uppercase font-bold tracking-wider">
                Menunggu Validasi
              </span>
              <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center text-white">
                <span className="material-symbols-outlined material-symbols-filled text-[22px]">
                  assignment_turned_in
                </span>
              </div>
            </div>
            <div className="mt-5 relative z-10">
              <div className="flex items-baseline gap-1.5">
                <span className="text-display font-bold text-white">{readyToValidate.length}</span>
                <span className="text-label-md text-white/80">mahasiswa</span>
              </div>
              <div className="flex items-center gap-1.5 mt-1 text-white/90 text-label-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-300" />
                <span>Perlu tindakan verifikasi Prodi</span>
              </div>
            </div>
          </div>

          <div className="bg-surface-container-lowest rounded-xl p-5 shadow-sm border border-outline-variant/20 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-label-sm text-outline uppercase font-semibold tracking-wider">
                Layak Sidang
              </span>
              <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <span className="material-symbols-outlined text-[22px]">verified</span>
              </div>
            </div>
            <div className="mt-5">
              <div className="flex items-baseline gap-1.5">
                <span className="text-display text-on-surface font-bold">{layakList.length}</span>
                <span className="text-label-md text-on-surface-variant">mahasiswa</span>
              </div>
              <p className="text-body-sm text-emerald-600 font-medium mt-1">Telah disahkan</p>
            </div>
          </div>

          <div className="bg-surface-container-lowest rounded-xl p-5 shadow-sm border border-outline-variant/20 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-label-sm text-outline uppercase font-semibold tracking-wider">
                Belum Memenuhi
              </span>
              <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                <span className="material-symbols-outlined text-[22px]">pending_actions</span>
              </div>
            </div>
            <div className="mt-5">
              <div className="flex items-baseline gap-1.5">
                <span className="text-display text-on-surface font-bold">{belumList.length}</span>
                <span className="text-label-md text-on-surface-variant">mahasiswa</span>
              </div>
              <p className="text-body-sm text-outline mt-1">&lt; 8 ACC bimbingan</p>
            </div>
          </div>
        </div>

        {/* Short List: Mahasiswa Menunggu Validasi */}
        <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/20 overflow-hidden">
          <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-outline-variant/20">
            <div className="flex items-center gap-3">
              <div className="w-2 h-6 bg-primary-container rounded-full" />
              <div>
                <h2 className="text-title-md text-on-surface font-semibold">
                  Mahasiswa Menunggu Validasi
                </h2>
                <p className="text-body-sm text-on-surface-variant">
                  Telah mencapai syarat minimum 8 ACC bimbingan skripsi
                </p>
              </div>
            </div>
            <Link
              to="/prodi/rekap"
              className="inline-flex items-center gap-1 text-label-md font-semibold text-primary hover:text-primary-container transition-colors"
            >
              <span>Lihat semua di Rekap</span>
              <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            </Link>
          </div>

          <div className="p-4 space-y-2.5">
            {readyToValidate.length === 0 ? (
              <div className="py-10 text-center text-body-md text-outline">
                Semua mahasiswa yang memenuhi syarat sudah divalidasi.
              </div>
            ) : (
              readyToValidate.map(({ mhs, dosen, accCount }) => (
                <div
                  key={mhs.user_id}
                  className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-xl bg-surface hover:bg-surface-container-low transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-full bg-surface-container-high text-primary font-semibold flex items-center justify-center text-label-md shrink-0">
                      {getInitials(mhs.nama)}
                    </div>
                    <div className="flex flex-col min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-title-md text-on-surface font-semibold truncate">
                          {mhs.nama}
                        </span>
                        <span className="font-code-mono text-code-mono text-outline bg-surface-container-high px-2 py-0.5 rounded">
                          {mhs.no_identitas}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-on-surface-variant text-body-sm mt-0.5 truncate">
                        <span className="material-symbols-outlined text-[16px] text-outline">
                          person_outline
                        </span>
                        <span>
                          Pembimbing:{' '}
                          <span className="text-on-surface font-medium">
                            {dosen?.nama || 'Belum diplot'}
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between md:justify-end gap-4 shrink-0">
                    <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-label-sm font-semibold">
                      <span className="material-symbols-outlined material-symbols-filled text-[16px]">
                        check_circle
                      </span>
                      <span>{accCount} ACC</span>
                    </div>
                    <Link
                      to={`/prodi/validasi/${mhs.user_id}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary-container hover:bg-primary text-on-primary text-label-md font-semibold shadow-sm transition-colors"
                    >
                      <span>Tinjau</span>
                      <span className="material-symbols-outlined text-[16px]">visibility</span>
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
