<script lang="ts">
  import Brand from './Brand.svelte';

  let {
    title,
    updated,
    children,
  }: { title: string; updated: string; children: import('svelte').Snippet } = $props();
</script>

<svelte:head><title>{title} — Letrimo</title></svelte:head>

<header class="l-top"><Brand href="/" label="Letrimo, início" /></header>
<main
  id="main"
  style="max-width:720px;margin:0 auto;padding:var(--s6) var(--s5) var(--s8);display:grid;gap:var(--s4)"
>
  <h1>{title}</h1>
  <p class="muted">Atualizado em {updated}</p>
  {@render children()}
  <a class="btn" style="justify-self:start" href="/">Voltar ao início</a>
</main>
