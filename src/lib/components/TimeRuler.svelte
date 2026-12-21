<script lang="ts">
  import { onMount } from 'svelte';
  import { REDUCED_MOTION } from '$lib/reader.svelte';
  import { type Slot } from '$lib/shared/script';

  /** Régua de 30 s: cada frase é dona de um bloco proporcional ao seu tempo de leitura. */
  let { slots, t }: { slots: Slot[]; t: number } = $props();
  let reduced = $state(true);

  onMount(() => {
    reduced = matchMedia(REDUCED_MOTION).matches;
  });

  const fills = $derived(
    slots.map((slot) => {
      if (reduced) return 1;
      return Math.min(1, Math.max(0, (t - slot.start) / (slot.duration || 1)));
    }),
  );
</script>

<div class="ruler" aria-hidden="true">
  {#each slots as slot, i (i)}
    <span class="seg-b" style="flex-grow:{Math.max(slot.duration, 0.4)}">
      <i style="transform:scaleX({fills[i]})"></i>
    </span>
  {/each}
</div>
