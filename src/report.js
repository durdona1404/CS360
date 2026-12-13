import { formatAge, hoursSince } from "./format.js";
import { isOverdueFor } from "./week.js";

const statusRank = {
  open: 1,
  "in-progress": 2,
  blocked: 3,
  review: 4,
  done: 5,
};

function statusLabel(st) {
  if (st === "in-progress") {
    return "In progress";
  }
  if (st === "blocked") {
    return "Blocked";
  }
  if (st === "review") {
    return "Review";
  }
  if (st === "done") {
    return "Done";
  }
  return "Open";
}

function classifyPriority(request, age) {
  if (request.impact === "high" || age >= 72) {
    return "HIGH";
  }
  if (request.impact === "medium" || age >= 24) {
    return "MEDIUM";
  }
  return "LOW";
}

function toReportRecord(request, nowText) {
  const age = hoursSince(request.createdAt, nowText);
  if (Number.isNaN(age)) {
    throw new Error(`Invalid date in request ${request.id}`);
  }

  const x = classifyPriority(request, age);
  const weights = { HIGH: 3, MEDIUM: 2, LOW: 1 };
  return {
    id: request.id,
    priority: x,
    priorityRank: weights[x],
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
  return statusRank[left.status] - statusRank[right.status];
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
