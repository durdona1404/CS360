import { hoursSince } from "./format.js";
import { OVERDUE_THRESHOLD_HOURS } from "./policy.js";

export function isOverdueFor(createdAt, nowText, status) {
  if (status === "done") {
    return false;
  }

  const elapsedHours = hoursSince(createdAt, nowText);
  return !Number.isNaN(elapsedHours) && elapsedHours >= OVERDUE_THRESHOLD_HOURS;
}
