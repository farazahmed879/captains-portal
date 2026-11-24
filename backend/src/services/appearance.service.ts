import { AppAsset, IAppAsset } from '../models/AppAsset';
import { ApiError } from '../utils/apiError';
import { APPEARANCE } from '../constants';

type ImageType = IAppAsset['contentType'];

/**
 * The real file type, read from the first bytes (never trust the upload's Content-Type).
 * Only JPEG, PNG and WebP: no SVG, which can carry script.
 */
const sniffImageType = (buf: Buffer): ImageType | null => {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
    return 'image/png';
  if (buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP')
    return 'image/webp';
  return null;
};

export interface LoginImageInfo {
  custom: boolean;
  updatedAt: Date | null;
  size: number | null;
}

class AppearanceService {
  /** Public: whether a custom sign-in photo is set (no file data). */
  async loginImageInfo(): Promise<LoginImageInfo> {
    const doc = await AppAsset.findOne({ key: APPEARANCE.LOGIN_IMAGE_KEY }).select('size updatedAt').lean();
    return { custom: !!doc, updatedAt: doc?.updatedAt ?? null, size: doc?.size ?? null };
  }

  /** Public: the custom sign-in photo, or null when the default is in use. */
  async loginImage() {
    // Not lean(): a hydrated document gives `data` as a real Buffer (lean returns a BSON Binary).
    return AppAsset.findOne({ key: APPEARANCE.LOGIN_IMAGE_KEY }).select('data contentType updatedAt');
  }

  async setLoginImage(body: unknown, userId: string): Promise<LoginImageInfo> {
    if (!Buffer.isBuffer(body) || body.length === 0) {
      throw ApiError.badRequest('Choose a JPG, PNG or WebP photo to upload.');
    }
    if (body.length > APPEARANCE.MAX_IMAGE_BYTES) {
      throw ApiError.badRequest('That photo is too large. Use one under 4 MB.');
    }
    const contentType = sniffImageType(body);
    if (!contentType) {
      throw ApiError.badRequest('Only JPG, PNG or WebP photos can be used.');
    }
    await AppAsset.findOneAndUpdate(
      { key: APPEARANCE.LOGIN_IMAGE_KEY },
      { data: body, contentType, size: body.length, updatedBy: userId },
      { upsert: true, setDefaultsOnInsert: true }
    );
    return this.loginImageInfo();
  }

  /** Back to the built-in photo. */
  async resetLoginImage(): Promise<LoginImageInfo> {
    await AppAsset.deleteOne({ key: APPEARANCE.LOGIN_IMAGE_KEY });
    return this.loginImageInfo();
  }
}

export const appearanceService = new AppearanceService();
