export const AUDIO_ALLOWED_EXTENSIONS = new Set(['.wav', '.mp3', '.ogg', '.m4a', '.aac']);
export const AUDIO_ALLOWED_MIME = new Set([
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/mpeg',
  'audio/mp3',
  'audio/ogg',
  'audio/mp4',
  'audio/aac',
  'audio/x-m4a',
]);

export const MAX_AUDIO_BYTES = 25 * 1024 * 1024;

function extensionOf(filename: string): string {
  const i = filename.lastIndexOf('.');
  return i >= 0 ? filename.slice(i).toLowerCase() : '';
}

export function validateAudioUpload(input: {
  filename: string;
  mimeType: string;
  byteSize: number;
}): { extension: string; mimeType: string } {
  const extension = extensionOf(input.filename);
  if (!AUDIO_ALLOWED_EXTENSIONS.has(extension)) {
    throw new Error(`Unsupported audio extension: ${extension}`);
  }
  const mimeType = input.mimeType.toLowerCase();
  if (!AUDIO_ALLOWED_MIME.has(mimeType) && mimeType !== 'application/octet-stream') {
    throw new Error(`Unsupported audio MIME type: ${mimeType}`);
  }
  if (input.byteSize <= 0 || input.byteSize > MAX_AUDIO_BYTES) {
    throw new Error(`Audio file size must be 1..${MAX_AUDIO_BYTES} bytes`);
  }
  if (input.filename.includes('..') || input.filename.includes('/') || input.filename.includes('\\')) {
    throw new Error('Invalid filename');
  }
  return { extension, mimeType: mimeType === 'application/octet-stream' ? 'audio/wav' : mimeType };
}

export function audioRelativePath(assetId: string, extension: string): string {
  return `audio/${assetId}${extension}`;
}
