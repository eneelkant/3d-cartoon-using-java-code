import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { assertSafeRelativeKey, ensureDir, getDataRoot } from '../paths.js';
import type { StorageAdapter, StorageObjectMeta } from './types.js';

export class LocalStorageAdapter implements StorageAdapter {
  readonly kind = 'local' as const;
  readonly root: string;

  constructor(root?: string) {
    this.root = root ?? path.join(getDataRoot(), 'artifacts');
  }

  private resolve(key: string): string {
    const safe = assertSafeRelativeKey(key);
    const full = path.resolve(this.root, safe);
    if (!full.startsWith(path.resolve(this.root))) {
      throw new Error('Path escape blocked');
    }
    return full;
  }

  async putObject(
    key: string,
    data: Buffer | Uint8Array | string,
    contentType?: string,
  ): Promise<StorageObjectMeta> {
    const full = this.resolve(key);
    await ensureDir(path.dirname(full));
    const buf = typeof data === 'string' ? Buffer.from(data, 'utf8') : Buffer.from(data);
    await fs.promises.writeFile(full, buf);
    if (contentType) {
      await fs.promises.writeFile(`${full}.meta.json`, JSON.stringify({ contentType }, null, 2), 'utf8');
    }
    return {
      key: assertSafeRelativeKey(key),
      size: buf.byteLength,
      contentType,
      etag: crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16),
      lastModified: new Date().toISOString(),
    };
  }

  async getObject(key: string): Promise<Buffer> {
    return fs.promises.readFile(this.resolve(key));
  }

  async deleteObject(key: string): Promise<boolean> {
    const full = this.resolve(key);
    try {
      await fs.promises.unlink(full);
      await fs.promises.unlink(`${full}.meta.json`).catch(() => undefined);
      return true;
    } catch {
      return false;
    }
  }

  async exists(key: string): Promise<boolean> {
    try {
      await fs.promises.access(this.resolve(key));
      return true;
    } catch {
      return false;
    }
  }

  async listObjects(prefix = ''): Promise<StorageObjectMeta[]> {
    const safePrefix = prefix ? assertSafeRelativeKey(prefix) : '';
    const base = this.root;
    await ensureDir(base);
    const out: StorageObjectMeta[] = [];

    const walk = async (dir: string, rel: string): Promise<void> => {
      const entries = await fs.promises.readdir(dir, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.name.endsWith('.meta.json')) continue;
        const nextRel = rel ? `${rel}/${entry.name}` : entry.name;
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          await walk(full, nextRel);
          continue;
        }
        if (safePrefix && !nextRel.startsWith(safePrefix)) continue;
        const st = await fs.promises.stat(full);
        let contentType: string | undefined;
        try {
          const meta = JSON.parse(await fs.promises.readFile(`${full}.meta.json`, 'utf8')) as {
            contentType?: string;
          };
          contentType = meta.contentType;
        } catch {
          /* no meta */
        }
        out.push({
          key: nextRel,
          size: st.size,
          contentType,
          lastModified: st.mtime.toISOString(),
        });
      }
    };

    await walk(base, '');
    return out.sort((a, b) => a.key.localeCompare(b.key));
  }

  async signedUrl(key: string, expiresSec = 3600): Promise<string> {
    const expires = Math.floor(Date.now() / 1000) + expiresSec;
    const token = crypto
      .createHmac('sha256', process.env.CARTOON_STORAGE_SIGNING_KEY ?? 'local-dev-signing-key')
      .update(`${key}:${expires}`)
      .digest('hex')
      .slice(0, 24);
    return `local://${assertSafeRelativeKey(key)}?expires=${expires}&sig=${token}`;
  }
}
