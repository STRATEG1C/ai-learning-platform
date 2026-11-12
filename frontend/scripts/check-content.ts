import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { checkContent, type Issue } from '../src/data/contentCheck';
import { SUPPORTED_LOCALES } from '../src/i18n/locales';

const contentRoot = join(import.meta.dirname, '..', '..', 'content');

function readAll(dir: string, into: Map<string, string>): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) readAll(full, into);
    else into.set(relative(contentRoot, full).split(sep).join('/'), readFileSync(full, 'utf8'));
  }
}

const useColor = !process.env['NO_COLOR'] && process.stdout.isTTY;
const paint = (code: number, text: string) => (useColor ? `\u001b[${code}m${text}\u001b[0m` : text);
const red = (text: string) => paint(31, text);
const yellow = (text: string) => paint(33, text);
const bold = (text: string) => paint(1, text);

const files = new Map<string, string>();
readAll(contentRoot, files);
const result = checkContent(files, SUPPORTED_LOCALES);

const location = (issue: Issue) => `content/${issue.path}${issue.line ? `:${issue.line}` : ''}`;
for (const issue of result.errors)
  console.log(red(`error    ${location(issue)}  ${issue.message}`));
for (const issue of result.warnings)
  console.log(yellow(`warning  ${location(issue)}  ${issue.message}`));
if (result.errors.length + result.warnings.length > 0) console.log('');

console.log(bold('Translation coverage (section + lesson files)'));
for (const [locale, { files: present, total }] of Object.entries(result.coverage)) {
  const percent = total === 0 ? 0 : Math.floor((present * 100) / total);
  console.log(
    `  ${locale.padEnd(6)} ${String(present).padStart(3)}/${String(total).padEnd(3)} ${String(percent).padStart(3)}%`,
  );
}
console.log('');
console.log(bold(`Drafts (${result.drafts.length})`));
console.log(result.drafts.length > 0 ? `  ${result.drafts.join(', ')}` : '  none');
console.log('');
const summary = `${result.errors.length} error(s), ${result.warnings.length} warning(s), ${files.size} files checked`;
console.log(result.errors.length > 0 ? red(summary) : bold(summary));
process.exit(result.errors.length > 0 ? 1 : 0);
