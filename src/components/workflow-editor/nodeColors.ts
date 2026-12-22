import type { WorkflowNodeType } from '@/api/workflows';

/** Shared between the palette (left-border accent) and the node header background, so the two
 *  never drift apart. Three distinct hues per the palette's three groups — deliberately none of
 *  them reuse the run-status colors (green=completed, red=failed, gray=skipped, blue=waiting)
 *  so a node's own color is never confused with its execution outcome in the Runs view. */
export const NODE_TYPE_COLORS: Record<WorkflowNodeType, string> = {
  TRIGGER_MANUAL: '#4f46e5',
  TRIGGER_CRON: '#4f46e5',
  TRIGGER_WEBHOOK: '#4f46e5',
  TRIGGER_EVENT: '#4f46e5',
  TRIGGER_CALL_TOPIC: '#4f46e5',
  CONDITION: '#eab308',
  ASSIGN_VARIABLE: '#eab308',
  LOOP: '#eab308',
  ACTION_AGENT_TASK: '#0f766e',
  ACTION_NOTIFICATION: '#0f766e',
  ACTION_CALL_WORKFLOW: '#0f766e',
  ACTION_WEBHOOK_CALL: '#0f766e',
  ACTION_INTEGRATION_CALL: '#0f766e',
  ACTION_MANAGE_TAGS: '#0f766e',
  ACTION_REPORT_FINDING: '#0f766e',
  ACTION_UPDATE_DETECTION_STATUS: '#0f766e',
  END: '#64748b',
};
