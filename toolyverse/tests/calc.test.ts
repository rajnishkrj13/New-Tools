import { describe, expect, it } from 'vitest';
import { checkGstin, gst, gstinCheckChar, r2 } from '../src/lib/calc/gst';
import { groupIndian, numberToWords } from '../src/lib/calc/words';
import { BIGHA_SIZES, DEFAULT_BIGHA, UNIT_GROUPS, convert, tidy, withBigha } from '../src/lib/calc/units';
import { changeCase, countText, dateDiff, nextBirthday } from '../src/lib/calc/text';

describe('GST', () => {
  it('adds and removes GST', () => {
    expect(gst(1000, 18, 'add')).toMatchObject({ base: 1000, tax: 180, total: 1180, cgst: 90, sgst: 90, igst: 180 });
    const back = gst(1180, 18, 'remove');
    expect(r2(back.base)).toBe(1000);
    expect(r2(back.tax)).toBe(180);
  });

  it('computes the GSTIN check character', () => {
    // Published sample GSTINs with known check characters.
    expect(gstinCheckChar('27AAPFU0939F1Z')).toBe('V');
    expect(gstinCheckChar('29AAGCB7383J1Z')).toBe('4');
  });

  it('explains what is wrong with a GSTIN', () => {
    const ok = checkGstin('27aapfu0939f1zv');
    expect(ok.valid).toBe(true);
    expect(ok.state).toBe('Maharashtra');
    expect(ok.pan).toBe('AAPFU0939F');
    expect(ok.panHolder).toBe('Firm / LLP');
    const typo = checkGstin('27AAPFU0939F1ZW');
    expect(typo.valid).toBe(false);
    expect(typo.problems[0]).toContain('"V"');
    expect(checkGstin('27AAPFU0939').problems[0]).toContain('11 characters');
    expect(checkGstin('00AAPFU0939F1ZV').valid).toBe(false);
  });
});

describe('number to words', () => {
  it('writes Indian style with lakh and crore', () => {
    expect(numberToWords('1234567', { style: 'indian', currency: 'none' })).toBe('Twelve Lakh Thirty-Four Thousand Five Hundred Sixty-Seven');
    expect(numberToWords('1,00,00,000', { style: 'indian', currency: 'none' })).toBe('One Crore');
    expect(numberToWords('123456789012', { style: 'indian', currency: 'none' })).toBe(
      'Twelve Thousand Three Hundred Forty-Five Crore Sixty-Seven Lakh Eighty-Nine Thousand Twelve',
    );
  });

  it('writes rupees and paise', () => {
    expect(numberToWords('1234567.50', { style: 'indian', currency: 'inr' })).toBe('Rupees Twelve Lakh Thirty-Four Thousand Five Hundred Sixty-Seven and Fifty Paise Only');
    expect(numberToWords('0.75', { style: 'indian', currency: 'inr' })).toBe('Seventy-Five Paise Only');
    expect(numberToWords('99.999', { style: 'indian', currency: 'inr' })).toBe('Rupees One Hundred Only');
  });

  it('writes international style and decimals', () => {
    expect(numberToWords('2500000', { style: 'international', currency: 'none' })).toBe('Two Million Five Hundred Thousand');
    expect(numberToWords('12.05', { style: 'international', currency: 'none' })).toBe('Twelve Point Zero Five');
    expect(() => numberToWords('12a', { style: 'indian', currency: 'none' })).toThrow();
  });

  it('groups digits the Indian way', () => {
    expect(groupIndian('1234567.50')).toBe('12,34,567.50');
    expect(groupIndian('999')).toBe('999');
  });
});

describe('units', () => {
  const unit = (g: string, u: string) => UNIT_GROUPS.find((x) => x.id === g)!.units.find((x) => x.id === u)!;
  it('converts lengths, temperatures and land', () => {
    expect(tidy(convert(1, unit('length', 'in'), unit('length', 'cm')))).toBe('2.54');
    expect(tidy(convert(100, unit('temperature', 'c'), unit('temperature', 'f')))).toBe('212');
    expect(tidy(convert(1, unit('area', 'acre'), unit('area', 'sqyd')))).toBe('4840');
    expect(tidy(convert(1, unit('area', 'bigha'), unit('area', 'sqyd')))).toBe('1600');
  });

  it('converts each state bigha as its source states it', () => {
    const area = UNIT_GROUPS.find((x) => x.id === 'area')!;
    const acreInBigha = (id: string) => {
      const b = BIGHA_SIZES.find((x) => x.id === id)!;
      const g = withBigha(area, b.sqft, '');
      const u = (k: string) => g.units.find((x) => x.id === k)!;
      return Number(tidy(convert(1, u('acre'), u('bigha'))));
    };
    expect(acreInBigha('west-bengal')).toBeCloseTo(3.025, 6); // 1,600 sq yd, the old default
    expect(acreInBigha('assam')).toBeCloseTo(3.025, 6);
    expect(acreInBigha('delhi')).toBeCloseTo(4.8, 6); // 4 bigha 16 biswa
    expect(acreInBigha('haryana')).toBeCloseTo(4.8, 6);
    expect(acreInBigha('punjab-1008')).toBeCloseTo(4.8, 6);
    expect(acreInBigha('punjab-3025')).toBeCloseTo(1.6, 6); // 1 bigha 12 biswa
    expect(acreInBigha('rajasthan-165')).toBeCloseTo(1.6, 6);
    expect(acreInBigha('rajasthan-152')).toBeCloseTo(1.873, 3); // 1 bigha 17½ biswa
    expect(acreInBigha('rajasthan-150')).toBeCloseTo(1.936, 6); // 1 bigha 18 18/25 biswa
    expect(acreInBigha('rajasthan-132')).toBeCloseTo(2.5, 6);
    expect(acreInBigha('rajasthan-110')).toBeCloseTo(3.6, 6); // 3 bigha 12 biswa
    expect(acreInBigha('uttarakhand')).toBeCloseTo(6.4, 6); // 6 bigha 8 biswa
    expect(acreInBigha('gujarat-16')).toBeCloseTo(2.5, 6); // 40 guntha ÷ 16
    expect(acreInBigha('bihar-patna')).toBeCloseTo(1.6003, 4);
  });

  it('starts with the 1,600 square yard bigha and takes a size of your own', () => {
    const area = UNIT_GROUPS.find((x) => x.id === 'area')!;
    const start = BIGHA_SIZES.find((b) => b.id === DEFAULT_BIGHA)!;
    expect(start.sqft).toBe(14400);
    expect(withBigha(area, start.sqft, '').units.find((u) => u.id === 'bigha')!.factor).toBeCloseTo(area.units.find((u) => u.id === 'bigha')!.factor!, 9);
    const own = withBigha(area, 6806.25, 'Your size');
    const u = (k: string) => own.units.find((x) => x.id === k)!;
    expect(tidy(convert(2, u('bigha'), u('sqft')))).toBe('13612.5');
    const none = withBigha(area, 0, '');
    expect(tidy(convert(1, none.units.find((x) => x.id === 'acre')!, none.units.find((x) => x.id === 'bigha')!))).toBe('');
    expect(new Set(BIGHA_SIZES.map((b) => b.id)).size).toBe(BIGHA_SIZES.length);
    expect(BIGHA_SIZES.every((b) => b.sqft > 0 && b.source && b.basis)).toBe(true);
  });
});

describe('text', () => {
  it('changes case', () => {
    expect(changeCase('the lord of the rings', 'title')).toBe('The Lord of the Rings');
    expect(changeCase('HELLO WORLD. how are you? i am fine', 'sentence')).toBe('Hello world. How are you? I am fine');
    expect(changeCase('Hello big World', 'camel')).toBe('helloBigWorld');
    expect(changeCase('Hello big World', 'kebab')).toBe('hello-big-world');
  });

  it('counts words in any script', () => {
    const c = countText('नमस्ते दुनिया. Hello world!\n\nSecond para.');
    expect(c.words).toBe(6);
    expect(c.paragraphs).toBe(2);
    expect(c.sentences).toBe(3);
  });

  it('counts a number written with commas as one word', () => {
    expect(countText('1,250').words).toBe(1);
    expect(countText('12,34,567').words).toBe(1);
    expect(countText('₹1,250.50 and 12,34,567 rupees').words).toBe(4);
    expect(countText('१,२५० रुपये').words).toBe(2);
    // A comma between letters, or one followed by a space, still separates words.
    expect(countText('one,two').words).toBe(2);
    expect(countText('Pages 1, 2, 3').words).toBe(4);
    expect(countText('1,250, 300').words).toBe(2);
    expect(countText('a1,b2').words).toBe(2);
  });

  it('measures age in calendar terms', () => {
    expect(dateDiff(new Date(2000, 0, 31), new Date(2000, 2, 1))).toMatchObject({ years: 0, months: 1, days: 1, totalDays: 30 });
    expect(dateDiff(new Date(1990, 5, 15), new Date(2026, 10, 16))).toMatchObject({ years: 36, months: 5, days: 1 });
  });

  it('keeps month ends inside the month', () => {
    expect(dateDiff(new Date(2001, 0, 31), new Date(2001, 1, 28))).toMatchObject({ years: 0, months: 0, days: 28 });
    expect(dateDiff(new Date(2001, 0, 31), new Date(2001, 2, 1))).toMatchObject({ years: 0, months: 1, days: 1 });
    expect(dateDiff(new Date(2000, 0, 31), new Date(2000, 1, 29))).toMatchObject({ years: 0, months: 0, days: 29 });
    expect(dateDiff(new Date(2001, 2, 31), new Date(2001, 4, 1))).toMatchObject({ years: 0, months: 1, days: 1 });
  });

  it('turns a 29 February birthday on 1 March in other years, as the next birthday does', () => {
    const born = new Date(2000, 1, 29);
    expect(dateDiff(born, new Date(2025, 1, 28))).toMatchObject({ years: 24, months: 11, days: 30, totalMonths: 299 });
    expect(dateDiff(born, new Date(2025, 2, 1))).toMatchObject({ years: 25, months: 0, days: 0, totalMonths: 300, totalDays: 9132 });
    expect(dateDiff(born, new Date(2025, 2, 2))).toMatchObject({ years: 25, months: 0, days: 1 });
    expect(dateDiff(born, new Date(2025, 2, 28))).toMatchObject({ years: 25, months: 0, days: 27 });
    expect(dateDiff(born, new Date(2025, 2, 29))).toMatchObject({ years: 25, months: 1, days: 0 });
    // In a leap year the birthday is 29 February itself.
    expect(dateDiff(born, new Date(2028, 1, 29))).toMatchObject({ years: 28, months: 0, days: 0 });
    expect(dateDiff(born, new Date(2028, 2, 1))).toMatchObject({ years: 28, months: 0, days: 1 });
    // On the day the next birthday is shown, the age is whole years.
    for (let year = 2001; year <= 2030; year++) {
      const next = nextBirthday(born, new Date(year, 0, 15));
      expect(dateDiff(born, next.date), String(year)).toMatchObject({ years: year - 2000, months: 0, days: 0 });
    }
  });
});
