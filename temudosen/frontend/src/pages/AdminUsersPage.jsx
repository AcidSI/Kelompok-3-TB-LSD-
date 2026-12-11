import { useMemo, useState } from 'react';
import AppLayout from '../components/AppLayout';
import Modal from '../components/Modal';
import Pagination, { DEFAULT_PAGE_SIZE } from '../components/Pagination';
import { RoleBadge } from '../components/StatusBadge';
import { useApp } from '../services/AppContext';
import { getInitials } from '../services/formatters';

const EMPTY_FORM = {
  nama: '',
  email: '',
  password: '',
  role: 'MAHASISWA',
  no_identitas: '',
};

export default function AdminUsersPage() {
  const { users, createUser, updateUser, toggleUserStatus } = useApp();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const activeCount = useMemo(
    () => users.filter((u) => Number(u.status_aktif) === 1).length,
    [users],
  );
  const inactiveUsers = useMemo(
    () => users.filter((u) => Number(u.status_aktif) === 0),
    [users],
  );

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const matchQuery =
        !q ||
        u.nama.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.no_identitas.toLowerCase().includes(q);
      const matchRole = roleFilter === 'ALL' || u.role === roleFilter;
      const matchStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'AKTIF' && Number(u.status_aktif) === 1) ||
        (statusFilter === 'NONAKTIF' && Number(u.status_aktif) === 0);
      return matchQuery && matchRole && matchStatus;
    });
  }, [users, search, roleFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / DEFAULT_PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedUsers = useMemo(
    () =>
      filteredUsers.slice(
        (safePage - 1) * DEFAULT_PAGE_SIZE,
        safePage * DEFAULT_PAGE_SIZE,
      ),
    [filteredUsers, safePage],
  );

  function openCreateModal() {
    setEditingUser(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEditModal(user) {
    setEditingUser(user);
    setForm({
      nama: user.nama,
      email: user.email,
      password: '',
      role: user.role,
      no_identitas: user.no_identitas,
    });
    setModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const ok = await (editingUser ? updateUser(editingUser.user_id, form) : createUser(form));
    if (ok) {
      setModalOpen(false);
      setEditingUser(null);
    }
  }

  const activePct = users.length ? ((activeCount / users.length) * 100).toFixed(1) : '0.0';
  const inactivePct = users.length ? ((inactiveUsers.length / users.length) * 100).toFixed(1) : '0.0';

  return (
    <AppLayout pageTitle="Kelola Pengguna">
      <div className="flex flex-col w-full gap-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-1.5 font-code-mono text-code-mono font-medium mb-1 text-primary">
              <span>SISTEM INFORMASI AKADEMIK</span>
              <span>/</span>
              <span className="text-on-surface-variant">MANAJEMEN OTORISASI</span>
            </div>
            <h1 className="text-headline-lg text-on-surface tracking-tight font-bold">
              Kelola Pengguna
            </h1>
            <p className="text-body-md text-on-surface-variant mt-1">
              Daftar otoritas akses portal, pembagian kredensial, dan status akun sivitas akademika.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2.5 text-on-primary rounded-lg shadow-sm text-label-md font-semibold flex items-center justify-center gap-1.5 bg-primary-container hover:bg-primary transition-colors self-start md:self-auto"
          >
            <span className="material-symbols-outlined text-[18px]">person_add</span>
            <span>Tambah Pengguna</span>
          </button>
        </div>

        {/* 3 KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm border border-outline-variant/20 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-label-sm uppercase tracking-wider text-on-surface-variant font-semibold">
                Total Pengguna
              </span>
              <div className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-on-surface">
                <span className="material-symbols-outlined text-[18px]">group</span>
              </div>
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-display font-bold text-on-surface">{users.length}</span>
              <span className="text-body-sm text-on-surface-variant">Akun terdaftar</span>
            </div>
            <div className="mt-2 flex items-center gap-1.5 font-code-mono text-code-mono text-primary">
              <span className="inline-block w-2 h-2 rounded-full bg-primary" />
              <span>Sivitas &amp; Staf Terverifikasi</span>
            </div>
          </div>

          <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm border border-outline-variant/20 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-label-sm uppercase tracking-wider text-secondary font-semibold">
                Pengguna Aktif
              </span>
              <div className="w-8 h-8 rounded-lg bg-secondary-container/40 flex items-center justify-center text-secondary">
                <span className="material-symbols-outlined text-[18px]">check_circle</span>
              </div>
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-display font-bold text-on-surface">{activeCount}</span>
              <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-secondary-container/60 text-on-secondary-container text-label-sm font-semibold">
                {activePct}%
              </span>
            </div>
            <div className="mt-2 flex items-center gap-1.5 font-code-mono text-code-mono text-secondary">
              <span className="inline-block w-2 h-2 rounded-full bg-secondary" />
              <span>Akses Portal Aktif</span>
            </div>
          </div>

          <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm border border-outline-variant/20 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-label-sm uppercase tracking-wider text-on-surface-variant font-semibold">
                Pengguna Nonaktif
              </span>
              <div className="w-8 h-8 rounded-lg bg-surface-container-high flex items-center justify-center text-on-surface-variant">
                <span className="material-symbols-outlined text-[18px]">block</span>
              </div>
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-display font-bold text-on-surface">{inactiveUsers.length}</span>
              <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-surface-container-high text-on-surface-variant text-label-sm font-semibold">
                {inactivePct}%
              </span>
            </div>
            <div className="mt-2 text-on-surface-variant text-body-sm truncate">
              {inactiveUsers.length > 0
                ? inactiveUsers.map((u) => u.nama).join(' & ')
                : 'Tidak ada akun nonaktif'}
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm border border-outline-variant/20 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[18px]">
              search
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari nama, email, atau NIP/NIM..."
              className="w-full h-10 pl-9 pr-3 rounded-lg bg-surface-container-low text-on-surface text-body-md placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="md:col-span-3">
            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter role"
              className="w-full h-10 px-3 rounded-lg bg-surface-container-low text-on-surface text-label-md focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="ALL">Semua Role</option>
              <option value="ADMIN">Admin</option>
              <option value="DOSEN">Dosen</option>
              <option value="MAHASISWA">Mahasiswa</option>
              <option value="PRODI">Koordinator Prodi</option>
            </select>
          </div>
          <div className="md:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter status"
              className="w-full h-10 px-3 rounded-lg bg-surface-container-low text-on-surface text-label-md focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="ALL">Semua Status</option>
              <option value="AKTIF">Aktif</option>
              <option value="NONAKTIF">Nonaktif</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/20 overflow-hidden flex flex-col">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low text-on-surface-variant text-label-sm uppercase tracking-wider">
                  <th className="py-3 px-4 font-semibold">Nama Pengguna</th>
                  <th className="py-3 px-4 font-semibold">Email Institusi</th>
                  <th className="py-3 px-4 font-semibold">Role</th>
                  <th className="py-3 px-4 font-semibold">NIP / NIM</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-container text-body-md text-on-surface">
                {paginatedUsers.map((user) => {
                  const isActive = Number(user.status_aktif) === 1;
                  const isAdmin = user.role === 'ADMIN';
                  return (
                    <tr
                      key={user.user_id}
                      className={`hover:bg-surface-container-low/50 transition-colors ${!isActive ? 'opacity-75' : ''}`}
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-surface-container-high text-on-surface-variant flex items-center justify-center text-label-sm font-semibold shrink-0">
                            {getInitials(user.nama)}
                          </div>
                          <span className="text-label-md font-medium text-on-surface whitespace-nowrap">
                            {user.nama}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-code-mono text-code-mono text-on-surface-variant">
                        {user.email}
                      </td>
                      <td className="py-3 px-4">
                        <RoleBadge role={user.role} />
                      </td>
                      <td className="py-3 px-4 font-code-mono text-code-mono text-on-surface">
                        {user.no_identitas}
                      </td>
                      <td className="py-3 px-4">
                        {isActive ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-secondary-container/60 text-on-secondary-container text-label-sm font-medium whitespace-nowrap">
                            <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
                            Aktif
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-surface-container-high text-on-surface-variant text-label-sm font-medium whitespace-nowrap">
                            <span className="w-1.5 h-1.5 rounded-full bg-outline" />
                            Nonaktif
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {isAdmin ? (
                          <span className="text-body-sm text-outline italic">Akun Sistem</span>
                        ) : (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(user)}
                              className="px-2.5 py-1 rounded bg-surface-container text-on-surface hover:bg-surface-container-high text-label-sm font-medium transition-colors"
                            >
                              Ubah
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleUserStatus(user.user_id)}
                              className={`px-2.5 py-1 rounded text-label-sm font-medium transition-colors ${
                                isActive
                                  ? 'bg-error-container/40 text-on-error-container hover:bg-error-container'
                                  : 'bg-secondary-container/80 text-on-secondary-container hover:bg-secondary-container'
                              }`}
                            >
                              {isActive ? 'Nonaktifkan' : 'Aktifkan'}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-body-md text-outline">
                      Tidak ada pengguna yang cocok dengan filter pencarian.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            totalItems={filteredUsers.length}
            currentPage={safePage}
            onPageChange={setCurrentPage}
            itemLabel="akun sivitas"
          />
        </div>
      </div>

      {/* Add / Edit User Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingUser ? 'Ubah Data Pengguna' : 'Tambah Pengguna Baru'}
        subtitle={
          editingUser
            ? 'Perbarui identitas dan email akun sivitas.'
            : 'Buat kredensial dan hak akses sivitas akademika.'
        }
        icon={editingUser ? 'edit' : 'person_add'}
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <label className="text-label-md font-semibold text-on-surface" htmlFor="userNama">
              Nama Lengkap &amp; Gelar
            </label>
            <input
              id="userNama"
              type="text"
              required
              value={form.nama}
              onChange={(e) => setForm({ ...form, nama: e.target.value })}
              placeholder="Contoh: Dr. Ir. Pratama Jaya, M.T."
              className="h-10 px-3 rounded-lg bg-surface-container-low text-on-surface text-body-md outline-none focus:ring-2 focus:ring-primary/25"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-label-md font-semibold text-on-surface" htmlFor="userEmail">
                Email Institusi
              </label>
              <input
                id="userEmail"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="nama@kampus.ac.id"
                className="h-10 px-3 rounded-lg bg-surface-container-low text-on-surface text-body-md outline-none focus:ring-2 focus:ring-primary/25"
              />
            </div>

            {!editingUser && (
              <div className="flex flex-col gap-1">
                <label className="text-label-md font-semibold text-on-surface" htmlFor="userPass">
                  Password Awal
                </label>
                <input
                  id="userPass"
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Minimal 8 karakter"
                  className="h-10 px-3 rounded-lg bg-surface-container-low text-on-surface font-code-mono text-code-mono outline-none focus:ring-2 focus:ring-primary/25"
                />
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-label-md font-semibold text-on-surface" htmlFor="userRole">
              Peran (Role)
            </label>
            <select
              id="userRole"
              disabled={Boolean(editingUser)}
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="h-10 px-3 rounded-lg bg-surface-container-low text-on-surface text-body-md outline-none focus:ring-2 focus:ring-primary/25 disabled:opacity-60"
            >
              <option value="DOSEN">Dosen</option>
              <option value="MAHASISWA">Mahasiswa</option>
              <option value="PRODI">Koordinator Prodi</option>
            </select>
            <p className="text-body-sm text-on-surface-variant">
              Akun Mahasiswa hanya dibuat manual oleh Admin untuk mahasiswa yang sudah mengambil mata kuliah Metopen.
            </p>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-label-md font-semibold text-on-surface" htmlFor="userIdNum">
              {form.role === 'MAHASISWA' ? 'NIM (10 Digit)' : 'NIP (18 Digit)'}
            </label>
            <input
              id="userIdNum"
              type="text"
              required
              value={form.no_identitas}
              onChange={(e) => setForm({ ...form, no_identitas: e.target.value })}
              placeholder={
                form.role === 'MAHASISWA' ? 'Contoh: 2104011912' : 'Contoh: 197805122003121002'
              }
              className="h-10 px-3 rounded-lg bg-surface-container-low text-on-surface font-code-mono text-code-mono outline-none focus:ring-2 focus:ring-primary/25"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-lg bg-surface-container-high hover:bg-surface-dim text-on-surface text-label-md font-medium"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-primary-container hover:bg-primary text-on-primary text-label-md font-semibold shadow-sm flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]">save</span>
              <span>{editingUser ? 'Simpan Perubahan' : 'Simpan Pengguna'}</span>
            </button>
          </div>
        </form>
      </Modal>
    </AppLayout>
  );
}
