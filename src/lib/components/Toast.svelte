<script lang="ts">
  import { t } from '$lib/i18n';
  import { dismissToast, toastState } from '$lib/ui.svelte';
  import Icon from './Icon.svelte';
</script>

<div class="toast" class:on={toastState.on} role="status" aria-live="polite">
  <span>{toastState.message}</span>
  {#if toastState.on && toastState.error}
    <button
      type="button"
      class="icon-btn"
      aria-label={t('action.closeNotice')}
      onclick={dismissToast}
    >
      <Icon name="x" />
    </button>
  {/if}
</div>
