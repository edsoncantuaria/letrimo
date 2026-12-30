<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { page } from '$app/state';
  import { errorMessage, get, isAbort, latest, post } from '$lib/api';
  import Brand from '$lib/components/Brand.svelte';
  import DemoPaymentDialog from '$lib/components/DemoPaymentDialog.svelte';
  import ErrorNotice from '$lib/components/ErrorNotice.svelte';
  import Skeleton from '$lib/components/Skeleton.svelte';
  import { dateLabel } from '$lib/format';
  import { type Key, t } from '$lib/i18n';
  import { paymentMethod } from '$lib/i18n/server-text';
  import { brl, installmentCents } from '$lib/shared/plans';
  import { toastError } from '$lib/ui.svelte';
  import type { ReceiptDto } from '$server/services/billing';
  import '$lib/styles/recibo.css';

  let receipt = $state<ReceiptDto | null>(null);
  let failed = $state(false);
  let waiting = $state(false);
  let busy = $state(false);
  let testMode = $state(false);
  let warning = $state(false);
  const nextRead = latest();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const fresh = $derived(page.url.searchParams.get('novo') === '1');
  const way = $derived(
    !receipt
      ? ''
      : receipt.modo === 'metade'
        ? t('checkout.half', { days: 30 })
        : receipt.modo === 'parcelas'
          ? t('receipt.split', {
              n: receipt.parcelas,
              amount: brl(installmentCents(receipt.totalCents, receipt.parcelas)),
            })
          : t('receipt.upfront'),
  );

  async function load(attempt = 0): Promise<void> {
    const signal = nextRead();
    try {
      // o aviso de teste precisa ser conhecido antes de o botão de pagar aparecer
      testMode = (await get<{ pagamentoTeste: boolean }>('/me', signal)).pagamentoTeste;
      receipt = await get<ReceiptDto>(`/recibos/${page.params.numero}`, signal);
      waiting = fresh && receipt.pagoCents === 0 && attempt < 15;
      if (waiting) timer = setTimeout(() => load(attempt + 1), 2000);
    } catch (error) {
      if (!isAbort(error)) failed = true;
    }
  }

  function confirmBalance(): void {
    if (testMode) warning = true;
    else void payBalance();
  }

  async function payBalance(): Promise<void> {
    busy = true;
    try {
      window.location.assign((await post<{ url: string }>(`/plano/saldo/${receipt?.numero}`)).url);
    } catch (error) {
      toastError(errorMessage(error));
      busy = false;
    }
  }

  onMount(() => void load());
  onDestroy(() => clearTimeout(timer));
</script>

<svelte:head><title>{t('receipt.title')} — Letrimo</title></svelte:head>

<main class="app" id="main">
  <div class="page-head no-print"><h1>{t('receipt.title')}</h1></div>
  {#if failed}
    <ErrorNotice
      title={t('receipt.openFail')}
      text={t('receipt.openFailText')}
      retry={() => ((failed = false), load())}
    />
  {:else if !receipt}
    <div class="panel panel-pad recibo"><Skeleton rows={5} /></div>
  {:else}
    {#if fresh}
      <div class="rc-ok recibo no-print" role="status">
        {#if waiting}<span class="pill pill-wait">{t('receipt.waiting')}</span><span class="muted"
            >{t('receipt.waitingText')}</span
          >
        {:else if receipt.pagoCents > 0}<span class="pill pill-ok">{t('receipt.approved')}</span
          ><span class="muted">{t('receipt.copySent')}</span>
        {:else}<span class="pill pill-bad">{t('receipt.notConfirmed')}</span><span class="muted"
            >{t('receipt.notConfirmedText')}</span
          >{/if}
      </div>
    {/if}
    <article class="panel panel-pad recibo" aria-labelledby="rc-h">
      <div class="rc-head">
        <div>
          <h2 id="rc-h">{t('billing.receipt', { number: receipt.numero })}</h2>
          <p class="muted">
            {dateLabel(receipt.criadoEm)}{receipt.metodo
              ? ` · ${paymentMethod(receipt.metodo)}`
              : ''}
          </p>
        </div>
        <Brand href="/cabine" label="Letrimo" />
      </div>
      <table class="rc-tbl">
        <thead><tr><th>{t('receipt.description')}</th><th>{t('receipt.amount')}</th></tr></thead>
        <tbody>
          <tr
            ><td
              ><b>{t('receipt.plan', { plan: t(`plan.${receipt.planoId}` as Key) })}</b><br /><span
                class="muted">{t('receipt.advance', { n: receipt.meses })}</span
              ></td
            ><td class="num">{brl(receipt.totalCents)}</td></tr
          >
          <tr
            ><td><b>{t('checkout.method')}</b><br /><span class="muted">{way}</span></td><td
            ></td></tr
          >
        </tbody>
      </table>
      <div class="rc-tot">
        <div>
          <span class="muted">{t('receipt.total')}</span><span class="num"
            >{brl(receipt.totalCents)}</span
          >
        </div>
        <div class="big">
          <span>{t('billing.paid')}</span><span class="num">{brl(receipt.pagoCents)}</span>
        </div>
        {#if receipt.restoCents > 0}<div>
            <span class="muted"
              >{t('receipt.balanceBy', {
                date: receipt.vence ? dateLabel(receipt.vence) : '—',
              })}</span
            ><span class="num">{brl(receipt.restoCents)}</span>
          </div>{/if}
      </div>
      <p class="rc-note">{t('receipt.issued')}</p>
    </article>
    <div class="recibo rc-act no-print">
      {#if receipt.restoCents > 0}<button
          class="btn btn-primary"
          type="button"
          class:is-loading={busy}
          onclick={confirmBalance}
          ><span class="btn-label"
            >{t('receipt.payBalance', { amount: brl(receipt.restoCents) })}</span
          ></button
        >{/if}
      <button class="btn" type="button" onclick={() => window.print()}>{t('receipt.print')}</button>
      <a class="btn btn-quiet" href="/planos">{t('receipt.back')}</a>
    </div>
  {/if}
  <DemoPaymentDialog bind:open={warning} onproceed={payBalance} />
</main>
