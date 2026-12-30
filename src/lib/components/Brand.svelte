<script lang="ts">
  import { t } from '$lib/i18n';

  let {
    href = '/cabine',
    label = t('brand.booth'),
    showName = true,
  }: { href?: string; label?: string; showName?: boolean } = $props();
</script>

<a class="brand" {href} aria-label={label}>
  <!-- Selo quadrado em castanho-estúdio com o L -->
  <svg viewBox="0 0 28 28" aria-hidden="true">
    <rect width="28" height="28" rx="4" fill="var(--acento)" />
    <path d="M10 7v14h9" fill="none" stroke="var(--sobre-acento)" stroke-width="3" />
  </svg>
  {#if showName}<span>Letrimo</span>{/if}
</a>
