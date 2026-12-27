import type { Timeline } from '@cartoon/shared-types';
import { frameToTime, timeToFrame, totalFrames } from './interpolate.js';

export type PlaybackState = 'stopped' | 'playing' | 'paused';

export class TimelineController {
  private playhead = 0;
  private state: PlaybackState = 'stopped';
  private lastTickMs: number | null = null;

  constructor(private timeline: Timeline) {}

  getTimeline(): Timeline {
    return this.timeline;
  }

  setTimeline(timeline: Timeline): void {
    this.timeline = timeline;
    this.playhead = Math.min(this.playhead, timeline.duration);
  }

  getPlayhead(): number {
    return this.playhead;
  }

  getState(): PlaybackState {
    return this.state;
  }

  getFps(): number {
    return this.timeline.fps;
  }

  getFrame(): number {
    return timeToFrame(this.playhead, this.timeline.fps);
  }

  getTotalFrames(): number {
    return totalFrames(this.timeline.duration, this.timeline.fps);
  }

  play(): void {
    this.state = 'playing';
    this.lastTickMs = null;
  }

  pause(): void {
    this.state = 'paused';
    this.lastTickMs = null;
  }

  stop(): void {
    this.state = 'stopped';
    this.playhead = 0;
    this.lastTickMs = null;
  }

  scrub(time: number): void {
    this.playhead = Math.min(Math.max(0, time), this.timeline.duration);
  }

  scrubToFrame(frame: number): void {
    this.scrub(frameToTime(frame, this.timeline.fps));
  }

  step(frames = 1): void {
    this.scrubToFrame(this.getFrame() + frames);
  }

  tick(nowMs: number): number {
    if (this.state !== 'playing') {
      this.lastTickMs = nowMs;
      return this.playhead;
    }
    if (this.lastTickMs === null) {
      this.lastTickMs = nowMs;
      return this.playhead;
    }
    const dt = (nowMs - this.lastTickMs) / 1000;
    this.lastTickMs = nowMs;
    this.playhead += dt;
    if (this.playhead >= this.timeline.duration) {
      this.playhead = this.timeline.duration;
      this.state = 'paused';
    }
    return this.playhead;
  }
}
