// Quadro do Projeto (quadro.html?projeto=<slug>): o projeto em movimento, a partir de docs/quadro/<slug>.json.
// Uma sub-aba por projeto (docs/quadro/index.json). Cada uma tem dois blocos:
// - Onde estamos agora: fase, metas cumpridas do plano de trabalho e próximas entregas;
// - Linha do tempo: um kanban com uma coluna por mês e, no fim, a coluna "Próximo".
// O projeto escolhido fica na URL e no navegador (localStorage), para a próxima visita abrir nele.
import { progresso } from './progresso.js';
import { montarTopo } from './topo.js';
import { el, svg, ICONES } from './dom.js';

const $ = (id) => document.getElementById(id);
const CHAVE = 'quadro-projeto';

montarTopo(progresso);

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

function blocoMetas(d) {
  const metas = d.metas || [];
  if (!metas.length) return null;
  return el('section', { class: 'q-metas-sec', 'aria-labelledby': 'q-metas-titulo' },
    el('h2', { id: 'q-metas-titulo', tabindex: -1 }, 'Metas do plano de trabalho'),
    d.metas_fonte ? el('p', { class: 'q-dica' }, d.metas_fonte) : null,
    el('ol', { class: 'q-metas-lista' }, ...metas.map((m, i) => {
      const s = situacaoDa(m);
      return el('li', { class: 'q-meta q-sit-' + s },
        el('span', { class: 'q-meta-num' }, m.numero || String(i + 1)),
        el('div', { class: 'q-meta-corpo' },
          el('p', { class: 'q-meta-titulo' }, m.titulo),
          m.prazo || m.nota ? el('p', { class: 'q-meta-info' }, [m.prazo ? 'Prazo: ' + m.prazo : null, m.nota].filter(Boolean).join(' · ')) : null),
        el('span', { class: 'chip q-chip-' + s }, ROTULO_SITUACAO[s]));
    })));
}

// ---- Onde estamos agora ------------------------------------------------------------------
function blocoAgora(d) {
  const metas = d.metas || [];
  const feitas = metas.filter((m) => situacaoDa(m) === 'concluida').length;
  const pct = metas.length ? Math.round((feitas / metas.length) * 100) : 0;
  const fase = d.fase;

  const cartaoFase = el('div', { class: 'q-cartao' },
    el('p', { class: 'q-rotulo' }, 'Fase atual'),
    fase
      ? el('p', { class: 'q-valor' }, `Fase ${fase.atual} de ${fase.total}`, fase.nome ? el('span', {}, ' · ' + fase.nome) : null)
      : el('p', { class: 'q-vazio' }, 'A definir.'),
    fase ? el('ol', { class: 'q-fases', 'aria-hidden': 'true' },
      ...Array.from({ length: fase.total }, (_, i) => el('li', {
        class: i + 1 < fase.atual ? 'feita' : i + 1 === fase.atual ? 'atual' : '',
      }))) : null);

  // Barra empilhada: concluídas, em andamento e o resto (não iniciadas ou a confirmar).
  const conta = (s) => metas.filter((m) => situacaoDa(m) === s).length;
  const andamento = conta('andamento');
  const pctAnd = metas.length ? Math.round((andamento / metas.length) * 100) : 0;
  const resumo = SITUACOES.map((s) => [s, conta(s)]).filter(([, n]) => n > 0);
  const cartaoMetas = el('div', { class: 'q-cartao' },
    el('p', { class: 'q-rotulo' }, 'Metas do plano de trabalho'),
    ...(metas.length
      ? [
        el('p', { class: 'q-valor' }, `${feitas} de ${metas.length}`, el('span', {}, feitas === 1 ? ' concluída' : ' concluídas')),
        el('div', { class: 'progress-track q-barra', role: 'img', 'aria-label': resumo.map(([s, n]) => `${n} ${ROTULO_SITUACAO[s].toLowerCase()}`).join(', ') },
          el('div', { class: 'progress-fill', style: `width:${pct}%` }),
          el('div', { class: 'q-barra-and', style: `width:${pctAnd}%` })),
        el('ul', { class: 'q-legenda' }, ...resumo.map(([s, n]) => el('li', { class: 'q-sit-' + s }, el('i', { 'aria-hidden': 'true' }), `${n} ${ROTULO_SITUACAO[s].toLowerCase()}`))),
        el('a', { class: 'btn-link q-ver-metas', href: '#q-metas-titulo' }, 'Ver as metas'),
      ]
      : [el('p', { class: 'q-vazio' }, 'A definir.')]));

  const proximos = (d.proximos || []).map((p) => (typeof p === 'string' ? p : p.titulo));
  const cartaoProximos = el('div', { class: 'q-cartao' },
    el('p', { class: 'q-rotulo' }, 'Próximas entregas'),
    proximos.length
      ? el('ul', { class: 'q-proximos' }, ...proximos.map((t) => el('li', {}, t)))
      : el('p', { class: 'q-vazio' }, 'A definir.'));

  return el('section', { class: 'q-agora', 'aria-labelledby': 'q-agora-titulo' },
    el('h2', { id: 'q-agora-titulo' }, 'Onde estamos agora'),
    el('div', { class: 'q-agora-grade' }, cartaoFase, cartaoMetas, cartaoProximos));
}

// ---- Linha do tempo em kanban -------------------------------------------------------------
function cartaoEntrega(e) {
  const quem = Array.isArray(e.quem) ? e.quem : e.quem ? [e.quem] : [];
  const onde = (e.onde || []).filter((o) => urlSegura(o.url));
  const campo = (rotulo, ...conteudo) => el('div', { class: 'q-campo' }, el('dt', {}, rotulo), el('dd', {}, ...conteudo));
  // Sem detalhes (ex.: uma próxima entrega só com o título): cartão fechado, sem abrir.
  if (!e.oque && !e.porque && !quem.length && !onde.length) {
    return el('li', {}, el('div', { class: 'q-card q-card-simples' },
      el('span', { class: 'q-card-titulo' }, e.titulo), e.tipo ? el('span', { class: 'q-tipo' }, e.tipo) : null));
  }
  return el('li', {}, el('details', { class: 'q-card' },
    el('summary', {},
      el('span', { class: 'q-card-titulo' }, e.titulo),
      e.tipo ? el('span', { class: 'q-tipo' }, e.tipo) : null,
      el('span', { class: 'q-abrir' }, svg(ICONES.seta))),
    el('dl', {},
      e.oque ? campo('O que é', e.oque) : null,
      e.porque ? campo('Por que importa', e.porque) : null,
      quem.length ? campo('Quem fez', quem.join(', ')) : null,
      onde.length ? campo('Onde ver', el('ul', { class: 'q-links' }, ...onde.map((o) => el('li', {},
        el('a', { href: o.url, target: '_blank', rel: 'noopener' }, o.rotulo || o.url))))) : null)));
}

function coluna(titulo, itens, { proximo = false } = {}) {
  return el('li', { class: 'q-coluna' + (proximo ? ' q-proximo' : '') },
    el('h3', {}, titulo, el('span', { class: 'q-conta' }, String(itens.length))),
    itens.length ? el('ul', { class: 'q-cards' }, ...itens) : el('p', { class: 'q-vazio' }, 'Nada registrado.'));
}

function blocoLinha(d) {
  const meses = [...(d.meses || [])].sort((a, b) => String(a.mes).localeCompare(String(b.mes)));
  const proximos = (d.proximos || []).map((p) => (typeof p === 'string' ? { titulo: p, tipo: 'Previsto' } : p));
  const cab = el('h2', { id: 'q-linha-titulo' }, 'Linha do tempo');
  if (!meses.length && !proximos.length) {
    return el('section', { class: 'q-linha', 'aria-labelledby': 'q-linha-titulo' }, cab,
      el('p', { class: 'q-vazio' }, 'A linha do tempo ainda vai ser preenchida com os relatórios mensais.'));
  }
  const trilho = el('ol', { class: 'q-kanban', tabindex: 0, 'aria-label': 'Entregas por mês, da mais antiga à mais recente' },
    ...meses.map((m) => coluna(nomeDoMes(m.mes), (m.entregas || []).map(cartaoEntrega))),
    coluna('Próximo', proximos.map(cartaoEntrega), { proximo: true }));
  return el('section', { class: 'q-linha', 'aria-labelledby': 'q-linha-titulo' }, cab,
    el('p', { class: 'q-dica' }, 'Cada coluna é um mês. Clique numa entrega para ver o que é, por que importa, quem fez e onde ver.'),
    trilho);
}

// ---- Sub-abas, seletor e troca de projeto -------------------------------------------------
let projetos = [];
let atual = null;

async function abrir(slug, { foco = false } = {}) {
  const frenteUrl = new URLSearchParams(location.search).get('frente');   // antes de a URL mudar
  atual = slug;
  salvar(slug);
  history.replaceState(null, '', 'quadro.html?projeto=' + encodeURIComponent(slug));
  const info = projetos.find((p) => p.slug === slug);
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
  try { d = await buscar('docs/quadro/' + encodeURIComponent(slug) + '.json'); } catch { d = null; }
  if (atual !== slug) return;   // outra aba foi escolhida enquanto carregava
  if (!d) { painel.replaceChildren(el('p', { class: 'msg' }, 'Não foi possível carregar o quadro deste projeto.')); return; }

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
  if (frente) history.replaceState(null, '', 'quadro.html?projeto=' + encodeURIComponent(info.slug) + '&frente=' + encodeURIComponent(frente.slug));
  const dados = frente || d;   // com frentes, os blocos mostram a frente escolhida

  painel.replaceChildren(...[   // replaceChildren escreveria "null" na página: os blocos vazios saem antes
    el('header', { class: 'q-cab' },
      info.sigla !== info.nome ? el('p', { class: 'kicker' }, info.sigla) : null,
      el('h2', { class: 'bloco-titulo' }, info.nome),
      d.titulo ? el('p', { class: 'q-subtitulo' }, d.titulo) : null,
      d.periodo ? el('p', { class: 'q-periodo' }, d.periodo) : null,
      frentes.length ? el('div', { class: 'q-frentes', role: 'group', 'aria-label': 'Escolha a frente' },
        ...frentes.map((f) => el('button', {
          type: 'button', 'aria-pressed': String(f === frente),
          onclick: () => { desenhar(info, d, f.slug); painel.querySelector('.q-frente-titulo').focus({ preventScroll: true }); },
        }, f.nome))) : null),
    frente ? el('h3', { class: 'q-frente-titulo', tabindex: -1 }, frente.nome) : null,
    d.exemplo ? el('p', { class: 'q-aviso', role: 'note' },
      el('strong', {}, 'Dados de exemplo. '),
      'Este quadro ainda não mostra o projeto real: o conteúdo vai ser preenchido com os relatórios mensais.') : null,
    (dados.aviso || d.aviso) ? el('p', { class: 'q-aviso', role: 'note' }, el('strong', {}, 'Em construção. '), dados.aviso || d.aviso) : null,
    blocoAgora(dados),
    blocoMetas(dados),
    blocoLinha(dados)].filter(Boolean));
  // A linha do tempo abre no fim: os meses mais recentes e o "Próximo" ficam à vista.
  const k = painel.querySelector('.q-kanban');
  if (k) k.scrollLeft = k.scrollWidth;
  if (foco) painel.focus({ preventScroll: true });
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
  projetos = (await buscar('docs/quadro/index.json')).projetos || [];
} catch { projetos = []; }

if (!projetos.length) {
  $('painel').replaceChildren(el('p', { class: 'msg' }, 'Não foi possível carregar o Quadro do Projeto.'));
} else {
  $('voltar-trilha').prepend(svg(ICONES.voltar));
  montarAbas();
  const pedido = new URLSearchParams(location.search).get('projeto');
  const existe = (s) => s && projetos.some((p) => p.slug === s);
  abrir([pedido, lerSalvo()].find(existe) || projetos[0].slug);
}
