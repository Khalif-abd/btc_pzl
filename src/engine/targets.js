/**
 * Превращает список Bitcoin-адресов в набор целей для быстрого поиска.
 *
 * Воркер на каждом ключе считает hash160 (20 байт) публичного ключа и сверяет
 * его с этим набором — без сборки адресов и base58 на горячем пути. Поэтому
 * цели хранятся как hex строки hash160, а соответствие адресу восстанавливается
 * по карте.
 *
 * Поддерживаются:
 *   P2PKH   (1...)   — hash160 из base58check, versionbyte 0x00
 *   P2SH    (3...)   — hash160 из base58check, versionbyte 0x05 (сравнение с
 *                      hash160(redeem) для P2SH-P2WPKH кандидатов)
 *   Bech32  (bc1q..) — witness program v0, 20 байт
 */

const B58 =
  '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const B58_MAP = (() => {
  const m = new Int16Array(128).fill(-1);
  for (let i = 0; i < B58.length; i++) m[B58.charCodeAt(i)] = i;
  return m;
})();

function base58decode(str) {
  const bytes = [0];
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    const val = c < 128 ? B58_MAP[c] : -1;
    if (val < 0) return null;
    let carry = val;
    for (let j = 0; j < bytes.length; j++) {
      carry += bytes[j] * 58;
      bytes[j] = carry & 0xff;
      carry >>= 8;
    }
    while (carry > 0) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }
  // Ведущие '1' → ведущие нулевые байты
  for (let i = 0; i < str.length && str[i] === '1'; i++) bytes.push(0);
  return Uint8Array.from(bytes.reverse());
}

function toHex(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += bytes[i].toString(16).padStart(2, '0');
  return s;
}

// Bech32 (BIP173) — декодирование witness-программы v0.
const BECH32_CHARSET = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
function bech32Decode(addr) {
  const lower = addr.toLowerCase();
  if (addr !== lower && addr !== addr.toUpperCase()) return null; // смешанный регистр запрещён
  const s = lower;
  const pos = s.lastIndexOf('1');
  if (pos < 1 || pos + 7 > s.length) return null;
  const data = [];
  for (let i = pos + 1; i < s.length; i++) {
    const d = BECH32_CHARSET.indexOf(s[i]);
    if (d === -1) return null;
    data.push(d);
  }
  if (data.length < 7) return null;
  const values = data.slice(0, data.length - 6); // без контрольной суммы
  if (values.length === 0) return null;
  const witVer = values[0];
  if (witVer !== 0) return null; // поддерживаем только v0 (P2WPKH)
  // convertbits 5->8
  let acc = 0;
  let bits = 0;
  const out = [];
  for (let i = 1; i < values.length; i++) {
    acc = (acc << 5) | values[i];
    bits += 5;
    while (bits >= 8) {
      bits -= 8;
      out.push((acc >> bits) & 0xff);
    }
  }
  if (out.length !== 20) return null; // P2WPKH = 20-байтный hash160
  return Uint8Array.from(out);
}

/**
 * Разбирает один адрес в hash160 (hex) + его тип, либо null.
 */
export function addressToHash160(addr) {
  const a = addr.trim();
  if (!a) return null;

  if (a.startsWith('bc1') || a.startsWith('BC1')) {
    const h = bech32Decode(a);
    return h ? { hash160: toHex(h), kind: 'bech32' } : null;
  }

  if (a[0] === '1' || a[0] === '3') {
    const raw = base58decode(a);
    if (!raw || raw.length !== 25) return null;
    const version = raw[0];
    const hash = raw.slice(1, 21);
    // Контрольную сумму не проверяем: адрес уже валидирован на вводе,
    // а цель поиска — именно hash160.
    if (version === 0x00) return { hash160: toHex(hash), kind: 'p2pkh' };
    if (version === 0x05) return { hash160: toHex(hash), kind: 'p2sh' };
    return null;
  }

  return null;
}

/**
 * Строит таблицу целей из списка адресов.
 * @returns {{
 *   byHash: Map<string,string>,   // hash160hex -> исходный адрес
 *   p2shHashes: Set<string>,      // hash160 адресов P2SH (для редим-сравнения)
 *   size: number
 * }}
 */
export function buildTargets(addresses) {
  const byHash = new Map();
  const p2shHashes = new Set();
  for (const addr of addresses) {
    const t = addressToHash160(addr);
    if (!t) continue;
    byHash.set(t.hash160, addr);
    if (t.kind === 'p2sh') p2shHashes.add(t.hash160);
  }
  return { byHash, p2shHashes, size: byHash.size };
}
