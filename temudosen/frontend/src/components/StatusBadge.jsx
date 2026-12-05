export function SlotStatusBadge({ status }) {
  const map = {
    TERSEDIA: 'bg-emerald-100 text-emerald-800',
    DIPESAN: 'bg-amber-100 text-amber-800',
    SELESAI: 'bg-primary-container text-on-primary',
    DIBATALKAN: 'bg-surface-container-high text-on-surface-variant',
    TIDAK_HADIR: 'bg-error-container text-on-error-container',
  };
  const labels = {
    TERSEDIA: 'Tersedia',
    DIPESAN: 'Dipesan',
    SELESAI: 'Selesai',
    DIBATALKAN: 'Dibatalkan',
    TIDAK_HADIR: 'Tidak Hadir',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded text-label-sm uppercase font-bold ${map[status] || 'bg-surface-container text-on-surface-variant'}`}
    >
      {labels[status] || status}
    </span>
  );
}

export function LogbookStatusBadge({ status }) {
  const map = {
    MENUNGGU_ACC: {
      cls: 'bg-amber-50 text-amber-800',
      dot: 'bg-amber-500',
      label: 'Menunggu ACC',
    },
    REVISI: {
      cls: 'bg-orange-100 text-orange-800',
      icon: 'history',
      label: 'Revisi',
    },
    ACC: {
      cls: 'bg-emerald-50 text-emerald-800',
      icon: 'check_circle',
      label: 'ACC',
    },
  };
  const cfg = map[status];
  if (!cfg) return <span className="text-body-sm text-outline italic">Belum diisi</span>;

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-label-sm uppercase font-semibold ${cfg.cls}`}
    >
      {cfg.dot && <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />}
      {cfg.icon && <span className="material-symbols-outlined text-[14px]">{cfg.icon}</span>}
      <span>{cfg.label}</span>
    </span>
  );
}

export function RoleBadge({ role }) {
  const map = {
    ADMIN: { cls: 'bg-tertiary-container/15 text-tertiary', label: 'Admin' },
    DOSEN: { cls: 'bg-primary-fixed text-on-primary-fixed-variant', label: 'Dosen' },
    MAHASISWA: { cls: 'bg-surface-container text-on-surface-variant', label: 'Mahasiswa' },
    PRODI: { cls: 'bg-secondary-fixed text-on-secondary-fixed-variant', label: 'Koordinator Prodi' },
  };
  const cfg = map[role] || { cls: 'bg-surface-container text-on-surface', label: role };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-label-sm uppercase font-semibold whitespace-nowrap ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
}
