<script lang="ts">
  import { page } from '$app/state';
</script>

<svelte:head
  ><title>{page.status === 404 ? 'Página não encontrada' : 'Algo deu errado'} — Vozin</title
  ></svelte:head
>

<main
  id="main"
  style="min-height:100vh;display:grid;place-content:center;justify-items:start;gap:var(--s4);padding:var(--s5)"
>
  <svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true">
    <rect x="2" y="3" width="14" height="3.4" rx="1" fill="#ECEAE4" opacity=".35" />
    <rect x="2" y="10.3" width="20" height="3.4" rx="1" fill="#ECEAE4" opacity=".15" />
    <rect x="2" y="17.6" width="11" height="3.4" rx="1" fill="#ECEAE4" opacity=".35" />
  </svg>
  {#if page.status === 404}
    <h1>Esta linha ficou sem roteiro.</h1>
    <p class="muted" style="max-width:44ch">
      A página que você procura não existe ou mudou de lugar.
    </p>
  {:else}
    <h1>Algo deu errado do nosso lado.</h1>
    <p class="muted" style="max-width:44ch">Nada foi perdido. Tente de novo em instantes.</p>
  {/if}
  <a class="btn btn-primary" href="/">Voltar ao início</a>
</main>
