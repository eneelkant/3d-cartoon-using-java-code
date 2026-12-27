export interface StorageObjectMeta {
  key: string;
  size: number;
  contentType?: string;
  etag?: string;
  lastModified?: string;
}

export interface StorageAdapter {
  readonly kind: 'local' | 's3';
  putObject(key: string, data: Buffer | Uint8Array | string, contentType?: string): Promise<StorageObjectMeta>;
  getObject(key: string): Promise<Buffer>;
  deleteObject(key: string): Promise<boolean>;
  listObjects(prefix?: string): Promise<StorageObjectMeta[]>;
  exists(key: string): Promise<boolean>;
  signedUrl?(key: string, expiresSec?: number): Promise<string>;
}
