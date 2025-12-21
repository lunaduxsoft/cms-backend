/**
 * Date Formatting Utility
 *
 * A comprehensive utility for parsing and formatting dates across different formats.
 * Handles various input formats including ISO strings, US format dates, and timestamps.
 *
 * @author System
 * @version 1.0.0
 */

/**
 * Supported date input types
 */
export type DateInput = Date | string | number | null | undefined;

/**
 * Available date format types
 */
export enum DateFormat {
  FRIENDLY = 'friendly', // "July 23, 2025"
  ISO = 'iso', // "2025-07-23"
  US = 'us', // "07/23/2025"
  LONG = 'long', // "Monday, July 23, 2025"
  SHORT = 'short', // "Jul 23, 2025"
  DATETIME = 'datetime', // "July 23, 2025 at 6:30 PM"
  TIME = 'time', // "6:30 PM"
}

/**
 * Date formatting options
 */
export interface DateFormatOptions {
  format?: DateFormat;
  timezone?: string;
  locale?: string;
  includeTime?: boolean;
  use24Hour?: boolean;
}

/**
 * Default formatting options
 */
const DEFAULT_OPTIONS: Required<DateFormatOptions> = {
  format: DateFormat.FRIENDLY,
  timezone: 'UTC',
  locale: 'en-US',
  includeTime: false,
  use24Hour: false,
};

/**
 * Month names for friendly formatting
 */
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/**
 * Short month names
 */
const SHORT_MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/**
 * Day names
 */
const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

/**
 * Validates and parses various date input formats into a Date object
 *
 * @param input - The date input to parse
 * @returns Parsed Date object or null if invalid
 */
export function parseDate(input: DateInput): Date | null {
  if (!input) return null;

  // If already a Date object, validate it
  if (input instanceof Date) {
    return isNaN(input.getTime()) ? null : input;
  }

  // If it's a number (timestamp), convert it
  if (typeof input === 'number') {
    const date = new Date(input);
    return isNaN(date.getTime()) ? null : date;
  }

  // If it's a string, try various parsing strategies
  if (typeof input === 'string') {
    const trimmedInput = input.trim();
    if (!trimmedInput) return null;

    // Try parsing as-is first (handles ISO format and most standard formats)
    let date = new Date(trimmedInput);
    if (!isNaN(date.getTime())) {
      return date;
    }

    // Try parsing US format dates (MM/DD/YYYY or MM/DD/YYYY HH:mm:ss)
    const usDateMatch = trimmedInput.match(
      /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}):(\d{2}))?$/,
    );
    if (usDateMatch) {
      const [, month, day, year, hour = '0', minute = '0', second = '0'] =
        usDateMatch;
      date = new Date(
        parseInt(year),
        parseInt(month) - 1, // Month is 0-indexed
        parseInt(day),
        parseInt(hour),
        parseInt(minute),
        parseInt(second),
      );
      if (!isNaN(date.getTime())) {
        return date;
      }
    }

    // Try parsing other common formats
    const commonFormats = [
      // DD/MM/YYYY
      /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/,
      // YYYY-MM-DD
      /^(\d{4})-(\d{1,2})-(\d{1,2})$/,
      // DD-MM-YYYY
      /^(\d{1,2})-(\d{1,2})-(\d{4})$/,
    ];

    for (const format of commonFormats) {
      const match = trimmedInput.match(format);
      if (match) {
        const [, first, second, third] = match;
        // Try different interpretations
        const attempts = [
          new Date(parseInt(third), parseInt(second) - 1, parseInt(first)), // DD/MM/YYYY
          new Date(parseInt(first), parseInt(second) - 1, parseInt(third)), // YYYY/MM/DD
        ];

        for (const attempt of attempts) {
          if (!isNaN(attempt.getTime())) {
            return attempt;
          }
        }
      }
    }
  }

  return null;
}

/**
 * Formats time in 12-hour or 24-hour format
 *
 * @param date - The date object
 * @param use24Hour - Whether to use 24-hour format
 * @returns Formatted time string
 */
function formatTime(date: Date, use24Hour: boolean): string {
  if (use24Hour) {
    return date.toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  return date.toLocaleTimeString('en-US', {
    hour12: true,
    hour: 'numeric',
    minute: '2-digit',
  });
}

/**
 * Main date formatting function
 *
 * @param input - The date input to format
 * @param options - Formatting options
 * @returns Formatted date string or empty string if invalid
 */
export function formatDate(
  input: DateInput,
  options: DateFormatOptions = {},
): string {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const date = parseDate(input);

  if (!date) return '';

  try {
    const day = date.getDate();
    const month = date.getMonth();
    const year = date.getFullYear();
    const dayOfWeek = date.getDay();

    switch (opts.format) {
      case DateFormat.FRIENDLY: {
        const friendlyDate = `${MONTH_NAMES[month]} ${day}, ${year}`;
        if (opts.includeTime) {
          const time = formatTime(date, opts.use24Hour);
          return `${friendlyDate} at ${time}`;
        }
        return friendlyDate;
      }

      case DateFormat.ISO: {
        return date.toISOString().split('T')[0]; // YYYY-MM-DD
      }

      case DateFormat.US: {
        const usMonth = (month + 1).toString().padStart(2, '0');
        const usDay = day.toString().padStart(2, '0');
        return `${usMonth}/${usDay}/${year}`;
      }

      case DateFormat.LONG: {
        const longDate = `${DAY_NAMES[dayOfWeek]}, ${MONTH_NAMES[month]} ${day}, ${year}`;
        if (opts.includeTime) {
          const time = formatTime(date, opts.use24Hour);
          return `${longDate} at ${time}`;
        }
        return longDate;
      }

      case DateFormat.SHORT: {
        const shortDate = `${SHORT_MONTH_NAMES[month]} ${day}, ${year}`;
        if (opts.includeTime) {
          const time = formatTime(date, opts.use24Hour);
          return `${shortDate} at ${time}`;
        }
        return shortDate;
      }

      case DateFormat.DATETIME: {
        const datetimeBase = `${MONTH_NAMES[month]} ${day}, ${year}`;
        const time = formatTime(date, opts.use24Hour);
        return `${datetimeBase} at ${time}`;
      }

      case DateFormat.TIME: {
        return formatTime(date, opts.use24Hour);
      }

      default: {
        return date.toDateString();
      }
    }
  } catch (error) {
    console.error('Error formatting date:', error);
    return '';
  }
}

/**
 * Convenient helper functions for common formatting needs
 */

/**
 * Formats date in short format (Jul 23, 2025)
 */
export function formatDateShort(input: DateInput): string {
  return formatDate(input, { format: DateFormat.SHORT });
}

/**
 * Formats date in friendly format (July 23, 2025)
 */
export function formatDateFriendly(input: DateInput): string {
  return formatDate(input, { format: DateFormat.FRIENDLY });
}

/**
 * Formats date with time in friendly format (July 23, 2025 at 6:30 PM)
 */
export function formatDateTimeFriendly(
  input: DateInput,
  use24Hour = false,
): string {
  return formatDate(input, {
    format: DateFormat.FRIENDLY,
    includeTime: true,
    use24Hour,
  });
}

/**
 * Formats date in ISO format (2025-07-23)
 */
export function formatDateISO(input: DateInput): string {
  return formatDate(input, { format: DateFormat.ISO });
}

/**
 * Formats date in US format (07/23/2025)
 */
export function formatDateUS(input: DateInput): string {
  return formatDate(input, { format: DateFormat.US });
}

/**
 * Formats only time (6:30 PM)
 */
export function formatTime12Hour(input: DateInput): string {
  return formatDate(input, { format: DateFormat.TIME, use24Hour: false });
}

/**
 * Formats only time in 24-hour format (18:30)
 */
export function formatTime24Hour(input: DateInput): string {
  return formatDate(input, { format: DateFormat.TIME, use24Hour: true });
}

/**
 * Checks if a date input is valid
 */
export function isValidDate(input: DateInput): boolean {
  return parseDate(input) !== null;
}

/**
 * Gets relative time description (for future enhancements)
 */
export function getRelativeTime(
  input: DateInput,
  relativeTo: DateInput = new Date(),
): string {
  const date = parseDate(input);
  const reference = parseDate(relativeTo);

  if (!date || !reference) return '';

  const diffInMs = date.getTime() - reference.getTime();
  const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

  if (diffInDays === 0) return 'Today';
  if (diffInDays === 1) return 'Tomorrow';
  if (diffInDays === -1) return 'Yesterday';
  if (diffInDays > 1 && diffInDays < 7) return `In ${diffInDays} days`;
  if (diffInDays < -1 && diffInDays > -7)
    return `${Math.abs(diffInDays)} days ago`;

  return formatDateFriendly(date);
}
