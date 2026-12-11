import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import Pagination, { DEFAULT_PAGE_SIZE } from '../components/Pagination';
import { LogbookStatusBadge } from '../components/StatusBadge';
import { useApp } from '../services/AppContext';
import {
  formatDateShort,
  formatSlotDate,
  formatSlotTime,
  getInitials,
  parseDateTime,
} from '../services/formatters';

export default function ProdiDetailValidasiPage() {
  const { id } = useParams();
  const mahasiswaId = Number(id);
  return <ProdiDetailValidasiInner key={mahasiswaId} mahasiswaId={mahasiswaId} />;
}

function ProdiDetailValidasiInner({ mahasiswaId }) {
  const {
    currentUser,
    validations,
    programStudents,
    studentDetail,
    loadStudentDetail,
    validateStudent,
  } = useApp();
  const [detailLoading, setDetailLoading] = useState(mahasiswaId > 0);

  useEffect(() => {
    let cancelled = false;
    if (mahasiswaId > 0) {
      loadStudentDetail(mahasiswaId).finally(() => {
        if (!cancelled) setDetailLoading(false);
      });
    }
    return () => {
      cancelled = true;
    };
  }, [loadStudentDetail, mahasiswaId]);

  const detail = studentDetail?.mahasiswa?.mahasiswa_id === mahasiswaId
    ? studentDetail
    : null;
  const student = detail?.mahasiswa
    ? {
        user_id: detail.mahasiswa.mahasiswa_id,
        nama: detail.mahasiswa.nama_mahasiswa,
        no_identitas: detail.mahasiswa.nim,
      }
    : null;
  const record = programStudents.find((item) => item.mahasiswa_id === mahasiswaId);
  const advisorName = detail?.riwayat_logbook?.[0]?.nama_dosen || record?.nama_dosen;
  const accCount = Number(detail?.mahasiswa?.total_logbook_acc ?? record?.total_logbook_acc) || 0;
  const isEligible = accCount >= 8;
  const existingVal = validations.find((v) => v.mahasiswa_id === mahasiswaId) || null;

  const [decisionOverride, setDecisionOverride] = useState(null);
  const [catatanProdiOverride, setCatatanProdiOverride] = useState(null);
  const [logbookPage, setLogbookPage] = useState(1);
  const decision = decisionOverride ?? (
    existingVal?.status_layak || (isEligible ? 'LAYAK_SIDANG' : 'BELUM_LAYAK')
  );
  const catatanProdi = catatanProdiOverride ?? (
    detail?.mahasiswa?.catatan_prodi || existingVal?.catatan_prodi ||
      (isEligible
        ? 'Mahasiswa telah menyelesaikan minimal 8 sesi bimbingan logbook dengan status ACC pembimbing. Berkas bimbingan disahkan untuk pendaftaran sidang.'
        : '')
  );

  const studentLogbooks = useMemo(() => {
    return (detail?.riwayat_logbook || [])
      .map((logbook) => ({
        ...logbook,
        slot: { waktu_mulai: logbook.waktu_mulai, status_slot: logbook.status_slot },
        dosen: { nama: logbook.nama_dosen },
      }))
      .sort((a, b) => parseDateTime(b.waktu_mulai) - parseDateTime(a.waktu_mulai));
  }, [detail]);

  const totalLogbookPages = Math.max(1, Math.ceil(studentLogbooks.length / DEFAULT_PAGE_SIZE));
  const safeLogbookPage = Math.min(logbookPage, totalLogbookPages);
  const paginatedLogbooks = useMemo(
    () =>
      studentLogbooks.slice(
        (safeLogbookPage - 1) * DEFAULT_PAGE_SIZE,
        safeLogbookPage * DEFAULT_PAGE_SIZE,
      ),
    [studentLogbooks, safeLogbookPage],
  );

  const progressPct = Math.min(100, Math.round((accCount / 8) * 100));

  async function handleSubmit(e) {
    e.preventDefault();
    const success = await validateStudent(mahasiswaId, decision, catatanProdi);
    if (success) {
      await loadStudentDetail(mahasiswaId);
    }
  }

  if (!student && detailLoading) {
    return (
      <AppLayout pageTitle="Detail Validasi">
        <div className="bg-surface-container-lowest rounded-xl p-10 text-center">
          <p className="text-title-md text-on-surface">Memuat data mahasiswa...</p>
        </div>
      </AppLayout>
    );
  }

  if (!student) {
    return (
      <AppLayout pageTitle="Detail Validasi">
        <div className="bg-surface-container-lowest rounded-xl p-10 text-center">
          <p className="text-title-md text-on-surface">Data mahasiswa tidak ditemukan.</p>
          <Link to="/prodi/rekap" className="text-primary underline mt-2 inline-block">
            Kembali ke Rekap Mahasiswa
          </Link>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout pageTitle="Detail Validasi Kelayakan">
      <div className="flex flex-col gap-6 w-full pb-6">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 flex-wrap">
            <Link
              to="/prodi/rekap"
              className="inline-flex items-center gap-1.5 text-on-surface-variant hover:text-on-surface text-label-md transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">arrow_back</span>
              <span>Kembali ke Rekap Mahasiswa</span>
            </Link>
          </div>

          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-secondary-fixed text-on-secondary-fixed text-label-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
            Tahap: Verifikasi Koordinator
          </span>
        </div>

        {/* Profile Banner */}
        <div className="bg-surface-container-lowest rounded-xl p-6 shadow-sm border border-outline-variant/20">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-16 h-16 rounded-xl bg-primary-container text-on-primary text-[20px] font-bold flex items-center justify-center shadow-sm shrink-0">
                {getInitials(student.nama)}
              </div>
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-headline-md text-on-surface truncate">{student.nama}</h1>
                  <span className="font-code-mono text-code-mono px-2 py-0.5 rounded bg-surface-container text-on-surface-variant">
                    NIM {student.no_identitas}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-1 flex-wrap text-label-md">
                  <span className="text-on-surface-variant">Dosen Pembimbing:</span>
                  <span className="font-semibold text-on-surface">
                    {advisorName || 'Belum diplot'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col text-left lg:text-right shrink-0">
              <span className="text-label-sm text-outline uppercase tracking-wider">
                Status Kelayakan Saat Ini
              </span>
              <span className="text-title-md text-primary font-semibold flex items-center lg:justify-end gap-1.5 mt-0.5">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    existingVal?.status_layak === 'LAYAK_SIDANG'
                      ? 'bg-secondary'
                      : isEligible
                        ? 'bg-primary animate-pulse'
                        : 'bg-error'
                  }`}
                />
                {existingVal?.status_layak === 'LAYAK_SIDANG'
                  ? 'Layak Sidang (Disahkan)'
                  : isEligible
                    ? 'Menunggu Validasi Prodi'
                    : 'Belum Memenuhi Syarat'}
              </span>
              <span className="text-body-sm text-on-surface-variant mt-0.5">
                Aturan: Syarat minimal 8 logbook ACC
              </span>
            </div>
          </div>
        </div>

        {/* 3 Metrics Bento */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm border border-outline-variant/20 flex flex-col justify-between">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-label-sm uppercase tracking-wider text-outline">
                  Total Logbook ACC
                </span>
                <div className="text-display text-on-surface font-bold mt-1">
                  {accCount}{' '}
                  <span className="text-headline-sm text-on-surface-variant font-medium">
                    / 8 Min.
                  </span>
                </div>
              </div>
              <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                  isEligible
                    ? 'bg-secondary-fixed text-on-secondary-fixed'
                    : 'bg-error-container text-error'
                }`}
              >
                <span className="material-symbols-outlined text-[24px]">
                  {isEligible ? 'verified' : 'lock'}
                </span>
              </div>
            </div>
            <div className="mt-4">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-label-sm ${
                  isEligible
                    ? 'bg-secondary-container text-on-secondary-container'
                    : 'bg-error-container text-on-error-container'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]">
                  {isEligible ? 'check_circle' : 'error'}
                </span>
                <span>
                  {isEligible
                    ? 'Syarat Terpenuhi: minimal 8 logbook ACC'
                    : `Kurang ${8 - accCount} logbook ACC lagi`}
                </span>
              </span>
            </div>
          </div>

          <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm border border-outline-variant/20 flex flex-col justify-between">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-label-sm uppercase tracking-wider text-outline">
                  Penyelesaian Bimbingan
                </span>
                <div className="text-display text-secondary font-bold mt-1">{progressPct}%</div>
              </div>
              <svg className="w-12 h-12 shrink-0 -rotate-90" viewBox="0 0 36 36">
                <path
                  className="text-surface-container"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3.5"
                />
                <path
                  className={isEligible ? 'text-secondary' : 'text-primary'}
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  stroke="currentColor"
                  strokeDasharray={`${progressPct}, 100`}
                  strokeLinecap="round"
                  strokeWidth="3.5"
                />
              </svg>
            </div>
            <div className="mt-4 flex items-center justify-between text-on-surface-variant font-code-mono text-code-mono">
              <span>Tervalidasi Pembimbing</span>
              <span className="text-on-surface font-semibold">{accCount} Sesi Selesai</span>
            </div>
          </div>

          <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm border border-outline-variant/20 flex flex-col justify-between">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-label-sm uppercase tracking-wider text-outline">
                  Verifikator Prodi
                </span>
                <div className="text-title-md text-on-surface font-semibold mt-1">
                  {currentUser?.nama}
                </div>
                <span className="font-code-mono text-code-mono text-on-surface-variant">
                  NIP. {currentUser?.no_identitas}
                </span>
              </div>
              <div className="w-10 h-10 rounded-lg bg-surface-container text-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]">gavel</span>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-1.5 text-on-surface-variant text-label-sm">
              <span className="material-symbols-outlined text-[16px] text-secondary">shield</span>
              <span>Hak Akses: Pengesahan Berkas Sidang</span>
            </div>
          </div>
        </div>

        {/* Main Workspace: 8 Cols Read-Only Logbook + 4 Cols Decision Form */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 bg-surface-container-lowest rounded-xl p-6 shadow-sm border border-outline-variant/20">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-outline-variant/20">
              <div>
                <h2 className="text-title-md text-on-surface font-semibold">
                  Riwayat Logbook Mahasiswa (Read-Only)
                </h2>
                <p className="text-body-sm text-on-surface-variant">
                  Daftar sesi bimbingan dan catatan evaluasi dari Dosen Pembimbing.
                </p>
              </div>
              <span className="inline-flex items-center gap-1 font-code-mono text-code-mono px-2.5 py-1 rounded bg-surface-container text-on-surface">
                <span className="material-symbols-outlined text-[16px] text-secondary">
                  task_alt
                </span>
                <span>{accCount} Logbook ACC</span>
              </span>
            </div>

            <div className="flex flex-col gap-3 mt-4">
              {studentLogbooks.length === 0 ? (
                <div className="py-8 text-center text-body-md text-outline">
                  Belum ada riwayat logbook untuk mahasiswa ini.
                </div>
              ) : (
                paginatedLogbooks.map((lb, idx) => {
                  const globalIdx = (safeLogbookPage - 1) * DEFAULT_PAGE_SIZE + idx;
                  return (
                  <div
                    key={lb.logbook_id}
                    className="rounded-xl p-4 bg-surface hover:bg-surface-container-low/60 border border-outline-variant/20 transition-colors"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
                      <div className="flex items-center gap-2.5">
                        <span className="w-7 h-7 rounded-lg bg-surface-container text-primary font-code-mono text-code-mono font-bold flex items-center justify-center">
                          {String(studentLogbooks.length - globalIdx).padStart(2, '0')}
                        </span>
                        <span className="text-title-md text-on-surface font-semibold">
                          {formatSlotDate(lb.slot?.waktu_mulai)} &bull;{' '}
                          {formatSlotTime(lb.slot?.waktu_mulai)}
                        </span>
                      </div>
                      <LogbookStatusBadge status={lb.status_acc} />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="bg-surface-container-lowest rounded-lg p-3 border border-outline-variant/15">
                        <span className="text-label-sm uppercase tracking-wider text-outline block mb-1">
                          Catatan Revisi Mahasiswa
                        </span>
                        <p className="text-body-md text-on-surface">{lb.catatan_revisi}</p>
                      </div>
                      <div className="bg-surface-container-lowest rounded-lg p-3 border border-outline-variant/15">
                        <span className="text-label-sm uppercase tracking-wider text-outline block mb-1">
                          Catatan Dosen ({lb.dosen?.nama || 'Pembimbing'})
                        </span>
                        <p className="text-body-md text-on-surface">
                          {lb.catatan_dosen || (
                            <span className="text-outline italic">Belum ada catatan</span>
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
                  );
                })
              )}
            </div>
            {studentLogbooks.length > 0 && (
              <div className="mt-4 rounded-xl overflow-hidden border border-outline-variant/20">
                <Pagination
                  totalItems={studentLogbooks.length}
                  currentPage={safeLogbookPage}
                  onPageChange={setLogbookPage}
                  itemLabel="riwayat logbook"
                  className="border-t-0"
                />
              </div>
            )}
          </div>

          {/* Decision Panel */}
          <div className="lg:col-span-4 bg-surface-container-lowest rounded-xl p-6 shadow-sm border border-outline-variant/20 sticky top-20">
            <div className="flex items-center gap-3 pb-4 border-b border-outline-variant/20">
              <div className="w-8 h-8 rounded-lg bg-primary-container text-on-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[18px]">how_to_reg</span>
              </div>
              <div>
                <h3 className="text-title-md text-on-surface font-semibold">
                  Keputusan Validasi Prodi
                </h3>
                <span className="text-label-sm text-outline">
                  Formulir Resmi Pengesahan Sidang
                </span>
              </div>
            </div>

            {!isEligible && (
              <div className="mt-4 p-3.5 rounded-lg bg-error-container/50 border border-error/25 flex items-start gap-2.5">
                <span className="material-symbols-outlined text-error text-[18px] shrink-0 mt-0.5">
                  lock
                </span>
                <p className="text-body-sm text-on-error-container">
                  Status <strong>Layak Sidang</strong> terkunci karena mahasiswa baru memiliki{' '}
                  <strong>{accCount}/8</strong> logbook ACC.
                </p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="kelayakanDecision"
                  className="text-label-md text-on-surface font-semibold flex items-center justify-between"
                >
                  <span>Keputusan Kelayakan</span>
                  <span
                    className={`font-code-mono text-code-mono ${
                      isEligible ? 'text-secondary' : 'text-error'
                    }`}
                  >
                    {accCount}/8 ACC
                  </span>
                </label>
                <select
                  id="kelayakanDecision"
                  value={decision}
                  onChange={(e) => setDecisionOverride(e.target.value)}
                  className="w-full h-10 px-3 bg-surface-container-low text-on-surface rounded-lg text-body-md focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="LAYAK_SIDANG" disabled={!isEligible}>
                    Layak Sidang {!isEligible ? '(Terkunci < 8 ACC)' : ''}
                  </option>
                  <option value="BELUM_LAYAK">Belum Layak</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="prodiNotes" className="text-label-md text-on-surface font-semibold">
                  Catatan Validasi Prodi
                </label>
                <textarea
                  id="prodiNotes"
                  rows={4}
                  value={catatanProdi}
                  onChange={(e) => setCatatanProdiOverride(e.target.value)}
                  placeholder="Tuliskan catatan validasi kelayakan sidang..."
                  className="w-full p-3 bg-surface-container-low text-on-surface rounded-lg text-body-md focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                />
              </div>

              <div className="p-3 rounded-lg bg-surface-container flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-primary">
                  verified_user
                </span>
                <span className="text-label-sm font-semibold text-on-surface">
                  Validasi atas nama: {currentUser?.nama}
                </span>
              </div>

              <button
                type="submit"
                disabled={decision === 'LAYAK_SIDANG' && !isEligible}
                className="w-full h-11 rounded-lg bg-primary-container hover:bg-primary text-on-primary text-label-md font-semibold flex items-center justify-center gap-2 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-[20px]">assignment_turned_in</span>
                <span>Simpan Pengesahan</span>
              </button>

              {existingVal && (
                <div className="p-3 rounded-lg bg-secondary-fixed text-on-secondary-fixed text-label-sm flex items-start gap-2">
                  <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5">
                    check_circle
                  </span>
                  <div className="flex flex-col">
                    <span>Status tersimpan: {existingVal.status_layak.replace('_', ' ')}</span>
                    <span className="font-code-mono text-code-mono mt-0.5">
                      Tanggal Validasi: {formatDateShort(existingVal.tanggal_validasi)}
                    </span>
                  </div>
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
