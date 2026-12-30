<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { page } from '$app/state';
  import { errorMessage, get, isAbort, latest, post } from '$lib/api';
  import Brand from '$lib/components/Brand.svelte';
  import DemoPaymentDialog from '$lib/components/DemoPaymentDialog.svelte';
  import ErrorNotice from '$lib/components/ErrorNotice.svelte';
  import Skeleton from '$lib/components/Skeleton.svelte';
  import { dateLabel } from '$lib/format';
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
        ? 'Metade agora, o resto em 30 dias'
        : receipt.modo === 'parcelas'
          ? `${receipt.parcelas}x no cartão de ${brl(installmentCents(receipt.totalCents, receipt.parcelas))}`
          : 'Pagamento à vista',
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

<svelte:head><title>Recibo — Letrimo</title></svelte:head>

<main class="app" id="main">
  <div class="page-head no-print"><h1>Recibo</h1></div>
  {#if failed}
    <ErrorNotice
      title="Não foi possível abrir o recibo."
      text="Confira a conexão. Se persistir, o recibo pode ser de outra conta ou o número está errado."
      retry={() => ((failed = false), load())}
    />
  {:else if !receipt}
    <div class="panel panel-pad recibo"><Skeleton rows={5} /></div>
  {:else}
    {#if fresh}
      <div class="rc-ok recibo no-print" role="status">
        {#if waiting}<span class="pill pill-wait">Aguardando confirmação do pagamento</span><span
            class="muted">Isto leva alguns segundos.</span
          >
        {:else if receipt.pagoCents > 0}<span class="pill pill-ok">Pagamento aprovado</span><span
            class="muted">Uma cópia foi enviada para o seu e-mail.</span
          >
        {:else}<span class="pill pill-bad">Pagamento não confirmado</span><span class="muted"
            >Se você pagou, o recibo aparece aqui quando o provedor avisar.</span
          >{/if}
      </div>
    {/if}
    <article class="panel panel-pad recibo" aria-labelledby="rc-h">
      <div class="rc-head">
        <div>
          <h2 id="rc-h">Recibo {receipt.numero}</h2>
          <p class="muted">
            {dateLabel(receipt.criadoEm)}{receipt.metodo ? ` · ${receipt.metodo}` : ''}
          </p>
        </div>
        <Brand href="/cabine" label="Letrimo" />
      </div>
      <table class="rc-tbl">
        <thead><tr><th>Descrição</th><th>Valor</th></tr></thead>
        <tbody>
          <tr
            ><td
              ><b>Plano {receipt.plano}</b><br /><span class="muted"
                >{receipt.meses} meses adiantados</span
              ></td
            ><td class="num">{brl(receipt.totalCents)}</td></tr
          >
          <tr><td><b>Forma de pagamento</b><br /><span class="muted">{way}</span></td><td></td></tr>
        </tbody>
      </table>
      <div class="rc-tot">
        <div>
          <span class="muted">Total do plano</span><span class="num">{brl(receipt.totalCents)}</span
          >
        </div>
        <div class="big"><span>Pago</span><span class="num">{brl(receipt.pagoCents)}</span></div>
        {#if receipt.restoCents > 0}<div>
            <span class="muted"
              >Saldo com vencimento em {receipt.vence ? dateLabel(receipt.vence) : '—'}</span
            ><span class="num">{brl(receipt.restoCents)}</span>
          </div>{/if}
      </div>
      <p class="rc-note">Recibo emitido pelo Letrimo para o titular da conta.</p>
    </article>
    <div class="recibo rc-act no-print">
      {#if receipt.restoCents > 0}<button
          class="btn btn-primary"
          type="button"
          class:is-loading={busy}
          onclick={confirmBalance}
          ><span class="btn-label">Pagar saldo de {brl(receipt.restoCents)}</span></button
        >{/if}
      <button class="btn" type="button" onclick={() => window.print()}
        >Imprimir ou salvar em PDF</button
      >
      <a class="btn btn-quiet" href="/planos">Voltar para plano e cobrança</a>
    </div>
  {/if}
  <DemoPaymentDialog bind:open={warning} onproceed={payBalance} />
</main>
