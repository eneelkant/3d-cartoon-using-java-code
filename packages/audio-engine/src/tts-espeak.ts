import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { VoiceProfile } from '@cartoon/shared-types';
export { estimateSpeechDuration } from './speech-timing.js';

export interface TtsResult {
  wavPath: string;
  provider: 'espeak';
  voiceId: string;
  bytes: number;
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

export class EspeakTtsProvider implements TtsProvider {
  id = 'espeak';

  async synthesize(text: string, profile: VoiceProfile, outPath: string): Promise<TtsResult> {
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

