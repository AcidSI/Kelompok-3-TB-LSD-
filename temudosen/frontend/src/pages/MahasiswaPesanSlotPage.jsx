import { useMemo, useState } from 'react';
import AppLayout from '../components/AppLayout';
import Modal from '../components/Modal';
import { useApp } from '../services/AppContext';
import {
  REFERENCE_NOW,
  formatSlotDate,
  formatSlotTime,
  getDayParts,
  getInitials,
  parseDateTime,
} from '../services/mockData';

export default function MahasiswaPesanSlotPage() {
  const { currentUser, slots, getActivePlottingForStudent, getUserById, bookSlot, showToast } =
    useApp();

  const [selectedSlot, setSelectedSlot] = useState(null);
  const [commitmentChecked, setCommitmentChecked] = useState(false);

  const activePlot = getActivePlottingForStudent(currentUser?.user_id);
  const advisor = activePlot ? getUserById(activePlot.dosen_id) : null;

  const availableSlots = useMemo(() => {
    if (!advisor) return [];
    return slots
      .filter(
        (s) =>
          s.dosen_id === advisor.user_id &&
          s.status_slot === 'TERSEDIA' &&
          parseDateTime(s.waktu_mulai) > REFERENCE_NOW,
      )
      .sort((a, b) => parseDateTime(a.waktu_mulai) - parseDateTime(b.waktu_mulai));
  }, [slots, advisor]);

  function openBookingModal(slot) {
    setSelectedSlot(slot);
    setCommitmentChecked(false);
  }

  function handleConfirmBooking() {
    if (!commitmentChecked) {
      showToast(
        'Mohon centang pernyataan komitmen kehadiran terlebih dahulu.',
        'warning',
        'Komitmen Diperlukan',
      );
      return;
    }
    if (!selectedSlot) return;
    const ok = bookSlot(currentUser.user_id, selectedSlot.slot_id);
    if (ok) {
      setSelectedSlot(null);
    }
  }

  return (
    <AppLayout pageTitle="Pesan Slot Bimbingan">
      <div className="flex flex-col w-full gap-6">
        {/* Header with Advisor Profile */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="font-code-mono text-code-mono text-outline uppercase tracking-wider">
              MODUL JADWAL BIMBINGAN
            </span>
            <h1 className="text-headline-lg text-on-surface tracking-tight">
              Pesan Slot Bimbingan{advisor ? ` - ${advisor.nama}` : ''}
            </h1>
            <p className="text-body-md text-on-surface-variant max-w-3xl">
              Pilih jadwal bimbingan yang tersedia. Sistem menerapkan prinsip siapa cepat dia dapat.
            </p>
          </div>

          {advisor && (
            <div className="flex items-center gap-3 p-3 bg-surface-container-low rounded-xl self-start md:self-auto shadow-xs border border-outline-variant/20">
              <div className="w-11 h-11 rounded-full bg-primary-container text-on-primary flex items-center justify-center text-title-md font-bold shrink-0">
                {getInitials(advisor.nama)}
              </div>
              <div className="flex flex-col pr-2">
                <span className="text-label-sm uppercase tracking-wider text-secondary font-semibold">
                  Dosen Pembimbing Aktif
                </span>
                <span className="text-title-md text-on-surface leading-tight">{advisor.nama}</span>
                <span className="font-code-mono text-code-mono text-outline">
                  NIP {advisor.no_identitas}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Notice Banner */}
        <div className="w-full p-4 rounded-xl bg-surface-container-low flex items-start gap-3 shadow-xs border border-outline-variant/20">
          <div className="w-9 h-9 rounded-lg bg-surface-container-high text-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[20px]">info</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-label-md font-semibold text-on-surface">Ketentuan Pemesanan</span>
            <p className="text-body-md text-on-surface-variant">
              Sesi hanya dapat dipesan untuk slot berstatus{' '}
              <strong className="text-on-surface font-medium">Tersedia</strong> milik dosen
              pembimbing aktif Anda. Prinsip:{' '}
              <strong className="text-primary font-medium">Siapa cepat dia dapat</strong>. Slot yang
              telah dipesan tidak dapat dibatalkan sepihak oleh mahasiswa.
            </p>
          </div>
        </div>

        {/* Slot List */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <h2 className="text-title-md text-on-surface font-semibold">Daftar Slot Terbuka</h2>
              <span className="px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed font-code-mono text-code-mono font-medium">
                {availableSlots.length} Slot Tersedia
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-on-surface-variant font-code-mono text-code-mono">
              <span className="material-symbols-outlined text-[16px] text-outline">schedule</span>
              <span>Sinkronisasi: 30 Nov 2026, 14:00 WIB</span>
            </div>
          </div>

          {!advisor ? (
            <div className="bg-surface-container-lowest rounded-xl p-10 text-center border border-outline-variant/30">
              <span className="material-symbols-outlined text-[40px] text-error mb-2 block">
                person_off
              </span>
              <h3 className="text-title-md text-on-surface font-semibold">
                Belum Memiliki Dosen Pembimbing Aktif
              </h3>
              <p className="text-body-md text-on-surface-variant mt-1">
                Silakan hubungi Admin Akademik untuk penetapan plotting pembimbing Anda.
              </p>
            </div>
          ) : availableSlots.length === 0 ? (
            <div className="bg-surface-container-lowest rounded-xl p-10 text-center border border-outline-variant/30">
              <span className="material-symbols-outlined text-[40px] text-outline mb-2 block">
                event_busy
              </span>
              <h3 className="text-title-md text-on-surface font-semibold">
                Belum Ada Slot Tersedia
              </h3>
              <p className="text-body-md text-on-surface-variant mt-1">
                Dosen pembimbing Anda belum membuka slot bimbingan baru atau seluruh slot telah dipesan.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {availableSlots.map((slot) => {
                const { monthShort, dayNum } = getDayParts(slot.waktu_mulai);
                return (
                  <div
                    key={slot.slot_id}
                    className="bg-surface-container-lowest rounded-xl p-5 flex flex-col justify-between shadow-sm hover:shadow-md border border-outline-variant/25 transition-shadow"
                  >
                    <div>
                      <div className="flex items-center justify-between pb-3">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-secondary-container text-on-secondary-container text-label-sm uppercase tracking-wider font-semibold">
                          <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
                          TERSEDIA
                        </span>
                      </div>

                      <div className="p-3 rounded-lg bg-surface-container-low flex items-center gap-3">
                        <div className="w-12 h-12 rounded-lg bg-surface-container-highest text-primary flex flex-col items-center justify-center font-code-mono shrink-0">
                          <span className="text-[10px] uppercase font-semibold leading-none text-on-surface-variant">
                            {monthShort}
                          </span>
                          <span className="text-headline-sm font-semibold leading-tight text-primary">
                            {dayNum}
                          </span>
                        </div>
                        <span className="text-title-md text-on-surface font-semibold">
                          {formatSlotDate(slot.waktu_mulai)}
                        </span>
                      </div>

                      <div className="mt-4 flex items-baseline justify-between px-2">
                        <span className="text-body-sm text-on-surface-variant">Jam Mulai:</span>
                        <span className="text-headline-sm font-semibold text-on-surface tracking-tight">
                          {formatSlotTime(slot.waktu_mulai)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-6">
                      <button
                        type="button"
                        onClick={() => openBookingModal(slot)}
                        className="w-full h-10 px-4 rounded-lg bg-primary-container text-on-primary text-label-md font-semibold hover:bg-primary transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          calendar_add_on
                        </span>
                        <span>Pesan Slot</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Modal */}
      <Modal
        open={Boolean(selectedSlot)}
        onClose={() => setSelectedSlot(null)}
        title="Konfirmasi Pemesanan Slot"
        subtitle="Verifikasi rincian bimbingan sebelum disimpan"
        icon="event_available"
      >
        {selectedSlot && advisor && (
          <div className="flex flex-col gap-4">
            <div className="bg-surface-container-low rounded-xl p-4 flex flex-col gap-2.5">
              <span className="text-label-sm uppercase tracking-wider text-outline">
                Rincian Sesi
              </span>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="material-symbols-outlined text-primary text-[20px]">event</span>
                <span className="text-title-md text-on-surface font-semibold">
                  {formatSlotDate(selectedSlot.waktu_mulai)}
                </span>
                <span className="text-outline">&bull;</span>
                <span className="text-title-md text-primary font-semibold">
                  {formatSlotTime(selectedSlot.waktu_mulai)}
                </span>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <span className="material-symbols-outlined text-outline text-[20px]">person</span>
                <div className="flex flex-col">
                  <span className="text-body-md text-on-surface font-medium">{advisor.nama}</span>
                  <span className="font-code-mono text-code-mono text-outline">
                    NIP {advisor.no_identitas}
                  </span>
                </div>
              </div>
            </div>

            <label className="p-3 rounded-lg bg-surface-container flex items-start gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={commitmentChecked}
                onChange={(e) => setCommitmentChecked(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded text-primary-container cursor-pointer"
              />
              <span className="text-body-sm text-on-surface-variant">
                Saya memahami ketentuan <strong>siapa cepat dia dapat</strong>, tidak dapat
                membatalkan sepihak, dan berkomitmen untuk hadir tepat waktu sesuai jadwal.
              </span>
            </label>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedSlot(null)}
                className="h-10 px-4 rounded-lg bg-surface-container-low text-on-surface text-label-md font-medium hover:bg-surface-container transition-colors"
              >
                Kembali
              </button>
              <button
                type="button"
                onClick={handleConfirmBooking}
                className="h-10 px-5 rounded-lg bg-primary-container text-on-primary text-label-md font-semibold hover:bg-primary transition-colors flex items-center gap-1.5 shadow-sm"
              >
                <span>Konfirmasi Pesan</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </AppLayout>
  );
}
