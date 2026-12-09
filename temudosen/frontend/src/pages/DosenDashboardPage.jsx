import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import { SlotStatusBadge } from '../components/StatusBadge';
import { useApp } from '../services/AppContext';
import {
  formatSlotDate,
  formatSlotTime,
  getDayParts,
  parseDateTime,
} from '../services/mockData';

const WEEK_START = new Date('2026-11-30T00:00:00');
const WEEK_END = new Date('2026-12-07T00:00:00');

export default function DosenDashboardPage() {
  const { currentUser, slots, logbooks, plottings, getUserById } = useApp();

  const mySlots = useMemo(
    () => slots.filter((s) => s.dosen_id === currentUser?.user_id),
    [slots, currentUser],
  );

  const weeklyActiveSlots = useMemo(
    () =>
      mySlots.filter((s) => {
        if (s.status_slot === 'DIBATALKAN') return false;
        const dt = parseDateTime(s.waktu_mulai);
        return dt && dt >= WEEK_START && dt < WEEK_END;
      }),
    [mySlots],
  );

  const scheduledThisWeek = useMemo(
    () => weeklyActiveSlots.filter((s) => s.status_slot === 'DIPESAN'),
    [weeklyActiveSlots],
  );

  const pendingReviewCount = useMemo(() => {
    const slotMap = new Map(mySlots.map((s) => [s.slot_id, s]));
    return logbooks.filter((l) => {
      if (l.status_acc !== 'MENUNGGU_ACC') return false;
      const slot = slotMap.get(l.slot_id);
      if (!slot) return false;
      return plottings.some(
        (p) =>
          p.mahasiswa_id === slot.mahasiswa_id &&
          p.dosen_id === currentUser?.user_id &&
          Number(p.status_aktif) === 1,
      );
    }).length;
  }, [mySlots, logbooks, plottings, currentUser]);

  const nearestSessions = useMemo(() => {
    return mySlots
      .filter((s) => {
        const dt = parseDateTime(s.waktu_mulai);
        return dt && dt >= WEEK_START && dt < WEEK_END;
      })
      .sort((a, b) => parseDateTime(a.waktu_mulai) - parseDateTime(b.waktu_mulai))
      .slice(0, 3);
  }, [mySlots]);

  const quotaCount = weeklyActiveSlots.length;
  const isQuotaLow = quotaCount < 3;

  return (
    <AppLayout pageTitle="Dashboard Dosen Pembimbing">
      <div className="flex flex-col w-full gap-6 max-w-[1180px] mx-auto">
        {/* Weekly Quota Warning Banner */}
        {isQuotaLow && (
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-primary-fixed/30 border border-primary-fixed rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-primary-container text-on-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]">info</span>
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-title-md text-on-surface font-semibold">
                    Slot minggu ini {quotaCount}/3. Buka minimal 3 slot
                  </span>
                  <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-primary-fixed text-primary">
                    Perhatian
                  </span>
                </div>
                <p className="text-body-sm text-on-surface-variant mt-0.5">
                  Pekan berjalan (30 Nov – 6 Des 2026). Segera sediakan minimal {3 - quotaCount}{' '}
                  slot tambahan untuk mahasiswa bimbingan.
                </p>
              </div>
            </div>
            <Link
              to="/dosen/slot"
              className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg bg-primary-container text-on-primary text-label-md font-semibold hover:bg-primary transition-colors shadow-sm shrink-0 w-full md:w-auto"
            >
              <span className="material-symbols-outlined text-[18px]">add_circle</span>
              <span>Buka Slot</span>
            </Link>
          </div>
        )}

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="font-code-mono text-code-mono text-primary font-semibold uppercase tracking-wider block mb-1">
              Ikhtisar Aktivitas
            </span>
            <h1 className="text-headline-lg text-on-surface tracking-tight">
              Dashboard Dosen Pembimbing
            </h1>
            <p className="text-body-md text-on-surface-variant mt-0.5">
              Pemantauan jadwal bimbingan aktif dan antrean telaah logbook mahasiswa bimbingan.
            </p>
          </div>
          <div className="flex items-center gap-1.5 bg-surface-container-lowest border border-outline-variant/30 px-4 py-1.5 rounded-lg shadow-xs self-start sm:self-auto">
            <span className="material-symbols-outlined text-[16px] text-primary">
              calendar_today
            </span>
            <span className="font-code-mono text-code-mono text-on-surface-variant font-medium">
              Senin, 30 Nov 2026
            </span>
          </div>
        </div>

        {/* 3 Summary Cards */}
        <section aria-label="Statistik Utama" className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-6 shadow-sm flex flex-col justify-between">
            <div className="flex items-start justify-between">
              <div className="flex flex-col">
                <span className="text-label-sm uppercase tracking-wider text-on-surface-variant font-semibold">
                  SLOT MINGGU INI
                </span>
                <div className="flex items-baseline gap-1.5 mt-2">
                  <span className="text-display text-on-surface font-bold">{quotaCount} / 3</span>
                  <span className="text-body-sm text-on-surface-variant">Sesi</span>
                </div>
              </div>
              <div className="w-11 h-11 rounded-lg bg-surface-container-high text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[24px]">calendar_today</span>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-1.5 text-on-surface-variant bg-surface-container-low px-3 py-1.5 rounded">
              <span className="material-symbols-outlined text-[16px] shrink-0 text-primary">
                {isQuotaLow ? 'info' : 'check_circle'}
              </span>
              <span className="text-body-sm leading-tight">
                {isQuotaLow
                  ? `Kurang ${3 - quotaCount} slot dari batas minimum`
                  : 'Kuota minimum mingguan terpenuhi'}
              </span>
            </div>
          </div>

          <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-6 shadow-sm flex flex-col justify-between">
            <div className="flex items-start justify-between">
              <div className="flex flex-col">
                <span className="text-label-sm uppercase tracking-wider text-on-surface-variant font-semibold">
                  SESI TERJADWAL
                </span>
                <div className="flex items-baseline gap-1.5 mt-2">
                  <span className="text-display text-on-surface font-bold">
                    {scheduledThisWeek.length}
                  </span>
                  <span className="text-body-sm text-on-surface-variant">Pertemuan</span>
                </div>
              </div>
              <div className="w-11 h-11 rounded-lg bg-primary-fixed text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[24px]">person_check</span>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-1.5 text-on-surface-variant bg-surface-container-low px-3 py-1.5 rounded">
              <span className="material-symbols-outlined text-[16px] shrink-0 text-primary">
                check_circle
              </span>
              <span className="text-body-sm leading-tight">Sesi bimbingan aktif pekan ini</span>
            </div>
          </div>

          <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-6 shadow-sm flex flex-col justify-between">
            <div className="flex items-start justify-between">
              <div className="flex flex-col">
                <span className="text-label-sm uppercase tracking-wider text-primary font-semibold">
                  LOGBOOK MENUNGGU REVIEW
                </span>
                <div className="flex items-baseline gap-1.5 mt-2">
                  <span className="text-display text-primary font-bold">{pendingReviewCount}</span>
                  <span className="text-body-sm text-primary font-medium">Buku Catatan</span>
                </div>
              </div>
              <div className="w-11 h-11 rounded-lg bg-primary-container text-on-primary flex items-center justify-center shrink-0 shadow-xs">
                <span className="material-symbols-outlined text-[24px]">assignment_late</span>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between gap-2 bg-surface-container-low px-3 py-1.5 rounded">
              <span className="text-body-sm font-semibold text-primary">Menunggu ACC dari Dosen</span>
              <Link
                to="/dosen/logbook"
                className="inline-flex items-center text-primary hover:text-primary-container"
              >
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Sesi Terdekat */}
        <section className="bg-surface-container-lowest rounded-xl shadow-sm p-6 border border-outline-variant/25">
          <div className="flex items-center justify-between pb-4">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-primary-container" />
              <h2 className="text-headline-sm text-on-surface">Sesi Terdekat</h2>
            </div>
            <Link
              to="/dosen/slot"
              className="group inline-flex items-center gap-1 text-label-md text-primary font-semibold hover:text-primary-container transition-colors"
            >
              <span>Lihat semua di Kelola Slot</span>
              <span className="material-symbols-outlined text-[16px] group-hover:translate-x-0.5 transition-transform">
                arrow_forward
              </span>
            </Link>
          </div>

          <div className="flex flex-col gap-2">
            {nearestSessions.map((slot) => {
              const mhs = slot.mahasiswa_id ? getUserById(slot.mahasiswa_id) : null;
              const { dayShort, dayNum } = getDayParts(slot.waktu_mulai);
              const isCancelled = slot.status_slot === 'DIBATALKAN';
              const hasLogbook = logbooks.some((l) => l.slot_id === slot.slot_id);

              return (
                <article
                  key={slot.slot_id}
                  className={`flex flex-col md:flex-row md:items-center justify-between p-4 rounded-lg transition-colors gap-4 ${
                    isCancelled
                      ? 'bg-surface/60 opacity-80'
                      : 'bg-surface hover:bg-surface-container-low'
                  }`}
                >
                  <div className="flex items-start md:items-center gap-4">
                    <div
                      className={`flex flex-col justify-center items-center w-14 h-14 rounded-lg shrink-0 text-center ${
                        isCancelled
                          ? 'bg-surface-container text-on-surface-variant'
                          : 'bg-surface-container-high text-on-surface'
                      }`}
                    >
                      <span className="text-label-sm uppercase font-semibold">{dayShort}</span>
                      <span className="text-title-md font-bold leading-tight">{dayNum}</span>
                    </div>
                    <div className="flex flex-col min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-title-md font-semibold truncate ${
                            isCancelled ? 'text-on-surface-variant line-through' : 'text-on-surface'
                          }`}
                        >
                          {mhs ? mhs.nama : 'Belum ada pemesan'}
                        </span>
                        {mhs && (
                          <span className="font-code-mono text-code-mono text-on-surface-variant bg-surface-container-highest px-1.5 py-0.5 rounded">
                            NIM {mhs.no_identitas}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 mt-1 text-on-surface-variant">
                        <span className="material-symbols-outlined text-[16px]">schedule</span>
                        <span
                          className={`font-code-mono text-code-mono font-medium ${
                            isCancelled ? 'line-through' : 'text-on-surface'
                          }`}
                        >
                          {formatSlotTime(slot.waktu_mulai)}
                        </span>
                        <span className="text-outline-variant">&bull;</span>
                        <span className="text-body-sm">{formatSlotDate(slot.waktu_mulai)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between md:justify-end gap-4 shrink-0">
                    <div className="flex items-center gap-2">
                      <SlotStatusBadge status={slot.status_slot} />
                      {slot.status_slot === 'DIPESAN' && !hasLogbook && (
                        <span className="text-body-sm text-on-surface-variant hidden lg:inline">
                          (logbook belum diisi)
                        </span>
                      )}
                      {isCancelled && (
                        <span className="text-body-sm text-on-surface-variant italic hidden lg:inline">
                          Dibatalkan oleh dosen
                        </span>
                      )}
                    </div>
                    {!isCancelled ? (
                      <Link
                        to="/dosen/slot"
                        className="inline-flex items-center justify-center gap-1 px-3.5 py-1.5 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface text-label-md font-medium transition-colors"
                      >
                        <span>Detail Sesi</span>
                        <span className="material-symbols-outlined text-[16px]">navigate_next</span>
                      </Link>
                    ) : (
                      <span className="text-body-sm text-on-surface-variant italic">
                        Sesi dibatalkan
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </AppLayout>
  );
}
