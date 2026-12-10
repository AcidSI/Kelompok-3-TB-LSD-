export default function Toast({ toast, onClose }) {
  if (!toast) return null;

  const styles =
    toast.type === 'error'
      ? 'bg-error-container text-on-error-container border border-error/25'
      : toast.type === 'warning'
        ? 'bg-amber-50 text-amber-900 border border-amber-200'
        : 'bg-inverse-surface text-inverse-on-surface';

  const iconName =
    toast.type === 'error' ? 'error' : toast.type === 'warning' ? 'warning' : 'check_circle';

  const iconColor =
    toast.type === 'error'
      ? 'text-error'
      : toast.type === 'warning'
        ? 'text-amber-700'
        : 'text-emerald-400';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl shadow-xl flex items-center gap-3 max-w-md ${styles}`}
    >
      <span className={`material-symbols-outlined text-[20px] shrink-0 ${iconColor}`}>
        {iconName}
      </span>
      <div className="flex flex-col min-w-0">
        {toast.title && <span className="text-label-md font-semibold">{toast.title}</span>}
        <span className="text-body-sm">{toast.message}</span>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Tutup notifikasi"
        className="ml-2 p-1 rounded-lg opacity-75 hover:opacity-100 transition-opacity shrink-0"
      >
        <span className="material-symbols-outlined text-[16px]">close</span>
      </button>
    </div>
  );
}
