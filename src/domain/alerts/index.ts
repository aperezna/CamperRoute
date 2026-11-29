export type AlertTrigger = "date" | "km" | "hybrid";
export type AlertSeverity = "paused" | "overdue" | "urgent" | "upcoming" | "ok";
export type AlertDimension = "date" | "km";

export interface AlertThresholds {
  warnDays?: number;
  urgentDays?: number;
  warnKm?: number;
  urgentKm?: number;
}

export interface AlertEvaluationInput {
  isActive: boolean;
  trigger: AlertTrigger;
  asOf: Date | string;
  dueDate?: Date | string;
  currentKm?: number;
  dueKm?: number;
  thresholds?: AlertThresholds;
}

export interface AlertEvaluation {
  severity: AlertSeverity;
  daysRemaining?: number;
  kmRemaining?: number;
  triggeringDimension?: AlertDimension;
}

export interface RecurrenceInput {
  isRecurring: boolean;
  isActive: boolean;
  completedAt: Date | string;
  everyMonths?: number;
  completedKm?: number;
  everyKm?: number;
}

export interface RecurrenceResult {
  isActive: boolean;
  nextTargetDate?: string;
  nextTargetKm?: number;
}

const DAY_MS = 86_400_000;
const SEVERITY_RANK: Record<AlertSeverity, number> = {
  ok: 0,
  upcoming: 1,
  urgent: 2,
  overdue: 3,
  paused: 4,
};

function utcDay(value: Date | string): number {
  const date = new Date(value);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

function dateSeverity(remaining: number, urgentDays: number, warnDays: number): AlertSeverity {
  if (remaining < 0) return "overdue";
  if (remaining <= urgentDays) return "urgent";
  if (remaining <= warnDays) return "upcoming";
  return "ok";
}

function kmSeverity(remaining: number, urgentKm: number, warnKm: number): AlertSeverity {
  if (remaining < 0) return "overdue";
  if (remaining <= urgentKm) return "urgent";
  if (remaining <= warnKm) return "upcoming";
  return "ok";
}

function mostSevere(candidates: Array<{ severity: AlertSeverity; dimension: AlertDimension }>) {
  return candidates.reduce((best, candidate) =>
    SEVERITY_RANK[candidate.severity] > SEVERITY_RANK[best.severity] ? candidate : best,
  );
}

export function evaluateAlert(input: AlertEvaluationInput): AlertEvaluation {
  const thresholds = {
    warnDays: 30,
    urgentDays: 7,
    warnKm: 1_500,
    urgentKm: 500,
    ...input.thresholds,
  };
  const daysRemaining = input.dueDate === undefined
    ? undefined
    : Math.round((utcDay(input.dueDate) - utcDay(input.asOf)) / DAY_MS);
  const kmRemaining = input.currentKm === undefined || input.dueKm === undefined
    ? undefined
    : input.dueKm - input.currentKm;

  if (!input.isActive) return { severity: "paused", daysRemaining, kmRemaining, triggeringDimension: undefined };

  const candidates: Array<{ severity: AlertSeverity; dimension: AlertDimension }> = [];
  if ((input.trigger === "date" || input.trigger === "hybrid") && daysRemaining !== undefined) {
    candidates.push({ severity: dateSeverity(daysRemaining, thresholds.urgentDays, thresholds.warnDays), dimension: "date" });
  }
  if ((input.trigger === "km" || input.trigger === "hybrid") && kmRemaining !== undefined) {
    candidates.push({ severity: kmSeverity(kmRemaining, thresholds.urgentKm, thresholds.warnKm), dimension: "km" });
  }

  if (candidates.length === 0) return { severity: "ok", daysRemaining, kmRemaining, triggeringDimension: undefined };
  const winner = mostSevere(candidates);
  return { severity: winner.severity, daysRemaining, kmRemaining, triggeringDimension: winner.dimension };
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

function addMonths(value: Date | string, months: number): string {
  const source = new Date(value);
  const targetMonth = source.getUTCMonth() + months;
  const year = source.getUTCFullYear() + Math.floor(targetMonth / 12);
  const month = ((targetMonth % 12) + 12) % 12;
  const day = Math.min(source.getUTCDate(), daysInMonth(year, month));
  return new Date(Date.UTC(year, month, day, source.getUTCHours(), source.getUTCMinutes(), source.getUTCSeconds(), source.getUTCMilliseconds())).toISOString();
}

export function computeNextRecurrence(input: RecurrenceInput): RecurrenceResult {
  if (!input.isRecurring) {
    return { isActive: false, nextTargetDate: undefined, nextTargetKm: undefined };
  }

  return {
    isActive: input.isActive,
    nextTargetDate: input.everyMonths === undefined ? undefined : addMonths(input.completedAt, input.everyMonths),
    nextTargetKm: input.completedKm === undefined || input.everyKm === undefined
      ? undefined
      : input.completedKm + input.everyKm,
  };
}
