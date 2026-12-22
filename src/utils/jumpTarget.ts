/**
 * Where a finding or project code leads, given the organization slugs that exist.
 * ACME-ASSESS-26-02 is a project; ACME-ASSESS-26-02-1 is its finding number 1.
 */
export function jumpTarget(input: string, projectCodes: string[]): string | null {
  const wanted = input.trim().toUpperCase();
  if (!wanted) return null;
  // longest first, so a project code that extends another one wins
  const code = [...projectCodes].sort((a, b) => b.length - a.length)
    .find((c) => wanted === c.toUpperCase() || wanted.startsWith(`${c.toUpperCase()}-`));
  if (!code) return null;
  const [org, ...rest] = code.split('-');
  const path = `/organizations/${org!.toLowerCase()}/projects/${rest.join('-').toLowerCase()}`;
  const number = wanted.slice(code.length + 1);
  if (!number) return path;
  return /^\d+$/.test(number) ? `${path}/findings/${number}` : null;
}
