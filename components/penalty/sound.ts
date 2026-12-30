// Small synthesised sounds, so there are no audio files to load. Off until the visitor asks.
let audio: AudioContext | null = null;
let on = false;

export function setSound(next: boolean) {
  on = next;
  if (on) {
    audio ??= new AudioContext();
    void audio.resume();
  }
}

function tone(from: number, to: number, length: number, type: OscillatorType, volume: number, wait = 0) {
  if (!on || !audio) return;
  const start = audio.currentTime + wait;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, start);
  osc.frequency.exponentialRampToValueAtTime(to, start + length);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(gain).connect(audio.destination);
  osc.start(start);
  osc.stop(start + length);
}

function crowd(length: number, volume: number, pitch: number) {
  if (!on || !audio) return;
  const buffer = audio.createBuffer(1, audio.sampleRate * length, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.sin((i / data.length) * Math.PI);
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const gain = audio.createGain();
  source.buffer = buffer;
  filter.type = "bandpass";
  filter.frequency.value = pitch;
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(audio.destination);
  source.start();
}

export const sounds = {
  whistle: () => tone(2100, 2300, 0.22, "square", 0.025),
  kick: () => tone(190, 50, 0.13, "sine", 0.35),
  goal: (n: number) => {
    const root = 392 * 2 ** (Math.min(n, 12) / 12);
    [1, 1.25, 1.5].forEach((k, i) => tone(root * k, root * k, 0.16, "square", 0.03, i * 0.07));
    crowd(n % 5 ? 0.7 : 1.6, n % 5 ? 0.12 : 0.28, 1100);
  },
  save: () => {
    tone(160, 70, 0.16, "triangle", 0.3);
    crowd(0.9, 0.12, 420);
  },
  post: () => {
    tone(980, 940, 0.5, "triangle", 0.16);
    crowd(0.9, 0.12, 420);
  },
  miss: () => {
    tone(330, 150, 0.4, "square", 0.025);
    crowd(0.9, 0.1, 420);
  }
};
