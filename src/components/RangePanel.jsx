import React from 'react';
import {
  ADDRESS_TYPES,
  RECORDS_PER_PAGE_OPTIONS,
} from '../utils/constants';
import { IconShuffle, IconSequential } from './icons';

const TYPE_LABELS = [
  [ADDRESS_TYPES.P2PKH, 'P2PKH (1…)'],
  [ADDRESS_TYPES.P2PKH_UNCOMPRESSED, 'P2PKH uncomp.'],
  [ADDRESS_TYPES.NATIVE_SEGWIT, 'Bech32 (bc1q…)'],
  [ADDRESS_TYPES.NESTED_SEGWIT, 'P2SH (3…)'],
];

/**
 * Диапазон (биты, проценты) и параметры обхода (порядок, типы, размер страницы).
 */
export default function RangePanel({ config, setConfig, disabled }) {
  const puzzleLocked = config.puzzle != null;

  const toggleType = (t) => {
    const has = config.addressTypes.includes(t);
    const next = has
      ? config.addressTypes.filter((x) => x !== t)
      : [...config.addressTypes, t];
    if (next.length > 0) setConfig({ addressTypes: next });
  };

  const numField = (key, label, min, max, extraDisabled = false) => (
    <div>
      <label className="field-label" htmlFor={key}>{label}</label>
      <input
        id={key}
        name={key}
        data-testid={key}
        type="number"
        className="ctl mono"
        min={min}
        max={max}
        disabled={disabled || extraDisabled}
        value={config[key]}
        onChange={(e) => {
          const v = parseInt(e.target.value, 10);
          if (Number.isFinite(v)) setConfig({ [key]: Math.max(min, Math.min(max, v)) });
        }}
      />
    </div>
  );

  return (
    <section className="panel panel-pad" aria-labelledby="range-h">
      <h2 id="range-h" className="panel-title">Диапазон и обход</h2>

      <div className="grid-4 mt-14">
        <div>
          <label className="field-label" htmlFor="fromBit">
            Биты{puzzleLocked ? ' (от пазла)' : ''}
          </label>
          <input
            id="fromBit"
            name="fromBit"
            data-testid="bits"
            type="number"
            className="ctl mono"
            min={1}
            max={256}
            disabled={disabled || puzzleLocked}
            value={config.fromBit}
            onChange={(e) => {
              const v = parseInt(e.target.value, 10);
              if (Number.isFinite(v)) {
                const b = Math.max(1, Math.min(256, v));
                setConfig({ fromBit: b, toBit: b });
              }
            }}
          />
        </div>
        {numField('fromPercent', 'От %', 0, 100)}
        {numField('toPercent', 'До %', 0, 100)}
        <div>
          <label className="field-label" htmlFor="recordsPerPage">На странице</label>
          <select
            id="recordsPerPage"
            name="recordsPerPage"
            data-testid="limit"
            className="ctl"
            disabled={disabled}
            value={String(config.recordsPerPage)}
            onChange={(e) => setConfig({ recordsPerPage: parseInt(e.target.value, 10) })}
          >
            {RECORDS_PER_PAGE_OPTIONS.map((o) => (
              <option key={o} value={String(o)}>{o}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid-2 mt-16 align-end">
        <div>
          <span className="field-label">Порядок обхода</span>
          <div className="seg" role="group" aria-label="Порядок обхода" data-testid="order">
            <button
              type="button"
              aria-pressed={config.order === 'random'}
              disabled={disabled}
              onClick={() => setConfig({ order: 'random' })}
            >
              <IconShuffle size={14} /> Случайный
            </button>
            <button
              type="button"
              aria-pressed={config.order === 'sequential'}
              disabled={disabled}
              onClick={() => setConfig({ order: 'sequential' })}
            >
              <IconSequential size={14} /> Последовательный
            </button>
          </div>
        </div>

        <div>
          <span className="field-label">Типы адресов</span>
          <div className="pill-row" data-testid="types">
            {TYPE_LABELS.map(([t, label]) => {
              const on = config.addressTypes.includes(t);
              return (
                <label key={t} className="pill" data-on={on}>
                  <input
                    type="checkbox"
                    checked={on}
                    disabled={disabled}
                    onChange={() => toggleType(t)}
                  />
                  {label}
                </label>
              );
            })}
          </div>
        </div>
      </div>

      {config.fromPercent > config.toPercent && (
        <p className="hint hint-warn mt-14">«От %» больше «До %» — диапазон пуст.</p>
      )}
    </section>
  );
}
