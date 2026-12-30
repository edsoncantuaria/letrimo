<script lang="ts">
  import { LOCALES, LOCALE_CODES, chooseLang, lang, t } from '$lib/i18n';
</script>

<div class="lang" role="group" aria-label={t('lang.label')}>
  {#each LOCALES as locale (locale)}
    <button type="button" aria-pressed={locale === lang()} onclick={() => chooseLang(locale)}
      >{LOCALE_CODES[locale]}</button
    >
  {/each}
</div>
