import { toZonedTime } from 'date-fns-tz';
import { startOfDay } from 'date-fns';

export function getUtcToday(): Date {
  const now = new Date(); // system time (could be local)
  const utcNow = toZonedTime(now, 'UTC');
  return startOfDay(utcNow); // 00:00:00 UTC today
}
