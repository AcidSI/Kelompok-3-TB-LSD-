export const DEFAULT_PAGE_SIZE = 10;

export default function Pagination({
  totalItems,
  currentPage,
  pageSize = DEFAULT_PAGE_SIZE,
  onPageChange,
  itemLabel = 'data',
  className = '',
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startItem = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endItem = Math.min(totalItems, safePage * pageSize);

  const pageNumbers = [];
  for (let p = 1; p <= totalPages; p += 1) {
    if (
      p === 1 ||
      p === totalPages ||
      (p >= safePage - 1 && p <= safePage + 1)
    ) {
      pageNumbers.push(p);
    } else if (pageNumbers[pageNumbers.length - 1] !== '...') {
      pageNumbers.push('...');
    }
  }

  return (
    <div
      className={`px-4 py-3 bg-surface-container-low/60 border-t border-outline-variant/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-body-sm text-on-surface-variant ${className}`}
    >
      <span>
        {totalItems === 0 ? (
          `Menampilkan 0 ${itemLabel}`
        ) : (
          <>
            Menampilkan <strong className="text-on-surface">{startItem}–{endItem}</strong> dari{' '}
            <strong className="text-on-surface">{totalItems}</strong> {itemLabel}
          </>
        )}
      </span>

      {totalPages > 1 && (
        <div className="flex items-center gap-1 self-end sm:self-auto">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant/40 text-label-sm font-medium text-on-surface hover:bg-surface-container disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">chevron_left</span>
            <span>Sebelumnya</span>
          </button>

          <div className="flex items-center gap-1 mx-0.5">
            {pageNumbers.map((page, idx) =>
              page === '...' ? (
                <span key={`ellipsis-${idx}`} className="px-1.5 text-outline select-none">
                  &hellip;
                </span>
              ) : (
                <button
                  key={page}
                  type="button"
                  onClick={() => onPageChange(page)}
                  aria-current={page === safePage ? 'page' : undefined}
                  className={`min-w-[32px] h-8 px-2 rounded-lg text-label-sm font-code-mono font-semibold transition-colors ${
                    page === safePage
                      ? 'bg-primary-container text-on-primary shadow-xs'
                      : 'bg-surface-container-lowest border border-outline-variant/40 text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                  }`}
                >
                  {page}
                </button>
              ),
            )}
          </div>

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant/40 text-label-sm font-medium text-on-surface hover:bg-surface-container disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
          >
            <span>Berikutnya</span>
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
          </button>
        </div>
      )}
    </div>
  );
}
