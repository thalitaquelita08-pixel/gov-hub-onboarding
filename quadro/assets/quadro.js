// Quadro do Projeto (?projeto=<slug>): a visão geral de cada projeto, a partir de dados/<slug>.json.
// Uma sub-aba por projeto (dados/index.json). Cada uma mostra:
// - Onde estamos agora: metas e entregáveis concluídos e as próximas entregas;
// - O projeto até aqui: a síntese escrita a partir dos relatórios mensais;
// - Metas e entregáveis: as metas do TED, cada uma com os seus entregáveis e a situação de cada um.
// A aba de retrospectiva (tipo "retrospectiva") reúne o ano: publicações, eventos, parcerias, equipe e redes.
// O projeto escolhido fica na URL e no navegador (localStorage), para a próxima visita abrir nele.
import { montarTopo } from './cabecalho.js';
import { el, svg, ICONES } from './dom.js';

const $ = (id) => document.getElementById(id);
const CHAVE = 'quadro-projeto';

montarTopo();

const cache = new Map();
function buscar(url) {
  if (!cache.has(url)) {
    const p = fetch(url).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
    p.catch(() => cache.delete(url));
    cache.set(url, p);
  }
  return cache.get(url);
}

function lerSalvo() { try { return localStorage.getItem(CHAVE); } catch { return null; } }
function salvar(slug) { try { localStorage.setItem(CHAVE, slug); } catch { /* segue sem lembrar */ } }

// "2026-11" -> "Novembro de 2026"
function nomeDoMes(aaaamm) {
  const [a, m] = String(aaaamm).split('-').map(Number);
  if (!a || !m) return String(aaaamm);
  const t = new Date(a, m - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return t.charAt(0).toUpperCase() + t.slice(1);
}

// Links só http(s): o conteúdo vem de relatórios e não deve virar javascript: nem outro esquema.
const urlSegura = (u) => /^https?:\/\//i.test(String(u || ''));

// ---- Metas do plano de trabalho (TED) ------------------------------------------------------
// Cada meta tem uma situação: concluida, andamento, nao-iniciada ou a-confirmar (padrão).
// O formato antigo, { cumprida: true }, continua valendo como "concluida".
const SITUACOES = ['concluida', 'andamento', 'nao-iniciada', 'a-confirmar'];
const ROTULO_SITUACAO = { concluida: 'Concluída', andamento: 'Em andamento', 'nao-iniciada': 'Não iniciada', 'a-confirmar': 'A confirmar' };
function situacaoDa(m) {
  if (SITUACOES.includes(m.situacao)) return m.situacao;
  return m.cumprida ? 'concluida' : 'a-confirmar';
}

const entregaveisDe = (metas) => metas.flatMap((m) => m.entregaveis || []);
const contarSit = (lista) => Object.fromEntries(SITUACOES.map((s) => [s, lista.filter((x) => situacaoDa(x) === s).length]));

// Cada meta abre para mostrar os seus entregáveis (produtos do TED), cada um com a sua situação.
function blocoMetas(d) {
  const metas = d.metas || [];
  if (!metas.length) return null;
  return el('section', { class: 'q-metas-sec', 'aria-labelledby': 'q-metas-titulo' },
    el('h2', { id: 'q-metas-titulo', tabindex: -1 }, 'Metas e entregáveis'),
    d.metas_fonte ? el('p', { class: 'q-dica' }, d.metas_fonte) : null,
    el('ol', { class: 'q-metas-lista' }, ...metas.map((m, i) => {
      const s = situacaoDa(m);
      const ents = m.entregaveis || [];
      const feitos = ents.filter((x) => situacaoDa(x) === 'concluida').length;
      const info = [m.prazo ? 'Prazo: ' + m.prazo : null, ents.length ? `${feitos} de ${ents.length} entregáveis concluídos` : null, m.nota]
        .filter(Boolean).join(' · ');
      const cabeca = [
        el('span', { class: 'q-meta-num' }, m.numero || String(i + 1)),
        el('div', { class: 'q-meta-corpo' },
          el('p', { class: 'q-meta-titulo' }, m.titulo),
          info ? el('p', { class: 'q-meta-info' }, info) : null),
        el('span', { class: 'chip q-chip-' + s }, ROTULO_SITUACAO[s]),
      ];
      if (!ents.length) return el('li', { class: 'q-meta q-sit-' + s }, ...cabeca);
      return el('li', { class: 'q-meta-item' }, el('details', { class: 'q-meta-det' },
        el('summary', { class: 'q-meta q-sit-' + s }, ...cabeca, el('span', { class: 'q-abrir' }, svg(ICONES.seta))),
        el('ul', { class: 'q-entregaveis' }, ...ents.map((x) => {
          const sx = situacaoDa(x);
          return el('li', {}, el('span', {}, x.titulo), el('span', { class: 'chip q-chip-' + sx }, ROTULO_SITUACAO[sx]));
        }))));
    })));
}

// Barra empilhada (concluídos e em andamento) e legenda, para metas ou entregáveis.
function cartaoProgresso(rotulo, lista, { nomes = ['concluída', 'concluídas'], link = null } = {}) {
  const c = contarSit(lista);
  const n = lista.length;
  const pct = (k) => (n ? Math.round((k / n) * 100) : 0);
  const resumo = SITUACOES.map((s) => [s, c[s]]).filter(([, k]) => k > 0);
  // Concordância da legenda com o número e o gênero (metas: concluídas; entregáveis: concluídos).
  const legenda = (s, k) => {
    const nome = k === 1 ? nomes[0] : nomes[1];
    if (s === 'concluida') return nome;
    if (s === 'nao-iniciada') return nome.replace('concluíd', 'não iniciad');
    return ROTULO_SITUACAO[s].toLowerCase();
  };
  return el('div', { class: 'q-cartao' },
    el('p', { class: 'q-rotulo' }, rotulo),
    ...(n
      ? [
        el('p', { class: 'q-valor' }, `${c.concluida} de ${n}`, el('span', {}, ' ' + (c.concluida === 1 ? nomes[0] : nomes[1]))),
        el('div', { class: 'progress-track q-barra', role: 'img', 'aria-label': resumo.map(([s, k]) => `${k} ${legenda(s, k)}`).join(', ') },
          el('div', { class: 'progress-fill', style: `width:${pct(c.concluida)}%` }),
          el('div', { class: 'q-barra-and', style: `width:${pct(c.andamento)}%` })),
        el('ul', { class: 'q-legenda' }, ...resumo.map(([s, k]) => el('li', { class: 'q-sit-' + s }, el('i', { 'aria-hidden': 'true' }), `${k} ${legenda(s, k)}`))),
        link,
      ]
      : [el('p', { class: 'q-vazio' }, 'A definir.')]));
}

// ---- Onde estamos agora: o projeto como um todo ---------------------------------------------
function blocoAgora(d, { rotulo = 'Metas do plano de trabalho' } = {}) {
  const metas = d.metas || [];
  return el('section', { class: 'q-agora', 'aria-labelledby': 'q-agora-titulo' },
    el('h2', { id: 'q-agora-titulo' }, 'Onde estamos agora'),
    el('div', { class: 'q-agora-grade' },
      cartaoProgresso(rotulo, metas, { link: metas.length ? el('a', { class: 'btn-link q-ver-metas', href: '#q-metas-titulo' }, 'Ver as metas') : null }),
      cartaoProgresso('Entregáveis', entregaveisDe(metas), { nomes: ['concluído', 'concluídos'] })));
}

// Síntese do projeto, escrita a partir dos relatórios mensais (lista de frases).
function blocoResumo(d, { titulo = 'O projeto até aqui', vazio = null } = {}) {
  const r = d.resumo || [];
  if (!r.length && !vazio) return null;
  return el('section', { class: 'q-metas-sec', 'aria-labelledby': 'q-resumo-titulo' },
    el('h2', { id: 'q-resumo-titulo' }, titulo),
    el('div', { class: 'q-cartao q-resumo' }, r.length ? el('ul', { class: 'q-proximos' }, ...r.map((t) => el('li', {}, t)))
      : el('p', { class: 'q-vazio' }, vazio)));
}

// ---- Sub-abas, seletor e troca de projeto -------------------------------------------------
let projetos = [];
let atual = null;

async function abrir(slug, { foco = false, ano = null } = {}) {
  const busca = new URLSearchParams(location.search);   // antes de a URL mudar
  const frenteUrl = busca.get('frente');
  atual = slug;
  salvar(slug);
  const info = projetos.find((p) => p.slug === slug);
  // Retrospectiva: um arquivo por ano (retrospectiva-<ano>.json), escolhido pelos botões de ano.
  const anos = info.tipo === 'retrospectiva' ? (info.anos || []).map(Number) : [];
  const anoPedido = Number(ano || busca.get('ano'));
  const anoSel = anos.length ? (anos.includes(anoPedido) ? anoPedido : Math.max(...anos)) : null;
  const arquivo = anoSel ? 'retrospectiva-' + anoSel : slug;
  history.replaceState(null, '', '?projeto=' + encodeURIComponent(slug) + (anoSel ? '&ano=' + anoSel : ''));
  document.title = `Quadro do Projeto · ${info.sigla} · Gov Hub`;
  document.querySelectorAll('#abas [role="tab"]').forEach((b) => {
    const sel = b.dataset.slug === slug;
    b.setAttribute('aria-selected', String(sel));
    b.tabIndex = sel ? 0 : -1;
    if (sel) $('painel').setAttribute('aria-labelledby', b.id);
  });
  $('seletor').value = slug;

  const painel = $('painel');
  painel.replaceChildren(el('p', { class: 'msg' }, 'Carregando…'));
  let d;
  try { d = await buscar('dados/' + encodeURIComponent(arquivo) + '.json'); } catch { d = null; }
  if (atual !== slug) return;   // outra aba foi escolhida enquanto carregava
  if (!d) { painel.replaceChildren(el('p', { class: 'msg' }, 'Não foi possível carregar o quadro deste projeto.')); return; }

  if (info.tipo === 'retrospectiva') {
    // O ano mais recente junta os quadros de todos os projetos e frentes (o estado atual deles).
    const recente = anoSel === Math.max(...anos);
    const outros = recente ? projetos.filter((p) => p.tipo !== 'retrospectiva') : [];
    const quadros = await Promise.all(outros.map((p) => buscar('dados/' + encodeURIComponent(p.slug) + '.json').catch(() => null)));
    if (atual !== slug) return;
    desenharRetrospectiva(info, d, outros.map((p, i) => ({ info: p, d: quadros[i] })).filter((x) => x.d), { foco, anos, ano: anoSel, recente });
    return;
  }
  desenhar(info, d, frenteUrl, { foco });
}

// Frentes transversais: cada frente é um botão e tem as suas próprias metas, próximas entregas e
// linha do tempo (em d.frentes[i]). A frente escolhida fica na URL (&frente=<slug>).
const slugDe = (t) => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const frentesDe = (d) => (d.frentes || []).map((f) => (typeof f === 'string' ? { nome: f } : f))
  .map((f) => ({ ...f, slug: f.slug || slugDe(f.nome) }));

function desenhar(info, d, frentePedida, { foco = false } = {}) {
  const painel = $('painel');
  const frentes = frentesDe(d);
  const frente = frentes.length ? (frentes.find((f) => f.slug === frentePedida) || frentes[0]) : null;
  if (frente) history.replaceState(null, '', '?projeto=' + encodeURIComponent(info.slug) + '&frente=' + encodeURIComponent(frente.slug));
  const dados = frente || d;   // com frentes, os blocos mostram a frente escolhida
  const comMetas = !frente || (frente.metas || []).length > 0;   // frente só mostra progresso se tiver metas

  painel.replaceChildren(...[   // replaceChildren escreveria "null" na página: os blocos vazios saem antes
    el('header', { class: 'q-cab' },
      info.sigla !== info.nome ? el('p', { class: 'kicker' }, info.sigla) : null,
      el('h2', { class: 'bloco-titulo' }, info.nome),
      d.titulo ? el('p', { class: 'q-subtitulo' }, d.titulo) : null,
      d.periodo ? el('p', { class: 'q-periodo' }, d.periodo) : null,
      d.atualizado ? el('p', { class: 'q-atualizado' }, d.atualizado) : null,
      frentes.length ? el('div', { class: 'q-frentes', role: 'group', 'aria-label': 'Escolha a frente' },
        ...frentes.map((f) => el('button', {
          type: 'button', 'aria-pressed': String(f === frente),
          onclick: () => { desenhar(info, d, f.slug); painel.querySelector('.q-frente-titulo').focus({ preventScroll: true }); },
        }, f.nome))) : null),
    frente ? el('h3', { class: 'q-frente-titulo', tabindex: -1 }, frente.nome) : null,
    d.exemplo ? el('p', { class: 'q-aviso', role: 'note' },
      el('strong', {}, 'Dados de exemplo. '),
      'Este quadro ainda não mostra o projeto real: o conteúdo vai ser preenchido com os relatórios mensais.') : null,
    // Frentes transversais em geral não têm metas: mostram só o que foi entregue e produzido.
    !frente && (dados.aviso || d.aviso) ? el('p', { class: 'q-aviso', role: 'note' }, el('strong', {}, 'Em construção. '), dados.aviso || d.aviso) : null,
    comMetas ? blocoAgora(dados, frente ? { rotulo: 'Metas da frente' } : {}) : null,
    frente ? blocoResumo(dados, { titulo: 'O que foi entregue e produzido', vazio: 'Ainda sem entregas registradas.' }) : blocoResumo(dados),
    comMetas ? blocoMetas(dados) : null].filter(Boolean));
  if (foco) painel.focus({ preventScroll: true });
}

// ---- Retrospectiva do ano (aba geral) -------------------------------------------------------
// dados/retrospectiva-<ano>.json traz o texto (abertura e destaques por projeto); os números e
// as entregas do ano saem dos quadros dos projetos. Um projeto com frentes conta cada frente.
function unidades(x) {
  const frentes = frentesDe(x.d);
  if (!frentes.length) return [{ chave: x.info.slug, rotulo: x.info.sigla, dados: x.d }];
  return frentes.map((f) => ({ chave: x.info.slug + '/' + f.slug, rotulo: f.nome, grupo: x.info.sigla, dados: f }));
}

// Gráfico de execução: uma barra por projeto com os entregáveis concluídos e em
// andamento sobre o total previsto nas metas, do que mais executou ao que menos executou.
function graficoExecucao(unids) {
  const linhas = unids.map((u) => {
    const ents = entregaveisDe(u.dados.metas || []);
    const c = contarSit(ents);
    return { u, n: ents.length, c, pct: ents.length ? c.concluida / ents.length : 0 };
  });
  const ordem = (a, b) => b.pct - a.pct || b.c.andamento / b.n - a.c.andamento / a.n;
  const projetosCom = linhas.filter((x) => x.n && !x.u.grupo).sort(ordem);
  const frentesCom = linhas.filter((x) => x.n && x.u.grupo).sort(ordem);
  const sem = linhas.filter((x) => !x.n && !x.u.grupo).map((x) => x.u.rotulo);
  // Frente sem metas entra à parte, com o número de registros do que entregou e produziu.
  const frentesSem = linhas.filter((x) => !x.n && x.u.grupo).map((x) => ({ u: x.u, n: (x.u.dados.resumo || []).length }))
    .filter((x) => x.n).sort((a, b) => b.n - a.n);
  if (!projetosCom.length && !frentesCom.length && !frentesSem.length) return null;
  const p100 = (k, n) => Math.round((k / n) * 100);
  const maxF = Math.max(1, ...frentesSem.map((x) => x.n));
  const barras = (lista) => el('ul', { class: 'q-grafico-linhas' }, ...lista.map(({ u, n, c }) => {
    const txt = `${u.rotulo}: ${c.concluida} de ${n} entregáveis concluídos (${p100(c.concluida, n)}%), ${c.andamento} em andamento`;
    return el('li', { title: txt },
      el('span', { class: 'q-grafico-nome' }, u.rotulo),
      el('div', { class: 'progress-track q-barra', role: 'img', 'aria-label': txt },
        el('div', { class: 'progress-fill', style: `width:${p100(c.concluida, n)}%` }),
        el('div', { class: 'q-barra-and', style: `width:${p100(c.andamento, n)}%` })),
      el('span', { class: 'q-grafico-valor' }, el('strong', {}, `${p100(c.concluida, n)}%`), ` ${c.concluida} de ${n}`));
  }));
  const sub = (t) => el('p', { class: 'q-grafico-sub' }, t);
  return el('figure', { class: 'q-grafico' },
    el('figcaption', {}, el('p', { class: 'q-rotulo' }, 'Execução das entregas')),
    projetosCom.length || frentesCom.length ? el('ul', { class: 'q-legenda q-legenda-linha' },
      el('li', { class: 'q-sit-concluida' }, el('i', { 'aria-hidden': 'true' }), 'Concluídos'),
      el('li', { class: 'q-sit-andamento' }, el('i', { 'aria-hidden': 'true' }), 'Em andamento')) : null,
    projetosCom.length ? sub('Projetos') : null,
    projetosCom.length ? barras(projetosCom) : null,
    sem.length ? el('p', { class: 'q-meta-info' }, 'Ainda sem metas cadastradas: ' + sem.join(', ').replace(/, ([^,]*)$/, ' e $1') + '.') : null,
    frentesCom.length || frentesSem.length ? sub('Frentes transversais') : null,
    frentesCom.length ? barras(frentesCom) : null,
    frentesSem.length ? el('ul', { class: 'q-grafico-linhas' }, ...frentesSem.map(({ u, n }) => {
      const txt = `${u.rotulo}: ${n} ${n === 1 ? 'registro' : 'registros'} do que foi entregue e produzido`;
      return el('li', { title: txt },
        el('span', { class: 'q-grafico-nome' }, u.rotulo),
        el('div', { class: 'progress-track q-barra', role: 'img', 'aria-label': txt },
          el('div', { class: 'progress-fill', style: `width:${p100(n, maxF)}%` })),
        el('span', { class: 'q-grafico-valor' }, el('strong', {}, String(n)), n === 1 ? ' registro' : ' registros'));
    })) : null);
}

function desenharRetrospectiva(info, r, quadros, { foco = false, anos = [], ano: anoSel = null, recente = true } = {}) {
  const ano = String(r.ano || '');
  const todas = quadros.flatMap(unidades);
  const destaques = r.destaques || {};
  const publicacoes = r.publicacoes || [];
  const eventos = r.eventos || [];
  const parcerias = r.parcerias || [];
  const equipe = r.equipe || {};
  const redes = r.redes || [];

  const num = (v) => (typeof v === 'number' ? v.toLocaleString('pt-BR') : null);
  const numero = (valor, rotulo) => el('div', { class: 'q-cartao q-numero' },
    valor === null ? el('p', { class: 'q-valor q-valor-vazio' }, 'A definir') : el('p', { class: 'q-valor' }, valor),
    el('p', { class: 'q-rotulo' }, rotulo));
  const secao = (id, titulo, ...conteudo) => el('section', { class: 'q-metas-sec', 'aria-labelledby': id },
    el('h2', { id }, titulo), ...conteudo);
  const vazio = (t) => el('p', { class: 'q-vazio' }, t);
  // Item de lista com título (link, se houver), tipo e mês.
  const item = (x, titulo) => el('li', { class: 'q-retro-item' },
    el('div', {},
      x.tipo ? el('span', { class: 'chip q-tipo q-tag-' + slugDe(x.tipo) }, x.tipo) : null,
      urlSegura(x.url) ? el('a', { class: 'q-meta-titulo q-link', href: x.url, target: '_blank', rel: 'noopener' }, titulo)
        : el('p', { class: 'q-meta-titulo' }, titulo),
      [x.descricao, x.local, x.mes ? nomeDoMes(x.mes) : null].filter(Boolean).length
        ? el('p', { class: 'q-meta-info' }, [x.descricao, x.local, x.mes ? nomeDoMes(x.mes) : null].filter(Boolean).join(' · ')) : null));
  const lista = (itens, nome) => (itens.length ? el('ul', { class: 'q-metas-lista' }, ...itens.map((x) => item(x, x[nome])))
    : vazio('A definir.'));

  const saldo = typeof equipe.entraram === 'number' && typeof equipe.sairam === 'number' ? equipe.entraram - equipe.sairam : null;

  $('painel').replaceChildren(...[
    el('header', { class: 'q-cab' },
      el('p', { class: 'kicker' }, 'Boletim do Gov Hub'),
      el('h2', { class: 'bloco-titulo' }, `${info.nome} ${ano}`),
      r.abertura ? el('p', { class: 'q-subtitulo' }, r.abertura) : null,
      r.atualizado ? el('p', { class: 'q-atualizado' }, r.atualizado) : null,
      anos.length > 1 ? el('div', { class: 'q-frentes', role: 'group', 'aria-label': 'Escolha o ano' },
        ...anos.map((a) => el('button', {
          type: 'button', 'aria-pressed': String(a === anoSel),
          onclick: () => abrir(info.slug, { foco: true, ano: a }),
        }, String(a)))) : null),
    r.aviso ? el('p', { class: 'q-aviso', role: 'note' }, el('strong', {}, 'Em construção. '), r.aviso) : null,
    recente ? graficoExecucao(todas) : null,

    el('section', { class: 'q-agora', 'aria-labelledby': 'q-ano-titulo' },
      el('h2', { id: 'q-ano-titulo' }, `${ano} em números`),
      el('div', { class: 'q-numeros' },
        numero(String(publicacoes.length), publicacoes.length === 1 ? 'publicação' : 'publicações'),
        numero(String(eventos.length), eventos.length === 1 ? 'evento' : 'eventos'),
        numero(String(parcerias.length), parcerias.length === 1 ? 'nova parceria' : 'novas parcerias'),
        numero(num(equipe.entraram) === null ? null : '+' + num(equipe.entraram), 'pessoas entraram'),
        numero(num(equipe.sairam) === null ? null : '−' + num(equipe.sairam), 'pessoas saíram'))),

    secao('q-retro-pub', 'Publicações', lista(publicacoes, 'titulo')),
    secao('q-retro-ev', 'Eventos', lista(eventos, 'titulo')),
    secao('q-retro-parc', 'Parcerias', lista(parcerias, 'nome')),

    secao('q-retro-equipe', 'Equipe',
      el('div', { class: 'q-numeros' },
        numero(num(equipe.inicio_do_ano), 'pessoas no início do ano'),
        numero(num(equipe.entraram) === null ? null : '+' + num(equipe.entraram), 'entraram'),
        numero(num(equipe.sairam) === null ? null : '−' + num(equipe.sairam), 'saíram'),
        numero(saldo === null ? null : (saldo > 0 ? '+' : saldo < 0 ? '−' : '') + Math.abs(saldo).toLocaleString('pt-BR'), 'saldo do ano'),
        numero(num(equipe.fim_do_ano), 'pessoas no fim do ano'))),

    secao('q-retro-redes', 'Redes sociais',
      redes.length ? el('ul', { class: 'q-retro-grade' }, ...redes.map((x) => {
        const cresc = typeof x.seguidores_inicio === 'number' && typeof x.seguidores_fim === 'number' ? x.seguidores_fim - x.seguidores_inicio : null;
        return el('li', { class: 'q-cartao q-retro' },
          el('h3', {}, urlSegura(x.url) ? el('a', { class: 'q-link', href: x.url, target: '_blank', rel: 'noopener' }, x.rede) : x.rede),
          el('dl', { class: 'q-redes' },
            el('div', {}, el('dt', {}, 'Seguidores'), el('dd', {}, num(x.seguidores_fim) || 'a definir',
              cresc === null ? null : el('span', {}, ` (${cresc >= 0 ? '+' : '−'}${Math.abs(cresc).toLocaleString('pt-BR')} no ano)`))),
            el('div', {}, el('dt', {}, 'Publicações no ano'), el('dd', {}, num(x.publicacoes) || 'a definir'))),
          x.destaque ? el('p', { class: 'q-meta-info' }, x.destaque) : null);
      })) : vazio('A definir.')),

    recente && secao('q-retro-proj', 'Projetos e frentes',
      el('ul', { class: 'q-retro-grade' }, ...todas.map((u) => {
        const ms = u.dados.metas || [];
        const feitas = ms.filter((m) => situacaoDa(m) === 'concluida').length;
        const ents = entregaveisDe(ms);
        const entsFeitos = ents.filter((x) => situacaoDa(x) === 'concluida').length;
        const txt = destaques[u.chave] || [];
        return el('li', { class: 'q-cartao q-retro' },
          u.grupo ? el('p', { class: 'q-rotulo' }, u.grupo) : null,
          el('h3', {}, u.rotulo),
          u.grupo && !ms.length ? null : el('p', { class: 'q-retro-num' },
            ms.length ? `${feitas} de ${ms.length} metas concluídas` : 'Metas a definir',
            ents.length ? ` · ${entsFeitos} de ${ents.length} entregáveis` : null),
          txt.length ? el('ul', { class: 'q-proximos' }, ...txt.map((t) => el('li', {}, t)))
            : el('p', { class: 'q-vazio' }, 'Destaques do ano a definir.'));
      }))),

  ].filter(Boolean));
  if (foco) $('painel').focus({ preventScroll: true });
}

function montarAbas() {
  $('abas').replaceChildren(...projetos.map((p, i) => el('button', {
    type: 'button', role: 'tab', id: 'aba-' + p.slug, 'data-slug': p.slug, 'aria-controls': 'painel',
    'aria-selected': 'false', tabindex: -1, title: p.nome,
    onclick: () => abrir(p.slug),
    onkeydown: (ev) => {
      const passo = { ArrowRight: 1, ArrowLeft: -1 }[ev.key];
      let j = passo ? (i + passo + projetos.length) % projetos.length : ev.key === 'Home' ? 0 : ev.key === 'End' ? projetos.length - 1 : null;
      if (j === null) return;
      ev.preventDefault();
      $('aba-' + projetos[j].slug).focus();
      abrir(projetos[j].slug);
    },
  }, p.sigla)));
  $('seletor').replaceChildren(...projetos.map((p) => el('option', { value: p.slug }, `${p.sigla} · ${p.nome}`)));
  $('seletor').addEventListener('change', (ev) => abrir(ev.target.value, { foco: true }));
}

try {
  projetos = (await buscar('dados/index.json')).projetos || [];
} catch { projetos = []; }

if (!projetos.length) {
  $('painel').replaceChildren(el('p', { class: 'msg' }, 'Não foi possível carregar o Quadro do Projeto.'));
} else {
  montarAbas();
  let pedido = new URLSearchParams(location.search).get('projeto');
  let ano = null;
  // Links antigos (?projeto=retrospectiva-2026) abrem a retrospectiva no ano certo.
  const antigo = /^retrospectiva-(\d{4})$/.exec(pedido || '');
  if (antigo) { pedido = 'retrospectiva'; ano = antigo[1]; }
  const existe = (s) => s && projetos.some((p) => p.slug === s);
  abrir([pedido, lerSalvo()].find(existe) || projetos[0].slug, { ano });
}
