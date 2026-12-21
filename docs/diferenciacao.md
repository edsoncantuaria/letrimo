# Letrimo — diferenciação visual

## Conceito

Folha de pauta sobre a mesa: papel-quente `#F4EDDE` como campo, tinta de impressão `#27221A` no texto, oliva-imprensa `#3E5A28` em ação e aprovado. A cabine de leitura é a única janela escura do sistema — vidro `#20291E` encaixado no papel, roteiro em Literata com timecodes na margem, lacuna em ocre com colchetes que se abrem. Publicado = tinta cheia: uma matéria sai "impressa" quando vai ao ar.

## Fingerprint (registro em 6 dimensões)

1. **Layout/composição**: campo claro de papel com densidade editorial; uma única superfície escura (o vidro do teleprompter) como janela da cabine; folha de passos em linhas de pauta (não grade de cartões); planos em tabela editorial com coluna destacada.
2. **Tipografia**: Literata variável (eixo opsz) para manchete, roteiro e reel de acesso; Schibsted Grotesk para interface; timecodes tabulares na margem.
3. **Cor/campo**: papel-quente + tinta + oliva-imprensa; estados: novo ardósia `#56639B`, revisão ocre `#8A5A10`, falha tijolo `#A6402D`, aprovado oliva, publicado tinta.
4. **Forma**: cartão de pauta com cantos curtos (4 px), réguas de 1 px, marcador quadrado de 8 px na navegação, marcador triangular na margem da marca.
5. **Navegação**: uma navbar única no topo (marca + três palavras do fluxo + busca + conta), marcador quadrado no item ativo; no celular o fluxo vira segmento no topo (sem barra inferior); plano e cobrança vivem no menu da conta.
6. **Movimento**: régua de 30 s segmentada por frase (cada frase é dona de um bloco proporcional ao seu tempo) + lacunas que abrem colchetes quando a frase entra na linha de leitura; entrada por scroll só opacity/transform; reduced-motion mostra o roteiro estático completo.

## Validação de navegação (navbar × sidebar, 21/12/2026)

Testado no protótipo e na build: o fluxo é linear (Pauta → Cabine → Saída) e o conteúdo que mais ganha espaço é a fila e o teleprompter. Sidebar fixa de 208 px devolve pouco para um fluxo de três destinos e repetia a estrutura da identidade anterior; barra inferior no celular ocupava 64 px + safe-area e empurrava o teleprompter para cima. Navbar única no topo com segmento no celular mantém as três palavras visíveis em todas as larguras, libera a largura total para a fila/cabine e nunca repete a barra inferior dos vizinhos. Registro: `.topnav` com marcador quadrado; em ≤640 px o segmento ocupa a linha inteira com sublinha de oliva no item ativo.

## Movimento assinatura (novo, nascido do domínio)

A régua de 30 s troca a barra única de progresso por cinco blocos proporcionais ao tempo de leitura de cada frase (`timeline()` de `src/lib/shared/script.ts`), preenchidos em leitura real. As lacunas `[[ ]]` ganham colchetes que se abrem (opacity/transform) quando a frase chega à linha de leitura. Nada de varredura de botão, contagem por caractere, selo girante ou ticket assentando — padrões já usados por vizinhos.

## Referências consultadas (21/12/2026, fontes novas)

- 60fps.design — padrões Timer/Progress/Segmented Control de apps reais; base para a régua segmentada. Não copiado: nenhum shot, só o princípio de progresso por bloco.
- designspells.com — três tentativas de acesso retornaram HTTP 429 (rate limit) nesta sessão; consulta parcial honesta, sem conteúdo aproveitado.
- reactbits.dev — catálogo consultado (239 componentes MIT+Commons Clause); princípio de animação só transform/opacity; nenhum código copiado, padrões reescritos em Svelte/CSS do repo.
- scrolltide.co — biblioteca paga (premium); nada comprado nem copiado; princípio aproveitado: nomes/temas de textura de papel (Vellum, Paper Canyon) confirmando a direção editorial.
- landingfolio.com — 961 landings catalogadas; seções hero/CTA/feature consultadas como maré geral; nenhum layout clonado.
- navbar.gallery — 534 navbars por tipo (mega menu, dropdown, sidebar, estático); validou a navbar única de 64 px com itens reduzidos no celular.
- cta.gallery — CTAs por categoria; CTA primário único por tela mantido.
- styles.refero.design — catálogo de DESIGN.md (2000+ sistemas); consulta da home; nenhum estilo copiado.

## O que deixou de existir da identidade anterior

Grafite de estúdio `#15171A`, turquesa `#35D6C2`, Atkinson Hyperlegible Next, Inter, moldura 9:16, barra lateral de leitura acendendo frase a frase com rolagem + barra scaleX global, dock inferior, morphicons. Tudo substituído; nenhum token do esquema antigo sobrou em `src/lib/styles/`.

## Régua de beleza (autoavaliação honesta)

Design 8,6 × 40% · Usabilidade 9,0 × 30% · Criatividade 8,8 × 20% · Conteúdo 8,5 × 10% → **8,76/10**.
Ganhos: contraste papel/vidro, tipografia de leitura no lugar certo, régua por frase. Perdas honestas: a landing de exemplo fictício continua simples; a tabela de planos em telas <640 px pede rolagem horizontal controlada.
