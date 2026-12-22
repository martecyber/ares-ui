import { describe, expect, it } from 'vitest';
import { isOverdue } from './findingDue';

describe('isOverdue', () => {
  const today = new Date(2026, 4, 10, 12);

  it('is true only after the due day, while the finding is not closed', () => {
    expect(isOverdue({ dueDate: '2026-05-09', statusName: 'open' }, today)).toBe(true);
    expect(isOverdue({ dueDate: '2026-05-10', statusName: 'open' }, today)).toBe(false);
    expect(isOverdue({ dueDate: null, statusName: 'open' }, today)).toBe(false);
  });

  it('is never true for a closed finding', () => {
    for (const statusName of ['resolved', 'accepted_risk', 'false_positive'])
      expect(isOverdue({ dueDate: '2020-01-01', statusName }, today)).toBe(false);
  });
});
