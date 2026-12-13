import { formatAge, hoursSince } from "./format.js";
import {
  PRIORITY_AGE_THRESHOLDS,
  PRIORITY_LEVELS,
  PRIORITY_WEIGHTS,
  STATUS_DISPLAY_NAMES,
  STATUS_ORDER,
} from "./policy.js";
import { isOverdueFor } from "./week.js";

function resolveStatusText(status) {
  return STATUS_DISPLAY_NAMES[status] ?? "Open";
}

function meetsHighPriorityRule(impact, elapsedHours) {
  return impact === "high" || elapsedHours >= PRIORITY_AGE_THRESHOLDS.highHours;
}

function meetsMediumPriorityRule(impact, elapsedHours) {
  return (
    impact === "medium" || elapsedHours >= PRIORITY_AGE_THRESHOLDS.mediumHours
  );
}

function classifyPriority(request, elapsedHours) {
  if (meetsHighPriorityRule(request.impact, elapsedHours)) {
    return PRIORITY_LEVELS.high;
  }
  if (meetsMediumPriorityRule(request.impact, elapsedHours)) {
    return PRIORITY_LEVELS.medium;
  }
  return PRIORITY_LEVELS.low;
}

function toReportRecord(request, nowText) {
  const elapsedHours = hoursSince(request.createdAt, nowText);
  if (Number.isNaN(elapsedHours)) {
    throw new Error(`Invalid date in request ${request.id}`);
  }

  const priority = classifyPriority(request, elapsedHours);
  return {
    id: request.id,
    priority,
    priorityRank: PRIORITY_WEIGHTS[priority],
    elapsedHours,
    status: request.status,
    title: request.title,
  };
}

function summarizeStatuses(requests, nowText) {
  return requests.reduce(
    (counts, request) => {
      counts.total += 1;
      if (Object.hasOwn(counts, request.status)) {
        counts[request.status] += 1;
      }
      if (isOverdueFor(request.createdAt, nowText, request.status)) {
        counts.overdue += 1;
      }
      return counts;
    },
    {
      total: 0,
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
  if (left.elapsedHours !== right.elapsedHours) {
    return right.elapsedHours - left.elapsedHours;
  }
  return STATUS_ORDER[left.status] - STATUS_ORDER[right.status];
}

function formatSummaryHeader(summary) {
  return [
    "MAINTENANCE REPORT",
    `Total: ${summary.total}`,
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
    resolveStatusText(record.status),
    formatAge(record.elapsedHours),
    record.title,
  ].join(" | ");
}

function formatMaintenanceReport(summary, sortedRecords) {
  return [
    ...formatSummaryHeader(summary),
    ...sortedRecords.map(formatRequestRow),
  ].join("\n");
}

export function buildMaintenanceReport(requests, nowText) {
  if (!Array.isArray(requests)) {
    throw new TypeError("requests must be an array");
  }

  const records = requests.map((request) => toReportRecord(request, nowText));
  const summary = summarizeStatuses(requests, nowText);
  const sortedRecords = records.toSorted(byPriorityThenAgeThenStatus);
  return formatMaintenanceReport(summary, sortedRecords);
}
