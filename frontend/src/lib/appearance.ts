'use client';

import { useEffect, useRef, useState } from 'react';
import { API_BASE_URL } from './api';

/** The admin-chosen sign-in photo. A 404 means "use the built-in one" (the page falls back). */
export const LOGIN_IMAGE_URL = `${API_BASE_URL}/appearance/login-image`;
export const LOGIN_IMAGE_INFO_PATH = '/appearance/login-image/info';
export const LOGIN_IMAGE_PATH = '/appearance/login-image';

export interface LoginImageInfo {
  custom: boolean;
  updatedAt: string | null;
  size: number | null;
}

/** Longest side after shrinking: sharp on a big desktop panel, small enough to load fast. */
const MAX_SIDE = 2400;
/** Photos straight from a phone can be large; anything bigger is surely not a photo we want. */
const MAX_INPUT_BYTES = 25 * 1024 * 1024;
/** Below this width the photo will look soft on a desktop screen (we still allow it). */
export const LOGIN_IMAGE_MIN_WIDTH = 1200;
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];
export const LOGIN_IMAGE_ACCEPT = ACCEPTED.join(',');

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('That file could not be opened as a photo.'));
    img.src = src;
  });

const toJpeg = (canvas: HTMLCanvasElement, quality: number) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not prepare the photo.'))), 'image/jpeg', quality)
  );

export interface PreparedPhoto {
  blob: Blob;
  width: number;
  height: number;
  /** Original was narrower than LOGIN_IMAGE_MIN_WIDTH. */
  small: boolean;
}

/**
 * Shrinks a chosen photo in the browser (phone photos are often 5-10 MB) and re-encodes it as JPEG.
 * This also drops any hidden data in the file, such as GPS location.
 */
export async function prepareLoginPhoto(file: File): Promise<PreparedPhoto> {
  if (!ACCEPTED.includes(file.type)) throw new Error('Choose a JPG, PNG or WebP photo.');
  if (file.size > MAX_INPUT_BYTES) throw new Error('That file is too large (over 25 MB).');

  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const width = Math.round(img.naturalWidth * scale);
    const height = Math.round(img.naturalHeight * scale);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not prepare the photo.');
    ctx.fillStyle = '#0c0e14'; // transparent PNG areas become the panel colour, not black/white
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    let blob = await toJpeg(canvas, 0.86);
    if (blob.size > 3.5 * 1024 * 1024) blob = await toJpeg(canvas, 0.72);
    return { blob, width, height, small: img.naturalWidth < LOGIN_IMAGE_MIN_WIDTH };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * For an <img>: try `preferred` (e.g. the admin's login photo), fall back when it fails to load
 * (the API answers 404 when no photo is set).
 */
export function usePhotoWithFallback(preferred: string, fallback: string) {
  const [src, setSrc] = useState(preferred);
  const ref = useRef<HTMLImageElement>(null);
  const showFallback = () => setSrc((s) => (s === fallback ? s : fallback));
  // The request can fail before React attaches onError (server-rendered <img>), so check once mounted.
  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) showFallback();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return { src, ref, onError: showFallback };
}
