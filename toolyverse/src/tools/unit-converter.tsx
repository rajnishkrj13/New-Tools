'use client';

import { useState } from 'react';
import { BIGHA_SIZES, DEFAULT_BIGHA, UNIT_GROUPS, convert, tidy, withBigha, type BighaSize } from '@/lib/calc/units';
import { Bench, Field, Segmented } from './kit';
import { useSaved } from './useSaved';

const sqft = (n: number) => n.toLocaleString('en-IN', { maximumFractionDigits: 2 });
const where = (b: BighaSize) => `${b.state}${b.area ? `, ${b.area}` : ''}`;

export default function UnitConverter() {
  const [groupId, setGroupId] = useState('length');
  // The value the user typed, and in which unit; every other box is computed from it.
  const [source, setSource] = useState<{ unit: string; text: string }>({ unit: 'm', text: '1' });
  // Which bigha: a state's size, or the visitor's own in square feet. Remembered in this browser.
  const bigha = useSaved<{ id: string; custom: string }>('bigha-size', { id: DEFAULT_BIGHA, custom: '' }, { signedIn: false });
  const custom = bigha.value.id === 'custom';
  const chosen = custom ? null : (BIGHA_SIZES.find((b) => b.id === bigha.value.id) ?? BIGHA_SIZES.find((b) => b.id === DEFAULT_BIGHA)!);
  const bighaSqft = chosen ? chosen.sqft : Number(bigha.value.custom.replace(/,/g, ''));
  const ownSize = bighaSqft > 0 && Number.isFinite(bighaSqft);
  const bighaNote = chosen ? `${where(chosen)}: ${sqft(chosen.sqft)} sq ft` : ownSize ? `Your size: ${sqft(bighaSqft)} sq ft` : 'Type the size of one bigha above';

  const plain = UNIT_GROUPS.find((g) => g.id === groupId)!;
  const group = groupId === 'area' ? withBigha(plain, bighaSqft, bighaNote) : plain;
  const from = group.units.find((u) => u.id === source.unit) ?? group.units[0];
  const value = Number(source.text);

  return (
    <Bench>
      <Segmented
        label="What are you measuring"
        value={groupId}
        onChange={(id) => {
          setGroupId(id);
          const g = UNIT_GROUPS.find((x) => x.id === id)!;
          setSource({ unit: g.units[Math.min(2, g.units.length - 1)].id, text: '1' });
        }}
        options={UNIT_GROUPS.map((g) => ({ value: g.id, label: g.label }))}
      />
      {groupId === 'area' && (
        <div className="mt-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem] sm:items-start">
          <Field
            label="Size of a bigha"
            hint={
              chosen
                ? `${chosen.basis.replace(/\.$/, '')}. Source: ${chosen.source}. Sizes can differ by district; the tehsil or patwari has the exact figure for your village.`
                : 'Ask the tehsil or patwari for the size used in your village, and type it in square feet.'
            }
          >
            <select className="field" value={chosen ? chosen.id : 'custom'} onChange={(e) => bigha.save({ ...bigha.value, id: e.target.value })}>
              {BIGHA_SIZES.map((b) => (
                <option key={b.id} value={b.id}>
                  {where(b)} – {sqft(b.sqft)} sq ft
                </option>
              ))}
              <option value="custom">Other: type your own size</option>
            </select>
          </Field>
          {custom && (
            <Field label="One bigha in square feet">
              <input
                className="field text-right tabular-nums"
                inputMode="decimal"
                placeholder="e.g. 27225"
                value={bigha.value.custom}
                onChange={(e) => bigha.save({ id: 'custom', custom: e.target.value })}
              />
            </Field>
          )}
        </div>
      )}
      <div className="mt-6 grid gap-x-8 gap-y-3 sm:grid-cols-2">
        {group.units.map((u) => {
          const mine = u.id === from.id;
          const text = mine ? source.text : source.text.trim() && Number.isFinite(value) ? tidy(convert(value, from, u)) : '';
          return (
            <label key={u.id} className="grid grid-cols-[minmax(0,1fr)_11rem] items-center max-[18rem]:grid-cols-[minmax(0,1fr)] gap-3 border-b border-rule pb-3">
              <span>
                <span className="block text-[0.95rem] font-medium">{u.label}</span>
                {u.note && <span className="block text-[0.78rem] text-ink-3">{u.note}</span>}
              </span>
              <input
                className={`field text-right tabular-nums ${mine ? '!border-ink' : ''}`}
                inputMode="decimal"
                value={text}
                onChange={(e) => setSource({ unit: u.id, text: e.target.value })}
              />
            </label>
          );
        })}
      </div>
    </Bench>
  );
}
