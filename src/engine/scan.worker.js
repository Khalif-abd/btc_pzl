/**
 * Воркер перебора. Считает P = k·G один раз на блок, дальше P += G на каждый
 * ключ. Блок точек переводится в аффинные координаты одной инверсией
 * (ProjectivePoint.normalizeZ — трюк Монтгомери), после чего pubkey и hash160
 * собираются напрямую из координат, без WIF, base58 и объектов на ключ.
 *
 * Протокол сообщений:
 *   → { cmd: 'init', targets: string[], need: {...} }
 *   → { cmd: 'scan', id, start: '<hex>', count }
 *   ← { cmd: 'progress', done }                 (примерно раз в 300 мс)
 *   ← { cmd: 'match', keyHex, hash160, compressed }
 *   ← { cmd: 'done', id, done }
 */
import { secp256k1 } from '@noble/curves/secp256k1';
import { sha256 } from '@noble/hashes/sha256';
import { ripemd160 } from '@noble/hashes/ripemd160';

const P = secp256k1.ProjectivePoint;
const G = P.BASE;
const BATCH = 1024; // точек на одну инверсию
const REPORT_MS = 300;

let targetSet = new Set(); // hash160 hex
let need = { compressed: true, uncompressed: false, p2sh: false };

const HEX = [];
for (let i = 0; i < 256; i++) HEX[i] = i.toString(16).padStart(2, '0');

function hash160hex(bytes) {
  const h = ripemd160(sha256(bytes));
  let s = '';
  for (let i = 0; i < 20; i++) s += HEX[h[i]];
  return s;
}

// hash160 как hex из уже посчитанного hash160 (для P2SH-P2WPKH)
function hex20(h) {
  let s = '';
  for (let i = 0; i < 20; i++) s += HEX[h[i]];
  return s;
}

const compBuf = new Uint8Array(33);
const uncompBuf = new Uint8Array(65);
uncompBuf[0] = 0x04;
const p2shBuf = new Uint8Array(22);
p2shBuf[0] = 0x00;
p2shBuf[1] = 0x14;

function writeBE32(buf, offset, big) {
  let x = big;
  for (let i = offset + 31; i >= offset; i--) {
    buf[i] = Number(x & 255n);
    x >>= 8n;
  }
}

function checkKey(px, py, keyBig, post) {
  // Сжатый pubkey нужен для p2pkh(compressed), bech32 и p2sh.
  if (need.compressed || need.p2sh) {
    compBuf[0] = (py & 1n) === 1n ? 0x03 : 0x02;
    writeBE32(compBuf, 1, px);

    if (need.compressed) {
      const hh = hash160hex(compBuf);
      if (targetSet.has(hh)) {
        post({ cmd: 'match', keyHex: keyBig.toString(16).padStart(64, '0'), hash160: hh, compressed: true });
        return true;
      }
    }
    if (need.p2sh) {
      const inner = ripemd160(sha256(compBuf));
      p2shBuf.set(inner, 2);
      const hh = hash160hex(p2shBuf);
      if (targetSet.has(hh)) {
        post({ cmd: 'match', keyHex: keyBig.toString(16).padStart(64, '0'), hash160: hh, compressed: true });
        return true;
      }
    }
  }
  if (need.uncompressed) {
    writeBE32(uncompBuf, 1, px);
    writeBE32(uncompBuf, 33, py);
    const hh = hash160hex(uncompBuf);
    if (targetSet.has(hh)) {
      post({ cmd: 'match', keyHex: keyBig.toString(16).padStart(64, '0'), hash160: hh, compressed: false });
      return true;
    }
  }
  return false;
}

function scan(id, startBig, count, post) {
  let done = 0;
  let cur = startBig;
  let base = P.fromPrivateKey(startBig);
  let lastReport = Date.now();

  while (done < count) {
    const n = Math.min(BATCH, count - done);
    const pts = new Array(n);
    pts[0] = base;
    for (let i = 1; i < n; i++) pts[i] = pts[i - 1].add(G);
    const aff = P.normalizeZ(pts); // новый массив аффинных точек, одна инверсия

    for (let i = 0; i < n; i++) {
      checkKey(aff[i].px, aff[i].py, cur, post);
      cur += 1n;
    }
    base = aff[n - 1].add(G);
    done += n;

    const now = Date.now();
    if (now - lastReport >= REPORT_MS) {
      post({ cmd: 'progress', done });
      lastReport = now;
    }
  }
  post({ cmd: 'done', id, done });
}

self.onmessage = (e) => {
  const msg = e.data;
  if (msg.cmd === 'init') {
    targetSet = new Set(msg.targets);
    need = msg.need;
  } else if (msg.cmd === 'scan') {
    scan(msg.id, BigInt('0x' + msg.start), msg.count, (m) => self.postMessage(m));
  }
};
