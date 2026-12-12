/** Feeds fictícios para os testes e para as capturas. Nada aqui é notícia real. */
const CATALOG = {
  cidades: {
    title: 'Gazeta do Vale — Cidades',
    items: [
      [
        'ciclovia',
        'Prefeitura de Vale Verde anuncia ciclovia de 12 km até a rodoviária',
        'A Prefeitura de Vale Verde anunciou nesta terça-feira a construção de uma ciclovia de 12 quilômetros ligando o centro à rodoviária. A obra deve começar em março e custar R$ 18 milhões, segundo a administração municipal. A secretaria de Mobilidade afirma que o trajeto terá faixa separada do trânsito em toda a extensão. A prefeitura não divulgou quando a obra deve ser concluída.',
      ],
      [
        'metro',
        'Linha de metrô terá horários ampliados aos sábados',
        'A linha de metrô de Vale Verde vai funcionar até a meia-noite aos sábados, a partir do mês que vem, informou a companhia. Hoje a última viagem sai às 23 horas. Segundo a companhia, o novo horário atende quem trabalha em turnos noturnos.',
      ],
      [
        'ponte',
        'Ponte do Rio Claro será interditada para reforma por 40 dias',
        'A ponte do Rio Claro será interditada por 40 dias para reforma. O trânsito será desviado pela avenida Beira-Rio. A obra troca o piso e reforça as vigas laterais, e a prefeitura recomenda sair com antecedência nos horários de pico.',
      ],
    ],
  },
  tecnologia: {
    title: 'Portal Horizonte — Tecnologia',
    items: [
      [
        'curso',
        'Universidade lança curso gratuito de análise de dados para jovens de 16 a 24 anos',
        'Uma universidade pública abriu 300 vagas em um curso gratuito de análise de dados voltado a jovens de 16 a 24 anos. As aulas serão online e as inscrições vão até o dia 20. Não é exigida experiência prévia com programação ou estatística. O texto não informa a carga horária total do curso.',
      ],
      [
        'satelite',
        'Satélite de baixo custo mede a umidade do solo em lavouras',
        'Pesquisadores testaram um satélite pequeno capaz de medir a umidade do solo em plantações. O equipamento custa menos que os sensores usados atualmente, segundo os autores. Os dados ajudam o produtor a decidir quando irrigar e a economizar água. Os autores não informaram o valor exato do equipamento.',
      ],
    ],
  },
  cultura: {
    title: 'Portal Horizonte — Cultura',
    items: [
      [
        'festival',
        'Festival de cinema abre inscrições para curtas de até 15 minutos',
        'Estão abertas as inscrições para o festival de cinema que exibe curtas-metragens de até 15 minutos. Os filmes podem ser enviados até o fim do mês, sem custo, de qualquer lugar do país. Os selecionados serão exibidos em três sessões abertas ao público.',
      ],
    ],
  },
  longo: {
    title:
      'Associação dos Pequenos Produtores Rurais do Sul de Minas Gerais — Boletim semanal e notas de mercado',
    items: [
      [
        'cafe',
        'Safra de café do Sul de Minas deve crescer 8% em 2027, estima associação de pequenos produtores rurais em boletim semanal',
        'A safra de café do Sul de Minas deve crescer 8% em 2027, estima o boletim semanal da associação de pequenos produtores. A chuva regular durante a floração foi apontada como o principal fator da alta. O boletim não traz estimativa de preço para a saca.',
      ],
    ],
  },
};

export const feedNames = () => Object.keys(CATALOG);

export function feedXml(name, host) {
  const feed = CATALOG[name];
  if (!feed) return null;
  const now = Date.now();
  const items = feed.items
    .map(([slug, title, body], i) => {
      const date = new Date(now - (i + 1) * 47 * 60_000).toUTCString();
      return `<item><title>${title}</title><link>${host}/materia/${name}/${slug}</link><guid>${name}-${slug}</guid><pubDate>${date}</pubDate><description><![CDATA[<p>${body}</p>]]></description></item>`;
    })
    .join('');
  return `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${feed.title}</title>${items}</channel></rss>`;
}

export const feedTitle = (name) => CATALOG[name]?.title ?? name;
