import React, { useState } from 'react';
import { CopyValue } from './ui';
import { IconTrash, IconCheck, IconExternal } from './icons';

/**
 * Найденные ключи. Хранятся в localStorage, поэтому переживают перезагрузку.
 */
export default function FindsPanel({ finds, onClear }) {
  const [confirming, setConfirming] = useState(false);

  return (
    <section className="panel panel-pad" aria-labelledby="finds-h" data-testid="finds">
      <div className="row-between">
        <h2 id="finds-h" className="panel-title">Находки · {finds.length}</h2>
        {finds.length > 0 && (
          confirming ? (
            <span className="confirm-row">
              <span className="hint">Удалить все находки?</span>
              <button
                type="button"
                className="btn btn-sm btn-danger"
                data-testid="finds-clear-confirm"
                onClick={() => { onClear(); setConfirming(false); }}
              >
                Удалить
              </button>
              <button type="button" className="btn btn-sm" onClick={() => setConfirming(false)}>
                Отмена
              </button>
            </span>
          ) : (
            <button
              type="button"
              className="btn btn-sm"
              data-testid="finds-clear"
              onClick={() => setConfirming(true)}
            >
              <IconTrash size={13} /> Очистить
            </button>
          )
        )}
      </div>

      {finds.length === 0 ? (
        <p className="hint mt-14">
          Пока пусто. Найденный ключ появится здесь и уйдёт в ваш Telegram-бот.
        </p>
      ) : (
        <ul className="finds-list mt-14">
          {finds.map((f) => (
            <li key={f.id} className="find" data-testid="find">
              <div className="find-head">
                <span className="find-badge"><IconCheck size={13} /> Совпадение</span>
                {f.puzzle != null && <span className="hint">Пазл #{f.puzzle}</span>}
                <span className="hint find-date">{new Date(f.date).toLocaleString('ru-RU')}</span>
              </div>
              <dl className="kv">
                <dt>Адрес</dt>
                <dd><CopyValue value={f.address} /></dd>
                {f.page && (
                  <>
                    <dt>Страница</dt>
                    <dd>
                      {f.pageUrl
                        ? <a className="find-link" href={f.pageUrl} target="_blank" rel="noopener noreferrer">
                            <span className="mono">{f.page}</span>
                            <IconExternal size={13} />
                          </a>
                        : <span className="mono">{f.page}</span>}
                    </dd>
                  </>
                )}
                <dt>Ключ HEX</dt>
                <dd><CopyValue value={f.privateKey?.hex} /></dd>
                {f.privateKey?.wifCompressed && (
                  <>
                    <dt>WIF сжатый</dt>
                    <dd><CopyValue value={f.privateKey.wifCompressed} /></dd>
                  </>
                )}
                {f.privateKey?.wifUncompressed && (
                  <>
                    <dt>WIF несжатый</dt>
                    <dd><CopyValue value={f.privateKey.wifUncompressed} /></dd>
                  </>
                )}
              </dl>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
