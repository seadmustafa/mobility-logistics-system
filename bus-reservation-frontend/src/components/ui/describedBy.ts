import type { ReactNode } from 'react';

/** aria-describedby target for a form control: the error message wins over the hint. */
export function describedBy(id: string, error?: string, hint?: ReactNode): string | undefined {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
}
