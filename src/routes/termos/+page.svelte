<script lang="ts">
  import LegalPage from '$lib/components/LegalPage.svelte';
  import { t } from '$lib/i18n';
</script>

<LegalPage title={t('landing.terms')} updated="2026-12-11">
  <h2>{t('terms.h1')}</h2>
  <p>{t('terms.p1')}</p>
  <h2>{t('terms.h2')}</h2>
  <p>{t('terms.p2')}</p>
  <h2>{t('terms.h3')}</h2>
  <p>{t('terms.p3')}</p>
  <h2>{t('terms.h4')}</h2>
  <p>{t('terms.p4')}</p>
</LegalPage>
