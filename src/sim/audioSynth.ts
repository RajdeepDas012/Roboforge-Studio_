/**
 * Zero-dependency Web Audio API synthesizer for robotics simulation telemetry:
 * - Continuous DC geared motor whirring / quadcopter brushless rotor wash
 * - Distance-modulated ultrasonic HC-SR04 ping tones
 * - Velocity-scaled collision & obstacle crash synthesis
 */

export interface AudioFrameInput {
  active: boolean;
  robotKind: 'car' | 'drone';
  motorLeft: number; // -100..100
  motorRight: number; // -100..100
  throttles: [number, number, number, number]; // 0..100
  ultrasonicCm: number; // 2..400
  speedMs: number;
  simTime: number;
}

export class RobotAudioSynth {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  // Continuous motor / rotor nodes
  private motorOscA: OscillatorNode | null = null;
  private motorOscB: OscillatorNode | null = null;
  private motorLfo: OscillatorNode | null = null;
  private motorLfoGain: GainNode | null = null;
  private motorFilter: BiquadFilterNode | null = null;
  private motorGain: GainNode | null = null;

  private rotorNoise: AudioBufferSourceNode | null = null;
  private rotorFilter: BiquadFilterNode | null = null;
  private rotorGain: GainNode | null = null;

  private enabled = true;
  private volume = 0.55;
  private initialized = false;
  private disposed = false;

  private lastPingMs = 0;
  private lastCrashMs = 0;

  private ensureContext(): AudioContext | null {
    if (this.disposed) return null;
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }

    if (!this.initialized && this.ctx) {
      this.setupGraph(this.ctx);
      this.initialized = true;
    }

    return this.ctx;
  }

  private setupGraph(ctx: AudioContext) {
    // Master output limiter-friendly gain
    const master = ctx.createGain();
    master.gain.value = this.enabled ? this.volume : 0;
    master.connect(ctx.destination);
    this.masterGain = master;

    // Reusable 2s white noise buffer for rotor wash and collision crunch
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * 2));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;

    // Continuous dual-oscillator motor / rotor synth
    const oscA = ctx.createOscillator();
    oscA.type = 'sawtooth';
    oscA.frequency.value = 65;

    const oscB = ctx.createOscillator();
    oscB.type = 'triangle';
    oscB.frequency.value = 130;

    // Subtle LFO modulates motor pitch slightly for geared/rotor texture
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 14;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 2.5;
    lfo.connect(lfoGain);
    lfoGain.connect(oscA.frequency);

    const motorFilter = ctx.createBiquadFilter();
    motorFilter.type = 'lowpass';
    motorFilter.frequency.value = 280;
    motorFilter.Q.value = 3.2;

    const motorGain = ctx.createGain();
    motorGain.gain.value = 0;

    oscA.connect(motorFilter);
    oscB.connect(motorFilter);
    motorFilter.connect(motorGain);
    motorGain.connect(master);

    oscA.start();
    oscB.start();
    lfo.start();

    this.motorOscA = oscA;
    this.motorOscB = oscB;
    this.motorLfo = lfo;
    this.motorLfoGain = lfoGain;
    this.motorFilter = motorFilter;
    this.motorGain = motorGain;

    // Looping bandpass-filtered noise for drone propeller air wash / rover tire hiss
    const rotorNoise = ctx.createBufferSource();
    rotorNoise.buffer = buffer;
    rotorNoise.loop = true;

    const rotorFilter = ctx.createBiquadFilter();
    rotorFilter.type = 'bandpass';
    rotorFilter.frequency.value = 420;
    rotorFilter.Q.value = 1.4;

    const rotorGain = ctx.createGain();
    rotorGain.gain.value = 0;

    rotorNoise.connect(rotorFilter);
    rotorFilter.connect(rotorGain);
    rotorGain.connect(master);
    rotorNoise.start();

    this.rotorNoise = rotorNoise;
    this.rotorFilter = rotorFilter;
    this.rotorGain = rotorGain;
  }

  /** Unlock AudioContext after any user gesture (play button, mute toggle, key press). */
  public unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {
        // Autoplay blocked until next gesture
      });
    }
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (enabled) {
      this.unlock();
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(enabled ? this.volume : 0, now, 0.04);
    }
    if (!enabled) {
      this.silenceContinuous();
    }
  }

  public setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.ctx && this.masterGain && this.enabled) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
  }

  public silenceContinuous(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.motorGain?.gain.setTargetAtTime(0, now, 0.06);
    this.rotorGain?.gain.setTargetAtTime(0, now, 0.06);
  }

  /** Update continuous motor/rotor whirring and schedule proximity ultrasonic pings. */
  public updateFrame(input: AudioFrameInput): void {
    if (!this.enabled || !input.active || this.disposed) {
      this.silenceContinuous();
      return;
    }

    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    if (input.robotKind === 'car') {
      const leftAbs = Math.min(100, Math.abs(input.motorLeft)) / 100;
      const rightAbs = Math.min(100, Math.abs(input.motorRight)) / 100;
      const duty = (leftAbs + rightAbs) * 0.5;
      const diff = Math.abs(input.motorLeft - input.motorRight) / 200;

      // Geared DC BO motor pitch curve: 48 Hz hum up to 235 Hz whine
      const baseFreq = 48 + duty * 165 + diff * 28;
      const harmonicFreq = baseFreq * 2.02 + Math.min(20, input.speedMs * 3.5);
      const filterCut = 200 + duty * 920 + diff * 220;
      const targetGain = duty > 0.02 ? 0.028 + duty * 0.085 : 0;

      this.motorOscA?.frequency.setTargetAtTime(baseFreq, now, 0.05);
      this.motorOscB?.frequency.setTargetAtTime(harmonicFreq, now, 0.05);
      this.motorLfo?.frequency.setTargetAtTime(9 + duty * 22, now, 0.06);
      this.motorLfoGain?.gain.setTargetAtTime(1.5 + duty * 5.0, now, 0.06);
      this.motorFilter?.frequency.setTargetAtTime(filterCut, now, 0.06);
      this.motorGain?.gain.setTargetAtTime(targetGain, now, 0.06);

      // Subtle tire/gearbox air texture proportional to speed
      const rollFactor = Math.min(1, input.speedMs / 4.5);
      this.rotorFilter?.frequency.setTargetAtTime(280 + rollFactor * 680, now, 0.08);
      this.rotorGain?.gain.setTargetAtTime(rollFactor * 0.028, now, 0.08);
    } else {
      // Quadcopter brushless rotors: higher harmonic buzz + strong airflow wash
      const avgThrottle =
        (input.throttles[0] + input.throttles[1] + input.throttles[2] + input.throttles[3]) / 400;
      const t = Math.max(0, Math.min(1, avgThrottle));
      const spread =
        (Math.max(...input.throttles) - Math.min(...input.throttles)) / 100;

      const baseFreq = 95 + t * 290;
      const harmonicFreq = baseFreq * 1.99 + spread * 36;
      const targetMotorGain = t > 0.03 ? 0.02 + t * 0.07 : 0;

      this.motorOscA?.frequency.setTargetAtTime(baseFreq, now, 0.05);
      this.motorOscB?.frequency.setTargetAtTime(harmonicFreq, now, 0.05);
      this.motorLfo?.frequency.setTargetAtTime(22 + t * 38, now, 0.05);
      this.motorLfoGain?.gain.setTargetAtTime(2.0 + t * 8.0 + spread * 6, now, 0.05);
      this.motorFilter?.frequency.setTargetAtTime(340 + t * 1400, now, 0.06);
      this.motorGain?.gain.setTargetAtTime(targetMotorGain, now, 0.06);

      // Airflow prop wash noise
      this.rotorFilter?.frequency.setTargetAtTime(240 + t * 980, now, 0.07);
      this.rotorGain?.gain.setTargetAtTime(t > 0.03 ? 0.015 + t * 0.11 : 0, now, 0.07);
    }

    // Distance-modulated HC-SR04 ultrasonic ping pulse
    this.maybeTriggerUltrasonicPing(input.ultrasonicCm);
  }

  private maybeTriggerUltrasonicPing(distanceCm: number): void {
    const nowMs = performance.now();
    // Stay calm when no obstacle is within 240 cm
    if (distanceCm > 240) return;

    // Interval tightens as obstacle closes in: 240cm -> ~1250ms, 10cm -> ~150ms
    const norm = Math.max(0, Math.min(1, (distanceCm - 10) / 230));
    const intervalMs = 150 + norm * norm * 1100;

    if (nowMs - this.lastPingMs >= intervalMs) {
      this.lastPingMs = nowMs;
      this.playUltrasonicPing(distanceCm);
    }
  }

  /** Play a single clean HC-SR04 proximity ping tone scaled by distance. */
  public playUltrasonicPing(distanceCm = 80): void {
    if (!this.enabled || this.disposed) return;
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const clamped = Math.max(2, Math.min(400, distanceCm));
    // Closer obstacles trigger higher-pitched, slightly louder pings
    const closeness = 1 - Math.min(1, clamped / 260);
    const freq = 1150 + closeness * 1650;
    const peakGain = 0.025 + closeness * 0.065;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.06, now + 0.045);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peakGain, now + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

    osc.connect(env);
    env.connect(master);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  /** Synthesize a physical chassis/wall/box collision crash scaled by impact speed. */
  public playCollision(impactSpeedMs = 1.5): void {
    if (!this.enabled || this.disposed) return;
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || ctx.state !== 'running') return;

    const nowMs = performance.now();
    if (nowMs - this.lastCrashMs < 190) return;
    this.lastCrashMs = nowMs;

    const now = ctx.currentTime;
    const intensity = Math.max(0.22, Math.min(1.0, impactSpeedMs / 4.2));

    // 1. Low body thud (rapid downward pitch sweep)
    const thudOsc = ctx.createOscillator();
    thudOsc.type = 'triangle';
    thudOsc.frequency.setValueAtTime(110 + intensity * 55, now);
    thudOsc.frequency.exponentialRampToValueAtTime(34, now + 0.19);

    const thudGain = ctx.createGain();
    thudGain.gain.setValueAtTime(0.001, now);
    thudGain.gain.linearRampToValueAtTime(0.26 * intensity, now + 0.005);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    thudOsc.connect(thudGain);
    thudGain.connect(master);
    thudOsc.start(now);
    thudOsc.stop(now + 0.24);

    // 2. Filtered noise crunch burst
    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(460 + intensity * 720, now);
      filter.frequency.exponentialRampToValueAtTime(190, now + 0.2);
      filter.Q.value = 0.85;

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.linearRampToValueAtTime(0.22 * intensity, now + 0.004);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16 + intensity * 0.14);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(master);
      noise.start(now);
      noise.stop(now + 0.32);
    }

    // 3. Subtle metallic ring for hard impacts
    if (intensity > 0.45) {
      const clang = ctx.createOscillator();
      clang.type = 'square';
      clang.frequency.setValueAtTime(490 + intensity * 210, now);
      clang.frequency.exponentialRampToValueAtTime(280, now + 0.14);

      const clangFilter = ctx.createBiquadFilter();
      clangFilter.type = 'bandpass';
      clangFilter.frequency.value = 900;
      clangFilter.Q.value = 3.0;

      const clangGain = ctx.createGain();
      clangGain.gain.setValueAtTime(0.0001, now);
      clangGain.gain.linearRampToValueAtTime(0.055 * intensity, now + 0.004);
      clangGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

      clang.connect(clangFilter);
      clangFilter.connect(clangGain);
      clangGain.connect(master);
      clang.start(now);
      clang.stop(now + 0.18);
    }
  }

  public dispose(): void {
    this.disposed = true;
    try {
      this.motorOscA?.stop();
      this.motorOscB?.stop();
      this.motorLfo?.stop();
      this.rotorNoise?.stop();
    } catch {
      // Ignore already stopped oscillators
    }
    this.motorOscA = null;
    this.motorOscB = null;
    this.motorLfo = null;
    this.motorLfoGain = null;
    this.motorFilter = null;
    this.motorGain = null;
    this.rotorNoise = null;
    this.rotorFilter = null;
    this.rotorGain = null;
    this.masterGain = null;
    this.noiseBuffer = null;
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.initialized = false;
  }
}
