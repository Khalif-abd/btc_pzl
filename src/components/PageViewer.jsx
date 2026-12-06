import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  generateAddresses,
  privateKeyToWIF,
} from '../utils/bitcoin';
import { pageFirstKey, keyToHex, randomPage } from '../engine/keyspace';
import { fetchBalances, BALANCE_APIS, BALANCE_API_LABELS } from '../engine/balance';
import { CopyValue } from './ui';
import {
  IconFirst, IconLast, IconChevronLeft, IconChevronRight, IconShuffle, IconKey,
} from './icons';

// Короткий бейдж типа адреса: C (сжатый), U (несжатый), B (bech32), S (p2sh).
const ADDR_BADGE = {
  p2pkh: { letter: 'C', title: 'Legacy сжатый (P2PKH)' },
  p2pkhUncompressed: { letter: 'U', title: 'Legacy несжатый (P2PKH)' },
  bech32: { letter: 'B', title: 'Native SegWit (Bech32)' },
  p2sh: { letter: 'S', title: 'Nested SegWit (P2SH)' },
};

// Строит записи страницы напрямую из ключей (медленный путь — только для показа).
function buildPage(config, page) {
  const rpp = Math.max(1, config.recordsPerPage | 0);
  const first = pageFirstKey(config, rpp, page);
  const rows = [];
  for (let i = 0; i < rpp; i++) {
    const keyBig = first + BigInt(i);
    const hex = keyToHex(keyBig);
    let addresses = {};
    let wifC = null;
    try {
      addresses = generateAddresses(hex, config.addressTypes);
      wifC = privateKeyToWIF(hex, true);
    } catch {}
    rows.push({ hex, keyBig, addresses, wifC });
  }
  return rows;
}

function fmtBtc(v) {
  if (v == null) return null;
  if (v === 0) return '0';
  return v.toFixed(8).replace(/0+$/, '').replace(/\.$/, '');
}

// Обрезка по середине: 0000000000…000001
function truncMid(s, head = 12, tail = 6) {
  if (!s || s.length <= head + tail + 1) return s;
  return `${s.slice(0, head)}…${s.slice(-tail)}`;
}

// Чипы баланса: текущий баланс (зелёный, если есть), получено (синий), tx (фиолетовый).
function BalanceChips({ info }) {
  if (!info) return <span className="bal-chip bal-chip--muted">—</span>;
  const positive = info.balance > 0;
  return (
    <span className="bal-chips">
      <span className={`bal-chip ${positive ? 'bal-chip--hit' : 'bal-chip--zero'}`} title="Текущий баланс">
        {fmtBtc(info.balance)} BTC
      </span>
      <span className="bal-chip bal-chip--recv" title="Всего получено">
        ↓ {fmtBtc(info.received)} BTC
      </span>
      <span className="bal-chip bal-chip--txs" title="Число транзакций">{info.txs} tx</span>
    </span>
  );
}

/**
 * Просмотр страницы ключей для ручной инспекции + опциональная проверка баланса.
 */
export default function PageViewer({ config, setConfig, totalPages, page, setPage, disabled }) {
  const [rows, setRows] = useState([]);
  const [input, setInput] = useState(String(page));
  const [balances, setBalances] = useState({});
  const [balanceState, setBalanceState] = useState('idle'); // idle|loading|done|error
  const reqId = useRef(0);

  const api = config.balanceApi || BALANCE_APIS.DISABLED;
  const apiOn = api !== BALANCE_APIS.DISABLED;

  useEffect(() => { setInput(String(page)); }, [page]);

  useEffect(() => {
    if (disabled) return;
    const id = setTimeout(() => { setRows(buildPage(config, page)); setBalances({}); }, 0);
    return () => clearTimeout(id);
  }, [config.recordsPerPage, config.addressTypes, config.fromBit, config.fromPercent, config.toPercent, config.puzzle, page, disabled]);

  // Загрузка балансов для адресов текущей страницы.
  const loadBalances = useCallback(async (currentRows, currentApi) => {
    if (currentApi === BALANCE_APIS.DISABLED || !currentRows.length) return;
    const addrs = [];
    for (const r of currentRows) for (const a of Object.values(r.addresses)) if (a) addrs.push(a);
    if (!addrs.length) return;
    const myId = ++reqId.current;
    setBalanceState('loading');
    try {
      const res = await fetchBalances(addrs, currentApi);
      if (myId !== reqId.current) return; // пришёл устаревший ответ
      setBalances(res);
      setBalanceState('done');
    } catch {
      if (myId === reqId.current) setBalanceState('error');
    }
  }, []);

  // Автопроверка при включённом API и смене страницы/строк.
  useEffect(() => {
    if (apiOn && rows.length) loadBalances(rows, api);
    else { setBalances({}); setBalanceState('idle'); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, api]);

  const go = useCallback((p) => {
    try {
      let v = BigInt(p);
      const max = BigInt(totalPages);
      if (v < 1n) v = 1n;
      if (v > max) v = max;
      setPage(v.toString());
    } catch {}
  }, [totalPages, setPage]);

  const atStart = (() => { try { return BigInt(page) <= 1n; } catch { return true; } })();
  const atEnd = (() => { try { return BigInt(page) >= BigInt(totalPages); } catch { return true; } })();

  return (
    <section className="panel panel-pad" aria-labelledby="viewer-h">
      <div className="row-between">
        <h2 id="viewer-h" className="panel-title">Просмотр страницы</h2>
        <span className="hint mono">всего страниц: {totalPages}</span>
      </div>

      <div className="viewer-tools mt-14">
        <div className="pager">
          <button className="btn btn-icon btn-sm" disabled={disabled || atStart} onClick={() => go(1)} aria-label="Первая страница"><IconFirst size={14} /></button>
          <button className="btn btn-icon btn-sm" disabled={disabled || atStart} onClick={() => go(BigInt(page) - 1n)} aria-label="Назад"><IconChevronLeft size={14} /></button>
          <form className="pager-input" onSubmit={(e) => { e.preventDefault(); go(input); }}>
            <input
              className="ctl mono"
              data-testid="page"
              value={input}
              disabled={disabled}
              onChange={(e) => setInput(e.target.value.replace(/[^\d]/g, ''))}
              aria-label="Номер страницы"
            />
          </form>
          <button className="btn btn-icon btn-sm" disabled={disabled || atEnd} onClick={() => go(BigInt(page) + 1n)} aria-label="Вперёд"><IconChevronRight size={14} /></button>
          <button className="btn btn-icon btn-sm" disabled={disabled || atEnd} onClick={() => go(totalPages)} aria-label="Последняя страница"><IconLast size={14} /></button>
          <button className="btn btn-sm" disabled={disabled} onClick={() => go(randomPage(config, config.recordsPerPage))}><IconShuffle size={13} /> Случайная</button>
        </div>

        <div className="balance-ctl">
          <label className="field-label" htmlFor="balanceApi">Проверка баланса</label>
          <div className="balance-row">
            <select
              id="balanceApi"
              name="balanceApi"
              data-testid="balance"
              className="ctl"
              disabled={disabled}
              value={api}
              onChange={(e) => setConfig({ balanceApi: e.target.value })}
            >
              {Object.values(BALANCE_APIS).map((v) => (
                <option key={v} value={v}>{BALANCE_API_LABELS[v]}</option>
              ))}
            </select>
            {apiOn && (
              <button
                type="button"
                className="btn btn-sm"
                data-testid="balance-refresh"
                disabled={disabled || balanceState === 'loading'}
                onClick={() => loadBalances(rows, api)}
              >
                {balanceState === 'loading' ? 'Проверка…' : 'Обновить'}
              </button>
            )}
          </div>
        </div>
      </div>

      {apiOn && balanceState === 'error' && (
        <p className="hint hint-warn mt-8">Не удалось получить балансы (сеть или лимит API).</p>
      )}

      <div className="table-wrap mt-14">
        <table className="keytable">
          <thead>
            <tr>
              <th className="col-key">Приватный ключ (HEX)</th>
              <th>Адреса{apiOn ? ' и баланс' : ''}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.hex}>
                <td>
                  <div className="key-cell-wrap">
                    <span className="key-ico" title="Приватный ключ"><IconKey size={16} /></span>
                    <div className="key-stack">
                      <div className="key-row">
                        <span className="key-tag">HEX</span>
                        <CopyValue value={r.hex} className="key-cell copy-collapse" label={truncMid(r.hex, 10, 6)} bare />
                      </div>
                      {r.wifC && (
                        <div className="key-row">
                          <span className="key-tag">WIF</span>
                          <CopyValue value={r.wifC} className="key-cell copy-collapse" label={truncMid(r.wifC, 8, 6)} bare />
                        </div>
                      )}
                    </div>
                  </div>
                </td>
                <td>
                  <div className="addr-cell">
                    {Object.entries(r.addresses).filter(([, a]) => a).map(([type, a]) => {
                      const badge = ADDR_BADGE[type] || { letter: '?', title: type };
                      return (
                        <div key={type} className={`addr-line ${balances[a]?.balance > 0 ? 'addr-line--hit' : ''}`}>
                          <span className="addr-badge" data-k={badge.letter} title={badge.title}>{badge.letter}</span>
                          <CopyValue value={a} bare />
                          {apiOn && <BalanceChips info={balances[a]} />}
                        </div>
                      );
                    })}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
