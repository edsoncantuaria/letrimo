<script lang="ts">
  import { page } from '$app/state';
  import Icon from '$lib/components/Icon.svelte';
</script>

<svelte:head
  ><title>{page.status === 404 ? 'Página não encontrada' : 'Algo deu errado'} — Letrimo</title
  ></svelte:head
>

<main
  id="main"
  style="min-height:100dvh;display:grid;place-content:center;justify-items:start;gap:var(--s4);padding:var(--s5)"
>
  <Icon name="alert-triangle" size={40} />
  {#if page.status === 404}
    <h1>Esta linha ficou sem roteiro.</h1>
    <p class="muted" style="max-width:44ch">
      A página que você procura não existe ou mudou de lugar.
    </p>
  {:else}
    <h1>Algo deu errado.</h1>
    <p class="muted" style="max-width:44ch">Nada foi perdido. Tente de novo em instantes.</p>
  {/if}
  <a class="btn btn-primary" href="/">Voltar ao início</a>
</main>
