export const BUSINESS_TIME_ZONE = 'Asia/Kolkata';

const BUSINESS_DATE_TIME_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: BUSINESS_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

function getBusinessDateTimeParts(value) {
  return Object.fromEntries(
    BUSINESS_DATE_TIME_FORMATTER
      .formatToParts(value)
      .filter((part) => part.type !== 'literal')
      .map(({ type, value: partValue }) => [type, partValue]),
  );
}

function formatDateParts(year, month, day) {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function shiftCalendarDate(value, days) {
  const [year, month, day] = value.split('-').map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day + days));
  return formatDateParts(
    shifted.getUTCFullYear(),
    shifted.getUTCMonth() + 1,
    shifted.getUTCDate(),
  );
}

export function getDateInputValue(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const parts = getBusinessDateTimeParts(date);
  return formatDateParts(parts.year, parts.month, parts.day);
}

export function getInclusiveEndDateInputValue(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  const parts = getBusinessDateTimeParts(date);
  const dateValue = formatDateParts(parts.year, parts.month, parts.day);

  // Older date-only values were stored at UTC midnight; keep their selected date.
  if (parts.hour !== '00' || parts.minute !== '00' || parts.second !== '00') {
    return dateValue;
  }

  return shiftCalendarDate(dateValue, -1);
}

export function getDateOneYearAhead(value) {
  const [year, month, day] = value.split('-').map(Number);
  const nextYear = year + 1;
  const lastDayOfMonth = new Date(Date.UTC(nextYear, month, 0)).getUTCDate();
  return formatDateParts(nextYear, month, Math.min(day, lastDayOfMonth));
}

export function toBusinessMidnightIso(value) {
  return new Date(`${value}T00:00:00+05:30`).toISOString();
}

export function toInclusiveEndBoundaryIso(value) {
  return toBusinessMidnightIso(shiftCalendarDate(value, 1));
}
