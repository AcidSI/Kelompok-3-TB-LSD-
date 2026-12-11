import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import Pagination, { DEFAULT_PAGE_SIZE } from '../components/Pagination';
import { SlotStatusBadge } from '../components/StatusBadge';
import { useApp } from '../services/AppContext';
import {
  formatSlotDate,
  formatSlotTime,
  formatDateInput,
  parseDateTime,
} from '../services/formatters';

const STATUS_FILTERS = [
  { key: 'ALL', label: 'Semua Status' },
  { key: 'TERSEDIA', label: 'Tersedia' },
  { key: 'DIPESAN', label: 'Dipesan' },
  { key: 'SELESAI', label: 'Selesai' },
  { key: 'DIBATALKAN', label: 'Dibatalkan' },
  { key: 'TIDAK_HADIR', label: 'Tidak Hadir' },
];

export default function DosenSlotsPage() {
  const { currentUser, slots, logbooks, createSlot, cancelSlot, markNoShow, getUserById } =
    useApp();

  const [dateInput, setDateInput] = useState(() => formatDateInput());
  const [timeInput, setTimeInput] = useState('09:00');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  const mySlots = useMemo(
    () =>
      slots
        .filter((s) => s.dosen_id === currentUser?.user_id)
        .sort((a, b) => parseDateTime(b.waktu_mulai) - parseDateTime(a.waktu_mulai)),
    [slots, currentUser],
  );

  const counts = useMemo(() => {
    const c = { ALL: mySlots.length, TERSEDIA: 0, DIPESAN: 0, SELESAI: 0, DIBATALKAN: 0, TIDAK_HADIR: 0 };
    mySlots.forEach((s) => {
      if (c[s.status_slot] !== undefined) c[s.status_slot] += 1;
    });
    return c;
  }, [mySlots]);

  const filteredSlots = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mySlots.filter((s) => {
      const matchStatus = statusFilter === 'ALL' || s.status_slot === statusFilter;
      if (!matchStatus) return false;
      if (!q) return true;
      const mhs = s.mahasiswa_id ? getUserById(s.mahasiswa_id) : null;
      const haystack = `${formatSlotDate(s.waktu_mulai)} ${mhs?.nama || ''} ${mhs?.no_identitas || ''}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [mySlots, statusFilter, search, getUserById]);

  const totalPages = Math.max(1, Math.ceil(filteredSlots.length / DEFAULT_PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedSlots = useMemo(
    () =>
      filteredSlots.slice(
        (safePage - 1) * DEFAULT_PAGE_SIZE,
        safePage * DEFAULT_PAGE_SIZE,
      ),
    [filteredSlots, safePage],
  );

  async function handleCreateSlot(e) {
    e.preventDefault();
    await createSlot(dateInput, timeInput);
  }

  return (
    <AppLayout pageTitle="Kelola Slot Bimbingan">
      <div className="flex flex-col gap-6 max-w-[1240px] w-full mx-auto pb-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="px-2 py-0.5 rounded bg-primary-fixed text-primary text-label-sm uppercase font-semibold self-start">
              Jadwal Dosen
            </span>
            <h1 className="text-headline-lg text-on-surface font-semibold">
              Kelola Slot Bimbingan
            </h1>
            <p className="text-body-md text-on-surface-variant max-w-2xl">
              Atur ketersediaan waktu bimbingan skripsi dan kelola status kehadiran sesi bimbingan mahasiswa.
            </p>
          </div>
          <div className="flex items-center gap-3 bg-surface-container-lowest px-4 py-2.5 rounded-xl shadow-sm border border-outline-variant/30 self-start md:self-auto">
            <span className="material-symbols-outlined text-primary text-[22px]">schedule</span>
            <div className="flex flex-col">
              <span className="text-label-sm text-on-surface-variant uppercase">
                Waktu Sistem Acuan
              </span>
              <span className="font-code-mono text-code-mono font-semibold text-on-surface">
                {new Intl.DateTimeFormat('id-ID', { dateStyle: 'full', timeStyle: 'short' }).format(new Date(now))}
              </span>
            </div>
          </div>
        </div>

        {/* Form Buka Slot Baru */}
        <div className="bg-surface-container-lowest rounded-xl p-6 shadow-sm border border-outline-variant/30 flex flex-col gap-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">add_circle</span>
              <span className="text-title-md text-on-surface font-semibold">
                Buka Slot Bimbingan Baru
              </span>
            </div>
            <span className="text-label-sm text-outline uppercase tracking-wider">
              Form Cepat Waktu Mulai
            </span>
          </div>

          <form
            onSubmit={handleCreateSlot}
            className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
          >
            <div className="md:col-span-5 flex flex-col gap-1.5">
              <label className="text-label-md font-semibold text-on-surface" htmlFor="slotDate">
                Tanggal Bimbingan
              </label>
              <input
                id="slotDate"
                type="date"
                required
                min={formatDateInput()}
                value={dateInput}
                onChange={(e) => setDateInput(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-surface-container-lowest text-on-surface text-body-md border border-outline-variant/50 focus:outline-none focus:border-primary-container"
              />
              <span className="text-body-sm text-on-surface-variant">
                Pilih hari kerja aktif semester gasal
              </span>
            </div>

            <div className="md:col-span-4 flex flex-col gap-1.5">
              <label className="text-label-md font-semibold text-on-surface" htmlFor="slotTime">
                Jam Mulai
              </label>
              <input
                id="slotTime"
                type="time"
                required
                value={timeInput}
                onChange={(e) => setTimeInput(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-surface-container-lowest text-on-surface font-code-mono text-body-md border border-outline-variant/50 focus:outline-none focus:border-primary-container"
              />
              <span className="text-body-sm text-primary font-medium">
                Hanya tentukan jam mulai (1 slot = 1 mahasiswa)
              </span>
            </div>

            <div className="md:col-span-3 flex flex-col gap-1.5">
              <button
                type="submit"
                className="w-full h-10 px-4 bg-primary-container hover:bg-primary text-on-primary rounded-lg text-label-md font-semibold flex items-center justify-center gap-1.5 shadow-sm transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">add</span>
                <span>Buka Slot</span>
              </button>
              <span className="text-body-sm text-transparent select-none hidden md:block">.</span>
            </div>
          </form>

        </div>

        {/* Table Card */}
        <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/30 overflow-hidden flex flex-col">
          <div className="p-5 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 border-b border-outline-variant/20">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
              {STATUS_FILTERS.map((f) => {
                const active = statusFilter === f.key;
                return (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => {
                      setStatusFilter(f.key);
                      setCurrentPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-label-md whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-primary-container text-on-primary font-semibold shadow-xs'
                        : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface font-medium'
                    }`}
                  >
                    {f.label} ({counts[f.key]})
                  </button>
                );
              })}
            </div>

            <div className="relative w-full lg:w-72">
              <span className="material-symbols-outlined absolute left-3 top-2.5 text-on-surface-variant text-[18px]">
                search
              </span>
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Cari tanggal / nama / NIM..."
                className="w-full h-10 pl-9 pr-3 rounded-lg bg-surface-container-low text-on-surface text-body-sm outline-none placeholder:text-outline border border-outline-variant/30 focus:border-primary-container"
              />
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low text-on-surface-variant text-label-sm uppercase tracking-wider">
                  <th className="py-3.5 px-6 font-semibold">Waktu Mulai</th>
                  <th className="py-3.5 px-6 font-semibold">Mahasiswa &amp; NIM</th>
                  <th className="py-3.5 px-6 font-semibold">Status Slot</th>
                  <th className="py-3.5 px-6 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/20 text-body-md text-on-surface">
                {paginatedSlots.map((slot) => {
                  const mhs = slot.mahasiswa_id ? getUserById(slot.mahasiswa_id) : null;
                  const lb = logbooks.find((l) => l.slot_id === slot.slot_id);
                  const dt = parseDateTime(slot.waktu_mulai);
                  const diffHours = (dt.getTime() - now) / (1000 * 60 * 60);
                  const canCancel =
                    ['TERSEDIA', 'DIPESAN'].includes(slot.status_slot) && diffHours >= 2;
                  const sessionStarted = now >= dt.getTime();
                  const canMarkNoShow =
                    slot.status_slot === 'DIPESAN' && sessionStarted && !lb;

                  return (
                    <tr key={slot.slot_id} className="hover:bg-surface-container-low/50 transition-colors">
                      <td className="py-4 px-6 align-middle whitespace-nowrap">
                        <div
                          className={`flex items-center gap-2.5 ${
                            slot.status_slot === 'DIBATALKAN' ? 'opacity-60' : ''
                          }`}
                        >
                          <span className="material-symbols-outlined text-primary text-[20px]">
                            {slot.status_slot === 'SELESAI'
                              ? 'check_circle'
                              : slot.status_slot === 'TERSEDIA'
                                ? 'event_available'
                                : 'calendar_today'}
                          </span>
                          <div className="flex flex-col">
                            <span className="text-label-md font-bold text-on-surface">
                              {formatSlotDate(slot.waktu_mulai)}
                            </span>
                            <span className="font-code-mono text-code-mono text-on-surface-variant">
                              Pukul {formatSlotTime(slot.waktu_mulai)}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-6 align-middle">
                        {mhs ? (
                          <div className="flex flex-col">
                            <span className="text-title-md text-on-surface font-semibold">
                              {mhs.nama}
                            </span>
                            <span className="font-code-mono text-code-mono text-outline">
                              NIM {mhs.no_identitas}
                            </span>
                          </div>
                        ) : (
                          <span className="text-body-sm text-outline italic">Belum ada pemesan</span>
                        )}
                      </td>

                      <td className="py-4 px-6 align-middle">
                        <div className="flex flex-col items-start gap-1">
                          <SlotStatusBadge status={slot.status_slot} />
                          {slot.status_slot === 'DIPESAN' && sessionStarted && !lb && (
                            <span className="text-body-sm text-amber-700 font-medium">
                              Sesi dimulai, logbook belum diisi
                            </span>
                          )}
                          {lb && (
                            <span className="text-body-sm text-primary font-medium">
                              Logbook: {lb.status_acc === 'MENUNGGU_ACC' ? 'Menunggu ACC' : lb.status_acc}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-4 px-6 align-middle text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          {canMarkNoShow && (
                            <button
                              type="button"
                              onClick={() => markNoShow(slot.slot_id)}
                              className="px-2.5 py-1 rounded-lg bg-surface-container-high text-error hover:bg-error-container hover:text-on-error-container text-label-sm font-semibold transition-colors"
                            >
                              Tandai Tidak Hadir
                            </button>
                          )}

                          {['TERSEDIA', 'DIPESAN'].includes(slot.status_slot) && !lb && (
                            <button
                              type="button"
                              disabled={!canCancel}
                              title={
                                canCancel
                                  ? 'Batalkan slot bimbingan'
                                  : 'Paling lambat 2 jam sebelum sesi dimulai'
                              }
                              onClick={() => cancelSlot(slot.slot_id)}
                              className={`px-2.5 py-1 rounded-lg text-label-sm font-semibold transition-colors ${
                                canCancel
                                  ? 'bg-surface-container-high text-error hover:bg-error-container hover:text-on-error-container'
                                  : 'bg-surface-container-high text-outline cursor-not-allowed'
                              }`}
                            >
                              Batalkan
                            </button>
                          )}

                          {lb && (
                            <Link
                              to={`/dosen/logbook?logbookId=${lb.logbook_id}`}
                              className="px-3 py-1.5 rounded-lg bg-surface-container-low text-primary hover:bg-primary-container hover:text-on-primary text-label-md font-semibold transition-colors"
                            >
                              Lihat Logbook
                            </Link>
                          )}

                          {slot.status_slot === 'DIBATALKAN' && (
                            <span className="text-label-md text-outline">Telah Dibatalkan</span>
                          )}
                          {slot.status_slot === 'TIDAK_HADIR' && (
                            <span className="text-body-sm text-outline italic">
                              Selesai diproses
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Pagination
            totalItems={filteredSlots.length}
            currentPage={safePage}
            onPageChange={setCurrentPage}
            itemLabel="data slot akademik"
          />
        </div>

        {/* Rule Footer */}
        <div className="p-4 rounded-xl bg-surface-container-lowest border border-outline-variant/30 flex items-start gap-3 shadow-sm">
          <span className="material-symbols-outlined text-primary text-[22px] shrink-0 mt-0.5">
            info
          </span>
          <div className="flex flex-col gap-0.5">
            <span className="text-label-md font-semibold text-on-surface">
              Ketentuan Bisnis Operasional Jadwal
            </span>
            <p className="text-body-sm text-on-surface-variant leading-relaxed">
              Status slot berubah menjadi <strong>Selesai</strong> HANYA saat logbook disetujui
              (ACC). Pembatalan slot oleh dosen hanya dapat dilakukan paling lambat 2 jam sebelum
              waktu mulai sesi.
            </p>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
