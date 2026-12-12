<script lang="ts">
  import { onMount } from 'svelte';
  import { REDUCED_MOTION, createReader } from '$lib/reader.svelte';
  import { MAX_SECONDS, countWords, formatClock, hasGap } from '$lib/shared/script';
  import ScriptLines from './ScriptLines.svelte';
  import SelectBox from './SelectBox.svelte';

  let { sentences, onactive }: { sentences: string[]; onactive?: (index: number) => void } =
    $props();
  const reader = createReader(() => sentences);
  let prompter: HTMLDivElement | undefined = $state();
  let lines = $state<HTMLElement[]>([]);
  let reduced = $state(false);
  let flash = $state(false);
  const words = $derived(sentences.reduce((sum, s) => sum + countWords(s), 0));
  const seconds = $derived(Math.round(reader.total));
  const fits = $derived(reader.total <= MAX_SECONDS);

  const offset = $derived.by(() => {
    const line = lines[reader.active];
    if (!line || !prompter || reduced) return 0;
    return -Math.max(0, line.offsetTop - prompter.clientHeight * 0.3);
  });

  $effect(() => onactive?.(reader.active));

  onMount(() => {
    reduced = matchMedia(REDUCED_MOTION).matches;
    return () => reader.destroy();
  });

  /** Vai até a primeira lacuna, pausa e a destaca. Devolve false quando não há lacuna. */
  export function showGap(): boolean {
    const index = sentences.findIndex(hasGap);
    if (index < 0) return false;
    reader.seekSentence(index);
    reader.pause();
    flash = true;
    setTimeout(() => (flash = false), 1800);
    prompter?.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
    return true;
  }

  export function playFromStart(): void {
    reader.stop();
    if (!reduced) reader.play();
  }

  export function pauseReading(): void {
    reader.pause();
  }

  function toggle(): void {
    if (reader.playing) reader.pause();
    else reader.play();
  }
</script>

<div class="work-l">
  <div class="clock">
    <div class="time num" aria-label="Relógio de leitura">
      <b>{formatClock(reader.t)}</b> <span>/ {formatClock(reader.total)}</span>
    </div>
    <div class="ctrl">
      {#if !reduced}
        <button class="btn btn-sm" type="button" onclick={toggle}
          >{reader.playing ? 'Pausar' : reader.started ? 'Continuar' : 'Ler em ritmo real'}</button
        >
      {/if}
      <button
        class="icon-btn btn-restart"
        type="button"
        aria-label="Reiniciar leitura"
        title="Reiniciar leitura"
        onclick={reader.restart}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"
          ><path d="M4 5v5h5M4.6 14a8 8 0 1 0 1.9-8.3L4 10" /></svg
        >
      </button>
      <label class="speed">
        <span class="sr">Velocidade da leitura</span>
        <SelectBox
          label="Velocidade da leitura"
          bind:value={reader.speed}
          options={[
            { value: 0.75, label: '0,75×' },
            { value: 1, label: '1×' },
            { value: 1.25, label: '1,25×' },
            { value: 1.5, label: '1,5×' },
          ]}
        />
      </label>
    </div>
    <div class="scrub">
      <div class="bar" aria-hidden="true">
        <i style="transform:scaleX({Math.min(1, reader.t / (reader.total || 1))})"></i>
      </div>
      <div
        class="scrub-slider"
        role="slider"
        tabindex="0"
        aria-label="Posição da leitura"
        aria-valuemin="0"
        aria-valuemax={Math.round(reader.total)}
        aria-valuenow={Math.round(reader.t)}
        aria-valuetext="{formatClock(reader.t)} de {formatClock(reader.total)}"
        onpointerdown={(e) => {
          const el = e.currentTarget;
          el.setPointerCapture(e.pointerId);
          const seekAt = (x: number): void => {
            const r = el.getBoundingClientRect();
            reader.seek(Math.min(1, Math.max(0, (x - r.left) / r.width)) * reader.total);
          };
          seekAt(e.clientX);
          const move = (ev: PointerEvent): void => seekAt(ev.clientX);
          const up = (): void => {
            el.removeEventListener('pointermove', move);
            el.removeEventListener('pointerup', up);
          };
          el.addEventListener('pointermove', move);
          el.addEventListener('pointerup', up);
        }}
        onkeydown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
            e.preventDefault();
            reader.seek(Math.min(reader.total, reader.t + 1));
          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
            e.preventDefault();
            reader.seek(Math.max(0, reader.t - 1));
          } else if (e.key === 'Home') {
            e.preventDefault();
            reader.seek(0);
          } else if (e.key === 'End') {
            e.preventDefault();
            reader.seek(reader.total);
          }
        }}
      ></div>
    </div>
  </div>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div
    class="prompter"
    class:tocando={reader.started}
    class:flash
    tabindex="0"
    role="region"
    aria-label="Roteiro em formato de teleprompter"
    bind:this={prompter}
    style={reduced ? 'overflow:auto' : undefined}
  >
    <div class="roll" style="transform:translateY({offset}px)">
      <ScriptLines
        {sentences}
        slots={reader.slots}
        active={reader.active}
        interactive
        onseek={reader.seekSentence}
        bind:lines
      />
    </div>
  </div>
  <p class="fit" class:muted={fits} class:pill-bad={!fits}>
    {fits
      ? `Cabe nos 30 s: ${seconds} s de leitura, ${words} palavras.`
      : `Passa de 30 s: ${seconds} s. Corte uma frase.`}
  </p>
</div>
