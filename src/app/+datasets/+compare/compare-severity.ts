export type ChangeSeverity = 'success' | 'danger' | 'warn' | 'info' | 'secondary';

const SEVERITIES: Record<string, ChangeSeverity> = {
  added: 'success',
  entered: 'success',
  gained: 'success',
  removed: 'danger',
  left: 'danger',
  lost: 'danger',
  conflict: 'danger',
  changed: 'warn',
  organisations: 'info',
  renamed: 'info',
  unchanged: 'secondary',
  none: 'secondary',
};

export function changeSeverity(change: string | null | undefined): ChangeSeverity {
  return SEVERITIES[change ?? ''] ?? 'secondary';
}

export function reasonKey(reason: string | null | undefined): string {
  return `dataSetCompare.reason.${(reason ?? 'unknown').replace(/ (\w)/g, (_, letter: string) => letter.toUpperCase())}`;
}
