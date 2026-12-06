/**
 * Пул воркеров перебора. Раздаёт блоки диапазона на все ядра, собирает прогресс
 * и совпадения. Живёт в основном потоке.
 *
 * Режимы обхода:
 *   sequential — блоки идут подряд от начала диапазона; по исчерпании — событие done.
 *   random     — каждый блок стартует со случайной позиции; работает до stop.
 */
import { randomBigInt } from './keyspace';

const DEFAULT_BLOCK = 1 << 17; // ~131072 ключей на блок (≈ шаг остановки)

export class ScanPool {
  constructor({ onProgress, onMatch, onDone } = {}) {
    this.onProgress = onProgress || (() => {});
    this.onMatch = onMatch || (() => {});
    this.onDone = onDone || (() => {});
    this.workers = [];
    this.running = false;
    this.byHash = new Map(); // hash160 -> адрес
    this.total = 0n;         // проверено ключей (накопительно)
    this._blockBase = {};    // id воркера -> проверено в текущем блоке
    this._completed = 0n;
  }

  /** targets: Map hash160->address, need: {compressed,uncompressed,p2sh}. */
  configure({ byHash, need, workerCount }) {
    this.destroy();
    this.byHash = byHash;
    this.need = need;
    const cores = workerCount || Math.max(1, (navigator.hardwareConcurrency || 4) - 1);
    const targets = Array.from(byHash.keys());
    for (let i = 0; i < cores; i++) {
      const w = new Worker(new URL('./scan.worker.js', import.meta.url));
      w._id = i;
      w.onmessage = (e) => this._onMessage(w, e.data);
      w.postMessage({ cmd: 'init', targets, need });
      this.workers.push(w);
    }
    return cores;
  }

  start({ lo, hi, order = 'random', blockSize = DEFAULT_BLOCK }) {
    this.running = true;
    this.order = order;
    this.lo = BigInt(lo);
    this.hi = BigInt(hi);
    this.blockSize = BigInt(blockSize);
    this._next = this.lo;       // для sequential
    this._exhausted = false;
    this.total = 0n;
    this._completed = 0n;
    this._blockBase = {};
    this._startedAt = Date.now();
    this._lastSampleT = this._startedAt; // для мгновенной скорости
    this._lastSampleTotal = 0n;
    this._emaSpeed = 0;
    for (const w of this.workers) this._assign(w);
  }

  stop() {
    this.running = false;
  }

  destroy() {
    for (const w of this.workers) w.terminate();
    this.workers = [];
    this.running = false;
  }

  _nextBlock() {
    const span = this.hi - this.lo + 1n;
    if (this.order === 'sequential') {
      if (this._next > this.hi) return null;
      const count = this._next + this.blockSize - 1n > this.hi
        ? Number(this.hi - this._next + 1n)
        : Number(this.blockSize);
      const start = this._next;
      this._next += BigInt(count);
      return { start, count };
    }
    // random: случайная стартовая позиция внутри диапазона
    let count = Number(this.blockSize);
    if (BigInt(count) > span) count = Number(span);
    const maxStart = this.hi - BigInt(count) + 1n;
    const start = randomBigInt(this.lo, maxStart < this.lo ? this.lo : maxStart);
    return { start, count };
  }

  _assign(w) {
    if (!this.running) return;
    const block = this._nextBlock();
    if (!block) {
      this._exhausted = true;
      if (this.workers.every((x) => x._idle)) this._finish('exhausted');
      w._idle = true;
      return;
    }
    w._idle = false;
    this._blockBase[w._id] = 0;
    w.postMessage({
      cmd: 'scan',
      id: w._id,
      start: block.start.toString(16),
      count: block.count,
    });
  }

  _emitProgress() {
    let inBlock = 0n;
    for (const k in this._blockBase) inBlock += BigInt(this._blockBase[k]);
    this.total = this._completed + inBlock;

    const now = Date.now();
    const elapsed = (now - this._startedAt) / 1000;

    // Мгновенная скорость по окну ~0.5 с, сглаженная EMA, — сразу отражает
    // текущую выработку и реагирует на изменение числа потоков.
    const dt = (now - this._lastSampleT) / 1000;
    if (dt >= 0.5) {
      const inst = Number(this.total - this._lastSampleTotal) / dt;
      this._emaSpeed = this._emaSpeed ? this._emaSpeed * 0.6 + inst * 0.4 : inst;
      this._lastSampleT = now;
      this._lastSampleTotal = this.total;
    }
    const speed = this._emaSpeed || (elapsed > 0 ? Number(this.total) / elapsed : 0);
    this.onProgress({ total: this.total, speed, elapsed });
  }

  _onMessage(w, msg) {
    if (msg.cmd === 'progress') {
      this._blockBase[w._id] = msg.done;
      this._emitProgress();
    } else if (msg.cmd === 'match') {
      const address = this.byHash.get(msg.hash160) || null;
      this.onMatch({ keyHex: msg.keyHex, address, compressed: msg.compressed });
    } else if (msg.cmd === 'done') {
      this._completed += BigInt(msg.done);
      this._blockBase[w._id] = 0;
      this._emitProgress();
      if (this.running) this._assign(w);
      else w._idle = true;
    }
  }

  _finish(reason) {
    this.running = false;
    this.onDone({ reason, total: this.total });
  }
}
