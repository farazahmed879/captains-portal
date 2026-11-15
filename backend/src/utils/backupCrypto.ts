import crypto from 'crypto';

/**
 * Backup file encryption: AES-256-GCM with a key derived from a passphrase (scrypt).
 * Layout: MAGIC (6 bytes) | salt (16) | iv (12) | auth tag (16) | ciphertext.
 * GCM's auth tag means a wrong passphrase or a tampered file fails loudly instead of
 * producing garbage.
 */
const MAGIC = Buffer.from('CPBAK1');
const SALT_LEN = 16;
const IV_LEN = 12;
const TAG_LEN = 16;

const deriveKey = (passphrase: string, salt: Buffer) => crypto.scryptSync(passphrase, salt, 32);

export const isEncryptedBackup = (data: Buffer) => data.subarray(0, MAGIC.length).equals(MAGIC);

export const encryptBackup = (plain: Buffer, passphrase: string): Buffer => {
  const salt = crypto.randomBytes(SALT_LEN);
  const iv = crypto.randomBytes(IV_LEN);
  const cipher = crypto.createCipheriv('aes-256-gcm', deriveKey(passphrase, salt), iv);
  const body = Buffer.concat([cipher.update(plain), cipher.final()]);
  return Buffer.concat([MAGIC, salt, iv, cipher.getAuthTag(), body]);
};

export const decryptBackup = (data: Buffer, passphrase: string): Buffer => {
  if (!isEncryptedBackup(data)) throw new Error('Not an encrypted Captains Portal backup.');
  let offset = MAGIC.length;
  const salt = data.subarray(offset, (offset += SALT_LEN));
  const iv = data.subarray(offset, (offset += IV_LEN));
  const tag = data.subarray(offset, (offset += TAG_LEN));
  const decipher = crypto.createDecipheriv('aes-256-gcm', deriveKey(passphrase, salt), iv);
  decipher.setAuthTag(tag);
  try {
    return Buffer.concat([decipher.update(data.subarray(offset)), decipher.final()]);
  } catch {
    throw new Error('Wrong passphrase, or the backup file is damaged.');
  }
};
