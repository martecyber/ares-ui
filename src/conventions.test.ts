/**
 * Enforces the UI sections of ares-core/docs/API_CONVENTIONS.md. It is a ratchet: violations that
 * already existed are listed in conventions.baseline.txt, a new one fails, and so does a baseline
 * entry that no longer happens. Regenerate with `UPDATE_BASELINE=1 npx vitest run conventions`.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const SRC = fileURLToPath(new URL('.', import.meta.url));
const BASELINE = join(SRC, 'conventions.baseline.txt');

/** Pages with no API resource behind them: exempt from the view naming pattern. */
const EXEMPT_VIEWS = new Set(['LoginView', 'SetupView', 'NotFoundView', 'CliAuthorizeView', 'DashboardPresentationPlayView',
  'KbResourcesView', 'KbOtherView', 'KbExternalDatabasesView', 'KbTestingView', 'KbTemplatesView']);

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]);
}

/** Login, hubs, the player and the like: nothing in the API stands behind them. */
const PAGES_WITHOUT_RESOURCE = new Set([
  'legacy-organization', 'login', 'setup', 'dashboard', 'dashboard-presentation-play', 'cli-authorize', 'not-found',
  'admin-access', 'admin-integrations', 'admin-agents',
  'kb-external-databases', 'kb-templates', 'kb-resources', 'kb-testing', 'kb-other',
]);

function violations(): string[] {
  const out = new Set<string>();

  const router = readFileSync(join(SRC, 'router/index.ts'), 'utf8');
  // redirects from old URLs keep the old shape on purpose
  const current = router.replace(/\{\s*path:\s*'\/(organization\/:legacy|admin\/organizations|admin\/:page)[^'\n]*'/g, '{');
  const paths = [...current.matchAll(/\bpath:\s*'([^']*)'/g)].map((m) => m[1]);
  expect(paths.length, 'router scan looks broken').toBeGreaterThan(50);
  for (const path of paths) {
    if (/:id\b/.test(path)) out.add(`bare-id  ${path}`);
    if (/:(orgId|engId)\b/.test(path)) out.add(`legacy-or-numeric-param  ${path}`);
    if (/(^|\/)organization(\/|$)/.test(path)) out.add(`singular-collection  ${path}`);
    if (/^\/?admin\/(?!settings$)/.test(path)) out.add(`admin-prefix  ${path}`);
  }

  // route names follow the hierarchy and say what kind of page it is (section 10)
  for (const [, name] of current.matchAll(/\bname:\s*'([^']*)'/g)) {
    if (PAGES_WITHOUT_RESOURCE.has(name)) continue;
    if (/^org-/.test(name) || !/-(list|detail|new|settings)$/.test(name)) out.add(`route-name  ${name}`);
  }

  for (const file of walk(SRC)) {
    const name = relative(SRC, file).split('\\').join('/');
    if (!/\.(ts|vue)$/.test(name) || /\.(test|d)\.ts$/.test(name)) continue;
    const source = readFileSync(file, 'utf8');
    const base = name.split('/').pop()!.replace(/\.(ts|vue)$/, '');

    if (/\bengagements?\b|\bengId\b/i.test(source.replace(/rules?[-\s*]+of[-\s*]+engagement/gi, ''))) out.add(`vocabulary-engagement  ${name}`);
    if (name.startsWith('api/') && /[A-Z]/.test(base)) out.add(`api-module-name  ${name}`);
    if (name.startsWith('views/') && !EXEMPT_VIEWS.has(base) && !/(List|Detail|Form|Settings|Dashboard|Editor|Timeline)View$/.test(base)) {
      out.add(`view-name  ${name}`);
    }
    if (!name.startsWith('api/') && /\b(apiClient|axios)\.(get|post|put|patch|delete)\b|\bfetch\(\s*['"`]\/api/.test(source)) {
      out.add(`http-outside-api  ${name}`);
    }
    // page header actions are icon buttons: the name goes in v-tooltip and aria-label
    for (const block of source.split(/class="ares-page-header\b/).slice(1)) {
      let depth = 1;
      let end = 0;
      for (const tag of block.matchAll(/<div\b(?:[^>"]|"[^"]*")*?(\/?)>|<\/div>/g)) {
        depth += tag[0] === '</div>' ? -1 : tag[1] ? 0 : 1;
        end = tag.index!;
        if (depth === 0) break;
      }
      if (/<Button\b(?:[^>"]|"[^"]*")*?\s:?label=/.test(block.slice(0, end))) out.add(`labelled-header-button  ${name}`);
    }
    const code = source.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '');
    if (/\bwindow\.(confirm|alert)\(/.test(code)) out.add(`native-dialog  ${name}`);
  }
  return [...out].sort();
}

describe('UI conventions', () => {
  it('adds no violations and keeps the baseline current', () => {
    const found = violations();
    if (process.env.UPDATE_BASELINE) writeFileSync(BASELINE, found.join('\n') + '\n');
    const baseline = existsSync(BASELINE) ? readFileSync(BASELINE, 'utf8').split('\n').filter(Boolean) : [];

    expect(found.filter((v) => !baseline.includes(v)), 'new violations').toEqual([]);
    expect(baseline.filter((v) => !found.includes(v)), 'fixed, remove from baseline').toEqual([]);
  });
});
