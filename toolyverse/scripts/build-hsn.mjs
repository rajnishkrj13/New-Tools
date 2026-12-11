// Turns the official HSN and SAC list (data/hsn/HSN_SAC.xlsx, as published on the GST portal at
// tutorial.gst.gov.in/downloads/HSN_SAC.xlsx) into public/data/hsn-sac.json for the HSN & SAC Code
// Finder. Run by copy-assets.mjs before dev and build; it does nothing when the JSON is up to date.
// To update the list, replace the .xlsx with the portal's current file and its date in source.json.
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as XLSX from 'xlsx';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const source = join(root, 'data/hsn/HSN_SAC.xlsx');
const target = join(root, 'public/data/hsn-sac.json');

/** Text as one line: the sheet has line breaks inside cells, and "~" between the levels of a description. */
const clean = (s) =>
  String(s)
    .replace(/\s+/g, ' ')
    .replace(/\s*~\s*/g, '~')
    .replace(/^~+|~+$/g, '')
    .trim();

/**
 * Codes are text in the sheet, but a few lost their leading zero (30559 for 030559) or have a
 * space inside (2307 00). A code always has an even number of digits, and its parent exists.
 * The ones that lost their zero repeat a code listed properly: of the two, the longer
 * description is kept.
 */
function fixCodes(rows) {
  const codes = new Set(rows.map(([c]) => c));
  const kept = new Map();
  for (const [c, d] of rows) {
    let code = c.replace(/\s/g, '');
    if (code.length % 2 && codes.has(('0' + code).slice(0, 4))) code = '0' + code;
    if (!kept.has(code) || d.length > kept.get(code).length) kept.set(code, d);
  }
  return [...kept];
}

/**
 * Every real heading in the list has codes under it. A 4-digit line with none is not a code:
 * a grouping line that lost its leading zero (2031 for 0203.1, "Fresh or chilled"), a test line
 * (1111 "AKASH test") or a mistyped repeat (8352 for 8532). Searching would show them as headings.
 */
function dropFalseHeadings(list) {
  const under = new Set(list.filter(([c]) => c.length > 4).map(([c]) => c.slice(0, 4)));
  const kept = list.filter(([c]) => c.length !== 4 || under.has(c));
  if (kept.length < list.length) console.log(`build-hsn: left out ${list.length - kept.length} 4-digit lines with no codes under them`);
  return kept;
}

function sheet(wb, name) {
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, raw: false, defval: '' }).slice(1);
  let list = fixCodes(rows.map((r) => [String(r[0]).trim(), clean(r[1])]).filter(([c]) => c));
  if (name === 'HSN_MSTR') list = dropFalseHeadings(list);
  const bad = list.filter(([c]) => !/^\d{2}(\d{2}){0,3}$/.test(c));
  if (bad.length) throw new Error(`build-hsn: codes that are not 2, 4, 6 or 8 digits in ${name}: ${bad.map(([c]) => c).join(', ')}`);
  return list.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
}

export function buildHsn({ force = false } = {}) {
  if (!existsSync(source)) {
    console.log('build-hsn: data/hsn/HSN_SAC.xlsx not found; the HSN & SAC Code Finder will have no list.');
    return;
  }
  const inputs = [source, join(root, 'data/hsn/source.json'), fileURLToPath(import.meta.url)].filter((f) => existsSync(f));
  if (!force && existsSync(target) && inputs.every((f) => statSync(target).mtimeMs > statSync(f).mtimeMs)) return;
  const wb = XLSX.read(readFileSync(source));
  const goods = sheet(wb, 'HSN_MSTR');
  const services = sheet(wb, 'SAC_MSTR');
  // The date the portal last changed the file (data/hsn/source.json; update it with the file).
  const about = join(root, 'data/hsn/source.json');
  const asOf = existsSync(about) ? JSON.parse(readFileSync(about, 'utf8')).lastModified : undefined;
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, JSON.stringify({ asOf, goods, services }));
  console.log(`build-hsn: ${goods.length} HSN and ${services.length} SAC codes written to public/data/hsn-sac.json`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) buildHsn({ force: process.argv.includes('--force') });
