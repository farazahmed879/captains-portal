'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';

/**
 * App-wide tooltips. Any element with a `title` (or `data-tip`) gets a styled tooltip instead of
 * the browser's plain one: on mouse hover after a short delay, and on keyboard focus.
 * The `title` is moved to `data-tip` on first hover so the native tooltip doesn't also appear;
 * icon-only elements keep their accessible name through `aria-label`.
 */
const SHOW_DELAY_MS = 350;
const GAP = 8;
const EDGE = 8;

type Tip = { text: string; x: number; y: number; place: 'top' | 'bottom'; arrowX: number };

function tipTarget(node: EventTarget | null): HTMLElement | null {
  if (!(node instanceof Element)) return null;
  const el = node.closest<HTMLElement>('[title], [data-tip]');
  if (!el || el instanceof SVGElement) return null;
  const title = el.getAttribute('title');
  if (title) {
    el.dataset.tip = title;
    el.removeAttribute('title');
    if (!el.getAttribute('aria-label') && !el.textContent?.trim()) el.setAttribute('aria-label', title);
  }
  return el.dataset.tip ? el : null;
}

export function TooltipLayer() {
  const [tip, setTip] = useState<Tip | null>(null);
  const [visible, setVisible] = useState(false);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<HTMLElement | null>(null);
  const timerRef = useRef<number>();

  useEffect(() => {
    const hide = () => {
      window.clearTimeout(timerRef.current);
      anchorRef.current = null;
      setVisible(false);
    };

    const show = (el: HTMLElement, immediate: boolean) => {
      window.clearTimeout(timerRef.current);
      anchorRef.current = el;
      timerRef.current = window.setTimeout(() => {
        if (anchorRef.current !== el || !el.isConnected) return;
        const r = el.getBoundingClientRect();
        setTip({ text: el.dataset.tip || '', x: r.left + r.width / 2, y: r.top, place: 'top', arrowX: 0 });
        setVisible(true);
      }, immediate ? 0 : SHOW_DELAY_MS);
    };

    const onOver = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const el = tipTarget(e.target);
      if (el === anchorRef.current) return;
      if (el) show(el, false);
      else hide();
    };
    const onFocus = (e: FocusEvent) => {
      const el = tipTarget(e.target);
      if (el && (e.target as HTMLElement).matches?.(':focus-visible')) show(el, true);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') hide();
    };

    document.addEventListener('pointerover', onOver);
    document.addEventListener('focusin', onFocus);
    document.addEventListener('focusout', hide);
    document.addEventListener('pointerdown', hide, true);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);
    return () => {
      window.clearTimeout(timerRef.current);
      document.removeEventListener('pointerover', onOver);
      document.removeEventListener('focusin', onFocus);
      document.removeEventListener('focusout', hide);
      document.removeEventListener('pointerdown', hide, true);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('resize', hide);
    };
  }, []);

  // Place it once its size is known: above the element, or below if there's no room; kept on screen.
  useLayoutEffect(() => {
    const bubble = bubbleRef.current;
    const anchor = anchorRef.current;
    if (!tip || !bubble || !anchor || !visible) return;
    const r = anchor.getBoundingClientRect();
    const b = bubble.getBoundingClientRect();
    const place: Tip['place'] = r.top - b.height - GAP < EDGE ? 'bottom' : 'top';
    const center = r.left + r.width / 2;
    const left = Math.min(Math.max(center - b.width / 2, EDGE), window.innerWidth - b.width - EDGE);
    const top = place === 'top' ? r.top - b.height - GAP : r.bottom + GAP;
    if (left !== tip.x || top !== tip.y || place !== tip.place) {
      setTip({ ...tip, x: left, y: top, place, arrowX: Math.min(Math.max(center - left, 12), b.width - 12) });
    }
  }, [tip, visible]);

  if (!tip) return null;
  return (
    <div
      ref={bubbleRef}
      role="tooltip"
      className={`app-tooltip app-tooltip-${tip.place}${visible ? ' is-visible' : ''}`}
      style={{ left: tip.x, top: tip.y, ['--arrow-x' as string]: `${tip.arrowX}px` }}
    >
      {tip.text}
    </div>
  );
}
