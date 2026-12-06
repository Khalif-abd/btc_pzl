import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/router';

import { useScanner, DEFAULT_CONFIG } from '../hooks/useScanner';
import { rangeSize } from '../engine/keyspace';

import TargetPanel from './TargetPanel';
import RangePanel from './RangePanel';
import ControlBar from './ControlBar';
import PageViewer from './PageViewer';
import FindsPanel from './FindsPanel';

const TYPE_PARAM = 'types';

// config -> query
function configToQuery(config, page) {
  return {
    puzzle: config.puzzle == null ? 'none' : String(config.puzzle),
    bits: String(config.fromBit),
    fromPer: String(config.fromPercent),
    toPer: String(config.toPercent),
    [TYPE_PARAM]: config.addressTypes.join(','),
    order: config.order,
    mode: config.workMode,
    balance: config.balanceApi,
    workers: String(config.workers),
    limit: String(config.recordsPerPage),
    page: String(page),
  };
}

// query -> partial config (+ page, autostart)
function queryToConfig(q) {
  const patch = {};
  if (q.puzzle != null) patch.puzzle = q.puzzle === 'none' ? null : parseInt(q.puzzle, 10);
  if (q.bits != null) { const b = parseInt(q.bits, 10); if (b) { patch.fromBit = b; patch.toBit = b; } }
  if (q.fromPer != null) patch.fromPercent = Math.max(0, Math.min(100, parseInt(q.fromPer, 10) || 0));
  if (q.toPer != null) patch.toPercent = Math.max(0, Math.min(100, parseInt(q.toPer, 10) || 100));
  if (q[TYPE_PARAM]) patch.addressTypes = q[TYPE_PARAM].split(',').filter(Boolean);
  if (q.order === 'random' || q.order === 'sequential') patch.order = q.order;
  if (q.mode === 'online' || q.mode === 'offline') patch.workMode = q.mode;
  if (q.balance === 'disabled' || q.balance === 'blockchain' || q.balance === 'blockstream') patch.balanceApi = q.balance;
  if (q.workers != null) patch.workers = q.workers === 'auto' ? 'auto' : (Math.max(1, parseInt(q.workers, 10) || 2));
  if (q.limit != null) patch.recordsPerPage = parseInt(q.limit, 10) || DEFAULT_CONFIG.recordsPerPage;
  // пазл задаёт биты
  if (patch.puzzle != null) { patch.fromBit = patch.puzzle; patch.toBit = patch.puzzle; }
  return { patch, page: q.page, autostart: q.autostart === '1' || q.autostart === 'true' };
}

export default function BitcoinScanner() {
  const router = useRouter();
  const scanner = useScanner();
  const { config, setConfig, totalPages, status, stats, error, finds, clearFinds, start, stop } = scanner;

  const [isClient, setIsClient] = useState(false);
  const [page, setPage] = useState('1');
  const [workers, setWorkers] = useState(0);
  const initedFromURL = useRef(false);

  useEffect(() => { setIsClient(true); }, []);

  // Читаем URL один раз при готовности роутера.
  useEffect(() => {
    if (!router.isReady || initedFromURL.current) return;
    initedFromURL.current = true;
    const { patch, page: qp, autostart } = queryToConfig(router.query);
    if (Object.keys(patch).length) setConfig(patch);
    if (qp) setPage(String(qp).replace(/[^\d]/g, '') || '1');
    if (autostart) setTimeout(() => doStart(), 300);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router.isReady]);

  // Пишем URL при изменениях (не трогаем во время старта).
  useEffect(() => {
    if (!isClient || !initedFromURL.current) return;
    const query = configToQuery(config, page);
    router.replace({ pathname: router.pathname, query }, undefined, { shallow: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config, page, isClient]);

  const doStart = useCallback(() => {
    const w = start();
    if (w) setWorkers(w);
  }, [start]);

  // window.scanner — управление из консоли/агента.
  useEffect(() => {
    if (!isClient) return;
    window.scanner = {
      getConfig: () => ({ ...scanner.config }),
      setConfig: (patch) => { setConfig(patch); return { ...scanner.config, ...patch }; },
      start: () => { doStart(); return 'started'; },
      stop: () => { stop(); return 'stopped'; },
      status: () => ({
        state: scanner.status,
        speed: scanner.stats.speed,
        checked: scanner.stats.total,
        elapsed: scanner.stats.elapsed,
        finds: scanner.finds.length,
      }),
      finds: () => scanner.finds.map((f) => ({ address: f.address, hex: f.privateKey?.hex, date: f.date })),
      goToPage: (p) => { setPage(String(p)); return String(p); },
    };
    return () => { try { delete window.scanner; } catch {} };
  }, [isClient, scanner, setConfig, doStart, stop]);

  const scanning = status === 'running';
  const rsize = (() => { try { return rangeSize(config).toString(); } catch { return '0'; } })();

  if (!isClient) {
    return <div className="boot">Загрузка…</div>;
  }

  return (
    <div className="app">
      <header className="app-head">
        <h1 className="app-title">BTC Puzzle Scanner</h1>
        <p className="app-sub">
          Перебор ключей Bitcoin Puzzle локально, на всех ядрах. Ключ не покидает
          эту машину.
        </p>
      </header>

      <main className="stack">
        <TargetPanel config={config} setConfig={setConfig} disabled={scanning} />
        <RangePanel config={config} setConfig={setConfig} disabled={scanning} />
        <ControlBar
          status={status}
          stats={stats}
          error={error}
          rangeSize={rsize}
          workers={workers}
          threads={config.workers}
          onThreadsChange={(v) => setConfig({ workers: v })}
          onStart={doStart}
          onStop={stop}
        />
        <FindsPanel finds={finds} onClear={clearFinds} />
        {!scanning && (
          <PageViewer
            config={config}
            setConfig={setConfig}
            totalPages={totalPages}
            page={page}
            setPage={setPage}
            disabled={scanning}
          />
        )}
      </main>

      <footer className="app-foot">
        <span>
          {config.puzzle != null ? `Пазл #${config.puzzle} · ` : ''}
          {config.fromBit} бит · {config.fromPercent}–{config.toPercent}% · {config.order === 'random' ? 'случайный' : 'последовательный'}
        </span>
      </footer>
    </div>
  );
}
