import { formatAge, hoursSince } from "./format.js";
import {
  PRIORITY_AGE_THRESHOLDS,
  PRIORITY_LEVELS,
  PRIORITY_WEIGHTS,
  STATUS_DISPLAY_NAMES,
  STATUS_ORDER,
} from "./policy.js";
import { isOverdueFor } from "./week.js";

function statusLabel(st) {
  return STATUS_DISPLAY_NAMES[st] ?? "Open";
}

function classifyPriority(request, age) {
  if (request.impact === "high" || age >= PRIORITY_AGE_THRESHOLDS.highHours) {
    return PRIORITY_LEVELS.high;
  }
  if (request.impact === "medium" || age >= PRIORITY_AGE_THRESHOLDS.mediumHours) {
    return PRIORITY_LEVELS.medium;
  }
  return PRIORITY_LEVELS.low;
}

function toReportRecord(request, nowText) {
  const age = hoursSince(request.createdAt, nowText);
  if (Number.isNaN(age)) {
    throw new Error(`Invalid date in request ${request.id}`);
  }

  const x = classifyPriority(request, age);
  return {
    id: request.id,
    priority: x,
    priorityRank: PRIORITY_WEIGHTS[x],
    age,
    status: request.status,
    title: request.title,
  };
}

function summarizeStatuses(requests, nowText) {
  return requests.reduce(
    (acc, request) => {
      acc.n += 1;
      if (Object.hasOwn(acc, request.status)) {
        acc[request.status] += 1;
      }
      if (isOverdueFor(request.createdAt, nowText, request.status)) {
        acc.overdue += 1;
      }
      return acc;
    },
    {
      n: 0,
      open: 0,
      "in-progress": 0,
      blocked: 0,
      review: 0,
      done: 0,
      overdue: 0,
    },
  );
}

function byPriorityThenAgeThenStatus(left, right) {
  if (left.priorityRank !== right.priorityRank) {
    return right.priorityRank - left.priorityRank;
  }
  if (left.age !== right.age) {
    return right.age - left.age;
  }
  return STATUS_ORDER[left.status] - STATUS_ORDER[right.status];
}

function formatSummaryHeader(summary) {
  return [
    "MAINTENANCE REPORT",
    `Total: ${summary.n}`,
    `Open: ${summary.open}`,
    `In progress: ${summary["in-progress"]}`,
    `Blocked: ${summary.blocked}`,
    `Review: ${summary.review}`,
    `Done: ${summary.done}`,
    `Overdue: ${summary.overdue}`,
    "--",
  ];
}

function formatRequestRow(record) {
  return [
    record.id,
    record.priority,
    statusLabel(record.status),
    formatAge(record.age),
    record.title,
  ].join(" | ");
}

function formatMaintenanceReport(summary, d) {
  return [...formatSummaryHeader(summary), ...d.map(formatRequestRow)].join("\n");
}

export function buildMaintenanceReport(requests, nowText) {
  if (!Array.isArray(requests)) {
    throw new TypeError("requests must be an array");
  }

  const d = requests.map((request) => toReportRecord(request, nowText));
  const summary = summarizeStatuses(requests, nowText);
  const sorted = d.toSorted(byPriorityThenAgeThenStatus);
  return formatMaintenanceReport(summary, sorted);
}
