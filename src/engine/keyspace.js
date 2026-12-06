/**
 * Арифметика пространства ключей — единственное место, где живёт вся работа с
 * диапазонами на BigInt. Используется и основным потоком (навигация, подсчёт
 * страниц), и воркерами (нарезка на блоки).
 *
 * Пазл N: приватный ключ лежит в [2^(N-1), 2^N - 1].
 */

// Порядок группы secp256k1 — ключи строго меньше него.
export const SECP_N = BigInt(
  '0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364140'
);

const ONE = 1n;

/**
 * Границы диапазона по битам.
 * @returns {{lo: bigint, hi: bigint}} включительно с обеих сторон
 */
export function bitBounds(fromBit, toBit) {
  const f = Math.max(1, Math.min(256, Number(fromBit) || 1));
  const t = Math.max(f, Math.min(256, Number(toBit) || f));
  const lo = ONE << BigInt(f - 1);
  const rawHi = t >= 256 ? SECP_N - ONE : (ONE << BigInt(t)) - ONE;
  const hi = rawHi >= SECP_N ? SECP_N - ONE : rawHi;
  return { lo, hi };
}

/**
 * Сужает [lo, hi] процентами [fromPct, toPct] (0..100).
 * fromPct=0/1 и toPct=100 означают весь диапазон.
 */
export function applyPercent(lo, hi, fromPct, toPct) {
  const total = hi - lo + ONE;
  let f = Number(fromPct);
  let t = Number(toPct);
  if (!Number.isFinite(f)) f = 0;
  if (!Number.isFinite(t)) t = 100;
  f = Math.max(0, Math.min(100, f));
  t = Math.max(0, Math.min(100, t));
  if (f <= 1 && t >= 100) return { lo, hi };
  if (f > t) [f, t] = [t, f];
  const start = lo + (total * BigInt(Math.round(f * 100))) / 10000n;
  const endEx = lo + (total * BigInt(Math.round(t * 100))) / 10000n;
  const end = endEx > hi ? hi : endEx - ONE;
  return { lo: start, hi: end < start ? start : end };
}

/**
 * Полный эффективный диапазон поиска с учётом битов и процентов.
 */
export function searchRange({ fromBit, toBit, fromPercent, toPercent }) {
  const { lo, hi } = bitBounds(fromBit, toBit);
  return applyPercent(lo, hi, fromPercent, toPercent);
}

/** Сколько всего ключей в диапазоне. */
export function rangeSize({ fromBit, toBit, fromPercent, toPercent }) {
  const { lo, hi } = searchRange({ fromBit, toBit, fromPercent, toPercent });
  return hi - lo + ONE;
}

/** Всего страниц для просмотра (строкой, т.к. число огромное). */
export function totalPages(cfg, recordsPerPage) {
  const size = rangeSize(cfg);
  const rpp = BigInt(Math.max(1, recordsPerPage | 0));
  return ((size + rpp - ONE) / rpp).toString();
}

/** Первый ключ страницы (1-based page). */
export function pageFirstKey(cfg, recordsPerPage, page) {
  const { lo } = searchRange(cfg);
  const rpp = BigInt(Math.max(1, recordsPerPage | 0));
  const p = BigInt(page) - ONE;
  return lo + p * rpp;
}

/**
 * Номер страницы (1-based), на которой лежит ключ в пределах диапазона.
 * Детерминирован от самого ключа — одинаков для случайного и последовательного
 * обхода. Возвращает строку (число огромное).
 */
export function keyToPage(cfg, recordsPerPage, keyBig) {
  const { lo } = searchRange(cfg);
  const rpp = BigInt(Math.max(1, recordsPerPage | 0));
  const k = BigInt(keyBig);
  if (k < lo) return '1';
  return ((k - lo) / rpp + ONE).toString();
}

/** Случайная страница в пределах диапазона. */
export function randomPage(cfg, recordsPerPage) {
  const pages = BigInt(totalPages(cfg, recordsPerPage));
  if (pages <= ONE) return '1';
  return (randomBigInt(ONE, pages)).toString();
}

/**
 * Равномерное случайное BigInt в [min, max] включительно.
 * Отбраковка смещения, без молчаливого отката на Math.random.
 */
export function randomBigInt(min, max) {
  const lo = BigInt(min);
  const hi = BigInt(max);
  if (hi <= lo) return lo;
  const span = hi - lo + ONE;
  const bits = span.toString(2).length;
  const bytes = Math.ceil(bits / 8);
  const mask = (ONE << BigInt(bits)) - ONE;
  const buf = new Uint8Array(bytes);
  // eslint-disable-next-line no-constant-condition
  while (true) {
    crypto.getRandomValues(buf);
    let v = 0n;
    for (let i = 0; i < bytes; i++) v = (v << 8n) | BigInt(buf[i]);
    v &= mask;
    if (v < span) return lo + v;
  }
}

/**
 * Приватный ключ в HEX (64 символа) из абсолютного значения.
 */
export function keyToHex(keyBig) {
  return keyBig.toString(16).padStart(64, '0');
}
