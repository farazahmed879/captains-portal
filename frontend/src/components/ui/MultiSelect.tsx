'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Checkbox } from './Checkbox';

export interface MultiSelectOption {
  value: string;
  label: string;
  /** Optional right-aligned note, e.g. an amount. */
  hint?: React.ReactNode;
}

export interface MultiSelectProps {
  options: MultiSelectOption[];
  value: string[];
  onChange: (value: string[]) => void;
  /** Noun for the button text, e.g. "tournaments". */
  label: string;
  className?: string;
}

/** A dropdown of checkboxes. The button reads "All <label>", "<n> of <total> <label>" or "No <label>". */
export function MultiSelect({ options, value, onChange, label, className = '' }: MultiSelectProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const selected = new Set(value);
  const count = options.filter((o) => selected.has(o.value)).length;
  const all = count === options.length;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const toggle = (v: string) =>
    onChange(selected.has(v) ? value.filter((x) => x !== v) : [...value, v]);

  const text = all ? `All ${label} (${options.length})` : count === 0 ? `No ${label}` : `${count} of ${options.length} ${label}`;

  return (
    <div ref={rootRef} className={`multi-select ${className}`.trim()}>
      <button
        type="button"
        className="multi-select-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((o) => !o)}
      >
        <span>{text}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      {open && (
        <div className="multi-select-panel" id={listId} role="listbox" aria-multiselectable="true">
          <div className="multi-select-actions">
            <button type="button" onClick={() => onChange(options.map((o) => o.value))} disabled={all}>
              Select all
            </button>
            <button type="button" onClick={() => onChange([])} disabled={count === 0}>
              Clear
            </button>
          </div>
          {options.map((o) => (
            <label key={o.value} className="multi-select-option" role="option" aria-selected={selected.has(o.value)}>
              <Checkbox size="sm" checked={selected.has(o.value)} onChange={() => toggle(o.value)} />
              <span className="multi-select-option-label">{o.label}</span>
              {o.hint !== undefined && <span className="multi-select-option-hint">{o.hint}</span>}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
