<script lang="ts">
  import { put } from '$lib/api';
  import { t } from '$lib/i18n';
  import { PROMPT_VERSION } from '$lib/shared/prompt-version';
  import { toast } from '$lib/ui.svelte';
  import Dialog from './Dialog.svelte';
  import Icon from './Icon.svelte';
  import SelectBox from './SelectBox.svelte';

  let {
    tone,
    usedSources,
    maxSources,
    onerror,
  }: { tone: string; usedSources: number; maxSources: number; onerror: (message: string) => void } =
    $props();
  let current = $derived(tone);
  let rulesOpen = $state(false);
  const nearLimit = $derived(
    maxSources > 0 && (usedSources / maxSources >= 0.75 || maxSources - usedSources <= 1),
  );
  const atLimit = $derived(maxSources > 0 && usedSources >= maxSources);

  async function save(): Promise<void> {
    try {
      await put('/config', { tom: current });
      toast(t('tone.saved'));
    } catch (error) {
      onerror(error instanceof Error ? error.message : t('tone.saveFail'));
    }
  }
</script>

<aside class="panel panel-pad" aria-labelledby="a-h">
  <div class="aside-h">
    <h2 id="a-h">{t('tone.title')}</h2>
    <button
      type="button"
      class="info"
      aria-label={t('tone.about')}
      aria-haspopup="dialog"
      aria-expanded={rulesOpen}
      onclick={() => (rulesOpen = true)}
    >
      <Icon name="info" />
    </button>
  </div>
  <div class="field tone-field">
    <label for="tom" class="sr">{t('tone.title')}</label>
    <SelectBox
      id="tom"
      label={t('tone.title')}
      bind:value={current}
      onchange={save}
      options={[
        { value: 'neutro', label: t('tone.neutro') },
        { value: 'direto', label: t('tone.direto') },
        { value: 'leve', label: t('tone.leve') },
      ]}
    />
    <span class="hint">{t('tone.hint')}</span>
  </div>
  {#if nearLimit}
    <a class="quota-badge" class:at-limit={atLimit} href="/planos">
      <span class="pill {atLimit ? 'pill-bad' : 'pill-wait'} num">
        {t('tone.quota', { used: usedSources, max: maxSources })}
      </span>
      <span class="qb-go">{t('tone.viewPlans')}</span>
    </a>
  {/if}
</aside>

<Dialog bind:open={rulesOpen} titleId="rules-drawer-title" drawer>
  <div class="modal-in">
    <div class="drawer-head">
      <h2 id="rules-drawer-title">{t('tone.about')}</h2>
      <button
        type="button"
        class="icon-btn"
        aria-label={t('rules.close')}
        onclick={() => (rulesOpen = false)}
      >
        <Icon name="x" />
      </button>
    </div>
    <p class="drawer-note">{t('rules.note')}</p>
    <section class="grp grp-fixed" aria-labelledby="g-fix">
      <h3 id="g-fix">
        <Icon name="lock" size={16} />{t('rules.fixed')}
      </h3>
      <dl class="spec">
        <div>
          <dt>{t('rules.duration')}</dt>
          <dd>{t('rules.durationValue')}</dd>
        </div>
        <div>
          <dt>{t('rules.language')}</dt>
          <dd>{t('rules.languageValue')}</dd>
        </div>
        <div>
          <dt>{t('rules.source')}</dt>
          <dd>{t('rules.sourceValue')}</dd>
        </div>
        <div>
          <dt>{t('rules.missing')}</dt>
          <dd>{t('rules.missingValue')}</dd>
        </div>
        <div>
          <dt>{t('rules.review')}</dt>
          <dd>{t('rules.reviewValue')}</dd>
        </div>
        <div>
          <dt>{t('rules.version')}</dt>
          <dd>{PROMPT_VERSION}</dd>
        </div>
      </dl>
    </section>
    <div class="modal-actions" style="margin-top:var(--s5)">
      <button class="btn" type="button" onclick={() => (rulesOpen = false)}
        >{t('action.close')}</button
      >
    </div>
  </div>
</Dialog>
