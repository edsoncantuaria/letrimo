<script lang="ts">
  import LegalPage from '$lib/components/LegalPage.svelte';
  import { t } from '$lib/i18n';
</script>

<LegalPage title={t('privacy.title')} updated="2026-12-30">
  <h2>{t('privacy.h1')}</h2>
  <p>{t('privacy.p1')}</p>
  <h2>{t('privacy.h2')}</h2>
  <p>{t('privacy.p2')}</p>
  <h2>{t('privacy.h3')}</h2>
  <p>{t('privacy.p3')}</p>
  <h2>{t('privacy.h4')}</h2>
  <p>{t('privacy.p4')}</p>
</LegalPage>
