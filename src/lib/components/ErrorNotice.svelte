<script lang="ts">
  import { t } from '$lib/i18n';

  let { title, text, retry }: { title: string; text: string; retry?: () => void } = $props();
</script>

<div class="notice notice-bad" role="alert">
  <div><strong>{title}</strong><span class="muted">{text}</span></div>
  {#if retry}<button type="button" class="btn btn-sm" onclick={retry}>{t('action.retry')}</button
    >{/if}
</div>
