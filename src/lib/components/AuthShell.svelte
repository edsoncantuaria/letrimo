<script lang="ts">
  import { onMount } from 'svelte';
  import { REDUCED_MOTION } from '$lib/reader.svelte';
  import '$lib/styles/auth.css';
  import Brand from './Brand.svelte';

  let {
    lines,
    note,
    children,
  }: { lines: [string, string, string]; note: string; children: import('svelte').Snippet } =
    $props();
  let on = $state(1);

  onMount(() => {
    if (matchMedia(REDUCED_MOTION).matches) return;
    const timer = setInterval(() => (on = (on + 1) % 3), 2600);
    return () => clearInterval(timer);
  });
</script>

<div class="auth">
  <aside class="auth-art">
    <Brand href="/" label="Letrimo, página inicial" />
    <div class="reel" aria-hidden="true">
      {#each lines as line, i (i)}<p class:on={on === i}>{line}</p>{/each}
    </div>
    <small>{note}</small>
  </aside>
  <main class="auth-form" id="main">
    <div class="auth-card">{@render children()}</div>
  </main>
</div>
