<script lang="ts">
  import { onMount } from 'svelte';
  import { t } from '$lib/i18n';
  import { REDUCED_MOTION, createReader } from '$lib/reader.svelte';
  import { formatClock } from '$lib/shared/script';
  import ScriptLines from './ScriptLines.svelte';
  import TimeRuler from './TimeRuler.svelte';

  /** Cabine de exemplo da landing: régua de 30 s, frase ativa e lacunas, sem chamar o servidor. */
  let { sentences }: { sentences: string[] } = $props();
  const reader = createReader(() => sentences, { loop: true });
  let prompter: HTMLDivElement | undefined = $state();
  let lines = $state<HTMLElement[]>([]);
  let reduced = $state(true);
  const offset = $derived.by(() => {
    const line = lines[reader.active];
    return line && prompter && !reduced
      ? -Math.max(0, line.offsetTop - prompter.clientHeight * 0.3)
      : 0;
  });

  function next(): void {
    reader.seekSentence((reader.active + 1) % sentences.length);
  }

  onMount(() => {
    reduced = matchMedia(REDUCED_MOTION).matches;
    if (!reduced) reader.play();
    return () => reader.destroy();
  });
</script>

<div class="demo">
  <div class="demo-head">
    <span>{t('demo.label')}</span>
    <span class="time">{formatClock(reader.t)} / 00:30</span>
  </div>
  <div class="demo-ruler">
    <TimeRuler slots={reader.slots} t={reader.t} />
  </div>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div
    class="prompter"
    class:tocando={reader.started}
    bind:this={prompter}
    style={reduced ? 'overflow:auto' : undefined}
    tabindex="0"
    role="region"
    aria-label={t('demo.region')}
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
  <div class="demo-ctrl">
    {#if !reduced}
      <button type="button" class="btn" onclick={reader.playing ? reader.pause : reader.play}
        >{reader.playing ? t('prompter.pause') : t('prompter.play')}</button
      >
    {/if}
    <button type="button" class="btn" onclick={next}>{t('demo.next')}</button>
  </div>
</div>
