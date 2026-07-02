// ---------------------------------------------------------------------------
// AudioController — plays one synthesized motif on loop (no bundled files).
// ---------------------------------------------------------------------------
export class AudioController {
  constructor(sequence) {
    this.sequence = sequence;
    this.audioContext = null;
    this.oscillator = null;
    this.timeout = null;
    this.index = 0;
    this.isPlaying = false;
  }

  async toggle() {
    if (this.isPlaying) {
      this.stop();
      return false;
    }
    await this.ensureContext();
    this.isPlaying = true;
    this.index = 0;
    this.playNext();
    return true;
  }

  stop() {
    this.isPlaying = false;
    if (this.oscillator) {
      try {
        this.oscillator.stop();
        this.oscillator.disconnect();
      } catch {
        /* already stopped */
      }
      this.oscillator = null;
    }
    if (this.timeout) {
      clearTimeout(this.timeout);
      this.timeout = null;
    }
  }

  async ensureContext() {
    if (!this.audioContext) this.audioContext = new AudioContext();
    if (this.audioContext.state === "suspended") await this.audioContext.resume();
  }

  playNext() {
    if (!this.isPlaying || !this.audioContext) return;
    const note = this.sequence[this.index];
    const now = this.audioContext.currentTime;
    const gain = this.audioContext.createGain();
    const osc = this.audioContext.createOscillator();
    osc.type = note.type;
    osc.frequency.setValueAtTime(note.frequency, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(note.gain, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + note.duration);
    osc.connect(gain);
    gain.connect(this.audioContext.destination);
    osc.start(now);
    osc.stop(now + note.duration + 0.02);
    this.oscillator = osc;
    this.index = (this.index + 1) % this.sequence.length;
    this.timeout = setTimeout(() => this.playNext(), note.duration * 1000);
  }
}
