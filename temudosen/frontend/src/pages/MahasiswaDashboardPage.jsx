import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import { useApp } from '../services/AppContext';
import {
  formatSlotDate,
  formatSlotTime,
  parseDateTime,
} from '../services/formatters';

export default function MahasiswaDashboardPage() {
  const [now, setNow] = useState(() => Date.now());
  const {
    currentUser,
    slots,
    logbooks,
    validations,
    studentNotifications,
    getActivePlottingForStudent,
    getAccCountForStudent,
    getUserById,
  } = useApp();

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  const activePlot = getActivePlottingForStudent(currentUser?.user_id);
  const advisor = activePlot ? getUserById(activePlot.dosen_id) : null;
  const accCount = getAccCountForStudent(currentUser?.user_id);
  const progressPct = Math.min(100, (accCount / 8) * 100);
  const remainingAcc = Math.max(0, 8 - accCount);

  const mySlots = useMemo(
    () => slots.filter((s) => s.mahasiswa_id === currentUser?.user_id),
    [slots, currentUser],
  );

  const cancelledNotifs = useMemo(
    () =>
      [...studentNotifications]
        .sort((a, b) => parseDateTime(b.waktu_mulai) - parseDateTime(a.waktu_mulai)),
    [studentNotifications],
  );

  const nextUpcomingSlot = useMemo(
    () =>
      mySlots
        .filter((s) => s.status_slot === 'DIPESAN' && parseDateTime(s.waktu_mulai) > new Date(now))
        .sort((a, b) => parseDateTime(a.waktu_mulai) - parseDateTime(b.waktu_mulai))[0] || null,
    [mySlots, now],
  );

  const needsLogbookSlot = useMemo(
    () =>
      mySlots
        .filter((s) => {
          if (s.status_slot !== 'DIPESAN') return false;
          const dt = parseDateTime(s.waktu_mulai);
          const hasLb = logbooks.some((l) => l.slot_id === s.slot_id);
          return dt <= new Date(now) && !hasLb;
        })
        .sort((a, b) => parseDateTime(b.waktu_mulai) - parseDateTime(a.waktu_mulai))[0] || null,
    [mySlots, logbooks, now],
  );

  const validation = validations.find((v) => v.mahasiswa_id === currentUser?.user_id) || null;
  const isLayak = validation?.status_layak === 'LAYAK_SIDANG';

  const hoursLeft = needsLogbookSlot
    ? Math.max(
        0,
        Math.round(
          24 - (now - parseDateTime(needsLogbookSlot.waktu_mulai).getTime()) / (1000 * 60 * 60),
        ),
      )
    : 0;

  return (
    <AppLayout pageTitle="Dashboard">
      <div className="flex flex-col w-full gap-6">
        {/* In-App Cancellation Notification Banner (FR-M2-07) */}
        {cancelledNotifs.length > 0 && (
          <div className="w-full bg-rose-50 border border-rose-200/80 text-rose-900 rounded-xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-rose-100 flex items-center justify-center shrink-0 text-rose-600">
                <span className="material-symbols-outlined text-[20px]">event_busy</span>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                <span className="text-label-md font-semibold text-rose-900">
                  Slot {formatSlotDate(cancelledNotifs[0].waktu_mulai)}{' '}
                  {formatSlotTime(cancelledNotifs[0].waktu_mulai)} dibatalkan dosen.
                </span>
                <span className="text-body-sm text-rose-700">
                  Silakan jadwalkan ulang slot baru.
                </span>
              </div>
            </div>
            <Link
              to="/mahasiswa/pesan-slot"
              className="inline-flex items-center justify-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white px-3.5 py-1.5 h-8 rounded-lg transition-colors shrink-0 text-body-sm font-medium"
            >
              <span>Pesan Slot Baru</span>
              <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </Link>
          </div>
        )}

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 border-b border-outline-variant/20 pb-4">
          <div>
            <h1 className="text-headline-md font-bold tracking-tight text-on-surface">Dashboard</h1>
            <p className="text-body-sm text-on-surface-variant mt-0.5">
              Ringkasan progres bimbingan tugas akhir dan jadwal sesi aktif.
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-outline text-label-sm bg-surface-container-lowest border border-outline-variant/30 px-3 py-1.5 rounded-lg self-start md:self-auto">
            <span className="material-symbols-outlined text-[16px] text-primary">
              calendar_today
            </span>
            <span>{new Intl.DateTimeFormat('id-ID', { dateStyle: 'full', timeStyle: 'short' }).format(new Date(now))}</span>
          </div>
        </div>

        {/* Summary Bento Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Card 1: Dosen Pembimbing */}
          <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-5 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-label-sm font-semibold uppercase tracking-wider text-outline">
                  Dosen Pembimbing
                </span>
                <span className="w-8 h-8 rounded-lg bg-primary-container/10 flex items-center justify-center text-primary">
                  <span className="material-symbols-outlined text-[18px]">school</span>
                </span>
              </div>
              {advisor ? (
                <div className="space-y-1 mb-4">
                  <h3 className="font-semibold text-on-surface text-title-md leading-snug">
                    {advisor.nama}
                  </h3>
                  <p className="font-code-mono text-code-mono text-outline">
                    NIP {advisor.no_identitas}
                  </p>
                </div>
              ) : (
                <p className="text-body-sm text-error mb-4">
                  Belum memiliki dosen pembimbing aktif. Hubungi Admin.
                </p>
              )}
            </div>
            <div className="pt-3 border-t border-outline-variant/20 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-primary/10 text-primary text-body-sm font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                {advisor ? 'Plotting Aktif' : 'Belum Diplot'}
              </span>
              <Link to="/mahasiswa/pesan-slot" className="text-body-sm text-primary hover:underline font-medium">
                Lihat Slot
              </Link>
            </div>
          </div>

          {/* Card 2: Progres Bimbingan */}
          <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-5 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-label-sm font-semibold uppercase tracking-wider text-outline">
                  Progres Bimbingan
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded text-body-sm font-medium bg-amber-50 text-amber-700 border border-amber-200/60">
                  {remainingAcc > 0 ? `${remainingAcc} Sesi Tersisa` : 'Target Tercapai'}
                </span>
              </div>
              <div className="flex items-baseline gap-2 mt-2 mb-1">
                <span className="text-display font-bold text-on-surface leading-none">
                  {accCount}
                  <span className="text-headline-sm text-outline font-normal">/8</span>
                </span>
                <span className="text-body-sm font-semibold px-1.5 py-0.5 bg-blue-50 text-primary rounded">
                  ACC
                </span>
              </div>
              <p className="text-body-sm text-on-surface-variant mt-2">
                Target minimal 8 ACC untuk kelayakan sidang.
              </p>
            </div>
            <div className="pt-4">
              <div className="w-full bg-surface-container rounded-full h-2 overflow-hidden mb-2">
                <div
                  className="bg-primary h-full rounded-full transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <div className="flex justify-between items-center text-body-sm text-outline">
                <span>{progressPct.toFixed(1)}% selesai</span>
                <span className="text-primary font-medium">8 ACC Target</span>
              </div>
            </div>
          </div>

          {/* Card 3: Sesi Berikutnya */}
          <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-5 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-label-sm font-semibold uppercase tracking-wider text-outline">
                  Sesi Berikutnya
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded text-body-sm font-medium bg-blue-50 text-primary border border-blue-100">
                  {nextUpcomingSlot ? 'Dipesan' : 'Belum Ada'}
                </span>
              </div>
              <div className="my-3">
                {nextUpcomingSlot ? (
                  <div className="flex items-start gap-2 text-on-surface font-semibold text-title-md leading-snug">
                    <span className="material-symbols-outlined text-[18px] text-primary mt-0.5 shrink-0">
                      calendar_today
                    </span>
                    <span>
                      {formatSlotDate(nextUpcomingSlot.waktu_mulai)},{' '}
                      {formatSlotTime(nextUpcomingSlot.waktu_mulai)}
                    </span>
                  </div>
                ) : (
                  <p className="text-body-sm text-on-surface-variant">
                    Belum ada jadwal sesi bimbingan mendatang.
                  </p>
                )}
              </div>
            </div>
            <div className="pt-3 border-t border-outline-variant/20 flex items-center justify-between text-body-sm">
              <span className="text-outline">Status Sesi</span>
              <span className="inline-flex items-center gap-1 text-primary font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                {nextUpcomingSlot ? 'Dipesan' : 'Kosong'}
              </span>
            </div>
          </div>

          {/* Card 4: Perlu Logbook */}
          <div className="bg-surface-container-lowest border border-blue-200/80 rounded-xl p-5 shadow-sm flex flex-col justify-between relative overflow-hidden bg-gradient-to-b from-blue-50/40 to-surface-container-lowest">
            <div className="w-full h-1 bg-primary absolute top-0 left-0" />
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-label-sm font-semibold uppercase tracking-wider text-primary flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px] text-primary">
                    edit_note
                  </span>
                  Perlu Logbook
                </span>
                {needsLogbookSlot && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-body-sm font-medium bg-amber-100 text-amber-800">
                    Sisa {hoursLeft} Jam
                  </span>
                )}
              </div>
              {needsLogbookSlot ? (
                <>
                  <h4 className="font-semibold text-on-surface text-title-md mb-1">
                    Sesi Bimbingan
                  </h4>
                  <p className="text-body-sm font-medium text-outline mb-2">
                    {formatSlotDate(needsLogbookSlot.waktu_mulai)},{' '}
                    {formatSlotTime(needsLogbookSlot.waktu_mulai)} &bull; Dipesan
                  </p>
                  <p className="text-body-sm text-on-surface-variant leading-relaxed">
                    Segera catat rangkuman revisi sebelum batas pengisian 24 jam berakhir.
                  </p>
                </>
              ) : (
                <p className="text-body-sm text-on-surface-variant mt-2">
                  Tidak ada sesi terbuka yang menunggu pengisian logbook saat ini.
                </p>
              )}
            </div>
            <div className="pt-4 mt-2">
              <Link
                to="/mahasiswa/logbook"
                className="w-full inline-flex items-center justify-center gap-1.5 bg-primary hover:bg-primary/90 text-on-primary text-body-sm font-semibold h-9 px-4 rounded-lg transition-colors shadow-sm"
              >
                <span>{needsLogbookSlot ? 'Isi Logbook' : 'Lihat Logbook Saya'}</span>
                <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
              </Link>
            </div>
          </div>

          {/* Card 5: Status Kelayakan Sidang */}
          <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-5 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-label-sm font-semibold uppercase tracking-wider text-outline">
                  Status Kelayakan Sidang
                </span>
                <span
                  className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                    isLayak ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">
                    {isLayak ? 'verified' : 'hourglass_top'}
                  </span>
                </span>
              </div>
              <div className="space-y-2 my-2">
                <span
                  className={`inline-flex items-center px-2.5 py-1 rounded-full text-body-sm font-semibold ${
                    isLayak
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200/60'
                  }`}
                >
                  {isLayak ? 'Layak Sidang' : 'Menunggu Validasi'}
                </span>
                <p className="text-body-sm text-on-surface-variant leading-relaxed">
                  {validation?.catatan_prodi || 'Belum divalidasi Koordinator Prodi'}
                </p>
              </div>
            </div>
            <div className="pt-3 border-t border-outline-variant/20 flex items-center justify-between text-body-sm">
              <span className="text-outline">Progres Saat Ini</span>
              <span className="font-semibold text-on-surface">{accCount}/8 ACC</span>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
