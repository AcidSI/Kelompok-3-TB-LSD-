import { useMemo, useState } from 'react';
import AppLayout from '../components/AppLayout';
import Modal from '../components/Modal';
import Pagination, { DEFAULT_PAGE_SIZE } from '../components/Pagination';
import { LogbookStatusBadge, SlotStatusBadge } from '../components/StatusBadge';
import { useApp } from '../services/AppContext';
import {
  formatSlotDate,
  formatSlotTime,
  parseDateTime,
} from '../services/formatters';

export default function MahasiswaLogbookPage() {
  const {
    currentUser,
    slots,
    logbooks,
    validations,
    getActivePlottingForStudent,
    getAccCountForStudent,
    getUserById,
    submitLogbook,
  } = useApp();

  const [catatanRevisi, setCatatanRevisi] = useState('');
  const [tautanDraf, setTautanDraf] = useState('');

  const [detailModal, setDetailModal] = useState(null);
  const [revisiModal, setRevisiModal] = useState(null);
  const [revisiText, setRevisiText] = useState('');
  const [revisiLink, setRevisiLink] = useState('');
  const [historyPage, setHistoryPage] = useState(1);

  const activePlot = getActivePlottingForStudent(currentUser?.user_id);
  const advisor = activePlot ? getUserById(activePlot.dosen_id) : null;
  const accCount = getAccCountForStudent(currentUser?.user_id);
  const progressPct = Math.min(100, (accCount / 8) * 100);
  const validation = validations.find((v) => v.mahasiswa_id === currentUser?.user_id) || null;
  const isLayak = validation?.status_layak === 'LAYAK_SIDANG';

  const myHistoryRows = useMemo(() => {
    return slots
      .filter((s) => s.mahasiswa_id === currentUser?.user_id && s.status_slot !== 'DIBATALKAN')
      .map((slot) => ({
        slot,
        logbook: logbooks.find((l) => l.slot_id === slot.slot_id) || null,
      }))
      .sort((a, b) => parseDateTime(b.slot.waktu_mulai) - parseDateTime(a.slot.waktu_mulai));
  }, [slots, logbooks, currentUser]);

  const totalHistoryPages = Math.max(1, Math.ceil(myHistoryRows.length / DEFAULT_PAGE_SIZE));
  const safeHistoryPage = Math.min(historyPage, totalHistoryPages);
  const paginatedHistoryRows = useMemo(
    () =>
      myHistoryRows.slice(
        (safeHistoryPage - 1) * DEFAULT_PAGE_SIZE,
        safeHistoryPage * DEFAULT_PAGE_SIZE,
      ),
    [myHistoryRows, safeHistoryPage],
  );

  const openSession = useMemo(() => {
    return (
      myHistoryRows.find(
        ({ slot, logbook }) =>
          slot.status_slot === 'DIPESAN' &&
          parseDateTime(slot.waktu_mulai) <= new Date() &&
          !logbook,
      ) || null
    );
  }, [myHistoryRows]);

  async function handleSubmitNew(e) {
    e.preventDefault();
    if (!openSession || !catatanRevisi.trim()) return;
    const ok = await submitLogbook(openSession.slot.slot_id, catatanRevisi, tautanDraf);
    if (ok) {
      setCatatanRevisi('');
      setTautanDraf('');
    }
  }

  function openRevisiForm(row) {
    setRevisiModal(row);
    setRevisiText(row.logbook?.catatan_revisi || '');
    setRevisiLink(row.logbook?.tautan_draf || '');
  }

  async function handleSubmitRevisi(e) {
    e.preventDefault();
    if (!revisiModal || !revisiText.trim()) return;
    const ok = await submitLogbook(revisiModal.slot.slot_id, revisiText, revisiLink);
    if (ok) {
      setRevisiModal(null);
    }
  }

  return (
    <AppLayout pageTitle="Logbook Saya">
      <div className="flex flex-col w-full gap-6">
        {/* Top Context */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-col">
            <span className="font-code-mono text-code-mono uppercase tracking-wider text-outline mb-1">
              PORTAL TUGAS AKHIR
            </span>
            <h1 className="text-headline-lg text-on-surface">Logbook Bimbingan Skripsi</h1>
            <p className="text-body-md text-on-surface-variant mt-0.5">
              Dokumentasi resmi progres konsultasi, catatan telaah, dan verifikasi kelayakan sidang sarjana.
            </p>
          </div>
          {advisor && (
            <div className="flex items-center gap-3 bg-surface-container-lowest p-3 rounded-xl shadow-sm border border-outline-variant/20 self-start lg:self-auto">
              <div className="w-11 h-11 rounded-lg bg-surface-container-high flex items-center justify-center text-primary shrink-0">
                <span className="material-symbols-outlined text-[24px]">co_present</span>
              </div>
              <div className="flex flex-col pr-2">
                <span className="text-label-sm uppercase text-outline">Dosen Pembimbing</span>
                <span className="text-title-md text-on-surface">{advisor.nama}</span>
                <span className="font-code-mono text-code-mono text-on-surface-variant">
                  NIP. {advisor.no_identitas}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* 1. Progress Card + Kelayakan Strip */}
        <section className="space-y-4">
          <div className="bg-surface-container-lowest rounded-xl p-6 shadow-sm border border-outline-variant/20">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex-1 max-w-xl">
                <div className="flex items-baseline justify-between mb-2 gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-label-sm font-semibold tracking-wider text-primary uppercase bg-primary-fixed/50 px-2 py-0.5 rounded">
                      SYARAT SIDANG
                    </span>
                    <span className="text-title-md text-on-surface font-semibold">
                      Capaian Bimbingan: {accCount} / 8 Logbook ACC
                    </span>
                  </div>
                  <span className="font-code-mono text-code-mono font-semibold text-primary">
                    {progressPct.toFixed(1)}%
                  </span>
                </div>
                <div className="w-full h-3 bg-surface-container-high rounded-full overflow-hidden p-0.5">
                  <div
                    className="h-full bg-primary-container rounded-full transition-all duration-500"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <div className="flex justify-between items-center mt-2 text-outline font-code-mono text-code-mono">
                  <span>Mulai (0)</span>
                  <span>Target Sidang (8 ACC)</span>
                </div>
              </div>

              <div className="md:max-w-md bg-surface-container-low rounded-lg p-4 flex gap-3 items-start">
                <span className="material-symbols-outlined text-primary text-[20px] shrink-0 mt-0.5">
                  verified_user
                </span>
                <div className="flex flex-col">
                  <span className="text-label-md font-semibold text-on-surface">
                    Ketentuan Kelayakan Sidang
                  </span>
                  <p className="text-body-sm text-on-surface-variant mt-0.5 leading-relaxed">
                    Minimal 8 logbook berstatus ACC diperlukan sebagai syarat kelayakan verifikasi
                    pendaftaran sidang tugas akhir oleh Koordinator Prodi.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-surface-container-lowest rounded-xl p-5 shadow-sm border border-outline-variant/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                  isLayak ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'
                }`}
              >
                <span className="material-symbols-outlined text-[20px]">
                  {isLayak ? 'verified' : 'hourglass_top'}
                </span>
              </div>
              <div className="flex flex-col">
                <span className="text-title-md text-on-surface">Status Kelayakan Sidang</span>
                <span className="text-body-sm text-on-surface-variant mt-0.5">
                  {validation?.catatan_prodi || 'Belum divalidasi Koordinator Prodi'}
                </span>
              </div>
            </div>
            <span
              className={`inline-flex items-center px-3 py-1 rounded-lg text-label-sm font-semibold uppercase self-start sm:self-auto ${
                isLayak ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'
              }`}
            >
              {isLayak ? 'Layak Sidang' : 'Menunggu Validasi'}
            </span>
          </div>
        </section>

        {/* 2. Form Pengisian Logbook Aktif */}
        {openSession && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-primary-container animate-pulse" />
                <h2 className="text-headline-sm text-on-surface">Sesi Konsultasi Terbuka</h2>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-surface-container rounded-lg font-code-mono text-code-mono text-on-surface-variant">
                <span className="material-symbols-outlined text-[16px] text-primary">schedule</span>
                <span>
                  Batas pengisian: <strong className="text-primary">24 jam pasca-sesi</strong>
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-8 bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/25 overflow-hidden">
                <div className="bg-surface-container-low p-5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="px-2 py-0.5 rounded bg-surface-container-highest text-on-surface-variant text-label-sm uppercase inline-block mb-1">
                      Sesi Berjalan
                    </span>
                    <h3 className="text-title-md text-on-surface">
                      Pengisian Logbook: Sesi {formatSlotDate(openSession.slot.waktu_mulai)} (
                      {formatSlotTime(openSession.slot.waktu_mulai)})
                    </h3>
                  </div>
                  <SlotStatusBadge status={openSession.slot.status_slot} />
                </div>

                <form onSubmit={handleSubmitNew} className="p-6 space-y-5">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="catatanRevisi"
                        className="text-label-md font-semibold text-on-surface"
                      >
                        Catatan Revisi &amp; Hasil Konsultasi <span className="text-error">*</span>
                      </label>
                      <span className="font-code-mono text-code-mono text-outline">
                        {catatanRevisi.length} / 1200 karakter
                      </span>
                    </div>
                    <textarea
                      id="catatanRevisi"
                      rows={5}
                      required
                      maxLength={1200}
                      value={catatanRevisi}
                      onChange={(e) => setCatatanRevisi(e.target.value)}
                      placeholder="Tuliskan poin pembahasan, hasil diskusi, dan progres perbaikan yang telah dilakukan..."
                      className="w-full p-3.5 bg-surface-container-low/40 border border-outline-variant/40 rounded-lg text-body-md text-on-surface placeholder:text-outline/70 focus:outline-none focus:border-primary resize-y"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="tautanDraf"
                      className="text-label-md font-semibold text-on-surface flex items-center gap-2"
                    >
                      <span>Tautan Draf Dokumen</span>
                      <span className="text-label-sm text-outline font-normal">(Opsional)</span>
                    </label>
                    <div className="relative flex items-center">
                      <span className="material-symbols-outlined absolute left-3 text-outline text-[18px]">
                        link
                      </span>
                      <input
                        id="tautanDraf"
                        type="url"
                        value={tautanDraf}
                        onChange={(e) => setTautanDraf(e.target.value)}
                        placeholder="https://docs.google.com/document/d/..."
                        className="w-full h-10 pl-10 pr-3 bg-surface-container-low/40 border border-outline-variant/40 rounded-lg text-body-md text-on-surface placeholder:text-outline/70 focus:outline-none focus:border-primary"
                      />
                    </div>
                  </div>

                  <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-outline text-body-sm">
                      <span className="material-symbols-outlined text-[18px]">lock_clock</span>
                      <span>Pengisian dikunci otomatis setelah 24 jam berakhir.</span>
                    </div>
                    <button
                      type="submit"
                      className="px-5 py-2.5 bg-primary-container hover:bg-primary text-on-primary rounded-lg text-label-md font-semibold inline-flex items-center justify-center gap-2 transition-colors shadow-sm"
                    >
                      <span className="material-symbols-outlined text-[18px]">send</span>
                      <span>Kirim Logbook</span>
                    </button>
                  </div>
                </form>
              </div>

              <div className="lg:col-span-4 bg-surface-container-high/40 rounded-xl p-5 border border-outline-variant/20">
                <span className="text-label-sm uppercase tracking-wider text-outline block mb-3">
                  Informasi Bimbingan
                </span>
                <div className="space-y-2.5 text-body-sm">
                  <div className="flex justify-between items-center">
                    <span className="text-on-surface-variant">NIM Mahasiswa</span>
                    <span className="font-code-mono text-code-mono text-on-surface">
                      {currentUser?.no_identitas}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-on-surface-variant">Waktu Mulai Sesi</span>
                    <span className="font-code-mono text-code-mono text-on-surface">
                      {formatSlotDate(openSession.slot.waktu_mulai)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-on-surface-variant">Jam Mulai</span>
                    <span className="font-code-mono text-code-mono text-on-surface">
                      {formatSlotTime(openSession.slot.waktu_mulai)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 3. Riwayat Sesi & Logbook */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-headline-sm text-on-surface">Riwayat Sesi &amp; Logbook</h2>
              <p className="text-body-sm text-on-surface-variant mt-0.5">
                Rekam jejak seluruh reservasi bimbingan, catatan revisi, dan pengesahan ACC dari pembimbing.
              </p>
            </div>
            <span className="text-label-sm text-outline uppercase">
              Total Konsultasi: {myHistoryRows.length} Pertemuan
            </span>
          </div>

          <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/20 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-low text-outline text-label-sm uppercase tracking-wider">
                    <th className="py-3.5 px-4 font-semibold">Waktu Mulai</th>
                    <th className="py-3.5 px-4 font-semibold">Status Sesi</th>
                    <th className="py-3.5 px-4 font-semibold">Status Logbook</th>
                    <th className="py-3.5 px-4 font-semibold w-1/3">Catatan Dosen</th>
                    <th className="py-3.5 px-4 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-container text-body-md text-on-surface">
                  {paginatedHistoryRows.map((row) => {
                    const { slot, logbook } = row;
                    const dt = parseDateTime(slot.waktu_mulai);
                    const isFuture = dt > new Date();

                    return (
                      <tr key={slot.slot_id} className="hover:bg-surface-container-low/40 transition-colors">
                        <td className="py-4 px-4 whitespace-nowrap">
                          <div className="flex flex-col">
                            <span className="text-title-md text-on-surface">
                              {formatSlotDate(slot.waktu_mulai)}
                            </span>
                            <span className="font-code-mono text-code-mono text-outline">
                              {formatSlotTime(slot.waktu_mulai)}
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap">
                          <SlotStatusBadge status={slot.status_slot} />
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap">
                          {isFuture && !logbook ? (
                            <span className="inline-flex items-center gap-1 text-body-sm text-outline">
                              <span className="material-symbols-outlined text-[14px]">lock</span>
                              Terkunci
                            </span>
                          ) : (
                            <LogbookStatusBadge status={logbook?.status_acc} />
                          )}
                        </td>
                        <td className="py-4 px-4 text-body-sm text-on-surface-variant">
                          {logbook?.catatan_dosen || (
                            <span className="text-outline italic">Belum ada telaah</span>
                          )}
                        </td>
                        <td className="py-4 px-4 text-right whitespace-nowrap">
                          {isFuture && !logbook ? (
                            <span className="inline-flex items-center gap-1 text-label-sm text-outline bg-surface-container-low px-2.5 py-1 rounded">
                              <span className="material-symbols-outlined text-[14px]">lock</span>
                              Dibuka saat sesi dimulai
                            </span>
                          ) : logbook?.status_acc === 'REVISI' ? (
                            <button
                              type="button"
                              onClick={() => openRevisiForm(row)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 bg-orange-50 text-orange-800 hover:bg-orange-100 rounded-lg text-label-md font-semibold transition-colors"
                            >
                              <span className="material-symbols-outlined text-[16px]">
                                edit_note
                              </span>
                              <span>Perbaiki</span>
                            </button>
                          ) : logbook ? (
                            <button
                              type="button"
                              onClick={() => setDetailModal(row)}
                              className="inline-flex items-center gap-1 px-3 py-1 bg-surface-container-low hover:bg-surface-container text-on-surface rounded-lg text-label-sm font-medium transition-colors"
                            >
                              <span className="material-symbols-outlined text-[14px]">
                                visibility
                              </span>
                              <span>Detail</span>
                            </button>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-primary text-on-primary rounded-lg text-label-sm font-semibold">
                              Sedang Mengisi
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <Pagination
              totalItems={myHistoryRows.length}
              currentPage={safeHistoryPage}
              onPageChange={setHistoryPage}
              itemLabel="pertemuan bimbingan"
            />

            <div className="p-4 bg-surface-container-low/60 border-t border-outline-variant/20 flex flex-wrap items-center justify-between gap-2 text-body-sm text-outline">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px] text-primary">rule</span>
                <span>
                  Status Sesi otomatis berubah menjadi <strong>Selesai</strong> hanya saat Logbook
                  berstatus <strong>ACC</strong>.
                </span>
              </div>
              <span className="font-code-mono text-code-mono">
                Data logbook tersinkron dengan server
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Detail Modal */}
      <Modal
        open={Boolean(detailModal)}
        onClose={() => setDetailModal(null)}
        title={detailModal ? formatSlotDate(detailModal.slot.waktu_mulai) : ''}
        subtitle={
          detailModal?.logbook ? `Status Logbook: ${detailModal.logbook.status_acc}` : 'Detail'
        }
        icon="menu_book"
      >
        {detailModal?.logbook && (
          <div className="space-y-4">
            <div>
              <span className="text-label-sm uppercase text-outline block mb-1">
                Catatan Revisi Mahasiswa
              </span>
              <div className="p-3.5 bg-surface-container-low rounded-lg text-body-md text-on-surface">
                {detailModal.logbook.catatan_revisi}
              </div>
            </div>
            <div>
              <span className="text-label-sm uppercase text-outline block mb-1">
                Catatan Telaah Dosen
              </span>
              <div className="p-3.5 bg-surface-container-low rounded-lg text-body-md text-on-surface">
                {detailModal.logbook.catatan_dosen || 'Belum ada catatan dosen.'}
              </div>
            </div>
            {detailModal.logbook.tautan_draf && (
              <div>
                <span className="text-label-sm uppercase text-outline block mb-1">
                  Tautan Draf Dokumen
                </span>
                <a
                  href={detailModal.logbook.tautan_draf}
                  target="_blank"
                  rel="noreferrer"
                  className="font-code-mono text-body-sm text-primary underline break-all"
                >
                  {detailModal.logbook.tautan_draf}
                </a>
              </div>
            )}
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setDetailModal(null)}
                className="px-4 py-2 bg-surface-container hover:bg-surface-container-high text-on-surface rounded-lg text-label-md font-semibold"
              >
                Tutup
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Resubmit Revisi Modal (FR-M3-01) */}
      <Modal
        open={Boolean(revisiModal)}
        onClose={() => setRevisiModal(null)}
        title="Perbaiki & Kirim Ulang Logbook"
        subtitle={revisiModal ? `Sesi ${formatSlotDate(revisiModal.slot.waktu_mulai)}` : ''}
        icon="edit_note"
      >
        {revisiModal?.logbook && (
          <form onSubmit={handleSubmitRevisi} className="space-y-4">
            <div className="p-3.5 rounded-lg bg-orange-50 border border-orange-200">
              <span className="text-label-sm uppercase text-orange-800 block mb-1">
                Instruksi Revisi Dosen
              </span>
              <p className="text-body-sm text-orange-900">{revisiModal.logbook.catatan_dosen}</p>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-label-md font-semibold text-on-surface" htmlFor="revisiText">
                Catatan Revisi Terbaru <span className="text-error">*</span>
              </label>
              <textarea
                id="revisiText"
                rows={4}
                required
                value={revisiText}
                onChange={(e) => setRevisiText(e.target.value)}
                className="w-full p-3 rounded-lg bg-surface-container-low border border-outline-variant/40 text-body-md text-on-surface focus:outline-none focus:border-primary"
              />
              <span className="text-body-sm text-outline">
                Pengiriman ulang menimpa catatan sebelumnya dan mengembalikan status menjadi Menunggu ACC.
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-label-md font-semibold text-on-surface" htmlFor="revisiLink">
                Tautan Draf Dokumen (Opsional)
              </label>
              <input
                id="revisiLink"
                type="url"
                value={revisiLink}
                onChange={(e) => setRevisiLink(e.target.value)}
                placeholder="https://docs.google.com/document/d/..."
                className="w-full h-10 px-3 rounded-lg bg-surface-container-low border border-outline-variant/40 text-body-md text-on-surface focus:outline-none focus:border-primary"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRevisiModal(null)}
                className="px-4 py-2 rounded-lg bg-surface-container text-on-surface text-label-md font-medium"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-primary-container hover:bg-primary text-on-primary text-label-md font-semibold shadow-sm"
              >
                Kirim Ulang Logbook
              </button>
            </div>
          </form>
        )}
      </Modal>
    </AppLayout>
  );
}
