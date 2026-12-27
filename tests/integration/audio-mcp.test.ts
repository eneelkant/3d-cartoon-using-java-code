import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

describe('P004 audio MCP tools', () => {
  let workspace: string;
  let prev: string | undefined;

  beforeEach(async () => {
    workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'cartoon-audio-mcp-'));
    prev = process.env.CARTOON_WORKSPACE;
    process.env.CARTOON_WORKSPACE = workspace;
  });

  afterEach(async () => {
    const { jobStore } = await import('../../packages/mcp-server/src/store/job-store.js');
    await jobStore.close();
    if (prev === undefined) delete process.env.CARTOON_WORKSPACE;
    else process.env.CARTOON_WORKSPACE = prev;
    await fs.rm(workspace, { recursive: true, force: true });
  });

  it('creates dialogue, synthesizes speech, lipsync, subtitles, mix', async () => {
    const h = await import('../../packages/mcp-server/src/tools/handlers.js');
    const film = await h.cartoonFilmCreate({
      title: 'Audio Test Film',
      prompt: 'Ellie the elephant greets Max the monkey in the jungle',
      templateId: 'comedy',
    });
    const projectId = film.projectId;
    const project = (await h.cartoonGetProject({ projectId })).project;
    const characterId =
      project.scenes[0]?.characters[0]?.libraryCharacterId ??
      project.scenes[0]?.characters[0]?.id;
    expect(characterId).toBeTruthy();

    const voices = await h.cartoonVoiceProfileList({ projectId });
    expect(voices.voiceProfiles.length).toBeGreaterThan(0);

    const dlg = await h.cartoonDialogueCreate({
      projectId,
      characterId: characterId!,
      text: 'Hello Max! Where are you going?',
      emotion: 'happy',
      start: 0.5,
    });
    expect(dlg.dialogue.lipSync?.method).toBe('approximate');

    await h.cartoonDialogueAssignVoice({
      projectId,
      dialogueId: dlg.dialogue.id,
      voiceProfileId: voices.voiceProfiles[0]!.id,
    });

    const speech = await h.cartoonDialogueGenerateSpeech({
      projectId,
      dialogueId: dlg.dialogue.id,
    });
    expect(['espeak', 'fallback']).toContain(speech.provider);
    expect(speech.asset.byteSize).toBeGreaterThan(100);
    const wavPath = path.join(workspace, speech.asset.relativePath);
    const stat = await fs.stat(wavPath);
    expect(stat.size).toBeGreaterThan(100);

    const lips = await h.cartoonDialogueGenerateLipsync({
      projectId,
      dialogueId: dlg.dialogue.id,
    });
    expect(lips.accuracy).toBe('approximate');
    expect(lips.lipSync.events.length).toBeGreaterThan(0);

    await h.cartoonDialogueSetEmotion({
      projectId,
      dialogueId: dlg.dialogue.id,
      emotion: 'excited',
    });

    await h.cartoonAddAudioTrack({
      projectId,
      name: 'Jungle',
      kind: 'ambiance',
      duration: 4,
      proceduralType: 'birds',
    });
    await h.cartoonAddAudioTrack({
      projectId,
      name: 'Sting',
      kind: 'music',
      duration: 1,
      start: 1,
      proceduralType: 'bounce',
    });

    const subs = await h.cartoonSubtitleGenerate({ projectId });
    expect(subs.subtitles.length).toBeGreaterThan(0);
    const srt = await h.cartoonSubtitleExport({ projectId, format: 'srt' });
    expect(srt.relativePath.endsWith('.srt')).toBe(true);

    const mix = await h.cartoonAudioMixPreview({ projectId, duration: 4 });
    expect(mix.byteSize).toBeGreaterThan(1000);
    expect(mix.duckingEnabled).toBe(true);

    const track = await h.cartoonAudioTrackCreate({
      projectId,
      name: 'Dialogue bus',
      kind: 'dialogue',
    });
    await h.cartoonAudioTrackUpdate({
      projectId,
      trackId: track.track.id,
      volume: 0.9,
    });
  }, 60_000);
});
