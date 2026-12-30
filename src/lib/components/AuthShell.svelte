<script lang="ts">
  import '$lib/styles/auth.css';
  import Brand from './Brand.svelte';

  let { note, children }: { note: string; children: import('svelte').Snippet } = $props();
</script>

<main class="auth" id="main">
  <div class="auth-card">
    <Brand href="/" label="Letrimo, página inicial" />
    {@render children()}
    <p class="auth-note">{note}</p>
  </div>
</main>
