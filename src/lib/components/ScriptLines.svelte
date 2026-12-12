<script lang="ts">
  import { type Slot, formatClock, pieces } from '$lib/shared/script';

  let {
    sentences,
    slots,
    active,
    interactive = false,
    onseek,
    lines = $bindable([]),
  }: {
    sentences: string[];
    slots: Slot[];
    active: number;
    interactive?: boolean;
    onseek?: (index: number) => void;
    lines?: HTMLElement[];
  } = $props();
</script>

{#each sentences as sentence, i (i)}
  <p class="line" class:on={active === i} data-i={i} bind:this={lines[i]}>
    {#if interactive}
      <button
        type="button"
        class="t"
        aria-label="Ir para {formatClock(slots[i]?.start ?? 0)}: frase {i + 1}"
        onclick={() => onseek?.(i)}>{formatClock(slots[i]?.start ?? 0)}</button
      >
    {:else}
      <span class="t">{formatClock(slots[i]?.start ?? 0)}</span>
    {/if}
    <span
      >{#each pieces(sentence) as piece, k (k)}{#if piece.gap}<span class="gap">{piece.text}</span
          >{:else}{piece.text}{/if}{/each}</span
    >
  </p>
{/each}
