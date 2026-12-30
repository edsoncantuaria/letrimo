<script lang="ts">
  import { onMount } from 'svelte';
  import { get, isAbort, latest } from '$lib/api';
  import CheckoutPanel from '$lib/components/CheckoutPanel.svelte';
  import Dialog from '$lib/components/Dialog.svelte';
  import Empty from '$lib/components/Empty.svelte';
  import ErrorNotice from '$lib/components/ErrorNotice.svelte';
  import Info from '$lib/components/Info.svelte';
  import PageHead from '$lib/components/PageHead.svelte';
  import PlanPicker from '$lib/components/PlanPicker.svelte';
  import PlanSummary from '$lib/components/PlanSummary.svelte';
  import Skeleton from '$lib/components/Skeleton.svelte';
  import { dateLabel } from '$lib/format';
  import { type PlanId, brl, planById } from '$lib/shared/plans';
  import { matchesSearch, search } from '$lib/ui.svelte';
  import type { ReceiptDto } from '$server/services/billing';
  import '$lib/styles/pauta.css';
  import '$lib/styles/planos.css';

  let loading = $state<'loading' | 'error' | 'ready'>('loading');
  type Account = Parameters<typeof PlanSummary>[1]['account'] & { pagamentoTeste: boolean };

  let account = $state<Account | null>(null);
  const nextRead = latest();
  let receipts = $state<ReceiptDto[]>([]);
  let plan = $state<PlanId | null>(null);
  let months = $state(12);
  let checkoutOpen = $state(false);
  let isMobile = $state(false);
  const visible = $derived(
    receipts.filter((r) => matchesSearch(r.numero, r.plano, dateLabel(r.criadoEm))),
  );
  const selectedInfo = $derived(plan ? planById(plan) : null);
  const showDesktopCheckout = $derived(!isMobile && Boolean(plan) && checkoutOpen);

  function selectPlan(id: PlanId): void {
    plan = id;
    checkoutOpen = true;
  }

  function closeCheckout(): void {
    checkoutOpen = false;
    if (!isMobile) plan = null;
  }

  async function load(): Promise<void> {
    loading = 'loading';
    const signal = nextRead();
    try {
      const [me, list] = await Promise.all([
        get<Account>('/me', signal),
        get<{ itens: ReceiptDto[] }>('/recibos', signal),
      ]);
      account = me;
      receipts = list.itens;
      loading = 'ready';
    } catch (error) {
      if (!isAbort(error)) loading = 'error';
    }
  }

  onMount(() => {
    search.placeholder = 'Buscar recibo';
    const mq = matchMedia('(max-width: 1023px)');
    const sync = () => (isMobile = mq.matches);
    sync();
    mq.addEventListener('change', sync);
    void load();
    return () => mq.removeEventListener('change', sync);
  });
</script>

<svelte:head><title>Plano e cobrança — Letrimo</title></svelte:head>

<main class="app" id="main">
  <PageHead title="Plano e cobrança">
    <Info id="i-pl-p"
      >Pagamento adiantado por 3, 6 ou 12 meses. Em qualquer período você pode parcelar de 2 a 12
      vezes ou pagar metade agora e o resto em 30 dias.</Info
    >
  </PageHead>
  {#if loading === 'loading'}
    <div class="panel" style="padding:var(--s5)"><Skeleton rows={6} /></div>
  {:else if loading === 'error' || !account}
    <ErrorNotice
      title="Não foi possível carregar o plano."
      text="Nada foi cobrado. Confira a conexão e tente de novo."
      retry={load}
    />
  {:else}
    <PlanSummary {account} />
    <div class="pl-grid" class:collapsed={!showDesktopCheckout}>
      <div>
        <PlanPicker bind:plan bind:months onselect={selectPlan} />
        {#if isMobile && plan && !checkoutOpen}
          <div class="checkout-reopen">
            <button class="btn btn-primary" type="button" onclick={() => (checkoutOpen = true)}
              >Continuar pagamento — {selectedInfo?.name}</button
            >
          </div>
        {/if}
        <section class="panel" aria-labelledby="r-h">
          <div class="toolbar"><h2 id="r-h">Recibos</h2></div>
          {#if !receipts.length}
            <Empty
              title="Nenhum recibo ainda"
              text="Depois do primeiro pagamento, o recibo aparece aqui e chega por e-mail."
            />
          {:else if !visible.length}
            <Empty
              title="Nenhum recibo com “{search.q}”"
              text="Busque pelo número ou pelo plano."
            />
          {:else}
            <ul class="list">
              {#each visible as receipt (receipt.numero)}
                <li>
                  <a class="rec-row" href="/recibo/{receipt.numero}">
                    <span style="flex:1"
                      ><b>Recibo {receipt.numero}</b><br /><span
                        class="muted"
                        style="font-size:var(--fs-sm)"
                        >{receipt.plano} · {receipt.meses} meses · {dateLabel(
                          receipt.criadoEm,
                        )}</span
                      ></span
                    >
                    <span class="num">{brl(receipt.pagoCents)}</span>
                    <span class="pill {receipt.restoCents ? 'pill-wait' : 'pill-ok'}"
                      >{receipt.restoCents ? 'Saldo a pagar' : 'Pago'}</span
                    >
                  </a>
                </li>
              {/each}
            </ul>
          {/if}
        </section>
      </div>
      {#if showDesktopCheckout && plan}
        <CheckoutPanel {plan} {months} testMode={account.pagamentoTeste} onclose={closeCheckout} />
      {/if}
    </div>
    {#if isMobile && plan}
      <Dialog open={checkoutOpen} titleId="co-h" drawer onclose={() => (checkoutOpen = false)}>
        <CheckoutPanel
          {plan}
          {months}
          testMode={account.pagamentoTeste}
          inDialog
          onclose={() => (checkoutOpen = false)}
        />
      </Dialog>
    {/if}
  {/if}
</main>
