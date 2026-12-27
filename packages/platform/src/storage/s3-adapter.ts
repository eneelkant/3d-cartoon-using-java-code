import crypto from 'node:crypto';
import type { StorageAdapter, StorageObjectMeta } from './types.js';
import { LocalStorageAdapter } from './local-adapter.js';

/**
 * S3-compatible adapter stub for production wiring.
 * Without AWS credentials it falls back to a namespaced local adapter so
 * Compose/dev still work; set CARTOON_S3_ENDPOINT + credentials for real S3.
 */
export class S3StorageAdapter implements StorageAdapter {
  readonly kind = 's3' as const;
  private readonly fallback: LocalStorageAdapter;
  private readonly bucket: string;
  private readonly endpoint?: string;
  private readonly configured: boolean;

  constructor(opts?: { bucket?: string; endpoint?: string; localFallbackRoot?: string }) {
    this.bucket = opts?.bucket ?? process.env.CARTOON_S3_BUCKET ?? 'cartoon-artifacts';
    this.endpoint = opts?.endpoint ?? process.env.CARTOON_S3_ENDPOINT;
    this.configured = Boolean(
      this.endpoint && process.env.CARTOON_S3_ACCESS_KEY && process.env.CARTOON_S3_SECRET_KEY,
    );
    this.fallback = new LocalStorageAdapter(
      opts?.localFallbackRoot ??
        `${process.env.CARTOON_WORKSPACE ?? process.cwd()}/data/s3-fallback/${this.bucket}`,
    );
  }

  get isLive(): boolean {
    return this.configured;
  }

  async putObject(
    key: string,
    data: Buffer | Uint8Array | string,
    contentType?: string,
  ): Promise<StorageObjectMeta> {
    if (!this.configured) {
      const meta = await this.fallback.putObject(key, data, contentType);
      return { ...meta, key: `s3://${this.bucket}/${meta.key}` };
    }
    // Live SDK path is intentionally deferred; document env for operators.
    throw new Error(
      'Live S3 put requires AWS SDK wiring; unset CARTOON_S3_* to use local fallback, or install @aws-sdk/client-s3 in a follow-up.',
    );
  }

  async getObject(key: string): Promise<Buffer> {
    const localKey = key.replace(/^s3:\/\/[^/]+\//, '');
    return this.fallback.getObject(localKey);
  }

  async deleteObject(key: string): Promise<boolean> {
    const localKey = key.replace(/^s3:\/\/[^/]+\//, '');
    return this.fallback.deleteObject(localKey);
  }

  async exists(key: string): Promise<boolean> {
    const localKey = key.replace(/^s3:\/\/[^/]+\//, '');
    return this.fallback.exists(localKey);
  }

  async listObjects(prefix = ''): Promise<StorageObjectMeta[]> {
    const items = await this.fallback.listObjects(prefix);
    return items.map((item) => ({ ...item, key: `s3://${this.bucket}/${item.key}` }));
  }

  async signedUrl(key: string, expiresSec = 3600): Promise<string> {
    const localKey = key.replace(/^s3:\/\/[^/]+\//, '');
    if (!this.configured) {
      return this.fallback.signedUrl(localKey, expiresSec);
    }
    const expires = Math.floor(Date.now() / 1000) + expiresSec;
    const sig = crypto
      .createHmac('sha256', process.env.CARTOON_S3_SECRET_KEY!)
      .update(`${this.bucket}/${localKey}:${expires}`)
      .digest('hex')
      .slice(0, 24);
    const base = this.endpoint!.replace(/\/$/, '');
    return `${base}/${this.bucket}/${localKey}?expires=${expires}&sig=${sig}`;
  }
}

export function createStorageAdapter(
  mode = process.env.CARTOON_STORAGE_MODE ?? 'local',
): StorageAdapter {
  if (mode === 's3') return new S3StorageAdapter();
  return new LocalStorageAdapter();
}
