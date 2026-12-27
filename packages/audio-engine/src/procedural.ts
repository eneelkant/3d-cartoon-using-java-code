/** Offline PCM generator for simple procedural SFX (no copyrighted samples). */
export function generateProceduralPcm(
  type: 'beep' | 'whoosh' | 'splash' | 'laugh' | 'thud' | 'birds' | 'water',
  durationSec: number,
  sampleRate = 44100,
): Float32Array {
  const n = Math.max(1, Math.floor(durationSec * sampleRate));
  const data = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    const t = i / sampleRate;
    const env = Math.min(1, t * 10) * Math.max(0, 1 - t / durationSec);
    switch (type) {
      case 'beep':
        data[i] = Math.sin(2 * Math.PI * 660 * t) * 0.3 * env;
        break;
      case 'whoosh':
        data[i] = (Math.random() * 2 - 1) * 0.25 * env * Math.sin(Math.PI * (t / durationSec));
        break;
      case 'splash':
        data[i] =
          (Math.random() * 2 - 1) * 0.4 * env * Math.exp(-3 * t) +
          Math.sin(2 * Math.PI * 180 * t) * 0.1 * env;
        break;
      case 'laugh': {
        const wobble = 1 + 0.15 * Math.sin(2 * Math.PI * 6 * t);
        data[i] = Math.sin(2 * Math.PI * 420 * wobble * t) * 0.22 * env;
        break;
      }
      case 'thud':
        data[i] = Math.sin(2 * Math.PI * 70 * t) * 0.5 * Math.exp(-8 * t);
        break;
      case 'birds':
        data[i] =
          Math.sin(2 * Math.PI * (1200 + 400 * Math.sin(2 * Math.PI * 2 * t)) * t) *
          0.05 *
          env *
          (Math.sin(2 * Math.PI * 0.7 * t) > 0 ? 1 : 0);
        break;
      case 'water':
        data[i] = (Math.random() * 2 - 1) * 0.08 * env;
        break;
      default:
        data[i] = 0;
    }
  }
  return data;
}

export function pcmToWavBuffer(pcm: Float32Array, sampleRate = 44100): ArrayBuffer {
  const buffer = new ArrayBuffer(44 + pcm.length * 2);
  const view = new DataView(buffer);
  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + pcm.length * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, pcm.length * 2, true);
  let offset = 44;
  for (let i = 0; i < pcm.length; i += 1) {
    const s = Math.max(-1, Math.min(1, pcm[i] ?? 0));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }
  return buffer;
}
