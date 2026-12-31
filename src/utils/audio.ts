// Subtle synthesized tactile audio for breaking the wax seal, unfolding paper,
// and playing built-in ambient cinematic soundscapes with zero external MP3 failures.

export function playWaxCrackSound() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // Short crisp snap burst (wax fracture)
    const bufferSize = Math.floor(ctx.sampleRate * 0.14);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.exp(-i / (bufferSize * 0.16));
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = "bandpass";
    bandpass.frequency.setValueAtTime(1600, now);
    bandpass.Q.setValueAtTime(2.4, now);

    const crackGain = ctx.createGain();
    crackGain.gain.setValueAtTime(0.18, now);
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    noise.connect(bandpass);
    bandpass.connect(crackGain);
    crackGain.connect(ctx.destination);
    noise.start(now);

    // Subtle soft paper unfold swoosh slightly after
    const paperSize = Math.floor(ctx.sampleRate * 0.42);
    const paperBuffer = ctx.createBuffer(1, paperSize, ctx.sampleRate);
    const pData = paperBuffer.getChannelData(0);
    for (let i = 0; i < paperSize; i++) {
      const t = i / paperSize;
      const env = Math.sin(t * Math.PI) * 0.4;
      pData[i] = (Math.random() * 2 - 1) * env;
    }

    const paperNoise = ctx.createBufferSource();
    paperNoise.buffer = paperBuffer;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.setValueAtTime(680, now + 0.12);
    lowpass.frequency.linearRampToValueAtTime(1150, now + 0.35);

    const paperGain = ctx.createGain();
    paperGain.gain.setValueAtTime(0.001, now + 0.12);
    paperGain.gain.linearRampToValueAtTime(0.07, now + 0.24);
    paperGain.gain.exponentialRampToValueAtTime(0.001, now + 0.54);

    paperNoise.connect(lowpass);
    lowpass.connect(paperGain);
    paperGain.connect(ctx.destination);
    paperNoise.start(now + 0.12);

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 900);
  } catch {
    // Gracefully ignore audio context failures
  }
}

export interface AmbientController {
  stop: () => void;
  setVolume: (vol: number) => void;
}

const CHORD_SEQUENCES: Record<string, number[][]> = {
  "preset:piano": [
    [220.0, 261.63, 329.63, 392.0], // Am7
    [174.61, 220.0, 261.63, 329.63], // Fmaj7
    [196.0, 246.94, 293.66, 392.0], // G6
    [164.81, 196.0, 246.94, 329.63], // Em7
  ],
  "preset:nocturne": [
    [146.83, 220.0, 261.63, 349.23], // Dm7
    [130.81, 196.0, 246.94, 329.63], // Cmaj7
    [116.54, 174.61, 220.0, 293.66], // Bbmaj7
    [110.0, 164.81, 220.0, 261.63], // Am
  ],
  "preset:strings": [
    [196.0, 293.66, 392.0, 493.88], // G
    [164.81, 246.94, 329.63, 392.0], // Em
    [130.81, 196.0, 261.63, 329.63], // C
    [146.83, 220.0, 293.66, 369.99], // D
  ],
};

export function startAmbientPreset(presetId: string, targetVolume = 0.28): AmbientController | null {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    const chords = CHORD_SEQUENCES[presetId] ?? CHORD_SEQUENCES["preset:piano"];
    const ctx = new AudioCtx();
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.001, ctx.currentTime);
    masterGain.gain.linearRampToValueAtTime(targetVolume, ctx.currentTime + 2.2);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(presetId === "preset:strings" ? 950 : 1450, ctx.currentTime);
    filter.Q.setValueAtTime(0.6, ctx.currentTime);

    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    let step = 0;
    let stopped = false;

    const playChord = () => {
      if (stopped || ctx.state === "closed") return;
      const now = ctx.currentTime;
      const notes = chords[step % chords.length];
      step += 1;

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const noteGain = ctx.createGain();

        if (presetId === "preset:strings") {
          osc.type = "triangle";
          const delay = idx * 0.08;
          noteGain.gain.setValueAtTime(0.0001, now + delay);
          noteGain.gain.linearRampToValueAtTime(0.085, now + delay + 1.8);
          noteGain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 5.6);
          osc.frequency.setValueAtTime(freq, now + delay);
          osc.connect(noteGain);
          noteGain.connect(filter);
          osc.start(now + delay);
          osc.stop(now + delay + 5.8);
        } else if (presetId === "preset:nocturne") {
          osc.type = "sine";
          const delay = idx * 0.48;
          noteGain.gain.setValueAtTime(0.0001, now + delay);
          noteGain.gain.linearRampToValueAtTime(0.11, now + delay + 0.14);
          noteGain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 4.4);
          osc.frequency.setValueAtTime(freq, now + delay);
          osc.connect(noteGain);
          noteGain.connect(filter);
          osc.start(now + delay);
          osc.stop(now + delay + 4.6);
        } else {
          // Gentle piano arpeggio
          osc.type = idx % 2 === 0 ? "triangle" : "sine";
          const delay = idx * 0.36;
          noteGain.gain.setValueAtTime(0.0001, now + delay);
          noteGain.gain.linearRampToValueAtTime(0.1, now + delay + 0.06);
          noteGain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 3.8);
          osc.frequency.setValueAtTime(freq, now + delay);
          osc.connect(noteGain);
          noteGain.connect(filter);
          osc.start(now + delay);
          osc.stop(now + delay + 4.0);
        }
      });
    };

    playChord();
    const intervalId = window.setInterval(playChord, presetId === "preset:strings" ? 4800 : 4200);

    return {
      stop: () => {
        if (stopped) return;
        stopped = true;
        window.clearInterval(intervalId);
        try {
          const now = ctx.currentTime;
          masterGain.gain.cancelScheduledValues(now);
          masterGain.gain.setValueAtTime(masterGain.gain.value, now);
          masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.45);
          setTimeout(() => {
            ctx.close().catch(() => {});
          }, 550);
        } catch {
          ctx.close().catch(() => {});
        }
      },
      setVolume: (vol: number) => {
        try {
          masterGain.gain.linearRampToValueAtTime(vol, ctx.currentTime + 0.5);
        } catch {
          // ignore
        }
      },
    };
  } catch {
    return null;
  }
}

export async function fileToDataUrl(file: File): Promise<string> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("read_failed"));
    reader.readAsDataURL(file);
  });

  // Skip compression for animated GIFs or already-small files (< 450KB)
  if (file.type === "image/gif" || file.size < 450 * 1024) {
    return rawDataUrl;
  }

  // Gently resize/compress larger photos so they work smoothly on Vercel/serverless KV
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("img_decode_failed"));
      el.src = rawDataUrl;
    });

    const maxDim = 1080;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return rawDataUrl;

    ctx.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL("image/jpeg", 0.82);
  } catch {
    return rawDataUrl;
  }
}
