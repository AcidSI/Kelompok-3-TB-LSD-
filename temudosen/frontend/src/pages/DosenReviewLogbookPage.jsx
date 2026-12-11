import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import Pagination, { DEFAULT_PAGE_SIZE } from '../components/Pagination';
import { LogbookStatusBadge } from '../components/StatusBadge';
import { useApp } from '../services/AppContext';
import {
  formatSlotDate,
  formatSlotTime,
  getInitials,
  parseDateTime,
} from '../services/formatters';

const STATUS_TABS = [
  { key: 'ALL', label: 'Semua Status' },
  { key: 'MENUNGGU_ACC', label: 'Menunggu ACC' },
  { key: 'REVISI', label: 'Revisi' },
  { key: 'ACC', label: 'ACC' },
];

export default function DosenReviewLogbookPage() {
  const { currentUser, slots, logbooks, reviewLogbook, getUserById } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const targetLogbookId = Number(searchParams.get('logbookId')) || null;

  const [statusTab, setStatusTab] = useState('ALL');
  const [selectedId, setSelectedId] = useState(null);
  const [pageState, setPageState] = useState(null);
  const [catatanDosen, setCatatanDosen] = useState('');

  const myLogbooks = useMemo(() => {
    const slotMap = new Map(
      slots.filter((s) => s.dosen_id === currentUser?.user_id).map((s) => [s.slot_id, s]),
    );
    return logbooks
      .filter((l) => slotMap.has(l.slot_id))
      .map((l) => {
        const slot = slotMap.get(l.slot_id);
        const mhs = getUserById(slot.mahasiswa_id);
        const reviewFlag = l.bisa_review ?? l.bisa_acc;
        const bisaAcc = reviewFlag === true || Number(reviewFlag) === 1;
        return { ...l, slot, mhs, bisaAcc, newDosen: null };
      })
      .sort((a, b) => parseDateTime(b.tanggal_isi) - parseDateTime(a.tanggal_isi));
  }, [slots, logbooks, currentUser, getUserById]);

  const counts = useMemo(() => {
    const c = { ALL: myLogbooks.length, MENUNGGU_ACC: 0, REVISI: 0, ACC: 0 };
    myLogbooks.forEach((l) => {
      if (c[l.status_acc] !== undefined) c[l.status_acc] += 1;
    });
    return c;
  }, [myLogbooks]);

  const filtered = useMemo(() => {
    if (statusTab === 'ALL') return myLogbooks;
    return myLogbooks.filter((l) => l.status_acc === statusTab);
  }, [myLogbooks, statusTab]);

  const resolvedSelectedId = selectedId ?? targetLogbookId;

  const activeItem = useMemo(() => {
    if (resolvedSelectedId) {
      const found = filtered.find((l) => l.logbook_id === resolvedSelectedId);
      if (found) return found;
    }
    return filtered[0] || null;
  }, [resolvedSelectedId, filtered]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / DEFAULT_PAGE_SIZE));
  const targetIndex = useMemo(() => {
    if (!targetLogbookId) return -1;
    return filtered.findIndex((l) => l.logbook_id === targetLogbookId);
  }, [filtered, targetLogbookId]);
  const defaultPage = targetIndex >= 0 ? Math.floor(targetIndex / DEFAULT_PAGE_SIZE) + 1 : 1;
  const currentPage = Math.min(Math.max(1, pageState ?? defaultPage), totalPages);
  const paginatedLogbooks = useMemo(
    () =>
      filtered.slice(
        (currentPage - 1) * DEFAULT_PAGE_SIZE,
        currentPage * DEFAULT_PAGE_SIZE,
      ),
    [filtered, currentPage],
  );

  const activeBimbinganCount = useMemo(
    () => new Set(slots.map((slot) => slot.mahasiswa_id).filter(Boolean)).size,
    [slots],
  );

  function handleSelect(item) {
    setSelectedId(item.logbook_id);
    setCatatanDosen(item.catatan_dosen || '');
    if (searchParams.has('logbookId')) {
      setSearchParams({ logbookId: String(item.logbook_id) }, { replace: true });
    }
  }

  async function handleAction(statusAcc) {
    if (!activeItem) return;
    const ok = await reviewLogbook(activeItem.logbook_id, statusAcc, catatanDosen);
    if (ok) {
      setCatatanDosen('');
    }
  }

  const canReviewActive =
    activeItem &&
    activeItem.bisaAcc &&
    activeItem.status_acc === 'MENUNGGU_ACC' &&
    activeItem.slot?.status_slot === 'DIPESAN';

  return (
    <AppLayout pageTitle="Review Logbook Bimbingan">
      <div className="flex flex-col w-full gap-6">
        {/* Header + Counter Badges */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-label-sm uppercase tracking-wider text-primary-container font-bold">
              Modul Bimbingan Tugas Akhir
            </span>
            <h1 className="text-headline-lg text-on-surface font-semibold tracking-tight">
              Review Logbook Bimbingan
            </h1>
            <p className="text-body-md text-on-surface-variant max-w-3xl">
              Verifikasi pengajuan logbook bimbingan mahasiswa, berikan catatan perbaikan, atau berikan persetujuan (ACC).
            </p>
          </div>

          <div className="flex items-center gap-2 bg-surface-container-lowest p-1.5 rounded-xl shadow-sm border border-outline-variant/20 self-start md:self-auto">
            <div className="px-3 py-1.5 rounded-lg bg-surface-container-low flex items-center gap-2">
              <span className="material-symbols-outlined text-primary-container text-[18px]">
                verified
              </span>
              <div className="flex flex-col">
                <span className="text-label-sm text-on-surface-variant">Mahasiswa dengan Sesi</span>
                <span className="text-title-md font-semibold text-on-surface leading-none">
                  {activeBimbinganCount} Mahasiswa
                </span>
              </div>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-surface-container-high flex items-center gap-2">
              <span className="material-symbols-outlined text-primary-container text-[18px]">
                pending_actions
              </span>
              <div className="flex flex-col">
                <span className="text-label-sm text-on-surface-variant">Perlu Review</span>
                <span className="text-title-md font-bold text-primary-container leading-none">
                  {counts.MENUNGGU_ACC} Pengajuan
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-surface-container-high rounded-xl overflow-x-auto">
            {STATUS_TABS.map((tab) => {
              const active = statusTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setStatusTab(tab.key);
                    setPageState(1);
                    setSelectedId(null);
                    if (searchParams.has('logbookId')) {
                      setSearchParams({}, { replace: true });
                    }
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-label-md flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-primary-container text-on-primary shadow-sm font-semibold'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-code-mono ${
                      active
                        ? 'bg-primary-fixed text-on-primary-fixed font-bold'
                        : 'bg-surface-container text-on-surface-variant'
                    }`}
                  >
                    {counts[tab.key]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 text-on-surface-variant text-label-sm">
            <span className="material-symbols-outlined text-[18px]">sort</span>
            <span>Diurutkan: Tanggal Isi Terbaru</span>
          </div>
        </div>

        {/* Split Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Submission Cards */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            {paginatedLogbooks.map((item) => {
              const isSelected = activeItem?.logbook_id === item.logbook_id;
              return (
                <button
                  key={item.logbook_id}
                  type="button"
                  onClick={() => handleSelect(item)}
                  className={`w-full text-left relative bg-surface-container-lowest rounded-xl p-4 shadow-sm border transition-all overflow-hidden ${
                    isSelected
                      ? 'border-primary-container ring-2 ring-primary-container/20 pl-5'
                      : 'border-outline-variant/25 hover:border-outline-variant'
                  }`}
                >
                  {isSelected && (
                    <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-primary-container" />
                  )}
                  <div className="flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-full bg-surface-container-high flex items-center justify-center font-bold text-primary-container text-body-md font-code-mono shrink-0">
                          {getInitials(item.mhs?.nama)}
                        </div>
                        <div className="flex flex-col">
                          <span className="text-title-md font-semibold text-on-surface leading-tight">
                            {item.mhs?.nama}
                          </span>
                          <span className="font-code-mono text-body-sm text-on-surface-variant">
                            NIM {item.mhs?.no_identitas}
                          </span>
                        </div>
                      </div>
                      {!item.bisaAcc && item.status_acc === 'MENUNGGU_ACC' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-surface-container-high text-on-surface-variant text-label-sm font-semibold uppercase">
                          <span className="material-symbols-outlined text-[14px]">lock</span>
                          Pindah
                        </span>
                      ) : (
                        <LogbookStatusBadge status={item.status_acc} />
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 py-1.5 px-2.5 bg-surface-container-low rounded-lg font-code-mono text-body-sm text-on-surface-variant">
                      <span>{formatSlotDate(item.slot?.waktu_mulai)}</span>
                      <span>&bull;</span>
                      <span>{formatSlotTime(item.slot?.waktu_mulai)}</span>
                    </div>

                    <p className="text-body-md text-on-surface-variant line-clamp-2">
                      &ldquo;{item.catatan_revisi}&rdquo;
                    </p>

                    {!item.bisaAcc && item.status_acc === 'MENUNGGU_ACC' && (
                      <div className="flex items-center gap-1 text-label-sm text-error">
                        <span className="material-symbols-outlined text-[15px]">block</span>
                        <span>
                          ACC dinonaktifkan (pindah ke {item.newDosen?.nama || 'dosen lain'})
                        </span>
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
            <div className="rounded-xl overflow-hidden border border-outline-variant/25 bg-surface-container-lowest shadow-sm">
              <Pagination
                totalItems={filtered.length}
                currentPage={currentPage}
                onPageChange={setPageState}
                itemLabel="logbook"
                className="border-t-0"
              />
            </div>
          </div>

          {/* Right Column: Detail & Review Form */}
          <div className="lg:col-span-7 lg:sticky lg:top-20 lg:self-start">
            {activeItem ? (
              <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/25 p-6 flex flex-col gap-5 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
                {!activeItem.bisaAcc && activeItem.status_acc === 'MENUNGGU_ACC' && (
                  <div className="p-4 rounded-xl bg-error-container/50 border border-error/30 flex items-start gap-3">
                    <span className="material-symbols-outlined text-error text-[20px] shrink-0 mt-0.5">
                      lock
                    </span>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-label-md font-semibold text-on-error-container">
                        Akses ACC Dinonaktifkan (Mahasiswa Pindah Pembimbing)
                      </span>
                      <p className="text-body-sm text-on-error-container/90 leading-snug">
                        Mahasiswa ini telah dipindahkan ke pembimbing baru (
                        {activeItem.newDosen?.nama || 'pembimbing aktif baru'}). Logbook yang belum
                        di-ACC tidak dapat lagi disetujui atau dinilai oleh dosen pembimbing lama.
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 bg-surface-container-low/50 p-4 rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-primary-container flex items-center justify-center text-on-primary text-title-md font-bold shadow-xs shrink-0">
                      {getInitials(activeItem.mhs?.nama)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-headline-sm text-on-surface font-semibold">
                          {activeItem.mhs?.nama}
                        </h2>
                        <span className="font-code-mono text-body-sm text-on-surface-variant bg-surface-container-high px-2 py-0.5 rounded">
                          {activeItem.mhs?.no_identitas}
                        </span>
                      </div>
                      <span className="text-body-sm text-on-surface-variant">
                        Sesi: {formatSlotDate(activeItem.slot?.waktu_mulai)} &bull;{' '}
                        {formatSlotTime(activeItem.slot?.waktu_mulai)}
                      </span>
                    </div>
                  </div>
                  <LogbookStatusBadge status={activeItem.status_acc} />
                </div>

                {/* Student Notes */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-label-md font-semibold text-on-surface flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-primary-container text-[18px]">
                      notes
                    </span>
                    Catatan Revisi &amp; Hasil Diskusi Mahasiswa
                  </span>
                  <div className="p-4 rounded-xl bg-surface-container-low/50 border border-outline-variant/20">
                    <p className="text-body-md text-on-surface leading-relaxed">
                      {activeItem.catatan_revisi}
                    </p>
                  </div>
                </div>

                {/* Draft Link */}
                {activeItem.tautan_draf && (
                  <div className="flex flex-col gap-1.5">
                    <span className="text-label-md font-semibold text-on-surface flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-primary-container text-[18px]">
                        link
                      </span>
                      Tautan Draf Dokumen
                    </span>
                    <div className="p-3 rounded-xl bg-surface-container-low flex items-center justify-between gap-3">
                      <span className="font-code-mono text-body-sm text-primary-container truncate underline underline-offset-2">
                        {activeItem.tautan_draf}
                      </span>
                      <a
                        href={activeItem.tautan_draf}
                        target="_blank"
                        rel="noreferrer"
                        className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-surface-container-lowest hover:bg-surface-container-high text-primary-container text-label-md font-semibold shadow-xs"
                      >
                        <span>Buka Tautan</span>
                        <span className="material-symbols-outlined text-[16px]">north_east</span>
                      </a>
                    </div>
                  </div>
                )}

                {/* Evaluation Form */}
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="catatanDosenInput"
                      className="text-label-md font-semibold text-on-surface flex items-center gap-1.5"
                    >
                      <span className="material-symbols-outlined text-primary-container text-[18px]">
                        edit_note
                      </span>
                      Catatan Evaluasi Dosen
                    </label>
                    <textarea
                      id="catatanDosenInput"
                      rows={3}
                      disabled={!canReviewActive}
                      value={canReviewActive ? catatanDosen : activeItem.catatan_dosen || ''}
                      onChange={(e) => setCatatanDosen(e.target.value)}
                      placeholder={
                        canReviewActive
                          ? 'Tuliskan catatan tindak lanjut, revisi yang diperlukan, atau apresiasi...'
                          : 'Evaluasi sudah selesai atau terkunci.'
                      }
                      className="w-full rounded-xl bg-surface-container-low/40 border border-outline-variant/40 p-3.5 text-body-md text-on-surface focus:outline-none focus:border-primary-container resize-none disabled:opacity-65"
                    />
                  </div>

                  <div className="p-3.5 rounded-xl bg-surface-container-high flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-primary-container text-[20px] shrink-0 mt-0.5">
                      info
                    </span>
                    <p className="text-body-sm text-on-surface-variant leading-snug">
                      Pemberian status <strong>ACC</strong> otomatis mengubah status sesi bimbingan
                      menjadi <strong className="text-emerald-800">Selesai</strong> dan menambah
                      progres kelayakan sidang mahasiswa.
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center justify-end gap-3">
                    <button
                      type="button"
                      disabled={!canReviewActive}
                      onClick={() => handleAction('REVISI')}
                      className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-800 text-label-md font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]">restart_alt</span>
                      <span>Revisi Ulang</span>
                    </button>
                    <button
                      type="button"
                      disabled={!canReviewActive}
                      onClick={() => handleAction('ACC')}
                      className="w-full sm:w-auto px-6 py-2.5 rounded-lg bg-primary-container hover:bg-primary text-on-primary text-label-md font-bold shadow-sm flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <span className="material-symbols-outlined text-[20px]">check_circle</span>
                      <span>ACC / Setujui Sesi</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-surface-container-lowest rounded-xl p-10 text-center text-outline">
                Belum ada pengajuan logbook untuk ditinjau.
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
