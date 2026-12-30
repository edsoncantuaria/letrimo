<script lang="ts">
  import { type Key, t } from '$lib/i18n';
  import { PERIODS, PLANS, type PlanId, brl, totalCents } from '$lib/shared/plans';
  import Info from './Info.svelte';

  let {
    plan = $bindable<PlanId | null>(null),
    months = $bindable(12),
    onselect,
  }: { plan: PlanId | null; months: number; onselect?: (id: PlanId) => void } = $props();
  const current = $derived(plan ? PLANS.find((p) => p.id === plan) : null);
</script>

<section class="panel" style="margin-bottom:var(--s5)" aria-labelledby="pl-h">
  <div class="block" style="padding-bottom:var(--s2)">
    <h2 id="pl-h">{t('picker.title')}</h2>
    {#if !plan}
      <p class="muted" style="font-size:var(--fs-sm)">{t('picker.hint')}</p>
    {/if}
  </div>
  <fieldset style="border:0;padding:0">
    <legend class="sr">{t('picker.plan')}</legend>
    {#each PLANS as item (item.id)}
      <label class="opt">
        <input
          type="radio"
          name="plano"
          value={item.id}
          bind:group={plan}
          onchange={() => onselect?.(item.id)}
        />
        <span
          ><b>{t(`plan.${item.id}`)}</b><br /><span class="muted" style="font-size:var(--fs-sm)"
            >{t(`plan.${item.id}.for`)} · {t('picker.limits', {
              scripts: item.scripts,
              sources: item.sources,
            })}</span
          ></span
        >
        <span class="price">{brl(item.monthlyCents)}<small>{t('landing.perMonth')}</small></span>
      </label>
    {/each}
  </fieldset>
  {#if current}
    <div class="block" style="padding-bottom:var(--s2)">
      <h2>
        {t('picker.advance')}
        <Info id="i-per-p">{t('picker.advanceInfo')}</Info>
      </h2>
    </div>
    <fieldset style="border:0;padding:0">
      <legend class="sr">{t('picker.period')}</legend>
      {#each PERIODS as period (period.months)}
        <label class="opt">
          <input type="radio" name="periodo" value={period.months} bind:group={months} />
          <span><b>{t(`period.${period.months}` as Key)}</b></span>
          <span class="price">{brl(totalCents(current, period.months))}</span>
        </label>
      {/each}
    </fieldset>
  {/if}
  <div style="height:var(--s3)"></div>
</section>
