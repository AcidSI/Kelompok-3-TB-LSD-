import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './services/AppContext';
import LoginPage from './pages/LoginPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import AdminUsersPage from './pages/AdminUsersPage';
import AdminPlottingPage from './pages/AdminPlottingPage';
import DosenDashboardPage from './pages/DosenDashboardPage';
import DosenSlotsPage from './pages/DosenSlotsPage';
import DosenReviewLogbookPage from './pages/DosenReviewLogbookPage';
import MahasiswaDashboardPage from './pages/MahasiswaDashboardPage';
import MahasiswaPesanSlotPage from './pages/MahasiswaPesanSlotPage';
import MahasiswaLogbookPage from './pages/MahasiswaLogbookPage';
import ProdiDashboardPage from './pages/ProdiDashboardPage';
import ProdiRekapPage from './pages/ProdiRekapPage';
import ProdiDetailValidasiPage from './pages/ProdiDetailValidasiPage';

const ROLE_HOME = {
  ADMIN: '/admin/dashboard',
  DOSEN: '/dosen/dashboard',
  MAHASISWA: '/mahasiswa/dashboard',
  PRODI: '/prodi/dashboard',
};

function RequireRole({ role, children }) {
  const { currentUser, isAuthLoading } = useApp();

  // Tunggu sampai validasi token selesai.
  if (isAuthLoading) {
    return <div>Memeriksa sesi login...</div>;
  }

  // Jika belum login, arahkan ke halaman login.
  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  // Jika role tidak sesuai, arahkan ke dashboard role pengguna.
  if (currentUser.role !== role) {
    return (
      <Navigate
        to={ROLE_HOME[currentUser.role] || '/login'}
        replace
      />
    );
  }

  return children;
}

function RootRedirect() {
  const { currentUser, isAuthLoading } = useApp();

  // Tunggu validasi token selesai.
  if (isAuthLoading) {
    return <div>Memeriksa sesi login...</div>;
  }

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  return (
    <Navigate
      to={ROLE_HOME[currentUser.role] || '/login'}
      replace
    />
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<LoginPage />} />

          {/* Admin */}
          <Route
            path="/admin/dashboard"
            element={
              <RequireRole role="ADMIN">
                <AdminDashboardPage />
              </RequireRole>
            }
          />
          <Route
            path="/admin/pengguna"
            element={
              <RequireRole role="ADMIN">
                <AdminUsersPage />
              </RequireRole>
            }
          />
          <Route
            path="/admin/plotting"
            element={
              <RequireRole role="ADMIN">
                <AdminPlottingPage />
              </RequireRole>
            }
          />

          {/* Dosen Pembimbing */}
          <Route
            path="/dosen/dashboard"
            element={
              <RequireRole role="DOSEN">
                <DosenDashboardPage />
              </RequireRole>
            }
          />
          <Route
            path="/dosen/slot"
            element={
              <RequireRole role="DOSEN">
                <DosenSlotsPage />
              </RequireRole>
            }
          />
          <Route
            path="/dosen/logbook"
            element={
              <RequireRole role="DOSEN">
                <DosenReviewLogbookPage />
              </RequireRole>
            }
          />

          {/* Mahasiswa */}
          <Route
            path="/mahasiswa/dashboard"
            element={
              <RequireRole role="MAHASISWA">
                <MahasiswaDashboardPage />
              </RequireRole>
            }
          />
          <Route
            path="/mahasiswa/pesan-slot"
            element={
              <RequireRole role="MAHASISWA">
                <MahasiswaPesanSlotPage />
              </RequireRole>
            }
          />
          <Route
            path="/mahasiswa/logbook"
            element={
              <RequireRole role="MAHASISWA">
                <MahasiswaLogbookPage />
              </RequireRole>
            }
          />

          {/* Koordinator Prodi */}
          <Route
            path="/prodi/dashboard"
            element={
              <RequireRole role="PRODI">
                <ProdiDashboardPage />
              </RequireRole>
            }
          />
          <Route
            path="/prodi/rekap"
            element={
              <RequireRole role="PRODI">
                <ProdiRekapPage />
              </RequireRole>
            }
          />
          <Route
            path="/prodi/validasi/:id"
            element={
              <RequireRole role="PRODI">
                <ProdiDetailValidasiPage />
              </RequireRole>
            }
          />

          <Route path="*" element={<RootRedirect />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
