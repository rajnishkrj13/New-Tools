import { describe, expect, it } from 'vitest';
import { formatNumber, mergeTabs, nextStop, numberFormat, pageField, pageRules, spacingCss, strutCss, wordToPrintPage, type TabStop } from '../src/lib/word-print';

describe('Word to PDF page numbers', () => {
  it('reads page number fields with their number format, and nothing else', () => {
    expect(pageField(' PAGE   \\* MERGEFORMAT ')).toEqual({ kind: 'P', fmt: '' });
    expect(pageField('page \\* roman')).toEqual({ kind: 'P', fmt: 'i' });
    expect(pageField(' NUMPAGES \\* Arabic \\* MERGEFORMAT')).toEqual({ kind: 'N', fmt: '1' });
    expect(pageField('SECTIONPAGES')).toEqual({ kind: 'C', fmt: '' });
    expect(pageField(' PAGEREF _Toc123 \\h ')).toBeNull();
    expect(pageField(' DATE \\@ "d MMMM yyyy" ')).toBeNull();
  });

  it('writes numbers the way Word does', () => {
    expect(numberFormat('upperRoman')).toBe('I');
    expect(numberFormat('ROMAN')).toBe('I');
    expect(numberFormat('lowerLetter')).toBe('a');
    expect(numberFormat('decimal')).toBe('1');
    expect(numberFormat('hindiNumbers')).toBe('');
    expect(formatNumber(4, 'i')).toBe('iv');
    expect(formatNumber(1994, 'I')).toBe('MCMXCIV');
    expect(formatNumber(3, 'a')).toBe('c');
    expect(formatNumber(28, 'A')).toBe('BB');
    expect(formatNumber(7, '-')).toBe('- 7 -');
    expect(formatNumber(12, '')).toBe('12');
    expect(formatNumber(0, 'i')).toBe('0');
  });
});

describe('Word to PDF line spacing', () => {
  const factor = (f: string) => (f.includes('Calibri') ? 1.221 : 1.15);

  it('turns multiple spacing into a multiple of the font line height, and "at least" into a minimum', () => {
    const css = spacingCss('.docx span {\n  font-family: Calibri;\n  font-size: 11.00pt;\n}\n.docx p {\n  margin-bottom: 8.00pt;\n  line-height: 1.08;\n}\np.docx_x { line-height: calc(100% + 12pt); }\np.docx_y { line-height: 14pt; min-height: 14pt }', factor);
    expect(css).toContain('font-family: Calibri; --lk: 1.221;');
    expect(css).toContain('--lm: 1.08; line-height: calc(1.08 * var(--lk, 1.2));');
    expect(css).toContain('p.docx_x { --lm: initial; line-height: max(12pt, calc(var(--lk, 1.2) * 1em)); }');
    expect(css).toContain('p.docx_y { --lm: initial; line-height: 14pt; min-height: 14pt }');
  });

  it("gives paragraphs the font of their style's text", () => {
    const css = '.docx span { white-space: pre-wrap; }\n.docx span {\n  font-family: var(--docx-minorHAnsi-font); --lk: 1.221;\n  min-height: 11.00pt;\n  font-size: 11.00pt;\n}\np.docx_heading1 span {\n  font-weight: bold;\n  font-size: 16.00pt;\n}\nspan.docx_strong { font-size: 20pt; }';
    expect(strutCss(css).split('\n')).toEqual(['.docx p { font-family: var(--docx-minorHAnsi-font); --lk: 1.221; font-size: 11.00pt; }', 'p.docx_heading1 { font-size: 16.00pt; }']);
  });
});

describe('Word to PDF page', () => {
  it('gives each page size its own named page, a little short of the paper in print', () => {
    const css = pageRules([
      { w: '595.3pt', h: '841.9pt' },
      { w: '841.9pt', h: '595.3pt' },
    ]);
    expect(css).toContain('@page wp0 { size: 595.3pt 841.9pt; margin: 0; }');
    expect(css).toContain('@page wp1 { size: 841.9pt 595.3pt; margin: 0; }');
    expect(css).toContain('section.docx.wp1 { page: wp1; min-height: calc(595.3pt - 2pt) !important; }');
    expect(pageRules([])).toBe('');
  });

  it('refuses old .doc files and files that are not Word documents, before reading them', async () => {
    await expect(wordToPrintPage(new Uint8Array([0xd0, 0xcf, 0x11, 0xe0]))).rejects.toThrow(/old \.doc file/);
    await expect(wordToPrintPage(new TextEncoder().encode('%PDF-1.7'))).rejects.toThrow(/not a Word \.docx/);
  });
});

describe('Word to PDF tabs', () => {
  it('runs a tab to the next stop, the hanging indent or the next default stop', () => {
    const stops: TabStop[] = [
      [72, 'left', 'none'],
      [216, 'right', 'dot'],
    ];
    expect(nextStop(stops, 10, 36)).toEqual([72, 'left', 'none']);
    expect(nextStop(stops, 72, 36)).toEqual([216, 'right', 'dot']);
    // Past the last stop: the default stops, every 36pt from the margin.
    expect(nextStop(stops, 220, 36)).toEqual([252, 'left', 'none']);
    expect(nextStop([], 40, 36)).toEqual([72, 'left', 'none']);
    expect(nextStop([], 71.9, 36)).toEqual([108, 'left', 'none']);
    // No default stops before a paragraph's own stop.
    expect(nextStop([[100, 'decimal', 'none']], 100, 36)).toEqual([108, 'left', 'none']);
    // The left indent of a paragraph with a hanging indent is a stop on its first line.
    expect(nextStop([], 10, 36, 18)).toEqual([18, 'left', 'none']);
    expect(nextStop([[100, 'left', 'none']], 10, 36, 18)).toEqual([18, 'left', 'none']);
    expect(nextStop([[12, 'left', 'none']], 0, 36, 18)).toEqual([12, 'left', 'none']);
  });

  it('takes tab stops through the styles, each replacing or clearing the one below', () => {
    const header = [
      { pos: 4680, val: 'center' },
      { pos: 9360, val: 'right' },
    ];
    expect(
      mergeTabs(header, [
        { pos: 9360, val: 'clear' },
        { pos: 1440, val: 'left' },
      ]),
    ).toEqual([
      { pos: 1440, val: 'left' },
      { pos: 4680, val: 'center' },
    ]);
    expect(mergeTabs(header, [{ pos: 4680, val: 'decimal' }])).toEqual([
      { pos: 4680, val: 'decimal' },
      { pos: 9360, val: 'right' },
    ]);
    expect(mergeTabs(undefined, [{ pos: 720, val: 'clear' }])).toEqual([]);
  });
});
