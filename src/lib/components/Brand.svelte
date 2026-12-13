<script lang="ts">
  let {
    href = '/cabine',
    label = 'Vozin, ir para a Cabine',
    showName = true,
  }: { href?: string; label?: string; showName?: boolean } = $props();
</script>

<a class="brand" {href} aria-label={label}>
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="2" y="3" width="14" height="3.4" rx="1" fill="#1A1D21" opacity=".35" />
    <rect x="2" y="10.3" width="20" height="3.4" rx="1" fill="#0B5F57" />
    <rect x="2" y="17.6" width="11" height="3.4" rx="1" fill="#1A1D21" opacity=".35" />
  </svg>
  {#if showName}<span>Vozin</span>{/if}
</a>
