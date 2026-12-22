/** Example queries per AQL entity: the first is the input's placeholder, all of them are listed in the help. */
export const AQL_EXAMPLES: Record<string, string[]> = {
  detection: ['priority == P0 AND status == new', 'priority IN [P0, P1] AND status != fixed', 'createdAt > now-7d'],
  finding: ['priority == P0 AND status == open', 'isOpen == true AND slaDeadline < now', 'priority IN [P0, P1] AND isDraft == false'],
  findingTemplate: ['priority IN [P0, P1] AND title ~= "injection"', 'updatedAt > now-30d'],
  asset: ['type == domain AND identifier ~= "example"', 'type IN [host, hardware]', 'createdAt > now-7d'],
  cve: ['severity == "CRITICAL" AND kevListed == true', 'cvssScore >= 9 AND publishedAt > now-30d'],
  cwe: ['name ~= "injection" AND likelihoodOfExploit == "High"', 'abstraction == "Base"'],
  capec: ['typicalSeverity == "High" AND name ~= "injection"', 'likelihoodOfAttack == "High"'],
  attackTechnique: ['name ~= "phishing" AND subtechnique == false', 'deprecated == false AND revoked == false'],
  exploit: ['cve.id ~= "CVE-2026" AND sourceDateAdded > now-30d', 'title ~= "remote code execution"'],
  owasp: ['year == 2021 AND rank <= 3', 'name ~= "injection"'],
};

export function aqlPlaceholderFor(entity: string): string {
  return AQL_EXAMPLES[entity]?.[0] ?? 'field == value';
}
