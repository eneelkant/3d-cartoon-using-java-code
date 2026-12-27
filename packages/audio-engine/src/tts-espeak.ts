import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { VoiceProfile } from '@cartoon/shared-types';
import { FallbackToneTtsProvider } from './tts-fallback.js';
export { estimateSpeechDuration } from './speech-timing.js';

export interface TtsResult {
  wavPath: string;
  provider: 'espeak' | 'fallback';
  voiceId: string;
  bytes: number;
  note?: string;
}

export interface TtsProvider {
  id: string;
  synthesize(text: string, profile: VoiceProfile, outPath: string): Promise<TtsResult>;
}

function pitchToEspeak(pitch: number): number {
  // espeak pitch 0–99; map 0.5–2 → ~25–75
  return Math.round(Math.min(99, Math.max(0, 50 * pitch)));
}

function speedToEspeak(speed: number): number {
  // espeak words-per-minute ~80–450; default ~175
  return Math.round(Math.min(450, Math.max(80, 175 * speed)));
}

export async function isEspeakAvailable(): Promise<boolean> {
  return new Promise((resolve) => {
    const child = spawn('espeak-ng', ['--version'], { stdio: ['ignore', 'ignore', 'ignore'] });
    child.on('error', () => resolve(false));
    child.on('close', (code) => resolve(code === 0));
  });
}

export class EspeakTtsProvider implements TtsProvider {
  id = 'espeak';
  private readonly fallback = new FallbackToneTtsProvider();

  async synthesize(text: string, profile: VoiceProfile, outPath: string): Promise<TtsResult> {
    if (!(await isEspeakAvailable())) {
      const result = await this.fallback.synthesize(text, profile, outPath);
      return {
        ...result,
        provider: 'fallback',
        note: 'espeak-ng not installed — used procedural tone placeholder WAV',
      };
    }

    await fs.mkdir(path.dirname(outPath), { recursive: true });
    const voice = profile.voiceId || 'en';
    const args = [
      '-v',
      voice,
      '-p',
      String(pitchToEspeak(profile.pitch)),
      '-s',
      String(speedToEspeak(profile.speed)),
      '-w',
      outPath,
      text,
    ];

    try {
      await new Promise<void>((resolve, reject) => {
        const child = spawn('espeak-ng', args, { stdio: ['ignore', 'ignore', 'pipe'] });
        let err = '';
        child.stderr?.on('data', (d: Buffer) => {
          err += d.toString();
        });
        child.on('error', reject);
        child.on('close', (code) => {
          if (code === 0) resolve();
          else reject(new Error(`espeak-ng failed (${code}): ${err || 'unknown'}`));
        });
      });
    } catch (error) {
      const result = await this.fallback.synthesize(text, profile, outPath);
      return {
        ...result,
        provider: 'fallback',
        note: `espeak-ng failed (${error instanceof Error ? error.message : String(error)}) — used procedural tone placeholder WAV`,
      };
    }

    const stat = await fs.stat(outPath);
    return {
      wavPath: outPath,
      provider: 'espeak',
      voiceId: voice,
      bytes: stat.size,
    };
  }
}

export async function synthesizeToTemp(
  text: string,
  profile: VoiceProfile,
  provider: TtsProvider = new EspeakTtsProvider(),
): Promise<TtsResult> {
  const tmp = path.join(os.tmpdir(), `cartoon-tts-${Date.now()}.wav`);
  return provider.synthesize(text, profile, tmp);
}

