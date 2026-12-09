
import api from './api';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import {
  EXTRA_ACC_COUNTS,
  INITIAL_LOGBOOKS,
  INITIAL_PLOTTINGS,
  INITIAL_SLOTS,
  INITIAL_USERS,
  INITIAL_VALIDATIONS,
  REFERENCE_NOW,
  parseDateTime,
} from './mockData';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [users, setUsers] = useState(INITIAL_USERS);
  const [plottings, setPlottings] = useState(INITIAL_PLOTTINGS);
  const [slots, setSlots] = useState(INITIAL_SLOTS);
  const [logbooks, setLogbooks] = useState(INITIAL_LOGBOOKS);
  const [validations, setValidations] = useState(INITIAL_VALIDATIONS);
  const [currentUser, setCurrentUser] = useState(null);
  const [toast, setToast] = useState(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  // Toast notification
  const showToast = useCallback((message, type = 'success', title = '') => {
    setToast({ message, type, title });

    window.clearTimeout(window.__temudosenToastTimer);

    window.__temudosenToastTimer = window.setTimeout(
      () => setToast(null),
      3800,
    );
  }, []);

  const clearToast = useCallback(() => setToast(null), []);

  // Memulihkan sesi login ketika halaman dibuka atau di-refresh.
  useEffect(() => {
    let cancelled = false;

    const restoreSession = async () => {
      const token = localStorage.getItem('temudosen_token');

      if (!token) {
        if (!cancelled) {
          setIsAuthLoading(false);
        }
        return;
      }

      try {
        const response = await api.get('/auth/me');

        if (!cancelled) {
          setCurrentUser(response.data.data);
        }
      } catch {
        if (!cancelled) {
          localStorage.removeItem('temudosen_token');
          setCurrentUser(null);
        }
      } finally {
        if (!cancelled) {
          setIsAuthLoading(false);
        }
      }
    };

    restoreSession();

    return () => {
      cancelled = true;
    };
  }, []);

  // Auth (Backend API)
  const login = useCallback(async (email, password) => {
    const normalized = (email || '').trim().toLowerCase();

    if (!normalized || !password) {
      return {
        ok: false,
        code: 'INVALID_CREDENTIALS',
        message: 'Email atau password wajib diisi.',
      };
    }

    try {
      const response = await api.post('/auth/login', {
        email: normalized,
        password,
      });

      const { token, user } = response.data.data;

      localStorage.setItem('temudosen_token', token);
      setCurrentUser(user);

      return { ok: true, user };
    } catch (error) {
      const errorData = error.response?.data;
      const backendError = errorData?.error || errorData;

      return {
        ok: false,
        code: backendError?.code || 'LOGIN_FAILED',
        message:
          backendError?.message ||
          'Tidak dapat masuk. Periksa koneksi server dan kredensial Anda.',
      };
    }
  }, []);

  // Login untuk preview UI menggunakan akun mock.
  const loginAsDemoRole = useCallback(
    (role) => {
      const target = users.find(
        (u) => u.role === role && Number(u.status_aktif) === 1,
      );

      if (target) {
        localStorage.removeItem('temudosen_token');
        setCurrentUser(target);
        return target;
      }

      return null;
    },
    [users],
  );

  // Logout
  const logout = useCallback(() => {
    localStorage.removeItem('temudosen_token');
    setCurrentUser(null);
  }, []);

  // Helpers
  const getUserById = useCallback(
    (id) => users.find((u) => u.user_id === id) || null,
    [users],
  );

  const getActivePlottingForStudent = useCallback(
    (mahasiswaId) =>
      plottings.find(
        (p) =>
          p.mahasiswa_id === mahasiswaId &&
          Number(p.status_aktif) === 1,
      ) || null,
    [plottings],
  );

  const getAccCountForStudent = useCallback(
    (mahasiswaId) => {
      const studentSlotIds = new Set(
        slots
          .filter((s) => s.mahasiswa_id === mahasiswaId)
          .map((s) => s.slot_id),
      );

      const dynamicCount = logbooks.filter(
        (l) =>
          studentSlotIds.has(l.slot_id) &&
          l.status_acc === 'ACC',
      ).length;

      return dynamicCount > 0
        ? dynamicCount
        : EXTRA_ACC_COUNTS[mahasiswaId] || 0;
    },
    [slots, logbooks],
  );

  // Admin: Users CRUD
  const createUser = useCallback(
    (payload) => {
      const exists = users.some(
        (u) =>
          u.email.toLowerCase() ===
          payload.email.trim().toLowerCase(),
      );

      if (exists) {
        showToast(
          'Email institusi sudah terdaftar.',
          'error',
          'Gagal Menambah',
        );
        return false;
      }

      const nextId =
        Math.max(0, ...users.map((u) => u.user_id)) + 1;

      const newUser = {
        user_id: nextId,
        nama: payload.nama.trim(),
        email: payload.email.trim().toLowerCase(),
        role: payload.role,
        no_identitas: payload.no_identitas.trim(),
        status_aktif: 1,
      };

      setUsers((prev) => [newUser, ...prev]);

      showToast(
        `Akun ${newUser.nama} berhasil ditambahkan.`,
        'success',
        'Pengguna Dibuat',
      );

      return true;
    },
    [users, showToast],
  );

  const updateUser = useCallback(
    (userId, payload) => {
      setUsers((prev) =>
        prev.map((u) =>
          u.user_id === userId
            ? {
                ...u,
                nama: payload.nama.trim(),
                email: payload.email.trim().toLowerCase(),
                no_identitas: payload.no_identitas.trim(),
              }
            : u,
        ),
      );

      showToast(
        'Data pengguna berhasil diperbarui.',
        'success',
        'Perubahan Disimpan',
      );

      return true;
    },
    [showToast],
  );

  const toggleUserStatus = useCallback(
    (userId) => {
      setUsers((prev) =>
        prev.map((u) =>
          u.user_id === userId
            ? {
                ...u,
                status_aktif:
                  Number(u.status_aktif) === 1 ? 0 : 1,
              }
            : u,
        ),
      );

      showToast(
        'Status akun berhasil diperbarui.',
        'success',
        'Status Diperbarui',
      );
    },
    [showToast],
  );

  // Admin: Plotting
  const assignPlotting = useCallback(
    (mahasiswaId, dosenId, tanggal = '2026-11-30') => {
      const existingActive = plottings.find(
        (p) =>
          p.mahasiswa_id === mahasiswaId &&
          Number(p.status_aktif) === 1,
      );

      if (
        existingActive &&
        existingActive.dosen_id === dosenId
      ) {
        showToast(
          'Dosen tersebut sudah menjadi pembimbing aktif mahasiswa ini.',
          'warning',
          'Tidak Ada Perubahan',
        );
        return false;
      }

      const nextId =
        Math.max(0, ...plottings.map((p) => p.plotting_id)) + 1;

      setPlottings((prev) => [
        ...prev.map((p) =>
          p.mahasiswa_id === mahasiswaId &&
          Number(p.status_aktif) === 1
            ? { ...p, status_aktif: 0 }
            : p,
        ),
        {
          plotting_id: nextId,
          mahasiswa_id: mahasiswaId,
          dosen_id: dosenId,
          tanggal_penetapan: tanggal,
          status_aktif: 1,
        },
      ]);

      const mhs = getUserById(mahasiswaId);
      const dosen = getUserById(dosenId);

      showToast(
        `Plotting ${mhs?.nama || 'Mahasiswa'} ke ${dosen?.nama || 'Dosen'} berhasil disimpan.`,
        'success',
        existingActive
          ? 'Pembimbing Dipindahkan'
          : 'Plotting Ditetapkan',
      );

      return true;
    },
    [plottings, getUserById, showToast],
  );

  // Dosen: Slots
  const createSlot = useCallback(
    (dosenId, dateStr, timeStr) => {
      const waktuMulai = `${dateStr} ${timeStr}:00`;
      const dt = parseDateTime(waktuMulai);

      if (!dt || dt <= REFERENCE_NOW) {
        return {
          ok: false,
          message: 'Waktu slot harus berada di masa depan.',
        };
      }

      const conflict = slots.some(
        (s) =>
          s.dosen_id === dosenId &&
          s.waktu_mulai === waktuMulai &&
          s.status_slot !== 'DIBATALKAN',
      );

      if (conflict) {
        return {
          ok: false,
          message:
            'Anda sudah memiliki slot aktif pada tanggal dan waktu mulai yang sama.',
        };
      }

      const nextId =
        Math.max(100, ...slots.map((s) => s.slot_id)) + 1;

      setSlots((prev) => [
        {
          slot_id: nextId,
          dosen_id: dosenId,
          mahasiswa_id: null,
          waktu_mulai: waktuMulai,
          status_slot: 'TERSEDIA',
        },
        ...prev,
      ]);

      showToast(
        'Slot bimbingan baru berhasil dibuka.',
        'success',
        'Slot Dibuka',
      );

      return { ok: true };
    },
    [slots, showToast],
  );

  const cancelSlot = useCallback(
    (slotId) => {
      const target = slots.find((s) => s.slot_id === slotId);

      if (!target) return false;

      const dt = parseDateTime(target.waktu_mulai);

      const diffHours =
        (dt.getTime() - REFERENCE_NOW.getTime()) /
        (1000 * 60 * 60);

      if (diffHours < 2) {
        showToast(
          'Pembatalan ditolak: paling lambat 2 jam sebelum sesi dimulai.',
          'error',
          'Melewati Batas',
        );
        return false;
      }

      setSlots((prev) =>
        prev.map((s) =>
          s.slot_id === slotId
            ? { ...s, status_slot: 'DIBATALKAN' }
            : s,
        ),
      );

      showToast(
        'Slot bimbingan telah dibatalkan.',
        'success',
        'Slot Dibatalkan',
      );

      return true;
    },
    [slots, showToast],
  );

  const markNoShow = useCallback(
    (slotId) => {
      setSlots((prev) =>
        prev.map((s) =>
          s.slot_id === slotId
            ? { ...s, status_slot: 'TIDAK_HADIR' }
            : s,
        ),
      );

      showToast(
        'Mahasiswa ditandai Tidak Hadir untuk sesi ini.',
        'warning',
        'Status Diperbarui',
      );
    },
    [showToast],
  );

  // Mahasiswa: Book Slot (War System)
  const bookSlot = useCallback(
    (mahasiswaId, slotId) => {
      const target = slots.find((s) => s.slot_id === slotId);

      if (!target || target.status_slot !== 'TERSEDIA') {
        showToast(
          'Slot sudah dipesan mahasiswa lain.',
          'error',
          'Pemesanan Gagal',
        );
        return false;
      }

      setSlots((prev) =>
        prev.map((s) =>
          s.slot_id === slotId
            ? {
                ...s,
                mahasiswa_id: mahasiswaId,
                status_slot: 'DIPESAN',
              }
            : s,
        ),
      );

      showToast(
        'Slot berhasil dipesan! Hadirlah tepat waktu sesuai jadwal.',
        'success',
        'Pemesanan Berhasil',
      );

      return true;
    },
    [slots, showToast],
  );

  // Mahasiswa: Submit / Resubmit Logbook
  const submitLogbook = useCallback(
    (slotId, catatanRevisi, tautanDraf) => {
      const existing = logbooks.find(
        (l) => l.slot_id === slotId,
      );

      if (existing) {
        // Resubmit overwrites previous revision content & clears catatan_dosen
        setLogbooks((prev) =>
          prev.map((l) =>
            l.logbook_id === existing.logbook_id
              ? {
                  ...l,
                  catatan_revisi: catatanRevisi.trim(),
                  tautan_draf: tautanDraf?.trim() || null,
                  catatan_dosen: null,
                  tanggal_isi: '2026-11-30 14:05:00',
                  status_acc: 'MENUNGGU_ACC',
                }
              : l,
          ),
        );

        showToast(
          'Perbaikan logbook berhasil dikirim ulang untuk ditinjau dosen.',
          'success',
          'Logbook Dikirim Ulang',
        );
      } else {
        const nextId =
          Math.max(0, ...logbooks.map((l) => l.logbook_id)) + 1;

        setLogbooks((prev) => [
          {
            logbook_id: nextId,
            slot_id: slotId,
            catatan_revisi: catatanRevisi.trim(),
            catatan_dosen: null,
            tautan_draf: tautanDraf?.trim() || null,
            tanggal_isi: '2026-11-30 14:05:00',
            status_acc: 'MENUNGGU_ACC',
          },
          ...prev,
        ]);

        showToast(
          'Logbook berhasil dikirim! Menunggu telaah dosen pembimbing.',
          'success',
          'Logbook Terkirim',
        );
      }

      return true;
    },
    [logbooks, showToast],
  );

  // Dosen: Review Logbook (ACC auto-updates slot -> SELESAI)
  const reviewLogbook = useCallback(
    (logbookId, statusAcc, catatanDosen) => {
      const target = logbooks.find(
        (l) => l.logbook_id === logbookId,
      );

      if (!target) return false;

      const slot = slots.find(
        (s) => s.slot_id === target.slot_id,
      );

      if (!slot) return false;

      const activePlot = plottings.find(
        (p) =>
          p.mahasiswa_id === slot.mahasiswa_id &&
          p.dosen_id === slot.dosen_id &&
          Number(p.status_aktif) === 1,
      );

      if (!activePlot) {
        showToast(
          'Akses ditolak: mahasiswa sudah berpindah ke dosen pembimbing lain.',
          'error',
          'Akses Terkunci',
        );
        return false;
      }

      if (
        statusAcc === 'REVISI' &&
        !catatanDosen.trim()
      ) {
        showToast(
          'Catatan dosen wajib diisi untuk status Revisi Ulang.',
          'warning',
          'Catatan Kosong',
        );
        return false;
      }

      setLogbooks((prev) =>
        prev.map((l) =>
          l.logbook_id === logbookId
            ? {
                ...l,
                status_acc: statusAcc,
                catatan_dosen: catatanDosen.trim() || null,
              }
            : l,
        ),
      );

      if (statusAcc === 'ACC') {
        setSlots((prev) =>
          prev.map((s) =>
            s.slot_id === target.slot_id
              ? { ...s, status_slot: 'SELESAI' }
              : s,
          ),
        );

        showToast(
          'Logbook disetujui (ACC). Status slot otomatis berubah menjadi Selesai.',
          'success',
          'Logbook ACC',
        );
      } else {
        showToast(
          'Logbook dikembalikan ke mahasiswa dengan status Revisi Ulang.',
          'warning',
          'Revisi Dikirim',
        );
      }

      return true;
    },
    [logbooks, slots, plottings, showToast],
  );

  // Prodi: Validate Kelayakan Sidang
  const validateStudent = useCallback(
    (mahasiswaId, prodiId, statusLayak, catatanProdi) => {
      const accCount = getAccCountForStudent(mahasiswaId);

      if (
        statusLayak === 'LAYAK_SIDANG' &&
        accCount < 8
      ) {
        showToast(
          `Validasi ditolak: mahasiswa baru memiliki ${accCount} dari minimal 8 logbook ACC.`,
          'error',
          'Syarat Belum Terpenuhi',
        );
        return false;
      }

      setValidations((prev) => {
        const exists = prev.some(
          (v) => v.mahasiswa_id === mahasiswaId,
        );

        if (exists) {
          return prev.map((v) =>
            v.mahasiswa_id === mahasiswaId
              ? {
                  ...v,
                  prodi_id: prodiId,
                  status_layak: statusLayak,
                  catatan_prodi: catatanProdi?.trim() || null,
                  tanggal_validasi: '2026-11-30',
                }
              : v,
          );
        }

        const nextId =
          Math.max(0, ...prev.map((v) => v.validasi_id)) + 1;

        return [
          ...prev,
          {
            validasi_id: nextId,
            mahasiswa_id: mahasiswaId,
            prodi_id: prodiId,
            status_layak: statusLayak,
            catatan_prodi: catatanProdi?.trim() || null,
            tanggal_validasi: '2026-11-30',
          },
        ];
      });

      const mhs = getUserById(mahasiswaId);

      showToast(
        `Pengesahan kelayakan untuk ${mhs?.nama || 'mahasiswa'} berhasil disimpan.`,
        'success',
        'Validasi Tersimpan',
      );

      return true;
    },
    [getAccCountForStudent, getUserById, showToast],
  );

  // Context value
  const value = useMemo(
    () => ({
      users,
      plottings,
      slots,
      logbooks,
      validations,
      currentUser,
      isAuthLoading,
      toast,
      showToast,
      clearToast,
      login,
      loginAsDemoRole,
      logout,
      getUserById,
      getActivePlottingForStudent,
      getAccCountForStudent,
      createUser,
      updateUser,
      toggleUserStatus,
      assignPlotting,
      createSlot,
      cancelSlot,
      markNoShow,
      bookSlot,
      submitLogbook,
      reviewLogbook,
      validateStudent,
    }),
    [
      users,
      plottings,
      slots,
      logbooks,
      validations,
      currentUser,
      isAuthLoading,
      toast,
      showToast,
      clearToast,
      login,
      loginAsDemoRole,
      logout,
      getUserById,
      getActivePlottingForStudent,
      getAccCountForStudent,
      createUser,
      updateUser,
      toggleUserStatus,
      assignPlotting,
      createSlot,
      cancelSlot,
      markNoShow,
      bookSlot,
      submitLogbook,
      reviewLogbook,
      validateStudent,
    ],
  );

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useApp() {
  const ctx = useContext(AppContext);

  if (!ctx) {
    throw new Error(
      'useApp harus digunakan di dalam AppProvider',
    );
  }

  return ctx;
}
