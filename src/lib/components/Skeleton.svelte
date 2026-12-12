<script lang="ts">
  let { rows = 4 }: { rows?: number } = $props();
</script>

<div role="status" aria-label="Carregando">
  {#each Array.from({ length: rows }, (_, i) => i) as i (i)}
    <div class="skel" style="width:{92 - i * 11}%"></div>
  {/each}
</div>
