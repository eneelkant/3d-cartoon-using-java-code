import fs from 'node:fs/promises';
import path from 'node:path';
import type { VoiceProfile } from '@cartoon/shared-types';
import { generateProceduralPcm, pcmToWavBuffer } from './procedural.js';
import { estimateSpeechDuration } from './speech-timing.js';
import type { TtsProvider, TtsResult } from './tts-espeak.js';

/**
 * Offline placeholder speech when espeak-ng is unavailable.
 * Produces a real WAV with syllabic beeps — labeled provider id `fallback`.
 * Not natural speech; used so CI/local envs without espeak still exercise the pipeline.
 */
export class FallbackToneTtsProvider implements TtsProvider {
  id = 'fallback';

  async synthesize(text: string, profile: VoiceProfile, outPath: string): Promise<TtsResult> {
    await fs.mkdir(path.dirname(outPath), { recursive: true });
    const duration = estimateSpeechDuration(text, profile.speed);
    const sampleRate = 22050;
    const pcm = generateProceduralPcm('beep', duration, sampleRate);
    // Soften and add syllable gating from text length
    const syllables = Math.max(1, text.replace(/\s+/g, ' ').trim().split(/[\s-]+/).length);
    const gate = sampleRate / Math.max(2, syllables * 2);
    for (let i = 0; i < pcm.length; i += 1) {
      const pulse = Math.sin((i / gate) * Math.PI);
      pcm[i] = (pcm[i] ?? 0) * 0.35 * Math.max(0, pulse) * profile.volume;
    }
    const wav = pcmToWavBuffer(pcm, sampleRate);
    await fs.writeFile(outPath, Buffer.from(wav));
    const stat = await fs.stat(outPath);
    return {
      wavPath: outPath,
      provider: 'fallback',
      voiceId: `fallback:${profile.voiceId || 'en'}`,
      bytes: stat.size,
      note: 'Procedural tone placeholder — not natural speech',
    };
  }
}
