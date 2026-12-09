import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useApp } from '../services/AppContext';
import Toast from './Toast';

const ROLE_CONFIG = {
  ADMIN: {
    ribbon: 'ADMIN AKADEMIK',
    subtitle: 'Sistem Akademik',
    menuTitle: 'Menu Utama',
    breadcrumbRoot: 'Sistem Informasi Akademik',
    nav: [
      { to: '/admin/dashboard', label: 'Dashboard', icon: 'dashboard' },
      { to: '/admin/pengguna', label: 'Kelola Pengguna', icon: 'manage_accounts' },
      { to: '/admin/plotting', label: 'Plotting Pembimbing', icon: 'assignment_ind' },
    ],
  },
  DOSEN: {
    ribbon: 'DOSEN PEMBIMBING',
    subtitle: 'Portal Pembimbing',
    menuTitle: 'Menu Utama',
    breadcrumbRoot: 'Sistem Informasi Akademik',
    nav: [
      { to: '/dosen/dashboard', label: 'Dashboard', icon: 'dashboard' },
      { to: '/dosen/slot', label: 'Kelola Slot', icon: 'calendar_clock' },
      { to: '/dosen/logbook', label: 'Review Logbook', icon: 'assignment_turned_in' },
    ],
  },
  MAHASISWA: {
    ribbon: 'MAHASISWA',
    subtitle: 'Portal Mahasiswa',
    menuTitle: 'Menu Utama',
    breadcrumbRoot: 'Portal Akademik',
    nav: [
      { to: '/mahasiswa/dashboard', label: 'Dashboard', icon: 'dashboard' },
      { to: '/mahasiswa/pesan-slot', label: 'Pesan Slot', icon: 'calendar_month' },
      { to: '/mahasiswa/logbook', label: 'Logbook Saya', icon: 'menu_book' },
    ],
  },
  PRODI: {
    ribbon: 'KOORDINATOR PRODI',
    subtitle: 'Portal Akademik',
    menuTitle: 'Navigasi Prodi',
    breadcrumbRoot: 'Sistem Informasi Akademik',
    nav: [
      { to: '/prodi/dashboard', label: 'Dashboard', icon: 'dashboard' },
      { to: '/prodi/rekap', label: 'Rekap Mahasiswa', icon: 'groups' },
    ],
  },
};

export default function AppLayout({ pageTitle, children }) {
  const { currentUser, logout, toast, clearToast } = useApp();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!currentUser) return null;

  const cfg = ROLE_CONFIG[currentUser.role] || ROLE_CONFIG.ADMIN;

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen bg-surface text-on-surface flex">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-inverse-surface/40 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed left-0 top-0 h-screen w-60 bg-surface-container-lowest border-r border-outline-variant/30 shadow-[0_1px_8px_rgba(0,0,0,0.04)] z-50 flex flex-col justify-between transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col">
          <div className="w-full bg-primary-container px-4 py-2 text-center">
            <span className="text-label-sm text-on-primary tracking-wider uppercase font-bold block">
              {cfg.ribbon}
            </span>
          </div>

          <div className="px-4 py-5 border-b border-outline-variant/20 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary-container flex items-center justify-center text-on-primary shrink-0 shadow-xs">
              <span className="material-symbols-outlined text-[22px]">school</span>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-title-md text-on-surface font-semibold leading-tight truncate">
                TemuDosen
              </span>
              <span className="text-body-sm text-on-surface-variant truncate">{cfg.subtitle}</span>
            </div>
          </div>

          <div className="px-3 pt-5">
            <div className="text-label-sm text-outline uppercase px-2 mb-2 tracking-wider">
              {cfg.menuTitle}
            </div>
            <nav className="flex flex-col gap-1">
              {cfg.nav.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-body-md transition-colors ${
                      isActive
                        ? 'bg-primary-container/10 text-primary font-semibold'
                        : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                    }`
                  }
                >
                  <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </nav>
          </div>
        </div>

        <div className="p-4 border-t border-outline-variant/20 space-y-2">
          <div className="px-2 py-1.5 rounded-lg bg-surface-container-low text-center">
            <span className="font-code-mono text-[11px] text-outline">
              Mode Preview UI (Mock)
            </span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-surface-container-low text-error hover:bg-error-container hover:text-on-error-container transition-colors text-label-md font-medium"
          >
            <span className="material-symbols-outlined text-[18px]">logout</span>
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 lg:pl-60 min-w-0 flex flex-col min-h-screen">
        <header className="fixed top-0 left-0 lg:left-60 right-0 h-16 bg-surface-container-lowest/90 backdrop-blur-xl border-b border-outline-variant/30 z-30 flex items-center justify-between px-4 lg:px-6 shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label="Toggle navigasi"
              className="lg:hidden w-9 h-9 rounded-lg hover:bg-surface-container-low flex items-center justify-center text-on-surface-variant"
            >
              <span className="material-symbols-outlined text-[22px]">menu</span>
            </button>
            <div className="flex items-center gap-1.5 text-body-sm text-on-surface-variant truncate">
              <span className="hidden sm:inline">{cfg.breadcrumbRoot}</span>
              <span className="hidden sm:inline text-outline">/</span>
              <span className="text-on-surface font-semibold truncate">{pageTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="flex flex-col text-right">
              <span className="text-label-md font-semibold text-on-surface leading-tight">
                {currentUser.nama}
              </span>
              {currentUser.role !== 'ADMIN' && (
                <span className="font-code-mono text-code-mono text-on-surface-variant">
                  {currentUser.role === 'MAHASISWA'
                    ? `NIM ${currentUser.no_identitas}`
                    : `NIP. ${currentUser.no_identitas}`}
                </span>
              )}
            </div>
            <div className="w-9 h-9 rounded-full bg-primary-container text-on-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[18px]">person</span>
            </div>
          </div>
        </header>

        <main className="flex-1 pt-16 bg-surface">
          <div className="max-w-[1320px] w-full mx-auto px-4 lg:px-6 py-6">{children}</div>
        </main>
      </div>

      <Toast toast={toast} onClose={clearToast} />
    </div>
  );
}
