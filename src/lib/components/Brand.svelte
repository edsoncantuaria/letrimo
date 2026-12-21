<script lang="ts">
  let {
    href = '/cabine',
    label = 'Letrimo, ir para a Cabine',
    showName = true,
  }: { href?: string; label?: string; showName?: boolean } = $props();
</script>

<a class="brand" {href} aria-label={label}>
  <!-- Marca: folha de pauta com o marcador de leitura (seta da margem) -->
  <svg viewBox="0 0 26 26" aria-hidden="true">
    <rect
      x="2.5"
      y="2.5"
      width="21"
      height="21"
      rx="3"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
    />
    <path
      d="M7 9.5h9M7 13h12M7 16.5h7"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
    />
    <path d="M4.6 11.2 2 13l2.6 1.8Z" fill="#3e5a28" />
  </svg>
  {#if showName}<span>Letrimo</span>{/if}
</a>
