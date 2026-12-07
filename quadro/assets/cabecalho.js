// Cabeçalho e rodapé do Quadro do Projeto: a barra do Gov Hub (marca e redes) e quem faz o Gov Hub.
// A página tem só <header class="site" id="topo"></header>.
import { el } from './dom.js';

const EMAIL_CONTATO = 'govhub@unb.br';
const INICIO = './';
const REDES = [
  ['https://www.instagram.com/govhub.br', 'instagram', 'Instagram'],
  ['https://github.com/GovHub-br/gov-hub', 'github', 'GitHub'],
];
const PARCEIROS = [
  ['lab-livre-white.svg', 'Lab Livre'], ['unb-light-outlined.svg', 'Universidade de Brasília'],
  ['capibaribe.png', 'Capibaribe'], ['Cidade_Democratica.png', 'Instituto Cidade Democrática'],
];
const APOIO = [
  ['ipea_footer.png', 'Ipea'], ['cidades.png', 'Ministério das Cidades'],
  ['igualdaderacial.png', 'Ministério da Igualdade Racial'], ['MGI_logo.png', 'Ministério da Gestão e da Inovação em Serviços Públicos'],
  ['MINC_logo.png', 'Ministério da Cultura'],
];

const redes = () => el('div', { class: 'gh-social' }, ...REDES.map(([href, icone, nome]) =>
  el('a', { href, target: '_blank', rel: 'noopener', 'aria-label': nome },
    el('img', { src: `assets/logo/redes/${icone}.svg`, alt: '' }))));

export function montarTopo() {
  document.getElementById('topo').replaceChildren(
    el('div', { class: 'gh-nav' }, el('div', { class: 'gh-nav-in' },
      el('a', { class: 'gh-logo', href: INICIO },
        el('img', { src: 'assets/logo/logomarca-horizontal-white.svg', alt: 'Gov Hub', width: 128, height: 30 })),
      redes())),
    el('div', { class: 'site-nav' }, el('div', { class: 'site-nav-in' },
      el('a', { class: 'marca', href: INICIO }, el('span', {}, 'Quadro do Projeto')))));
  const logos = (lista) => el('div', { class: 'gh-rodape-logos' },
    ...lista.map(([arq, nome]) => el('div', { class: 'gh-rodape-logo' }, el('img', { src: 'assets/logo/parceiros/' + arq, alt: nome }))));
  document.body.append(el('footer', { class: 'site gh-rodape' }, el('div', { class: 'gh-rodape-in' },
    el('p', { class: 'gh-rodape-rotulo' }, 'Gov Hub é uma iniciativa'), logos(PARCEIROS),
    el('p', { class: 'gh-rodape-rotulo' }, 'Apoio'), logos(APOIO),
    el('div', { class: 'gh-rodape-links' },
      el('div', { class: 'gh-rodape-contato' }, el('h4', {}, 'Contato'),
        el('ul', {}, el('li', {}, el('a', { href: 'mailto:' + EMAIL_CONTATO }, EMAIL_CONTATO))), redes())),
    el('p', { class: 'gh-rodape-credito' }, 'Quadro do Projeto · Gov Hub'))));
}
