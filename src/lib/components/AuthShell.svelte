<script lang="ts">
  import '$lib/styles/auth.css';
  import { t } from '$lib/i18n';
  import Brand from './Brand.svelte';
  import LangSwitch from './LangSwitch.svelte';

  let { note, children }: { note: string; children: import('svelte').Snippet } = $props();
</script>

<main class="auth" id="main">
  <div class="auth-card">
    <div class="auth-head">
      <Brand href="/" label={t('brand.homePage')} />
      <LangSwitch />
    </div>
    {@render children()}
    <p class="auth-note">{note}</p>
  </div>
</main>
