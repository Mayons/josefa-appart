import type { ContentStatus } from '../domain/types';

/** Visible marker on content that isn't confirmed yet (only ever rendered in previews). */
export function PlaceholderTag({ status, label = 'Por confirmar' }: { status?: ContentStatus; label?: string }) {
  if (status !== 'placeholder') return null;
  return <span className="placeholder-tag">{label}</span>;
}
