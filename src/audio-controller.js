// ---------------------------------------------------------------------------
// AudioController — plays synthesized preset motifs (no bundled audio files).
// Adapted from the Turnaround build; kept minimal for the line-art version.
// ---------------------------------------------------------------------------
export class AudioController {
  constructor() {
    this.audioContext = null;
    this.currentOscillator = null;
    this.currentTimeout = null;
    this.currentSequence = null;
    this.currentSequenceIndex = 0;
    this.currentPresetId = null;
    this.isPlaying = false;
  }

  async togglePreset(preset) {
    if (this.isPlaying && this.currentPresetId === preset.id) {
      this.stop();
      return false;
    }

    this.stop();
    this.currentPresetId = preset.id;
    this.currentSequence = preset.sequence;
    this.currentSequenceIndex = 0;
    await this.ensureContext();
    this.isPlaying = true;
    this.playNextNote();
    return true;
  }

  stop() {
    this.isPlaying = false;
    this.currentPresetId = null;

    if (this.currentOscillator) {
      try {
        this.currentOscillator.stop();
        this.currentOscillator.disconnect();
      } catch {
        /* already stopped */
      }
      this.currentOscillator = null;
    }

    if (this.currentTimeout) {
      window.clearTimeout(this.currentTimeout);
      this.currentTimeout = null;
    }
  }

  async ensureContext() {
    if (!this.audioContext) {
      this.audioContext = new AudioContext();
    }
    if (this.audioContext.state === "suspended") {
      await this.audioContext.resume();
    }
  }

  playNextNote() {
    if (!this.isPlaying || !this.currentSequence || !this.audioContext) {
      return;
    }

    const note = this.currentSequence[this.currentSequenceIndex];
    const now = this.audioContext.currentTime;
    const gainNode = this.audioContext.createGain();
    const oscillator = this.audioContext.createOscillator();
    oscillator.type = note.type;
    oscillator.frequency.setValueAtTime(note.frequency, now);
    gainNode.gain.setValueAtTime(0.0001, now);
    gainNode.gain.exponentialRampToValueAtTime(note.gain, now + 0.02);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + note.duration);
    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + note.duration + 0.02);
    this.currentOscillator = oscillator;

    const durationMs = note.duration * 1000;
    this.currentSequenceIndex =
      (this.currentSequenceIndex + 1) % this.currentSequence.length;
    this.currentTimeout = window.setTimeout(() => this.playNextNote(), durationMs);
  }
}
