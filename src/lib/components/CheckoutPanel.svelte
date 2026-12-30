<script lang="ts">
  import { ApiError, post } from '$lib/api';
  import { dateLabel } from '$lib/format';
  import { t } from '$lib/i18n';
  import DemoPaymentDialog from './DemoPaymentDialog.svelte';
  import Icon from './Icon.svelte';
  import SelectBox from './SelectBox.svelte';
  import {
    BALANCE_DAYS,
    MAX_INSTALLMENTS,
    MIN_INSTALLMENTS,
    type PayMode,
    type PlanId,
    brl,
    dueNowCents,
    installmentCents,
    planById,
    totalCents,
  } from '$lib/shared/plans';

  let {
    plan,
    months,
    testMode,
    inDialog = false,
    onclose,
  }: {
    plan: PlanId;
    months: number;
    testMode: boolean;
    inDialog?: boolean;
    onclose?: () => void;
  } = $props();
  let warning = $state(false);
  let mode = $state<PayMode>('metade');
  let installments = $state(6);
  let busy = $state(false);
  let failure = $state('');
  const info = $derived(planById(plan));
  const total = $derived(info ? totalCents(info, months) : 0);
  const now = $derived(dueNowCents(total, mode));
  const parts = $derived(
    Array.from({ length: MAX_INSTALLMENTS - MIN_INSTALLMENTS + 1 }, (_, i) => i + MIN_INSTALLMENTS),
  );
  const dueDate = $derived(dateLabel(Date.now() + BALANCE_DAYS * 86_400_000));
  const MODES: [PayMode, string][] = $derived([
    ['tudo', t('checkout.full')],
    ['parcelas', t('checkout.split')],
    ['metade', t('checkout.half', { days: BALANCE_DAYS })],
  ]);

  function confirmPay(): void {
    if (testMode) warning = true;
    else void pay();
  }

  async function pay(): Promise<void> {
    busy = true;
    failure = '';
    try {
      const reply = await post<{ url: string }>('/plano/pagar', {
        plano: plan,
        meses: months,
        modo: mode,
        parcelas: mode === 'parcelas' ? installments : undefined,
      });
      window.location.assign(reply.url);
    } catch (error) {
      failure = error instanceof ApiError ? error.message : t('checkout.failed');
      busy = false;
    }
  }
</script>

{#snippet body()}
  <div class="checkout-head">
    <h2 id="co-h">{t('checkout.title')}</h2>
    {#if onclose}
      <button type="button" class="icon-btn" aria-label={t('checkout.close')} onclick={onclose}>
        <Icon name="x" />
      </button>
    {/if}
  </div>
  <fieldset style="border:0;padding:0;margin-bottom:var(--s4)">
    <legend class="sr">{t('checkout.method')}</legend>
    {#each MODES as [id, label] (id)}
      <label class="opt">
        <input type="radio" name="modo" value={id} bind:group={mode} />
        <span><b>{label}</b></span>
        <span class="price" style="font-weight:500;color:var(--tinta-2)"
          >{id === 'tudo'
            ? brl(total)
            : id === 'parcelas'
              ? t('checkout.range')
              : t('checkout.today', { amount: brl(dueNowCents(total, 'metade')) })}</span
        >
      </label>
    {/each}
  </fieldset>
  {#if mode === 'parcelas'}
    <div class="field">
      <label for="parc">{t('checkout.installments')}</label>
      <SelectBox
        id="parc"
        label={t('checkout.installments')}
        bind:value={installments}
        options={parts.map((n) => ({
          value: n,
          label: t('checkout.times', { n, amount: brl(installmentCents(total, n)) }),
        }))}
      />
    </div>
  {/if}
  <div class="sumry" aria-live="polite">
    <div>
      <span class="muted"
        >{info ? t(`plan.${info.id}`) : ''}, {t('billing.months', { n: months })}</span
      ><span>{brl(total)}</span>
    </div>
    {#if mode === 'metade'}<div>
        <span class="muted">{t('checkout.rest', { date: dueDate })}</span><span
          >{brl(total - now)}</span
        >
      </div>{/if}
    {#if mode === 'parcelas'}<div>
        <span class="muted">{t('checkout.monthly', { n: installments })}</span><span
          >{brl(installmentCents(total, installments))}</span
        >
      </div>{/if}
    <div class="tot">
      <span>{t('checkout.chargedToday')}</span><span>{brl(mode === 'parcelas' ? total : now)}</span>
    </div>
  </div>
  {#if failure}<div class="notice notice-bad" role="alert" style="margin-bottom:var(--s3)">
      <div><strong>{failure}</strong></div>
    </div>{/if}
  <button
    class="btn btn-primary"
    style="width:100%"
    type="button"
    class:is-loading={busy}
    onclick={confirmPay}
    ><span class="btn-label"
      >{t('checkout.pay', { amount: brl(mode === 'parcelas' ? total : now) })}</span
    ></button
  >
  <p class="muted" style="font-size:var(--fs-sm);margin-top:var(--s3)">{t('checkout.secure')}</p>
{/snippet}

<DemoPaymentDialog bind:open={warning} onproceed={pay} />

{#if inDialog}
  <div class="modal-in checkout-dialog">
    {@render body()}
  </div>
{:else}
  <aside class="panel block checkout" aria-labelledby="co-h">
    {@render body()}
  </aside>
{/if}
