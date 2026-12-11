import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { levelOf, makeIndex, searchHsn, type HsnData } from '../src/lib/gst/hsn';

const SAMPLE: HsnData = {
  goods: [
    ['04', 'DAIRY PRODUCE'],
    ['0401', 'MILK AND CREAM, NOT CONCENTRATED'],
    ['0402', 'MILK AND CREAM, CONCENTRATED'],
    ['040210', 'MILK AND CREAM, CONCENTRATED~In powder, granules or other solid forms'],
    ['0406', 'CHEESE AND CURD'],
    ['040610', 'CHEESE AND CURD~FRESH (UNRIPENED OR UNCURED) CHEESE, INCLUDING WHEY CHEESE, AND CURD'],
    ['40', 'RUBBER AND ARTICLES THEREOF'],
    ['4011', 'NEW PNEUMATIC TYRES, OF RUBBER'],
    ['84', 'NUCLEAR REACTORS, BOILERS, MACHINERY'],
    ['8415', 'AIR CONDITIONING MACHINES, COMPRISING A MOTOR DRIVEN FAN'],
    ['8418', 'REFRIGERATORS, FREEZERS; HEAT PUMPS OTHER THAN AIR CONDITIONING MACHINES OF HEADING 8415'],
    ['8471', 'AUTOMATIC DATA PROCESSING MACHINES AND UNITS THEREOF'],
    ['847130', 'PORTABLE AUTOMATIC DATA PROCESSING MACHINES, WEIGHING NOT MORE THAN 10 KG'],
    ['84713010', 'PERSONAL COMPUTER'],
    ['84713090', 'OTHER'],
    ['8507', 'ELECTRIC ACCUMULATORS'],
    ['85044030', 'BATTERY CHARGERS'],
  ],
  services: [
    ['99', 'All Services'],
    ['9982', 'Legal and accounting services'],
    ['998222', 'Accounting and bookkeeping services'],
  ],
};
const index = makeIndex(SAMPLE);
const codes = (q: string, kind?: 'all' | 'goods' | 'services') => searchHsn(index, q, { kind }).results.map((r) => r.entry.code);

describe('HSN and SAC search', () => {
  it('finds a code and everything under it, in code order, with the levels above it', () => {
    expect(codes('8471')).toEqual(['8471', '847130', '84713010', '84713090']);
    const [laptop] = searchHsn(index, '847130').results;
    expect(laptop.parents.map((p) => p.code)).toEqual(['84', '8471']);
    expect(codes('8471 30')).toEqual(['847130', '84713010', '84713090']);
  });

  it('puts back the leading zero spreadsheets drop, and offers it when the code without it exists too', () => {
    const milk = searchHsn(index, '402');
    expect(milk.searched).toBe('0402');
    expect(milk.results.map((r) => r.entry.code)).toEqual(['0402', '040210']);
    expect(searchHsn(index, '4').searched).toBe('04');
    const both = searchHsn(index, '401');
    expect(both.results.map((r) => r.entry.code)).toEqual(['4011']);
    expect(both.alsoTry).toBe('0401');
  });

  it('shows the nearest code above one the list does not have', () => {
    const r = searchHsn(index, '8471301099');
    expect(r.searched).toBe('84713010');
    expect(r.results.map((x) => x.entry.code)).toEqual(['84713010']);
  });

  it('finds goods by everyday names and by plural or singular', () => {
    expect(codes('laptop')[0]).toBe('847130');
    expect(codes('ac')[0]).toBe('8415');
    expect(codes('paneer')).toContain('040610');
    expect(codes('tyre')[0]).toBe('4011');
    expect(codes('batteries')).toEqual(expect.arrayContaining(['8507', '85044030']));
  });

  it('searches services alone, and falls back to some of the words when none has all', () => {
    expect(codes('accounting', 'services')).toEqual(['9982', '998222']);
    expect(codes('accounting', 'goods')).toEqual([]);
    const some = searchHsn(index, 'cheese xyzzy');
    expect(some.partial).toBe(true);
    expect(some.results.map((r) => r.entry.code)).toEqual(['0406', '040610']);
    expect(searchHsn(index, 'xyzzy').total).toBe(0);
    expect(searchHsn(index, 'the of and').total).toBe(0);
  });

  it('names the levels', () => {
    expect(levelOf({ code: '8471', kind: 'goods' })).toBe('Heading (4 digits)');
    expect(levelOf({ code: '84713010', kind: 'goods' })).toBe('Tariff item (8 digits)');
    expect(levelOf({ code: '998222', kind: 'services' })).toBe('Service code (SAC)');
  });
});

const BUILT = 'public/data/hsn-sac.json';
describe.skipIf(!existsSync(BUILT))('the official list as built', () => {
  const data = JSON.parse(readFileSync(BUILT, 'utf8')) as HsnData;
  const real = makeIndex(data);
  it('has clean, unique codes and no false headings', () => {
    expect(data.goods.length).toBeGreaterThan(20000);
    expect(data.services.length).toBeGreaterThan(600);
    for (const list of [data.goods, data.services]) {
      expect(list.every(([c]) => /^\d{2}(\d{2}){0,3}$/.test(c))).toBe(true);
      expect(new Set(list.map(([c]) => c)).size).toBe(list.length);
    }
    const under = new Set(data.goods.filter(([c]) => c.length > 4).map(([c]) => c.slice(0, 4)));
    expect(data.goods.filter(([c]) => c.length === 4 && !under.has(c))).toEqual([]);
  });
  it('answers common searches', () => {
    expect(searchHsn(real, 'laptop').results[0].entry.code).toBe('847130');
    expect(searchHsn(real, '402').searched).toBe('0402');
    expect(searchHsn(real, 'legal services').results[0].entry.code).toBe('9982');
  });
});

describe('codes under a result', () => {
  it('says which results have codes under them', () => {
    const [laptop] = searchHsn(index, 'laptop').results;
    expect(laptop.entry.code).toBe('847130');
    expect(laptop.under).toBe(true);
    expect(searchHsn(index, '84713010').results[0].under).toBe(false);
  });
});
