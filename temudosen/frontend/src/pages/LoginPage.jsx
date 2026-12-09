import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../services/AppContext';

const ROLE_HOME = {
  ADMIN: '/admin/dashboard',
  DOSEN: '/dosen/dashboard',
  MAHASISWA: '/mahasiswa/dashboard',
  PRODI: '/prodi/dashboard',
};

const DEMO_ACCOUNTS = [
  { role: 'ADMIN', label: 'Admin', email: 'bambang@kampus.ac.id', icon: 'admin_panel_settings' },
  { role: 'DOSEN', label: 'Dosen', email: 'budi.santoso@kampus.ac.id', icon: 'co_present' },
  { role: 'MAHASISWA', label: 'Mahasiswa', email: 'ahmad.fauzi@mhs.kampus.ac.id', icon: 'school' },
  { role: 'PRODI', label: 'Prodi', email: 'siti.rahmawati@kampus.ac.id', icon: 'verified_user' },
];

export default function LoginPage() {
  const { login, loginAsDemoRole } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorState, setErrorState] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  
async function handleSubmit(e) {
  e.preventDefault();

  if (isLoading) return;

  setIsLoading(true);
  setErrorState(null);

  try {
    const res = await login(email, password);

    if (!res.ok) {
      setErrorState(res);
      return;
    }

    navigate(ROLE_HOME[res.user.role] || '/');
  } catch {
    setErrorState({
      code: 'LOGIN_FAILED',
      message: 'Terjadi kesalahan saat menghubungi server.',
    });
  } finally {
    setIsLoading(false);
  }
}

  function handleQuickDemo(role) {
    const user = loginAsDemoRole(role);
    if (user) {
      navigate(ROLE_HOME[user.role] || '/');
    }
  }

  return (
    <main className="min-h-screen w-full flex items-center justify-center p-4 sm:p-6 bg-surface-container-low">
      <div className="flex flex-col w-full items-center justify-center py-6">
        <div className="w-full max-w-[440px] bg-surface-container-lowest rounded-xl p-8 shadow-sm border border-outline-variant/25 flex flex-col gap-6">
          {/* Brand */}
          <div className="flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-xl bg-surface-container flex items-center justify-center text-primary mb-2">
              <span className="material-symbols-outlined material-symbols-filled text-[28px]">
                school
              </span>
            </div>
            <span className="text-headline-md text-on-surface font-semibold tracking-tight">
              TemuDosen
            </span>
            <p className="text-body-sm text-on-surface-variant mt-1">
              Sistem Penjadwalan &amp; Logbook Bimbingan Akademik
            </p>
          </div>

          {/* Heading */}
          <div className="flex flex-col text-left">
            <h1 className="text-title-md text-on-surface font-semibold">Masuk ke TemuDosen</h1>
            <p className="text-body-sm text-on-surface-variant mt-0.5">
              Masukkan kredensial akun akademik Anda untuk melanjutkan
            </p>
          </div>

          {/* Form */}
          <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
            <div className="flex flex-col gap-1.5">
              <label className="text-label-md text-on-surface font-medium" htmlFor="email">
                Email Institusi
              </label>
              <div className="relative flex items-center">
                <span className="material-symbols-outlined absolute left-3 text-on-surface-variant text-[18px] pointer-events-none">
                  alternate_email
                </span>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@kampus.ac.id"
                  className="w-full h-10 pl-10 pr-3 rounded-lg bg-surface-container-lowest border border-outline-variant/60 text-on-surface text-body-md placeholder:text-outline focus:outline-none focus:border-primary focus:bg-surface-container-low/40 transition-colors"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-label-md text-on-surface font-medium" htmlFor="password">
                Kata Sandi
              </label>
              <div className="relative flex items-center">
                <span className="material-symbols-outlined absolute left-3 text-on-surface-variant text-[18px] pointer-events-none">
                  lock
                </span>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-10 pl-10 pr-10 rounded-lg bg-surface-container-lowest border border-outline-variant/60 text-on-surface text-body-md placeholder:text-outline focus:outline-none focus:border-primary focus:bg-surface-container-low/40 transition-colors"
                />
                <button
                  type="button"
                  aria-label="Tampilkan kata sandi"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 p-1 text-on-surface-variant hover:text-on-surface flex items-center justify-center rounded transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-10 mt-1 rounded-lg bg-primary-container hover:bg-primary disabled:opacity-60 disabled:cursor-not-allowed text-on-primary text-label-md font-semibold flex items-center justify-center gap-2 transition-colors shadow-sm"
            >
              <span>
                {isLoading ? 'Memeriksa akun...' : 'Masuk ke Sistem'}
              </span>

              <span className="material-symbols-outlined text-[16px]">
                {isLoading ? 'hourglass_empty' : 'arrow_forward'}
              </span>
            </button>
          </form>

          {/* Dynamic Alerts */}
          {errorState?.code === 'INVALID_CREDENTIALS' && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-error-container text-on-error-container">
              <span className="material-symbols-outlined material-symbols-filled text-[18px] shrink-0 mt-0.5">
                error
              </span>
              <div className="flex flex-col">
                <span className="text-label-sm uppercase tracking-wider">Kesalahan Akses</span>
                <p className="text-body-sm leading-tight mt-0.5">{errorState.message}</p>
              </div>
            </div>
          )}

          {errorState?.code === 'INACTIVE_ACCOUNT' && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-secondary-container text-on-secondary-container">
              <span className="material-symbols-outlined material-symbols-filled text-[18px] shrink-0 mt-0.5">
                warning
              </span>
              <div className="flex flex-col">
                <span className="text-label-sm uppercase tracking-wider">Status Akun</span>
                <p className="text-body-sm leading-tight mt-0.5">{errorState.message}</p>
              </div>
            </div>
          )}

          {errorState &&
          !['INVALID_CREDENTIALS', 'INACTIVE_ACCOUNT'].includes(errorState.code) && (
            <div className="p-3 rounded-lg bg-error-container text-on-error-container">
              <p className="text-body-sm">{errorState.message}</p>
            </div>
          )}

          {/* Demo Role Switcher (Preview Only - No Backend) */}
          <div className="pt-3 border-t border-outline-variant/30 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-label-sm uppercase tracking-wider text-outline">
                Akses Cepat Preview UI
              </span>
              <span className="font-code-mono text-[11px] text-primary">Mock Mode</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.role}
                  type="button"
                  onClick={() => handleQuickDemo(acc.role)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface text-label-md transition-colors text-left"
                >
                  <span className="material-symbols-outlined text-[18px] text-primary">
                    {acc.icon}
                  </span>
                  <span className="truncate font-medium">{acc.label}</span>
                </button>
              ))}
            </div>
            <p className="font-code-mono text-[11px] text-outline text-center mt-0.5">
              Coba akun nonaktif: galih.s@mhs.kampus.ac.id
            </p>
          </div>

          {/* Footer */}
          <div className="flex flex-col items-center text-center pt-1">
            <p className="font-code-mono text-code-mono text-outline leading-tight">
              Hak Cipta &copy; 2026 Tata Kelola Akademik Institusi.
            </p>
            <p className="font-code-mono text-code-mono text-outline mt-0.5">
              Semua hak dilindungi undang-undang.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
