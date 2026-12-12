import { timeline, totalSeconds } from './shared/script';

export const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

/** Relógio do teleprompter: a linha de leitura percorre as frases no ritmo de 2,7 palavras por segundo. */
export function createReader(sentences: () => string[], options: { loop?: boolean } = {}) {
  let t = $state(0);
  let playing = $state(false);
  let started = $state(false);
  let speed = $state(1);
  const slots = $derived(timeline(sentences()));
  const total = $derived(totalSeconds(sentences()));
  const active = $derived(
    started ? slots.findIndex((s) => t >= s.start && t < s.start + s.duration) : -1,
  );
  let frame = 0;
  let last = 0;
  let restart: ReturnType<typeof setTimeout> | undefined;

  function step(now: number): void {
    t += ((now - last) / 1000) * speed;
    last = now;
    if (t >= total) {
      stop();
      if (options.loop) restart = setTimeout(play, 900);
      return;
    }
    frame = requestAnimationFrame(step);
  }

  function play(): void {
    if (playing) return;
    started = true;
    playing = true;
    last = performance.now();
    frame = requestAnimationFrame(step);
  }

  function pause(): void {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    playing = false;
  }

  function stop(): void {
    pause();
    clearTimeout(restart);
    t = 0;
    started = false;
  }

  function seek(seconds: number): void {
    started = true;
    t = Math.max(0, Math.min(total - 0.01, seconds));
    last = performance.now();
  }

  return {
    get t() {
      return t;
    },
    get total() {
      return total;
    },
    get slots() {
      return slots;
    },
    get active() {
      return active;
    },
    get playing() {
      return playing;
    },
    get started() {
      return started;
    },
    get speed() {
      return speed;
    },
    set speed(value: number) {
      speed = value;
    },
    play,
    pause,
    stop,
    seek,
    seekSentence: (index: number) => seek(slots[index]?.start ?? 0),
    restart: () => {
      const wasPlaying = playing;
      stop();
      if (wasPlaying) play();
    },
    destroy: stop,
  };
}

export type Reader = ReturnType<typeof createReader>;
