import api from './api';
import { formatDateInput } from './formatters';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

const AppContext = createContext(null);

function getApiError(error) {
  const body = error.response?.data;
  return {
    code: body?.kode || 'REQUEST_FAILED',
    message: body?.pesan || 'Permintaan gagal. Silakan coba lagi.',
  };
}

function dataOf(response) {
  return response.data.data;
}

async function fetchAllAdminUsers() {
  const users = [];
  let offset = 0;
  while (true) {
    const response = await api.get('/admin/users', { params: { limit: 100, offset } });
    const page = dataOf(response);
    users.push(...page);
    if (page.length < 100) return users;
    offset += page.length;
  }
}

export function AppProvider({ children }) {
  const [users, setUsers] = useState([]);
  const [plottings, setPlottings] = useState([]);
  const [slots, setSlots] = useState([]);
  const [logbooks, setLogbooks] = useState([]);
  const [validations, setValidations] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [studentProgress, setStudentProgress] = useState(null);
  const [studentNotifications, setStudentNotifications] = useState([]);
  const [programStudents, setProgramStudents] = useState([]);
  const [studentDetail, setStudentDetail] = useState(null);
  const [toast, setToast] = useState(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [isDataLoading, setIsDataLoading] = useState(false);
  const [dataVersion, setDataVersion] = useState(0);

  const showToast = useCallback((message, type = 'success', title = '') => {
    setToast({ message, type, title });
    window.clearTimeout(window.__temudosenToastTimer);
    window.__temudosenToastTimer = window.setTimeout(() => setToast(null), 3800);
  }, []);

  const clearToast = useCallback(() => setToast(null), []);
  const clearUserData = useCallback(() => {
    setUsers([]);
    setPlottings([]);
    setSlots([]);
    setLogbooks([]);
    setValidations([]);
    setStudentProgress(null);
    setStudentNotifications([]);
    setProgramStudents([]);
    setStudentDetail(null);
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      localStorage.removeItem('temudosen_token');
      setCurrentUser(null);
      clearUserData();
      showToast('Sesi login berakhir. Silakan masuk kembali.', 'error', 'Sesi Berakhir');
    };
    window.addEventListener('temudosen:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('temudosen:unauthorized', handleUnauthorized);
  }, [clearUserData, showToast]);

  useEffect(() => {
    let cancelled = false;
    const restoreSession = async () => {
      const token = localStorage.getItem('temudosen_token');
      if (!token) {
        setIsAuthLoading(false);
        return;
      }
      try {
        const response = await api.get('/auth/me');
        if (!cancelled) setCurrentUser(dataOf(response));
      } catch {
        if (!cancelled) {
          localStorage.removeItem('temudosen_token');
          setCurrentUser(null);
        }
      } finally {
        if (!cancelled) setIsAuthLoading(false);
      }
    };
    restoreSession();
    return () => {
      cancelled = true;
    };
  }, []);

  const reloadData = useCallback(() => setDataVersion((version) => version + 1), []);

  const loadStudentDetail = useCallback(async (id) => {
    try {
      const response = await api.get(`/prodi/mahasiswa/${id}`);
      setStudentDetail(dataOf(response));
      return true;
    } catch (error) {
      const detail = getApiError(error);
      showToast(detail.message, 'error', detail.code);
      return false;
    }
  }, [showToast]);

  useEffect(() => {
    if (!currentUser) return undefined;

    let cancelled = false;

    const loadRoleData = async () => {
      setIsDataLoading(true);
      try {
        if (currentUser.role === 'ADMIN') {
          const [allUsers, activeResponse, pendingResponse, historyResponse] =
            await Promise.all([
              fetchAllAdminUsers(),
              api.get('/admin/plotting'),
              api.get('/admin/plotting/belum-diplot'),
              api.get('/admin/plotting/riwayat'),
            ]);
          if (cancelled) return;
          setUsers(allUsers);
          setPlottings([...dataOf(activeResponse), ...dataOf(historyResponse)]);
          setProgramStudents(dataOf(pendingResponse));
        } else if (currentUser.role === 'DOSEN') {
          const [slotResponse, logbookResponse] = await Promise.all([
            api.get('/dosen/slot'),
            api.get('/dosen/logbook'),
          ]);
          if (cancelled) return;
          const slotRows = dataOf(slotResponse);
          const logbookRows = dataOf(logbookResponse);
          setSlots(slotRows);
          setLogbooks(logbookRows.map((row) => {
            const reviewFlag = row.bisa_review ?? row.bisa_acc;
            return {
              ...row,
              bisa_review: reviewFlag === true || Number(reviewFlag) === 1,
              slot: slotRows.find((slot) => slot.slot_id === row.slot_id) || row,
            };
          }));
          setUsers(
            [...slotRows, ...logbookRows].reduce((list, row) => {
              if (!row.mahasiswa_id || list.some((user) => user.user_id === row.mahasiswa_id)) {
                return list;
              }
              list.push({
                user_id: row.mahasiswa_id,
                nama: row.nama_mahasiswa,
                no_identitas: row.nim,
                role: 'MAHASISWA',
                status_aktif: 1,
              });
              return list;
            }, []),
          );
          setPlottings(
            logbookRows.map((row) => ({
              mahasiswa_id: row.mahasiswa_id,
              dosen_id: currentUser.user_id,
              status_aktif: row.bisa_review ? 1 : 0,
            })),
          );
        } else if (currentUser.role === 'MAHASISWA') {
          const [progressResponse, sessionsResponse, noticesResponse, logbookResponse] =
            await Promise.all([
              api.get('/mahasiswa/progres'),
              api.get('/mahasiswa/sesi'),
              api.get('/mahasiswa/notifikasi'),
              api.get('/mahasiswa/logbook'),
            ]);
          const progress = dataOf(progressResponse);
          const sessions = dataOf(sessionsResponse);
          const notices = dataOf(noticesResponse);
          const studentLogbooks = dataOf(logbookResponse);
          let availableSlots = [];
          try {
            availableSlots = dataOf(await api.get('/mahasiswa/slot'));
          } catch (error) {
            if (
              error.response?.status !== 409 ||
              error.response?.data?.kode !== 'NO_ACTIVE_SUPERVISOR'
            ) throw error;
          }
          if (cancelled) return;
          setStudentProgress(progress);
          setStudentNotifications(notices);
          setSlots([...sessions, ...availableSlots, ...notices]);
          setLogbooks(studentLogbooks);
          const advisorId = availableSlots[0]?.dosen_id ?? sessions[0]?.dosen_id ?? -1;
          setUsers(progress?.nama_dosen ? [{
            user_id: advisorId,
            nama: progress.nama_dosen,
            no_identitas: availableSlots[0]?.nip ?? sessions[0]?.nip ?? '',
            role: 'DOSEN',
            status_aktif: 1,
          }] : []);
          setPlottings(
            progress?.nama_dosen
              ? [{
                  mahasiswa_id: currentUser.user_id,
                  dosen_id: advisorId,
                  nama_dosen: progress.nama_dosen,
                  status_aktif: 1,
                }]
              : [],
          );
          setValidations(progress ? [{
            mahasiswa_id: progress.mahasiswa_id,
            prodi_id: progress.prodi_id,
            status_layak: progress.status_validasi_prodi,
            catatan_prodi: progress.catatan_prodi,
            tanggal_validasi: progress.tanggal_validasi,
          }] : []);
        } else if (currentUser.role === 'PRODI') {
          const response = await api.get('/prodi/rekap');
          if (cancelled) return;
          const rows = dataOf(response);
          setProgramStudents(rows);
          setUsers(rows.map((row) => ({
            user_id: row.mahasiswa_id,
            nama: row.nama_mahasiswa,
            email: '',
            role: 'MAHASISWA',
            no_identitas: row.nim,
            status_aktif: 1,
          })).concat(
            [...new Set(rows.map((row) => row.nama_dosen).filter(Boolean))].map((name) => ({
              user_id: name,
              nama: name,
              no_identitas: '',
              role: 'DOSEN',
              status_aktif: 1,
            })),
          ));
          setPlottings(rows.map((row) => ({
            mahasiswa_id: row.mahasiswa_id,
            dosen_id: row.nama_dosen || null,
            nama_dosen: row.nama_dosen,
            status_aktif: 1,
          })));
          setValidations(rows.map((row) => ({
            mahasiswa_id: row.mahasiswa_id,
            status_layak: row.status_validasi_prodi,
            total_logbook_acc: row.total_logbook_acc,
            hasil_evaluasi: row.hasil_evaluasi,
          })));
        }
      } catch (error) {
        if (!cancelled) {
          const detail = getApiError(error);
          showToast(detail.message, 'error', detail.code);
        }
      } finally {
        if (!cancelled) setIsDataLoading(false);
      }
    };

    loadRoleData();
    return () => {
      cancelled = true;
    };
  }, [currentUser, dataVersion, showToast]);

  const login = useCallback(async (email, password) => {
    const normalized = (email || '').trim().toLowerCase();
    if (!normalized || !password) {
      return { ok: false, code: 'INVALID_CREDENTIALS', message: 'Email atau password wajib diisi.' };
    }
    try {
      const response = await api.post('/auth/login', { email: normalized, password });
      const { token, user } = dataOf(response);
      localStorage.setItem('temudosen_token', token);
      clearUserData();
      setCurrentUser(user);
      return { ok: true, user };
    } catch (error) {
      return { ok: false, ...getApiError(error) };
    }
  }, [clearUserData]);

  const runMutation = useCallback(async (request, successMessage, successTitle) => {
    try {
      await request();
      showToast(successMessage, 'success', successTitle);
      reloadData();
      return true;
    } catch (error) {
      const detail = getApiError(error);
      showToast(detail.message, 'error', detail.code);
      return false;
    }
  }, [reloadData, showToast]);

  const createUser = useCallback((payload) => runMutation(
    () => api.post('/admin/users', payload),
    `Akun ${payload.nama.trim()} berhasil ditambahkan.`,
    'Pengguna Dibuat',
  ), [runMutation]);

  const updateUser = useCallback((id, payload) => runMutation(
    () => api.put(`/admin/users/${id}`, {
      nama: payload.nama.trim(),
      email: payload.email.trim().toLowerCase(),
      no_identitas: payload.no_identitas.trim(),
    }),
    'Data pengguna berhasil diperbarui.',
    'Perubahan Disimpan',
  ), [runMutation]);

  const toggleUserStatus = useCallback((id) => {
    const user = users.find((item) => item.user_id === id);
    if (!user) return Promise.resolve(false);
    return runMutation(
      () => api.patch(`/admin/users/${id}/status`, {
        status_aktif: Number(user.status_aktif) === 1 ? 0 : 1,
      }),
      'Status akun berhasil diperbarui.',
      'Status Diperbarui',
    );
  }, [runMutation, users]);

  const assignPlotting = useCallback((mahasiswaId, dosenId, tanggal = formatDateInput()) => {
    const activePlot = plottings.find(
      (plot) => plot.mahasiswa_id === mahasiswaId && Number(plot.status_aktif) === 1,
    );
    if (activePlot && activePlot.dosen_id === dosenId) {
      showToast('Dosen tersebut sudah menjadi pembimbing aktif mahasiswa ini.', 'warning', 'Tidak Ada Perubahan');
      return Promise.resolve(false);
    }
    return runMutation(
      () => activePlot
        ? api.post(`/admin/plotting/${mahasiswaId}/pindah`, { dosen_id: dosenId, tanggal_penetapan: tanggal })
        : api.post('/admin/plotting', { mahasiswa_id: mahasiswaId, dosen_id: dosenId, tanggal_penetapan: tanggal }),
      activePlot ? 'Pembimbing berhasil dipindahkan.' : 'Plotting berhasil ditetapkan.',
      activePlot ? 'Pembimbing Dipindahkan' : 'Plotting Ditetapkan',
    );
  }, [plottings, runMutation, showToast]);

  const createSlot = useCallback((date, time) => runMutation(
    () => api.post('/dosen/slot', { waktu_mulai: `${date} ${time}:00` }),
    'Slot bimbingan baru berhasil dibuka.',
    'Slot Dibuka',
  ), [runMutation]);

  const cancelSlot = useCallback((id) => runMutation(
    () => api.patch(`/dosen/slot/${id}/batal`),
    'Slot bimbingan telah dibatalkan.',
    'Slot Dibatalkan',
  ), [runMutation]);

  const markNoShow = useCallback((id) => runMutation(
    () => api.patch(`/dosen/slot/${id}/tidak-hadir`),
    'Mahasiswa ditandai Tidak Hadir untuk sesi ini.',
    'Status Diperbarui',
  ), [runMutation]);

  const bookSlot = useCallback((id) => runMutation(
    () => api.post(`/mahasiswa/slot/${id}/booking`),
    'Slot berhasil dipesan! Hadirlah tepat waktu sesuai jadwal.',
    'Pemesanan Berhasil',
  ), [runMutation]);

  const submitLogbook = useCallback((slotId, catatanRevisi, tautanDraf) => {
    const existing = logbooks.find((logbook) => logbook.slot_id === slotId);
    const payload = {
      catatan_revisi: catatanRevisi.trim(),
      tautan_draf: tautanDraf?.trim() || null,
    };
    return runMutation(
      () => existing
        ? api.put(`/mahasiswa/logbook/${existing.logbook_id}`, payload)
        : api.post('/mahasiswa/logbook', { ...payload, slot_id: slotId }),
      existing
        ? 'Perbaikan logbook berhasil dikirim ulang untuk ditinjau dosen.'
        : 'Logbook berhasil dikirim! Menunggu telaah dosen pembimbing.',
      existing ? 'Logbook Dikirim Ulang' : 'Logbook Terkirim',
    );
  }, [logbooks, runMutation]);

  const reviewLogbook = useCallback((id, statusAcc, catatanDosen) => runMutation(
    () => api.patch(`/dosen/logbook/${id}/review`, {
      status_acc: statusAcc,
      ...(statusAcc === 'REVISI' ? { catatan_dosen: catatanDosen.trim() } : {}),
    }),
    statusAcc === 'ACC' ? 'Logbook disetujui (ACC).' : 'Logbook dikembalikan untuk direvisi.',
    statusAcc === 'ACC' ? 'Logbook ACC' : 'Revisi Dikirim',
  ), [runMutation]);

  const validateStudent = useCallback((mahasiswaId, statusLayak, catatanProdi) => runMutation(
    () => api.put(`/prodi/validasi/${mahasiswaId}`, {
      status_layak: statusLayak,
      catatan_prodi: catatanProdi?.trim() || null,
    }),
    'Pengesahan kelayakan berhasil disimpan.',
    'Validasi Tersimpan',
  ), [runMutation]);

  const logout = useCallback(() => {
    localStorage.removeItem('temudosen_token');
    setCurrentUser(null);
    clearUserData();
  }, [clearUserData]);

  const getUserById = useCallback(
    (id) => users.find((user) => user.user_id === id) || null,
    [users],
  );
  const getActivePlottingForStudent = useCallback(
    (id) => plottings.find((plot) => plot.mahasiswa_id === id && Number(plot.status_aktif) === 1) || null,
    [plottings],
  );
  const getAccCountForStudent = useCallback((id) => {
    if (studentProgress?.mahasiswa_id === id) return Number(studentProgress.total_logbook_acc) || 0;
    const row = programStudents.find((item) => item.mahasiswa_id === id);
    if (row) return Number(row.total_logbook_acc) || 0;
    const validation = validations.find((item) => item.mahasiswa_id === id);
    return Number(validation?.total_logbook_acc) || 0;
  }, [studentProgress, programStudents, validations]);

  const value = useMemo(() => ({
    users,
    plottings,
    slots,
    logbooks,
    validations,
    currentUser,
    studentProgress,
    studentNotifications,
    programStudents,
    studentDetail,
    setStudentDetail,
    isAuthLoading,
    isDataLoading,
    toast,
    showToast,
    clearToast,
    login,
    logout,
    reloadData,
    loadStudentDetail,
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
  }), [
    users, plottings, slots, logbooks, validations, currentUser, studentProgress,
    studentNotifications,
    programStudents, studentDetail, isAuthLoading, isDataLoading, toast, showToast,
    clearToast, login, logout, reloadData, loadStudentDetail, getUserById, getActivePlottingForStudent,
    getAccCountForStudent, createUser, updateUser, toggleUserStatus, assignPlotting,
    createSlot, cancelSlot, markNoShow, bookSlot, submitLogbook, reviewLogbook,
    validateStudent,
  ]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp harus digunakan di dalam AppProvider');
  return context;
}
