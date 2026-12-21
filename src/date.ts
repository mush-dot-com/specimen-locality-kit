export type DatePrecision = "year" | "month" | "day";

export type DateInterval = Readonly<{
  startDay: number;
  endExclusiveDay: number;
  precision: DatePrecision;
}>;

export type HistoricalPeriodStatus =
  | "historical_period_match"
  | "historical_period_partial_overlap"
  | "historical_period_outside"
  | "historical_date_unspecified";

const YEAR_PATTERN = /^(\d{4})$/;
const MONTH_PATTERN = /^(\d{4})-(\d{2})$/;
const DAY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function daysInMonth(year: number, month: number): number {
  switch (month) {
    case 2:
      return isLeapYear(year) ? 29 : 28;
    case 4:
    case 6:
    case 9:
    case 11:
      return 30;
    default:
      return 31;
  }
}

/**
 * Howard Hinnant's civil-from-days inverse: pure integer days since 1970-01-01.
 * No JS Date or local timezone dependency.
 */
function daysFromCivil(year: number, month: number, day: number): number {
  const y = month <= 2 ? year - 1 : year;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400; // [0, 399]
  const mp = month > 2 ? month - 3 : month + 9; // [0, 11]
  const doy = Math.floor((153 * mp + 2) / 5) + day - 1; // [0, 365]
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy; // [0, 146096]
  return era * 146097 + doe - 719468;
}

export function parseDateInterval(raw: string): DateInterval | null {
  const yearMatch = YEAR_PATTERN.exec(raw);
  if (yearMatch) {
    const year = Number(yearMatch[1]);
    if (year < 1) return null;
    return {
      startDay: daysFromCivil(year, 1, 1),
      endExclusiveDay: daysFromCivil(year + 1, 1, 1),
      precision: "year",
    };
  }

  const monthMatch = MONTH_PATTERN.exec(raw);
  if (monthMatch) {
    const year = Number(monthMatch[1]);
    const month = Number(monthMatch[2]);
    if (year < 1 || month < 1 || month > 12) return null;
    const nextYear = month === 12 ? year + 1 : year;
    const nextMonth = month === 12 ? 1 : month + 1;
    return {
      startDay: daysFromCivil(year, month, 1),
      endExclusiveDay: daysFromCivil(nextYear, nextMonth, 1),
      precision: "month",
    };
  }

  const dayMatch = DAY_PATTERN.exec(raw);
  if (dayMatch) {
    const year = Number(dayMatch[1]);
    const month = Number(dayMatch[2]);
    const day = Number(dayMatch[3]);
    if (year < 1 || month < 1 || month > 12) return null;
    if (day < 1 || day > daysInMonth(year, month)) return null;
    const startDay = daysFromCivil(year, month, day);
    return {
      startDay,
      endExclusiveDay: startDay + 1,
      precision: "day",
    };
  }

  return null;
}

export function parseBoundaryStartDay(raw: string): number | null {
  const parsed = parseDateInterval(raw);
  return parsed ? parsed.startDay : null;
}

/**
 * Evaluates a query interval [qStart, qEnd) against a historical name validity
 * half-open interval [vStart, vEnd).
 */
export function evaluateHistoricalInterval(
  queryInterval: DateInterval | null,
  validFromDay: number | null,
  validToExclusiveDay: number | null,
): HistoricalPeriodStatus {
  if (queryInterval === null) {
    return "historical_date_unspecified";
  }

  const qStart = queryInterval.startDay;
  const qEnd = queryInterval.endExclusiveDay;
  const effectiveStart = validFromDay ?? Number.NEGATIVE_INFINITY;
  const effectiveEnd = validToExclusiveDay ?? Number.POSITIVE_INFINITY;

  // Completely inside the valid half-open range
  if (qStart >= effectiveStart && qEnd <= effectiveEnd) {
    return "historical_period_match";
  }

  // No overlap at all (half-open intervals)
  if (qEnd <= effectiveStart || qStart >= effectiveEnd) {
    return "historical_period_outside";
  }

  // Overlaps part of the valid interval and extends outside
  return "historical_period_partial_overlap";
}
