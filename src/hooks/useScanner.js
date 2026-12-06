import { useState, useEffect, useRef, useCallback } from 'react';
import { ScanPool } from '../engine/pool';
import { buildTargets } from '../engine/targets';
import { searchRange, totalPages as calcTotalPages, keyToPage } from '../engine/keyspace';
import { generateAddressRecord } from '../utils/bitcoin';
import { notifyMatchesFound } from '../utils/telegram';
import { ADDRESS_TYPES } from '../utils/constants';
import { getPuzzleAddress } from '../utils/puzzles';

const FINDS_KEY = 'btc_scanner_found_matches';
const CONFIG_KEY = 'btc_scanner_config';

export const DEFAULT_CONFIG = {
  puzzle: 71,          // null = свой список адресов
  fromBit: 71,
  toBit: 71,
  fromPercent: 0,
  toPercent: 100,
  addressTypes: [ADDRESS_TYPES.P2PKH],
  recordsPerPage: 50,
  order: 'random',     // random | sequential
  workMode: 'offline', // offline (список/пазл) | online (баланс)
  balanceApi: 'disabled', // disabled | blockchain | blockstream — проверка баланса в просмотре
  workers: 1,          // число потоков по умолчанию; 'auto' = ядра − 1. Прироста выше ~2 нет (память), поэтому 1

  addresses: '',       // свой список, если puzzle=null
};

// Какие хэши считать воркеру из набора типов адресов.
function needFromTypes(types) {
  const t = new Set(types);
  return {
    compressed: t.has(ADDRESS_TYPES.P2PKH) || t.has(ADDRESS_TYPES.NATIVE_SEGWIT),
    uncompressed: t.has(ADDRESS_TYPES.P2PKH_UNCOMPRESSED),
    p2sh: t.has(ADDRESS_TYPES.NESTED_SEGWIT),
  };
}

// Список адресов-целей из конфига (пазл или свой список).
function resolveAddresses(cfg) {
  if (cfg.puzzle != null) {
    const a = getPuzzleAddress(cfg.puzzle);
    return a ? [a] : [];
  }
  return cfg.addresses
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function useScanner() {
  const [config, setConfigState] = useState(DEFAULT_CONFIG);
  const [status, setStatus] = useState('idle'); // idle|running|found|done|error
  const [stats, setStats] = useState({ total: '0', speed: 0, elapsed: 0 });
  const [finds, setFinds] = useState([]);
  const [error, setError] = useState(null);

  const poolRef = useRef(null);
  const configRef = useRef(config);
  const findsRef = useRef([]);
  const seenRef = useRef(new Set()); // синхронный дедуп: `${address}:${hex}`
  const lastEmit = useRef(0);
  configRef.current = config;
  findsRef.current = finds;

  // Загрузка сохранённого конфига и находок.
  useEffect(() => {
    try {
      const c = localStorage.getItem(CONFIG_KEY);
      if (c) setConfigState((prev) => ({ ...prev, ...JSON.parse(c) }));
      const f = localStorage.getItem(FINDS_KEY);
      if (f) {
        const arr = JSON.parse(f);
        setFinds(arr);
        for (const x of arr) seenRef.current.add(`${x.address}:${x.privateKey?.hex}`);
      }
    } catch {}
    return () => poolRef.current?.destroy();
  }, []);

  const setConfig = useCallback((patch) => {
    setConfigState((prev) => {
      const next = typeof patch === 'function' ? patch(prev) : { ...prev, ...patch };
      // Выбор пазла синхронизирует биты.
      if (patch && patch.puzzle != null && patch.puzzle !== prev.puzzle) {
        next.fromBit = patch.puzzle;
        next.toBit = patch.puzzle;
      }
      try { localStorage.setItem(CONFIG_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  const totalPages = calcTotalPages(config, config.recordsPerPage);

  const handleMatch = useCallback((cfg) => (m) => {
    // Строим полную запись из найденного ключа (и проверяем адрес).
    let record = null;
    try {
      const keyBig = BigInt('0x' + m.keyHex);
      record = {
        privateKey: { hex: m.keyHex, decimal: keyBig.toString(10) },
        matchedAddress: m.address,
        compressed: m.compressed,
      };
      const full = generateAddressRecord(keyBig.toString(), 0, cfg.addressTypes, 1, 256, 0, 100, 1);
      if (full) {
        record.privateKey = full.privateKey;
        record.addresses = full.addresses;
      }
    } catch {}

    setStatus('found');
    poolRef.current?.stop();

    // Страница ключа (детерминирована от ключа — одинакова для random/sequential)
    // и ссылка, открывающая просмотр ровно на ней.
    let page = null;
    let pageUrl = null;
    try {
      const keyBig = BigInt('0x' + m.keyHex);
      page = keyToPage(cfg, cfg.recordsPerPage, keyBig);
      if (typeof window !== 'undefined') {
        const q = new URLSearchParams({
          puzzle: cfg.puzzle == null ? 'none' : String(cfg.puzzle),
          bits: String(cfg.fromBit),
          fromPer: String(cfg.fromPercent),
          toPer: String(cfg.toPercent),
          types: cfg.addressTypes.join(','),
          order: cfg.order,
          limit: String(cfg.recordsPerPage),
          page,
        });
        pageUrl = `${window.location.origin}${window.location.pathname}?${q.toString()}`;
      }
    } catch {}

    // Дедуп: то же совпадение (адрес + ключ) второй раз не пишем и не шлём,
    // пока оно есть в находках. Проверка синхронная (seenRef), чтобы в случайном
    // режиме два воркера, нашедшие один ключ почти одновременно, не создали дубль
    // до того, как React обновит состояние. Удалили из находок — запишется снова.
    const dupKey = `${m.address}:${m.keyHex}`;
    if (seenRef.current.has(dupKey)) return;
    seenRef.current.add(dupKey);

    const entry = {
      id: `${m.address}-${Date.now()}`,
      date: new Date().toISOString(),
      address: m.address,
      compressed: m.compressed,
      puzzle: cfg.puzzle,
      page,
      pageUrl,
      privateKey: record?.privateKey || { hex: m.keyHex },
    };
    setFinds((prev) => {
      const upd = [entry, ...prev];
      findsRef.current = upd;
      try { localStorage.setItem(FINDS_KEY, JSON.stringify(upd)); } catch {}
      return upd;
    });

    // Уведомление в личный Telegram-бот.
    try {
      notifyMatchesFound(
        [{
          matchedAddress: m.address,
          addressType: m.compressed ? 'p2pkh' : 'p2pkhUncompressed',
          privateKey: record?.privateKey || { hex: m.keyHex, wifCompressed: '', wifUncompressed: '' },
        }],
        { ...cfg, pageNumber: page, pageUrl }
      );
    } catch {}
  }, []);

  const start = useCallback(() => {
    const cfg = configRef.current;
    setError(null);
    const addresses = resolveAddresses(cfg);
    if (addresses.length === 0) {
      setError('Нет адресов для поиска: выберите пазл или введите список адресов.');
      setStatus('error');
      return false;
    }
    const { byHash, size } = buildTargets(addresses);
    if (size === 0) {
      setError('Ни один адрес не распознан (поддержка: 1..., 3..., bc1q...).');
      setStatus('error');
      return false;
    }
    const { lo, hi } = searchRange(cfg);

    poolRef.current?.destroy();
    const pool = new ScanPool({
      onProgress: ({ total, speed, elapsed }) => {
        const now = performance.now();
        if (now - lastEmit.current < 180) return; // троттлинг ре-рендеров
        lastEmit.current = now;
        setStats({ total: total.toString(), speed, elapsed });
      },
      onMatch: handleMatch(cfg),
      onDone: ({ reason, total }) => {
        setStats((s) => ({ ...s, total: total.toString() }));
        setStatus((cur) => (cur === 'found' ? 'found' : 'done'));
      },
    });
    const wc = (cfg.workers === 'auto' || !cfg.workers) ? undefined : Math.max(1, Number(cfg.workers) | 0);
    const workers = pool.configure({ byHash, need: needFromTypes(cfg.addressTypes), workerCount: wc });
    poolRef.current = pool;
    setStats({ total: '0', speed: 0, elapsed: 0 });
    setStatus('running');
    pool.start({ lo, hi, order: cfg.order });
    return workers;
  }, [handleMatch]);

  const stop = useCallback(() => {
    poolRef.current?.stop();
    setStatus((cur) => (cur === 'running' ? 'idle' : cur));
  }, []);

  const clearFinds = useCallback(() => {
    setFinds([]);
    seenRef.current.clear();
    try { localStorage.removeItem(FINDS_KEY); } catch {}
  }, []);

  return {
    config, setConfig, totalPages,
    status, stats, error,
    finds, clearFinds,
    start, stop,
    _poolRef: poolRef, _configRef: configRef,
  };
}
