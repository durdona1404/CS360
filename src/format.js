const MILLISECONDS_IN_HOUR = 3_600_000;

export function hoursSince(createdAt, nowText) {
  const then = new Date(createdAt);
  const now = new Date(nowText);

  if (Number.isNaN(then.getTime()) || Number.isNaN(now.getTime())) {
    return Number.NaN;
  }

  return Math.max(
    0,
    Math.floor((now.getTime() - then.getTime()) / MILLISECONDS_IN_HOUR),
  );
}

export function formatAge(hours) {
  return `${hours}h`;
}
