import { useLayoutEffect, useRef } from 'react';

export default function Toast({ toast, onClose }) {
  const toastRef = useRef(null);

  useLayoutEffect(() => {
    const toastElement = toastRef.current;
    if (!toast || !toastElement) return undefined;

    toastElement.showPopover();
    return () => {
      if (toastElement.matches(':popover-open')) toastElement.hidePopover();
    };
  }, [toast]);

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
        : 'text-emerald-600';

  return (
    <div
      ref={toastRef}
      popover="manual"
      className="temudosen-toast"
    >
      <div
        role={toast.type === 'error' ? 'alert' : 'status'}
        aria-live={toast.type === 'error' ? 'assertive' : 'polite'}
        aria-atomic="true"
        className={`temudosen-toast__card border-l-4 px-5 py-4 rounded-xl shadow-2xl flex items-start gap-4 ${styles}`}
      >
        <span className={`material-symbols-outlined text-[24px] shrink-0 ${iconColor}`}>
          {iconName}
        </span>
        <div className="flex flex-col gap-1 min-w-0 flex-1">
          {toast.title && <span className="text-label-sm font-semibold opacity-75">{toast.title}</span>}
          <span className="text-body-md font-medium">{toast.message}</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup notifikasi"
          className="p-1 -mr-1 -mt-1 rounded-lg opacity-70 hover:opacity-100 hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current transition-opacity shrink-0"
        >
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>
      </div>
    </div>
  );
}
