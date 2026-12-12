<script lang="ts">
  import { onMount } from 'svelte';
  import { REDUCED_MOTION, createReader } from '$lib/reader.svelte';
  import { formatClock } from '$lib/shared/script';
  import ScriptLines from './ScriptLines.svelte';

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

  onMount(() => {
    reduced = matchMedia(REDUCED_MOTION).matches;
    if (!reduced) reader.play();
    return () => reader.destroy();
  });
</script>

<div class="bar-t">
  <span>Roteiro · exemplo</span><span class="time num"
    >{formatClock(reduced ? reader.total : reader.t)}</span
  >
</div>
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
  class="prompter"
  class:tocando={reader.started}
  bind:this={prompter}
  style={reduced ? 'overflow:auto' : undefined}
  tabindex={reduced ? 0 : undefined}
  role={reduced ? 'region' : undefined}
  aria-label={reduced ? 'Roteiro de exemplo' : undefined}
  aria-hidden={reduced ? undefined : 'true'}
>
  <div class="roll" style="transform:translateY({offset}px)">
    <ScriptLines {sentences} slots={reader.slots} active={reader.active} bind:lines />
  </div>
</div>
<div class="bar" aria-hidden="true">
  <i style="transform:scaleX({reduced ? 1 : Math.min(1, reader.t / (reader.total || 1))})"></i>
</div>
