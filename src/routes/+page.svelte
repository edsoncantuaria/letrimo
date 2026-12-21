<script lang="ts">
  import { reveal } from '$lib/actions';
  import Brand from '$lib/components/Brand.svelte';
  import FramePrompter from '$lib/components/FramePrompter.svelte';
  import { PLANS, brl } from '$lib/shared/plans';
  import '$lib/styles/landing.css';

  /** Exemplo fictício: as mesmas regras reais do produto (5 frases, lacuna [[ ]], tempo de leitura). */
  const EXEMPLO = [
    'A Prefeitura de Vale Verde anunciou nesta terça uma ciclovia de doze quilômetros ligando o centro à rodoviária.',
    'Segundo a Gazeta do Vale, a obra deve começar em março e custar dezoito milhões de reais.',
    'A secretaria de Mobilidade diz que o trajeto terá faixa separada do trânsito em toda a extensão.',
    'O prazo de conclusão é [[não informado]], porque a matéria não cita data.',
    'Fonte: Gazeta do Vale. A matéria completa está no link abaixo.',
  ];

  const PASSOS = [
    [
      'Pauta',
      'Os feeds RSS escolhidos entram na fila da pauta, com fonte, horário e estado de cada coleta.',
    ],
    [
      'Roteiro',
      'Cada notícia vira cinco frases em 30 segundos, com a fonte citada e as lacunas marcadas entre colchetes.',
    ],
    [
      'Revisão',
      'Nada vai ao ar sem aprovação: leitura no teleprompter, edição frase por frase e confirmação das lacunas.',
    ],
    [
      'Saída',
      'Envio ao canal do Telegram na hora ou agendado, além de exportação em Markdown e CSV.',
    ],
  ];

  const FAQ = [
    [
      'Publica sem revisão?',
      'Não. Todo roteiro passa pela revisão e só vai ao ar depois de aprovado. Aprovar com lacuna aberta pede confirmação.',
    ],
    [
      'Quais fontes são aceitas?',
      'Qualquer feed RSS ou Atom público. Quem escolhe as fontes é a conta, e cada roteiro cita o nome da fonte original.',
    ],
    [
      'E se a matéria não trouxer um dado?',
      'O roteiro marca o ponto entre colchetes, como [[não informado]], e a revisão destaca a lacuna antes do envio.',
    ],
    [
      'Onde é publicado?',
      'No Telegram, em um canal próprio, na hora ou em horário agendado. Também dá para exportar em CSV ou Markdown.',
    ],
    [
      'Gera vídeo pronto?',
      'Não. A entrega é o roteiro de 30 segundos cronometrado, com a fonte, pronto para gravar ou narrar. Nenhum vídeo de terceiros é baixado ou republicado.',
    ],
  ];

  let mostrarRoteiro = $state(false);
  let faqAberta = $state(0);

  function escreverRoteiro(): void {
    mostrarRoteiro = true;
  }
</script>

<svelte:head>
  <title>Letrimo — da notícia ao roteiro de 30 segundos, com a fonte citada</title>
  <meta
    name="description"
    content="Letrimo lê os feeds RSS escolhidos, escreve o roteiro de 30 segundos de cada notícia citando a fonte, espera a aprovação e publica no Telegram."
  />
  <meta property="og:title" content="Letrimo — da notícia ao roteiro de 30 segundos" />
  <meta
    property="og:description"
    content="Feeds RSS viram roteiros de 30 segundos com a fonte citada, revisão humana e publicação no Telegram."
  />
  <meta property="og:image" content="/og.png" />
</svelte:head>

<a class="skip" href="#main">Pular para o conteúdo</a>
<header class="l-top">
  <Brand href="/" label="Letrimo, início" />
  <nav aria-label="Principal">
    <a class="hide-s" href="#como">Como funciona</a>
    <a class="hide-s" href="#planos">Planos</a>
    <a href="/entrar">Entrar</a>
    <a class="btn btn-primary btn-sm" href="/criar-conta">Criar conta</a>
  </nav>
</header>
<main id="main" class="wrap">
  <section class="hero" aria-labelledby="h1">
    <div class="hero-head">
      <p class="cue">Pauta · roteiro de 30s · Telegram</p>
      <h1 id="h1">Cada notícia, em 30 segundos de roteiro.</h1>
      <p class="lede">
        Os feeds RSS escolhidos viram roteiros prontos para ler, com a fonte citada e lacunas
        marcadas. Nada vai ao ar sem revisão.
      </p>
      <div class="cta">
        <a class="btn btn-primary" href="/criar-conta">Criar conta</a><a
          class="btn btn-quiet"
          href="/entrar">Entrar</a
        >
      </div>
      <p class="note">7 dias de teste, sem cartão.</p>
    </div>
    <div class="prova" id="como" class:em-roteiro={mostrarRoteiro}>
      {#if !mostrarRoteiro}
        <div class="item-card">
          <div class="item-head">
            <span class="src-avatar" aria-hidden="true">G</span>
            <span class="item-src">Gazeta do Vale — Cidades</span>
            <span class="chip">item de feed · exemplo fictício</span>
          </div>
          <p class="item-tit">Prefeitura anuncia ciclovia de 12 km ligando o centro à rodoviária</p>
          <p class="item-meta">Publicado hoje, 06:12 · matéria completa no link da fonte</p>
          <button class="btn btn-primary" type="button" onclick={escreverRoteiro}>
            Escrever o roteiro de 30 segundos
          </button>
        </div>
      {:else}
        <div class="tp-stage">
          <FramePrompter sentences={EXEMPLO} />
        </div>
      {/if}
      <div class="tp-foot">
        <span class="src">
          {mostrarRoteiro
            ? 'Fonte citada no roteiro: Gazeta do Vale (exemplo fictício)'
            : 'O roteiro de exemplo usa as regras reais: 5 frases, lacuna [[ ]] e tempo medido'}</span
        >
        <ol class="tp-cue" aria-label="Etapas do fluxo">
          <li><span>01</span> Pauta</li>
          <li><span>02</span> Revisão</li>
          <li><span>03</span> Telegram e exportação</li>
        </ol>
      </div>
    </div>
  </section>

  <figure class="foto-estudio" use:reveal>
    <img
      src="/studio-teleprompter.webp"
      alt="Câmera de estúdio de televisão com teleprompter exibindo o roteiro diante da lente"
      width="960"
      height="720"
      loading="lazy"
    />
    <figcaption>
      <span>O roteiro aprovado é lido diante da lente, no teleprompter.</span>
      <span class="foto-credito">Foto: Enchantmentvideo, Wikimedia Commons, CC BY-SA 4.0</span>
    </figcaption>
  </figure>

  <section class="sec como" aria-labelledby="h-rev">
    <div class="copy" use:reveal>
      <h2 id="h-rev">Da pauta ao canal, sem perder o controle.</h2>
      <p>
        O fluxo inteiro acontece em três mesas: a pauta com as fontes, a cabine de revisão e a
        saída. Um roteiro só chega ao canal depois de aprovado por quem lê.
      </p>
      <a class="btn" href="/criar-conta">Testar com fontes próprias</a>
    </div>
    <div class="folha" use:reveal>
      <ol class="passos">
        {#each PASSOS as [titulo, texto], i (titulo)}
          <li>
            <span class="num-p num">{String(i + 1).padStart(2, '0')}</span>
            <div>
              <h3>{titulo}</h3>
              <p>{texto}</p>
            </div>
          </li>
        {/each}
      </ol>
      <div class="mini">
        <div class="src-l">Revisão · exemplo</div>
        <span class="pill pill-wait">Aguardando revisão</span>
        <p class="quote">
          O prazo de conclusão é <span class="gap">não informado</span>, porque a matéria não cita
          data.
        </p>
        <div class="rows muted">Lacuna sinalizada para completar antes de aprovar.</div>
      </div>
    </div>
  </section>

  <section class="sec" id="planos" aria-labelledby="h-pl">
    <h2 id="h-pl" use:reveal>Planos para quem publica todo dia.</h2>
    <div class="tbl-wrap" use:reveal>
      <table class="tbl">
        <thead>
          <tr>
            <th scope="col"><span class="sr">Recurso</span></th>
            {#each PLANS as plan (plan.id)}
              <th scope="col" class:destaque={plan.id === 'redacao'}>
                {plan.name}
                <small>{plan.forWho}</small>
              </th>
            {/each}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Preço por mês</th>
            {#each PLANS as plan (plan.id)}
              <td class="p num" class:destaque={plan.id === 'redacao'}>
                {brl(plan.monthlyCents)}
              </td>
            {/each}
          </tr>
          <tr>
            <th scope="row">Roteiros por mês</th>
            {#each PLANS as plan (plan.id)}
              <td class="num">{plan.scripts}</td>
            {/each}
          </tr>
          <tr>
            <th scope="row">Fontes RSS</th>
            {#each PLANS as plan (plan.id)}
              <td class="num">{plan.sources}</td>
            {/each}
          </tr>
          <tr>
            <th scope="row">Saída</th>
            {#each PLANS as plan (plan.id)}
              <td>Telegram, CSV e Markdown</td>
            {/each}
          </tr>
          <tr>
            <th scope="row"><span class="sr">Escolher plano</span></th>
            {#each PLANS as plan (plan.id)}
              <td>
                <a class="btn {plan.id === 'redacao' ? 'btn-primary' : ''}" href="/criar-conta"
                  >Escolher {plan.name}</a
                >
              </td>
            {/each}
          </tr>
        </tbody>
      </table>
    </div>
    <p class="pay-note">
      Pagamento adiantado por 3, 6 ou 12 meses. Parcele em 2 a 12 vezes no cartão ou pague metade
      agora e o resto em 30 dias.
    </p>
  </section>

  <section class="sec faq" aria-labelledby="h-faq">
    <h2 id="h-faq">Perguntas diretas</h2>
    <div class="faq-list">
      {#each FAQ as [question, answer], i (i)}
        <div class="faq-item">
          <button
            type="button"
            aria-expanded={faqAberta === i}
            aria-controls={'faq-p-' + i}
            onclick={() => (faqAberta = faqAberta === i ? -1 : i)}
          >
            {question}
            <span class="chev" aria-hidden="true"></span>
          </button>
          {#if faqAberta === i}
            <p id={'faq-p-' + i}>{answer}</p>
          {/if}
        </div>
      {/each}
    </div>
  </section>

  <section class="end" aria-labelledby="h-end">
    <h2 id="h-end" use:reveal>Pronto para a primeira pauta?</h2>
    <a class="btn btn-primary" href="/criar-conta">Criar conta</a>
  </section>
  <footer class="foot">
    <span>Letrimo</span><a href="/entrar">Entrar</a><a href="/termos">Termos de uso</a><a
      href="/privacidade">Privacidade</a
    >
  </footer>
</main>
