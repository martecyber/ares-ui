/**
 * Agents report whatever a tool printed for its version flag, which can be a banner or coloured log lines.
 * Returns the version number in it, or undefined when there is none worth showing.
 */
export function cleanToolVersion(raw: string | null | undefined): string | undefined {
  if (!raw) return undefined;
  // eslint-disable-next-line no-control-regex
  const text = raw.replace(/\u001b\[[0-9;]*[A-Za-z]/g, '');
  const match = text.match(/(?<![\w.])v?(\d+(?:\.\d+)+(?:[-+][0-9A-Za-z.]+)?|\d+\.\d+[A-Za-z]*)/);
  return match?.[1].replace(/[.+-]+$/, '');
}
