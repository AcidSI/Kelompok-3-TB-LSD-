function toDate(value) {
  if (!value) return null;
  const normalized = typeof value === 'string'
    ? /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? `${value}T00:00:00`
      : value.replace(' ', 'T')
    : value;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function parseDateTime(value) {
  return toDate(value);
}

export function formatSlotDate(value) {
  const date = toDate(value);
  return date
    ? new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' }).format(date)
    : '-';
}

export function formatSlotTime(value) {
  const date = toDate(value);
  return date
    ? new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false }).format(date)
    : '-';
}

export function formatDateShort(value) {
  const date = toDate(value);
  return date
    ? new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).format(date)
    : '-';
}

export function formatDateInput(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDayParts(value) {
  const date = toDate(value);
  if (!date) return { dayShort: '-', monthShort: '-', dayNum: '-' };
  return {
    dayShort: new Intl.DateTimeFormat('id-ID', { weekday: 'short' }).format(date),
    monthShort: new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(date),
    dayNum: String(date.getDate()),
  };
}

export function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}
