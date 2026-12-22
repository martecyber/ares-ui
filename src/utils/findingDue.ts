import { fmtDate } from './date';

const CLOSED = new Set(['resolved', 'accepted_risk', 'false_positive']);

/** Past its due date and still waiting for someone to close it. */
export function isOverdue(f: { dueDate: string | null; statusName: string }, today: Date = new Date()): boolean {
  return !!f.dueDate && !CLOSED.has(f.statusName) && f.dueDate < fmtDate(today);
}
