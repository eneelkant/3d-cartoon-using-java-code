import { useMemo, useRef, useState } from 'react';
import {
  DEFAULT_VOICE_PROFILES,
  dialogueToSubtitles,
  estimateSpeechDuration,
  exportSrt,
  exportVtt,
  generateApproximateLipSync,
  voiceProfileForCharacter,
} from '@cartoon/audio-engine/browser';
import { createId } from '@cartoon/project-core';
import type { DialogueClip, DialogueEmotion, ProceduralSfxType } from '@cartoon/shared-types';
import { useStudioStore } from '../store';

const EMOTIONS: DialogueEmotion[] = [
  'happy',
  'sad',
  'angry',
  'surprised',
  'scared',
  'curious',
  'excited',
  'calm',
  'laughing',
  'neutral',
];

const SFX_TYPES: ProceduralSfxType[] = [
  'birds',
  'whoosh',
  'splash',
  'laugh',
  'thud',
  'water',
  'wind',
  'rain',
  'footsteps',
  'applause',
  'impact',
  'door',
  'bounce',
  'beep',
];

export function DialogueStudio() {
  const project = useStudioStore((s) => s.project);
  const updateProject = useStudioStore((s) => s.updateProject);
  const setView = useStudioStore((s) => s.setView);
  const playhead = useStudioStore((s) => s.playhead);
  const setPlayhead = useStudioStore((s) => s.setPlayhead);
  const status = useStudioStore((s) => s.status);

  const [draftText, setDraftText] = useState('Hello Max! Where are you going?');
  const [selectedDialogueId, setSelectedDialogueId] = useState<string | null>(null);
  const [previewNote, setPreviewNote] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const characters = useMemo(() => {
    const map = new Map<string, { id: string; name: string }>();
    for (const scene of project?.scenes ?? []) {
      for (const c of scene.characters) {
        map.set(c.libraryCharacterId ?? c.id, {
          id: c.libraryCharacterId ?? c.id,
          name: c.name,
        });
      }
    }
    for (const p of project?.characterProfiles ?? []) {
      map.set(p.id, { id: p.id, name: p.name });
    }
    return [...map.values()];
  }, [project]);

  const voices = project?.audio.voiceProfiles?.length
    ? project.audio.voiceProfiles
    : DEFAULT_VOICE_PROFILES;

  const dialogue = project?.audio.dialogue ?? [];
  const selected = dialogue.find((d) => d.id === selectedDialogueId) ?? dialogue[0] ?? null;

  if (!project) {
    return (
      <div className="p-8">
        <p className="text-[var(--muted)]">Open or create a project first.</p>
        <button className="mt-4 underline" onClick={() => setView('dashboard')} type="button">
          Back to dashboard
        </button>
      </div>
    );
  }

  const ensureAudio = () => {
    if (!project.audio.voiceProfiles?.length) {
      updateProject((p) => ({
        ...p,
        audio: {
          ...p.audio,
          voiceProfiles: structuredClone(DEFAULT_VOICE_PROFILES),
          assets: p.audio.assets ?? [],
          dialogue: p.audio.dialogue ?? [],
          tracks: p.audio.tracks ?? [],
          mix: p.audio.mix ?? {
            masterVolume: p.audio.masterVolume ?? 1,
            dialogueDuckDb: -9,
            duckingEnabled: true,
            musicFadeIn: 0.5,
            musicFadeOut: 0.5,
          },
        },
      }));
    }
  };

  const addDialogue = () => {
    ensureAudio();
    const character = characters[0];
    if (!character) {
      setPreviewNote('Add a character in Film Director or Character Studio first.');
      return;
    }
    const voice = voiceProfileForCharacter(voices, character.id);
    const duration = estimateSpeechDuration(draftText, voice?.speed ?? 1);
    const clip: DialogueClip = {
      id: createId('dlg'),
      characterId: character.id,
      text: draftText,
      voiceProfileId: voice?.id,
      start: playhead,
      duration,
      playbackRate: 1,
      volume: 1,
      language: 'en',
      emotion: 'happy',
      subtitleText: draftText,
      sceneId: project.selectedSceneId ?? project.scenes[0]?.id,
      speechSource: 'placeholder',
      lipSync: generateApproximateLipSync(draftText, duration),
    };
    updateProject((p) => ({
      ...p,
      audio: {
        ...p.audio,
        dialogue: [...(p.audio.dialogue ?? []), clip],
        subtitles: dialogueToSubtitles([...(p.audio.dialogue ?? []), clip]),
      },
    }));
    setSelectedDialogueId(clip.id);
    setPreviewNote(`Added dialogue (approximate lip-sync). Speech source: placeholder until TTS/upload.`);
  };

  const updateClip = (patch: Partial<DialogueClip>) => {
    if (!selected) return;
    updateProject((p) => {
      const next = (p.audio.dialogue ?? []).map((d) => {
        if (d.id !== selected.id) return d;
        const merged = { ...d, ...patch };
        if (patch.text || patch.duration) {
          merged.lipSync = generateApproximateLipSync(merged.text, merged.duration);
          merged.subtitleText = patch.subtitleText ?? merged.subtitleText ?? merged.text;
        }
        return merged;
      });
      return {
        ...p,
        audio: {
          ...p.audio,
          dialogue: next,
          subtitles: dialogueToSubtitles(next),
        },
      };
    });
  };

  const deleteClip = () => {
    if (!selected) return;
    updateProject((p) => {
      const next = (p.audio.dialogue ?? []).filter((d) => d.id !== selected.id);
      return {
        ...p,
        audio: { ...p.audio, dialogue: next, subtitles: dialogueToSubtitles(next) },
      };
    });
    setSelectedDialogueId(null);
  };

  const generateLipsync = () => {
    if (!selected) return;
    updateClip({
      lipSync: generateApproximateLipSync(selected.text, selected.duration),
    });
    setPreviewNote('Generated approximate text-duration lip-sync (not phoneme-aligned).');
  };

  const browserPreview = () => {
    if (!selected || typeof window === 'undefined' || !window.speechSynthesis) {
      setPreviewNote('Browser speech synthesis unavailable.');
      return;
    }
    const utter = new SpeechSynthesisUtterance(selected.text);
    const voice = voices.find((v) => v.id === selected.voiceProfileId);
    utter.rate = voice?.speed ?? 1;
    utter.pitch = voice?.pitch ?? 1;
    utter.volume = selected.volume;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
    updateClip({ speechSource: 'browser-preview' });
    setPreviewNote(
      'Browser SpeechSynthesis preview only — not a downloadable audio asset. Use MCP espeak TTS or upload for real WAV.',
    );
  };

  const onUpload = async (file: File) => {
    if (!selected) return;
    if (file.size > 25 * 1024 * 1024) {
      setPreviewNote('File too large (max 25MB).');
      return;
    }
    const assetId = createId('aud');
    const ext = file.name.includes('.') ? `.${file.name.split('.').pop()}` : '.wav';
    updateProject((p) => {
      const asset = {
        id: assetId,
        name: file.name,
        kind: 'dialogue' as const,
        mimeType: file.type || 'audio/wav',
        extension: ext,
        relativePath: `audio/${assetId}${ext}`,
        byteSize: file.size,
        duration: selected.duration,
        source: 'upload' as const,
        createdAt: new Date().toISOString(),
      };
      const next = (p.audio.dialogue ?? []).map((d) =>
        d.id === selected.id
          ? { ...d, audioAssetId: assetId, speechSource: 'recording' as const }
          : d,
      );
      return {
        ...p,
        audio: {
          ...p.audio,
          assets: [...(p.audio.assets ?? []), asset],
          dialogue: next,
        },
      };
    });
    setPreviewNote(`Attached recording metadata for ${file.name} (rights: user-owned). Browser store only.`);
  };

  const addSfx = (type: ProceduralSfxType) => {
    updateProject((p) => ({
      ...p,
      audio: {
        ...p.audio,
        clips: [
          ...p.audio.clips,
          {
            id: createId('audio'),
            name: type,
            kind: type === 'birds' || type === 'wind' || type === 'rain' || type === 'water' ? 'ambiance' : 'sfx',
            procedural: { type, duration: 1.2 },
            start: playhead,
            duration: 1.2,
            volume: 0.5,
            fadeIn: 0.05,
            fadeOut: 0.15,
            loop: false,
            muted: false,
            sceneId: p.selectedSceneId,
          },
        ],
      },
    }));
    setPreviewNote(`Placed procedural ${type} at ${playhead.toFixed(2)}s`);
  };

  const addMusicBed = () => {
    const dur = Math.max(4, project.timeline.duration || 8);
    updateProject((p) => ({
      ...p,
      audio: {
        ...p.audio,
        clips: [
          ...p.audio.clips,
          {
            id: createId('audio'),
            name: 'Background music (procedural)',
            kind: 'music',
            procedural: { type: 'bounce', duration: dur },
            start: 0,
            duration: dur,
            volume: 0.22,
            fadeIn: 0.8,
            fadeOut: 0.8,
            loop: true,
            muted: false,
          },
        ],
        mix: {
          ...{
            masterVolume: p.audio.masterVolume ?? 1,
            dialogueDuckDb: -9,
            duckingEnabled: true,
            musicFadeIn: 0.5,
            musicFadeOut: 0.5,
          },
          ...p.audio.mix,
        },
      },
    }));
    setPreviewNote('Added looping procedural music bed with dialogue ducking enabled.');
  };

  const downloadSubs = (fmt: 'srt' | 'vtt') => {
    const cues = project.audio.subtitles?.length
      ? project.audio.subtitles
      : dialogueToSubtitles(dialogue);
    const body = fmt === 'srt' ? exportSrt(cues) : exportVtt(cues);
    const blob = new Blob([body], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.metadata.name.replace(/\s+/g, '-').toLowerCase()}.${fmt}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--fg)]">
      <header className="flex flex-wrap items-center gap-3 border-b border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-3">
        <button className="brand text-lg font-extrabold" onClick={() => setView('dashboard')} type="button">
          3D Cartoon Animator Pro
        </button>
        <span className="text-sm text-[var(--muted)]">Dialogue Studio · {project.metadata.name}</span>
        <div className="ml-auto flex gap-2">
          <button className="nav-btn" onClick={() => setView('director')} type="button">
            Film Director
          </button>
          <button className="nav-btn" onClick={() => setView('studio')} type="button">
            Studio
          </button>
        </div>
      </header>

      <div className="grid flex-1 gap-4 p-4 lg:grid-cols-[280px_1fr_320px]">
        <aside className="space-y-3 rounded-lg border border-[var(--border)] bg-[var(--bg-panel)] p-3">
          <h2 className="font-semibold">Dialogue clips</h2>
          <ul className="max-h-[50vh] space-y-1 overflow-auto text-sm">
            {dialogue.map((d) => (
              <li key={d.id}>
                <button
                  className={`w-full rounded px-2 py-1.5 text-left ${
                    selected?.id === d.id ? 'bg-[var(--accent)]/20' : 'hover:bg-[var(--bg-elevated)]'
                  }`}
                  onClick={() => setSelectedDialogueId(d.id)}
                  type="button"
                >
                  <div className="truncate font-medium">{d.text}</div>
                  <div className="text-xs text-[var(--muted)]">
                    {d.start.toFixed(1)}s · {d.duration.toFixed(1)}s · {d.speechSource}
                  </div>
                </button>
              </li>
            ))}
            {dialogue.length === 0 && (
              <li className="text-xs text-[var(--muted)]">No dialogue yet.</li>
            )}
          </ul>
          <textarea
            className="w-full rounded border border-[var(--border)] bg-[var(--bg)] p-2 text-sm"
            rows={3}
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
          />
          <button className="nav-btn w-full" onClick={addDialogue} type="button">
            Add dialogue
          </button>
        </aside>

        <main className="space-y-4 rounded-lg border border-[var(--border)] bg-[var(--bg-panel)] p-4">
          <h2 className="text-xl font-semibold">Editor</h2>
          {!selected ? (
            <p className="text-sm text-[var(--muted)]">Select or add a dialogue clip.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm">
                Text
                <textarea
                  className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--bg)] p-2"
                  rows={3}
                  value={selected.text}
                  onChange={(e) => updateClip({ text: e.target.value })}
                />
              </label>
              <label className="text-sm">
                Subtitle
                <textarea
                  className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--bg)] p-2"
                  rows={3}
                  value={selected.subtitleText ?? selected.text}
                  onChange={(e) => updateClip({ subtitleText: e.target.value })}
                />
              </label>
              <label className="text-sm">
                Character
                <select
                  className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--bg)] p-2"
                  value={selected.characterId}
                  onChange={(e) => {
                    const voice = voiceProfileForCharacter(voices, e.target.value);
                    updateClip({ characterId: e.target.value, voiceProfileId: voice?.id });
                  }}
                >
                  {characters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm">
                Voice profile
                <select
                  className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--bg)] p-2"
                  value={selected.voiceProfileId ?? ''}
                  onChange={(e) => updateClip({ voiceProfileId: e.target.value })}
                >
                  {voices.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({v.provider})
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm">
                Start (s)
                <input
                  className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--bg)] p-2"
                  type="number"
                  step="0.1"
                  value={selected.start}
                  onChange={(e) => updateClip({ start: Number(e.target.value) })}
                />
              </label>
              <label className="text-sm">
                Duration (s)
                <input
                  className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--bg)] p-2"
                  type="number"
                  step="0.1"
                  value={selected.duration}
                  onChange={(e) => updateClip({ duration: Number(e.target.value) })}
                />
              </label>
              <label className="text-sm">
                Emotion
                <select
                  className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--bg)] p-2"
                  value={selected.emotion}
                  onChange={(e) => updateClip({ emotion: e.target.value as DialogueEmotion })}
                >
                  {EMOTIONS.map((e) => (
                    <option key={e} value={e}>
                      {e}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm">
                Volume
                <input
                  className="mt-1 w-full"
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={selected.volume}
                  onChange={(e) => updateClip({ volume: Number(e.target.value) })}
                />
              </label>
              <div className="sm:col-span-2 flex flex-wrap gap-2">
                <button className="nav-btn" onClick={browserPreview} type="button">
                  Browser preview
                </button>
                <button className="nav-btn" onClick={generateLipsync} type="button">
                  Generate lip-sync
                </button>
                <button className="nav-btn" onClick={() => fileRef.current?.click()} type="button">
                  Upload recording
                </button>
                <button className="nav-btn" onClick={deleteClip} type="button">
                  Delete
                </button>
                <input
                  ref={fileRef}
                  className="hidden"
                  type="file"
                  accept="audio/wav,audio/mpeg,audio/ogg,audio/mp4,.wav,.mp3,.ogg,.m4a"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void onUpload(f);
                  }}
                />
              </div>
              <p className="sm:col-span-2 text-xs text-[var(--muted)]">
                Lip-sync method: {selected.lipSync?.method ?? 'none'} · events:{' '}
                {selected.lipSync?.events?.length ?? 0} · {selected.lipSync?.notes}
              </p>
            </div>
          )}

          <section className="border-t border-[var(--border)] pt-4">
            <h3 className="mb-2 font-semibold">Timeline audio</h3>
            <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
              <span>Playhead</span>
              <input
                type="range"
                min={0}
                max={Math.max(1, project.timeline.duration || 20)}
                step={0.05}
                value={playhead}
                onChange={(e) => setPlayhead(Number(e.target.value))}
              />
              <span>{playhead.toFixed(2)}s</span>
            </div>
            <div className="space-y-1 text-xs">
              {(project.audio.clips ?? []).map((c) => (
                <div key={c.id} className="flex justify-between rounded bg-[var(--bg)] px-2 py-1">
                  <span>
                    [{c.kind}] {c.name}
                  </span>
                  <span>
                    {c.start.toFixed(1)}–{(c.start + c.duration).toFixed(1)}s · vol {c.volume}
                  </span>
                </div>
              ))}
              {dialogue.map((d) => (
                <div key={d.id} className="flex justify-between rounded bg-[var(--accent)]/10 px-2 py-1">
                  <span>[dialogue] {d.text.slice(0, 40)}</span>
                  <span>
                    {d.start.toFixed(1)}–{(d.start + d.duration).toFixed(1)}s
                  </span>
                </div>
              ))}
            </div>
          </section>
        </main>

        <aside className="space-y-4 rounded-lg border border-[var(--border)] bg-[var(--bg-panel)] p-3">
          <div>
            <h2 className="font-semibold">SFX library</h2>
            <p className="mb-2 text-xs text-[var(--muted)]">Procedural only — no copyrighted samples.</p>
            <div className="flex flex-wrap gap-1">
              {SFX_TYPES.map((t) => (
                <button key={t} className="nav-btn text-xs" onClick={() => addSfx(t)} type="button">
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div>
            <h2 className="font-semibold">Music</h2>
            <button className="nav-btn mt-2 w-full" onClick={addMusicBed} type="button">
              Add procedural bed + ducking
            </button>
          </div>
          <div>
            <h2 className="font-semibold">Subtitles</h2>
            <div className="mt-2 flex gap-2">
              <button className="nav-btn" onClick={() => downloadSubs('srt')} type="button">
                Export SRT
              </button>
              <button className="nav-btn" onClick={() => downloadSubs('vtt')} type="button">
                Export VTT
              </button>
            </div>
          </div>
          <div>
            <h2 className="font-semibold">Mixer</h2>
            <label className="mt-2 block text-sm">
              Master volume
              <input
                className="w-full"
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={project.audio.mix?.masterVolume ?? project.audio.masterVolume ?? 1}
                onChange={(e) =>
                  updateProject((p) => ({
                    ...p,
                    audio: {
                      ...p.audio,
                      masterVolume: Number(e.target.value),
                      mix: {
                        masterVolume: Number(e.target.value),
                        dialogueDuckDb: p.audio.mix?.dialogueDuckDb ?? -9,
                        duckingEnabled: p.audio.mix?.duckingEnabled ?? true,
                        musicFadeIn: p.audio.mix?.musicFadeIn ?? 0.5,
                        musicFadeOut: p.audio.mix?.musicFadeOut ?? 0.5,
                      },
                    },
                  }))
                }
              />
            </label>
            <label className="mt-2 flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={project.audio.mix?.duckingEnabled ?? true}
                onChange={(e) =>
                  updateProject((p) => ({
                    ...p,
                    audio: {
                      ...p.audio,
                      mix: {
                        masterVolume: p.audio.mix?.masterVolume ?? 1,
                        dialogueDuckDb: p.audio.mix?.dialogueDuckDb ?? -9,
                        duckingEnabled: e.target.checked,
                        musicFadeIn: p.audio.mix?.musicFadeIn ?? 0.5,
                        musicFadeOut: p.audio.mix?.musicFadeOut ?? 0.5,
                      },
                    },
                  }))
                }
              />
              Dialogue ducking
            </label>
          </div>
          <p className="text-xs text-[var(--muted)]">{previewNote || status}</p>
        </aside>
      </div>
    </div>
  );
}
