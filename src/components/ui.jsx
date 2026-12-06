import React, { useState, useCallback } from 'react';
import { IconCopy, IconCheck } from './icons';

/**
 * Моноширинное значение с кнопкой копирования.
 * label — короткая подпись, показываемая вместо значения в свёрнутом виде
 * (например, на мобильных у приватного ключа — только «Скопировать»).
 */
export function CopyValue({ value, className = '', title, label, bare = false }) {
  const [copied, setCopied] = useState(false);
  const copy = useCallback(() => {
    if (!value) return;
    navigator.clipboard?.writeText(value).then(
      () => { setCopied(true); setTimeout(() => setCopied(false), 1200); },
      () => {}
    );
  }, [value]);
  return (
    <button
      type="button"
      onClick={copy}
      title={title || label || 'Скопировать'}
      className={`copy-value mono ${bare ? 'copy-value--bare' : ''} ${className}`}
    >
      <span className="copy-value__text">{value}</span>
      {label && (
        <span className="copy-value__label">{copied ? 'Скопировано' : label}</span>
      )}
      <span className="copy-value__icon" aria-hidden="true">
        {copied ? <IconCheck size={13} /> : <IconCopy size={13} />}
      </span>
    </button>
  );
}
