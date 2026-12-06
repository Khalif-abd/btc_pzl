import React from 'react';
import { PUZZLES, getPuzzleAddress } from '../utils/puzzles';
import { addressToHash160 } from '../engine/targets';
import { CopyValue } from './ui';
import { IconTarget } from './icons';

/**
 * Цель поиска: выбранный пазл либо свой список адресов.
 */
export default function TargetPanel({ config, setConfig, disabled }) {
  const isPuzzle = config.puzzle != null;
  const puzzleAddr = isPuzzle ? getPuzzleAddress(config.puzzle) : null;

  const ownAddresses = config.addresses
    .split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean);
  const recognized = (isPuzzle ? (puzzleAddr ? [puzzleAddr] : []) : ownAddresses)
    .map((a) => ({ a, h: addressToHash160(a) }));
  const okCount = recognized.filter((r) => r.h).length;

  return (
    <section className="panel panel-pad" aria-labelledby="target-h">
      <div className="row-between">
        <h2 id="target-h" className="panel-title">Цель</h2>
        <span className="hint mono">{okCount} адрес(ов) распознано</span>
      </div>

      <div className="grid-2 mt-14">
        <div>
          <label className="field-label" htmlFor="puzzle">Пазл</label>
          <select
            id="puzzle"
            name="puzzle"
            data-testid="puzzle"
            className="ctl"
            disabled={disabled}
            value={isPuzzle ? String(config.puzzle) : 'none'}
            onChange={(e) => {
              const v = e.target.value;
              setConfig(v === 'none' ? { puzzle: null } : { puzzle: parseInt(v, 10) });
            }}
          >
            <option value="none">Свой список адресов</option>
            {PUZZLES.map((p) => (
              <option key={p.id} value={String(p.id)}>
                #{p.id} — {p.balance} BTC{p.solved ? ' (решён)' : ''}
              </option>
            ))}
          </select>
        </div>

        <div>
          <span className="field-label">Адрес цели</span>
          {isPuzzle ? (
            <div className="target-line">
              <IconTarget size={15} />
              {puzzleAddr
                ? <CopyValue value={puzzleAddr} />
                : <span className="hint">нет адреса</span>}
            </div>
          ) : (
            <div className="hint target-line">введите адреса ниже</div>
          )}
        </div>
      </div>

      {!isPuzzle && (
        <div className="mt-14">
          <label className="field-label" htmlFor="addresses">
            Список адресов (1…, 3…, bc1q…), по одному в строке
          </label>
          <textarea
            id="addresses"
            name="addresses"
            data-testid="addresses"
            className="ctl mono"
            spellCheck={false}
            disabled={disabled}
            placeholder={'1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa\nbc1q...'}
            value={config.addresses}
            onChange={(e) => setConfig({ addresses: e.target.value })}
          />
          {ownAddresses.length > okCount && (
            <p className="hint hint-warn mt-8">
              {ownAddresses.length - okCount} строк(и) не распознаны как адрес.
            </p>
          )}
        </div>
      )}

      {isPuzzle && puzzleAddr && (
        <p className="hint mono mt-14">
          hash160: {addressToHash160(puzzleAddr)?.hash160}
        </p>
      )}
    </section>
  );
}
