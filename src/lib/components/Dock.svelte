<script lang="ts">
  let { current }: { current: string } = $props();
</script>

<nav class="dock" aria-label="Seções (celular)">
  <div class="dock-in">
    <a href="/pauta" aria-current={current === 'pauta' ? 'page' : undefined}>
      <span class="ico"
        ><svg viewBox="0 0 24 24" aria-hidden="true"
          ><path d="M5 5a14 14 0 0 1 14 14M5 11a8 8 0 0 1 8 8" /><circle
            cx="6"
            cy="18"
            r="1.4"
          /></svg
        ></span
      ><span>Pauta</span>
    </a>
    <a href="/cabine" aria-current={current === 'cabine' ? 'page' : undefined}>
      <span class="ico"
        ><svg viewBox="0 0 24 24" aria-hidden="true"
          ><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M7 9h10M7 13h6" /></svg
        ></span
      ><span>Cabine</span>
    </a>
    <a href="/saida" aria-current={current === 'saida' ? 'page' : undefined}>
      <span class="ico"
        ><svg viewBox="0 0 24 24" aria-hidden="true"
          ><path d="M21 4 10.5 14.5M21 4l-6.5 16-4-5.5L5 11z" /></svg
        ></span
      ><span>Saída</span>
    </a>
  </div>
</nav>
