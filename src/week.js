import { hoursSince } from "./format.js";

const OVERDUE_THRESHOLD_HOURS = 24;

export function isOverdueFor(createdAt, nowText, status) {
  if (status === "done") {
    return false;
  }

  const elapsedHours = hoursSince(createdAt, nowText);
  return !Number.isNaN(elapsedHours) && elapsedHours >= OVERDUE_THRESHOLD_HOURS;
}
