/**
 * Проверка баланса адресов через публичные API. Это медленный путь (сеть) для
 * просмотра страницы, не для перебора — воркеры в сеть не ходят.
 *
 * По умолчанию выключено (api = 'disabled'). При включении в просмотре страницы
 * рядом с адресами показываются баланс, полученная сумма и число транзакций.
 */

export const BALANCE_APIS = {
  DISABLED: 'disabled',
  BLOCKCHAIN: 'blockchain',
  BLOCKSTREAM: 'blockstream',
};

export const BALANCE_API_LABELS = {
  [BALANCE_APIS.DISABLED]: 'Выключено',
  [BALANCE_APIS.BLOCKCHAIN]: 'Blockchain API',
  [BALANCE_APIS.BLOCKSTREAM]: 'Blockstream API',
};

const SAT = 1e8;

// Запрос с таймаутом.
async function getJSON(url, timeout = 12000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  try {
    const r = await fetch(url, { headers: { Accept: 'application/json' }, signal: ctrl.signal });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  } finally {
    clearTimeout(t);
  }
}

// blockchain.info — батч до 50 адресов за запрос.
async function viaBlockchain(addresses) {
  const out = {};
  const CHUNK = 50;
  for (let i = 0; i < addresses.length; i += CHUNK) {
    const batch = addresses.slice(i, i + CHUNK);
    const url = `https://blockchain.info/balance?active=${batch.join('|')}&cors=true`;
    try {
      const data = await getJSON(url);
      for (const addr of batch) {
        const d = data[addr];
        if (d) {
          out[addr] = {
            balance: d.final_balance / SAT,
            received: d.total_received / SAT,
            txs: d.n_tx,
          };
        }
      }
    } catch (e) {
      // частичный сбой батча — оставляем адреса без данных
    }
  }
  return out;
}

// blockstream.info — по одному адресу, с ограничением параллелизма.
async function viaBlockstream(addresses) {
  const out = {};
  const CONCURRENCY = 6;
  let idx = 0;
  async function worker() {
    while (idx < addresses.length) {
      const addr = addresses[idx++];
      try {
        const d = await getJSON(`https://blockstream.info/api/address/${addr}`);
        const funded = d.chain_stats.funded_txo_sum;
        const spent = d.chain_stats.spent_txo_sum;
        out[addr] = {
          balance: (funded - spent) / SAT,
          received: funded / SAT,
          txs: d.chain_stats.tx_count,
        };
      } catch (e) {
        // адрес без данных
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, addresses.length) }, worker));
  return out;
}

/**
 * Возвращает карту адрес -> { balance, received, txs } (в BTC).
 */
export async function fetchBalances(addresses, api) {
  const uniq = Array.from(new Set(addresses.filter(Boolean)));
  if (uniq.length === 0 || api === BALANCE_APIS.DISABLED) return {};
  if (api === BALANCE_APIS.BLOCKSTREAM) return viaBlockstream(uniq);
  return viaBlockchain(uniq);
}
