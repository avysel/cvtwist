/**
 * Reorder top-level JSON Resume section blocks in template.hbs files.
 * Usage: node scripts/reorder-template-sections.mjs [template-id ...]
 */
import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(import.meta.dirname, '..');
const IDEAL = [
  'work',
  'education',
  'skills',
  'languages',
  'certificates',
  'projects',
  'volunteer',
  'awards',
  'publications',
  'references',
  'interests',
];

const OPEN_RE = /\{\{#(?:if|unless)\s+(\w+)\}\}/;
const BLOCK_OPEN_RE = /\{\{#(?:if|unless|each|with)\b/g;
const BLOCK_CLOSE_RE = /\{\{\/(?:if|unless|each|with)\}\}/g;

function extractSectionBlocks(lines) {
  const blocks = new Map();
  const ranges = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const match = line.match(/^(\s*)\{\{#if (\w+)\}\}\s*$/);
    if (!match || !IDEAL.includes(match[2])) continue;

    const section = match[2];
    const start = i;
    let depth = 0;
    let j = i;
    while (j < lines.length) {
      const l = lines[j];
      for (const _ of l.matchAll(BLOCK_OPEN_RE)) depth++;
      for (const _ of l.matchAll(BLOCK_CLOSE_RE)) depth--;
      j++;
      if (j > i && depth === 0) break;
    }
    const end = j;
    blocks.set(section, lines.slice(start, end).join('\n'));
    ranges.push({ section, start, end });
    i = end - 1;
  }

  if (ranges.length === 0) return null;

  ranges.sort((a, b) => a.start - b.start);
  const first = ranges[0].start;
  const last = ranges[ranges.length - 1].end;
  const prefix = lines.slice(0, first).join('\n');
  const suffix = lines.slice(last).join('\n');
  const ordered = IDEAL.filter((s) => blocks.has(s)).map((s) => blocks.get(s));

  return { prefix, suffix, ordered, found: [...blocks.keys()] };
}

function reorderFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split('\n');
  const result = extractSectionBlocks(lines);
  if (!result) {
    console.warn(`  skip (no sections): ${path.relative(ROOT, filePath)}`);
    return false;
  }

  const glue = result.prefix.endsWith('\n') || result.prefix === '' ? '' : '\n';
  const middle = result.ordered.join('\n\n');
  const newContent = `${result.prefix}${glue}${middle}\n${result.suffix}`;
  if (newContent === content) {
    console.log(`  ok (unchanged): ${path.relative(ROOT, filePath)}`);
    return false;
  }
  fs.writeFileSync(filePath, newContent);
  console.log(`  reordered (${result.found.join(' → ')}): ${path.relative(ROOT, filePath)}`);
  return true;
}

const ids = process.argv.slice(2);
const templatesDir = path.join(ROOT, 'templates');
const targets =
  ids.length > 0
    ? ids.map((id) => path.join(templatesDir, id, 'template.hbs'))
    : fs
        .readdirSync(templatesDir, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => path.join(templatesDir, d.name, 'template.hbs'))
        .filter((f) => fs.existsSync(f));

let count = 0;
for (const file of targets) {
  if (reorderFile(file)) count++;
}
console.log(`Done: ${count} file(s) updated.`);
