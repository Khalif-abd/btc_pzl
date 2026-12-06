import React from 'react';
import { IconPlay, IconStop, IconAlert } from './icons';

const STATUS_TEXT = {
  idle: 'Остановлен',
  running: 'Идёт перебор',
  found: 'Ключ найден',
  done: 'Диапазон пройден',
  error: 'Ошибка',
};

export function formatSpeed(v) {
  if (!v || v < 1) return '0';
  if (v >= 1e9) return (v / 1e9).toFixed(2) + ' млрд';
  if (v >= 1e6) return (v / 1e6).toFixed(2) + ' млн';
  if (v >= 1e3) return (v / 1e3).toFixed(1) + ' тыс';
  return Math.round(v).toString();
}

export function groupDigits(str) {
  return String(str).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

function formatElapsed(sec) {
  const s = Math.floor(sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(r)}` : `${pad(m)}:${pad(r)}`;
}

// Доля пройденного диапазона. Для больших пазлов это очень малое число.
function coverage(total, rangeSize) {
  try {
    const t = BigInt(total);
    const r = BigInt(rangeSize);
    if (r === 0n) return { pct: 0, label: '0 %' };
    const ppb = Number((t * 1000000000000n) / r) / 1e10; // проценты
    if (ppb >= 100) return { pct: 100, label: '100 %' };
    if (ppb === 0) return { pct: 0, label: t === 0n ? '0 %' : '< 0.0000000001 %' };
    return { pct: ppb, label: (ppb >= 0.01 ? ppb.toFixed(2) : ppb.toExponential(2)) + ' %' };
  } catch {
    return { pct: 0, label: '—' };
  }
}

/**
 * Пульт: запуск/остановка и строка состояния.
 */
const MAX_CORES = (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 8;

export default function ControlBar({ status, stats, error, rangeSize, workers, threads, onThreadsChange, onStart, onStop }) {
  const running = status === 'running';
  const cov = coverage(stats.total, rangeSize);

  return (
    <section className="panel panel-pad" aria-labelledby="control-h">
      <div className="control-top">
        <h2 id="control-h" className="panel-title">Перебор</h2>
        <div className="control-actions">
          {/* Регулятор числа потоков временно скрыт: прироста выше ~2 потоков нет
              (перебор упирается в память, не в число ядер), поэтому по умолчанию
              1 поток. Чтобы вернуть — раскомментировать и убрать дефолт workers:1.
          <label className="threads-field">
            <span className="threads-label">Потоки</span>
            <select
              className="ctl threads-select"
              data-testid="workers"
              value={String(threads)}
              disabled={running}
              onChange={(e) => {
                const v = e.target.value;
                onThreadsChange(v === 'auto' ? 'auto' : parseInt(v, 10));
              }}
            >
              <option value="auto">Авто ({MAX_CORES - 1})</option>
              {Array.from({ length: MAX_CORES }, (_, i) => i + 1).map((n) => (
                <option key={n} value={String(n)}>{n}</option>
              ))}
            </select>
          </label>
          */}
          {running ? (
            <button type="button" className="btn btn-danger" data-testid="stop" onClick={onStop}>
              <IconStop size={14} /> Стоп
            </button>
          ) : (
            <button type="button" className="btn btn-accent" data-testid="start" onClick={onStart}>
              <IconPlay size={14} /> Старт
            </button>
          )}
        </div>
      </div>

      <div
        className="status-grid mt-14"
        role="status"
        aria-live="polite"
        data-testid="status"
        data-state={status}
      >
        <div className="stat stat-wide">
          <span className="stat-label">Состояние</span>
          <span className="stat-value stat-state" data-state={status}>
            {running && <span className="live-dot" aria-hidden="true" />}
            {STATUS_TEXT[status] || status}
          </span>
        </div>
        <div className="stat">
          <span className="stat-label">Скорость, ключей/с</span>
          <span className="stat-value mono" data-testid="speed">{formatSpeed(stats.speed)}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Проверено</span>
          <span className="stat-value mono" data-testid="checked">{groupDigits(stats.total)}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Время</span>
          <span className="stat-value mono">{formatElapsed(stats.elapsed)}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Потоков</span>
          <span className="stat-value mono">{workers || '—'}</span>
        </div>
      </div>

      <div className="coverage mt-14">
        <div className="coverage-track" aria-hidden="true">
          <div className="coverage-fill" style={{ width: `${Math.max(cov.pct, running ? 0.4 : 0)}%` }} />
        </div>
        <div className="coverage-meta">
          <span className="hint">Пройдено от диапазона</span>
          <span className="hint mono" data-testid="coverage">{cov.label}</span>
        </div>
      </div>

      {error && (
        <p className="notice notice-danger mt-14" role="alert" data-testid="error">
          <IconAlert size={15} /> {error}
        </p>
      )}
    </section>
  );
}
