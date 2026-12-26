/* Linha do rebaixamento
   Os resultados ficam em dados.json. Pontos e limites são calculados aqui.
   Para acrescentar uma temporada, basta incluí-la em "temporadas" no mesmo formato.
   Clube que ainda não apareceu precisa também de sigla, cores e nome de arquivo em clubes.json. */
(() => {
'use strict';
const RODADAS = 38, CORES = ['#1553c7', '#b85c00', '#15171a'], MAX = 3;
const VERDE = '#0b7a3b', VERMELHO = '#c42b2b', TINTA = '#17211c', TINTA2 = '#4c5a52';
const EXEMPLOS = [
  ['Botafogo 2026 e Fluminense 2009', [['Botafogo', 2026], ['Fluminense', 2009]]],
  ['Corinthians 2007 e 2026', [['Corinthians', 2007], ['Corinthians', 2026]]],
  ['Grêmio e Mirassol 2026', [['Grêmio', 2026], ['Mirassol', 2026]]],
  ['Flamengo 2009, 2019 e 2026', [['Flamengo', 2009], ['Flamengo', 2019], ['Flamengo', 2026]]]
];
const $ = id => document.getElementById(id);
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const num = v => v == null ? '–' : String(v).replace('.', ',');

let clubes = {}; const imagens = {};
let anos = [], camp = {}, anosDoTime = {}, todos = [], ultimo;
let escolhas = [], rodada = RODADAS, limites, geo;

/* ---------- dados ---------- */
function preparar(dados) {
  anos = Object.keys(dados.temporadas).map(Number).sort((a, b) => a - b);
  ultimo = anos[anos.length - 1];
  for (const ano of anos) {
    const t = dados.temporadas[ano];
    camp[ano] = {};
    for (const nome of t.times) {
      camp[ano][nome] = { nome, ano, caiu: t.rebaixados.includes(nome), obs: t.obs && t.obs[nome], jogos: Array(RODADAS).fill(null), pontos: [], v: 0, e: 0, d: 0 };
      (anosDoTime[nome] = anosDoTime[nome] || []).push(ano);
    }
    t.jogos.forEach((jogos, r) => jogos.forEach(([m, v, gm, gv]) => {
      const por = (eu, ele, a, b, casa) => {
        camp[ano][t.times[eu]].jogos[r] = { adv: t.times[ele], casa, a, b, res: a > b ? 'v' : a === b ? 'e' : 'd' };
      };
      por(m, v, gm, gv, true); por(v, m, gv, gm, false);
    }));
    for (const c of Object.values(camp[ano])) {
      let s = 0;
      c.jogos.forEach(j => { if (j) { c[j.res]++; s += { v: 3, e: 1, d: 0 }[j.res]; } c.pontos.push(s); });
    }
  }
  todos = Object.keys(anosDoTime).sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

/* Edições que entram no cálculo, conforme as opções marcadas */
function edicoes() {
  const fora = new Set($('op-sem').checked ? escolhas.map(e => e.ano) : []);
  if (!$('op-ultima').checked) fora.add(2026);
  return anos.filter(a => !fora.has(a));
}

function calcularLimites() {
  const base = [];
  for (const a of edicoes()) for (const c of Object.values(camp[a]))
    if ($('op-port').checked || !(a === 2013 && c.nome === 'Portuguesa')) base.push(c);
  return Array.from({ length: RODADAS }, (_, r) => {
    let maxCaiu = -1, minSalvo = Infinity;
    for (const c of base) c.caiu ? maxCaiu = Math.max(maxCaiu, c.pontos[r]) : minSalvo = Math.min(minSalvo, c.pontos[r]);
    let cima = null, baixo = null;
    for (const c of base) {
      const p = c.pontos[r];
      if (p > maxCaiu && (cima == null || p < cima)) cima = p;
      if (p < minSalvo && (baixo == null || p > baixo)) baixo = p;
    }
    const chance = ajustar(base, r), em = q => chance.corte(q);
    const l = { cima, baixo, chance, p25: null, p75: null };
    if (cima != null) l.p25 = Math.min(cima, em(.25));
    if (baixo != null && em(.75) > baixo) l.p75 = em(.75);
    return l;
  });
}

/* Curva logística da rodada: chance de queda para cada pontuação (método de Newton) */
function ajustar(base, r) {
  const n = base.length, m = base.reduce((t, c) => t + c.pontos[r], 0) / n;
  let a = 0, b = 0;
  for (let k = 0; k < 40; k++) {
    let ga = 0, gb = -1e-4 * b, haa = 0, hab = 0, hbb = 1e-4;
    for (const c of base) {
      const x = c.pontos[r] - m, p = 1 / (1 + Math.exp(-(a + b * x))), d = (c.caiu ? 1 : 0) - p, w = p * (1 - p);
      ga += d; gb += d * x; haa += w; hab += w * x; hbb += w * x * x;
    }
    const det = haa * hbb - hab * hab, da = (hbb * ga - hab * gb) / det, db = (haa * gb - hab * ga) / det;
    a += da; b += db;
    if (Math.abs(da) + Math.abs(db) < 1e-9) break;
  }
  return { de: p => 1 / (1 + Math.exp(-(a + b * (p - m)))), corte: q => m + (Math.log(q / (1 - q)) - a) / b };
}
const pct = p => p < .01 ? 'menos de 1%' : p > .99 ? 'mais de 99%' : Math.round(p * 100) + '%';
const dados = e => camp[e.ano][e.time];
const zona = (p, l) => l.cima != null && p >= l.cima ? 'v' : l.baixo != null && p <= l.baixo ? 'r' : '';

/* ---------- endereço da página ---------- */
function lerEndereco() {
  const q = new URLSearchParams(location.hash.slice(1));
  const lista = (q.get('t') || '').split(',').map(s => {
    const i = s.lastIndexOf('-'); return { time: s.slice(0, i), ano: Number(s.slice(i + 1)) };
  }).filter(e => camp[e.ano] && camp[e.ano][e.time]).slice(0, MAX);
  escolhas = (lista.length ? lista : EXEMPLOS[0][1].map(([time, ano]) => ({ time, ano }))).map(corLivre);
  const o = q.get('o') || '';
  $('op-ultima').checked = o.includes('u'); $('op-sem').checked = o.includes('s'); $('op-port').checked = o.includes('p');
}
function gravarEndereco() {
  const q = new URLSearchParams({ t: escolhas.map(e => `${e.time}-${e.ano}`).join(',') });
  const o = ($('op-ultima').checked ? 'u' : '') + ($('op-sem').checked ? 's' : '') + ($('op-port').checked ? 'p' : '');
  if (o) q.set('o', o);
  history.replaceState(null, '', '#' + q);
}
function corLivre(e, i, arr) {
  if (e.cor) return e;
  const usadas = arr.map(x => x.cor).filter(Boolean);
  e.cor = CORES.find(c => !usadas.includes(c)); return e;
}

/* ---------- placar ---------- */
function opcao(valor, atual, texto = valor) { const o = new Option(texto, valor, false, String(valor) === String(atual)); return o; }

function montarPlacar() {
  const cx = $('linhas'); cx.textContent = '';
  escolhas.forEach((e, i) => {
    const l = document.createElement('div'); l.className = 'linha';
    const cor = document.createElement('span'); cor.className = 'cor'; cor.style.background = e.cor;

    const selo = document.createElement('span'); selo.className = 'selo'; selo.append(seloSolto(e.time)); procurarEscudo(e.time);

    const st = document.createElement('select'); st.setAttribute('aria-label', `Time ${i + 1}`); st.dataset.campo = 'time' + i;
    const g1 = document.createElement('optgroup'); g1.label = `Na Série A de ${e.ano}`;
    const g2 = document.createElement('optgroup'); g2.label = 'Em outros anos';
    todos.forEach(t => (camp[e.ano][t] ? g1 : g2).append(opcao(t, e.time)));
    st.append(g1, g2);
    st.onchange = () => {
      e.time = st.value;
      const a = anosDoTime[e.time];
      if (!a.includes(e.ano)) e.ano = a.reduce((x, y) => Math.abs(y - e.ano) <= Math.abs(x - e.ano) ? y : x);
      atualizar(st.dataset.campo);
    };

    const sa = document.createElement('select'); sa.setAttribute('aria-label', `Ano do time ${i + 1}`); sa.dataset.campo = 'ano' + i;
    [...anosDoTime[e.time]].reverse().forEach(a => sa.append(opcao(a, e.ano)));
    sa.onchange = () => { e.ano = Number(sa.value); atualizar(sa.dataset.campo); };

    const jogo = document.createElement('div'); jogo.className = 'jogo';
    const pts = document.createElement('output'); pts.className = 'placa';
    const x = document.createElement('button'); x.type = 'button'; x.className = 'tirar'; x.textContent = '×';
    x.setAttribute('aria-label', `Tirar ${e.time} ${e.ano}`); x.hidden = escolhas.length === 1;
    x.onclick = () => { escolhas.splice(i, 1); atualizar(); $('adicionar').focus(); };
    l.append(cor, selo, st, sa, jogo, pts, x); cx.append(l);
  });
  const cheio = escolhas.length >= MAX;
  $('adicionar').disabled = cheio;
  $('adicionar').textContent = cheio ? 'Limite de três times' : 'Adicionar time';
}

function mostrarRodada() {
  const l = limites[rodada - 1];
  $('rodada').textContent = rodada;
  const p = $('limites-rodada'); p.textContent = '';
  const pedaco = (txt, forte) => { const n = document.createElement(forte ? 'b' : 'span'); n.textContent = txt; p.append(n); };
  if (l.cima != null) { pedaco('Com '); pedaco(l.cima + ' ou mais', 1); pedaco(', ninguém caiu. '); } else pedaco('Nenhuma pontuação garantia nada. ');
  if (l.baixo != null) { pedaco('Com '); pedaco(l.baixo + ' ou menos', 1); pedaco(', ninguém se salvou.'); } else pedaco('Nenhuma condenava.');
  [...$('linhas').children].forEach((linha, i) => {
    const c = dados(escolhas[i]), j = c.jogos[rodada - 1], cx = linha.querySelector('.jogo');
    linha.querySelector('.placa').textContent = c.pontos[rodada - 1];
    cx.textContent = '';
    if (!j) { cx.textContent = 'Não jogou nesta rodada'; return; }
    const b = document.createElement('b');
    b.textContent = { v: 'Venceu', e: 'Empatou', d: 'Perdeu' }[j.res];
    cx.append(b, ` por ${Math.max(j.a, j.b)} a ${Math.min(j.a, j.b)} ${j.res === 'e' ? 'com' : j.res === 'v' ? 'contra' : 'para'} ${j.adv}, ${j.casa ? 'em casa' : 'fora'}`);
    const ch = document.createElement('div'); ch.append('Chance de queda: '); const cb = document.createElement('b'); cb.textContent = pct(l.chance.de(c.pontos[rodada - 1])); ch.append(cb); cx.append(ch);
  });
  marcarCursor(); montarLegenda();
}

/* ---------- escudos ---------- */
/* Procura escudos/<arquivo>.svg e .png. Sem imagem, vale o selo de sigla e cores. */
function procurarEscudo(time) {
  if (time in imagens) return;
  imagens[time] = null;
  const tentar = ([ext, ...resto]) => {
    if (!ext) return;
    const url = `escudos/${clubes[time].arquivo}.${ext}`, img = new Image();
    img.onload = () => { imagens[time] = url; atualizarSelos(); };
    img.onerror = () => tentar(resto);
    img.src = url;
  };
  tentar(['svg', 'png']);
}
function atualizarSelos() {
  [...$('linhas').children].forEach((l, i) => l.querySelector('.selo').replaceChildren(seloSolto(escolhas[i].time)));
  desenhar();
}
function desenharSelo(pai, time, x, y, t) {
  if (imagens[time]) return el('image', { href: imagens[time], x, y, width: t, height: t }, pai);
  const { sigla, cores: [a, b] } = clubes[time], n = parseInt(a.slice(1), 16);
  const claro = (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11 > 150;
  const g = el('g', { transform: `translate(${x} ${y}) scale(${t / 40})` }, pai);
  el('rect', { width: 40, height: 40, rx: 4, fill: b }, g);
  el('path', { d: 'M0 30V4a4 4 0 0 1 4-4h32a4 4 0 0 1 4 4v26z', fill: a }, g);
  el('rect', { x: .75, y: .75, width: 38.5, height: 38.5, rx: 3.5, fill: 'none', stroke: '#8a978f', 'stroke-width': 1.5 }, g);
  el('text', { x: 20, y: 23.5, 'text-anchor': 'middle', 'font-family': 'Saira Extra Condensed, sans-serif', 'font-weight': 700, 'font-size': 24, fill: claro ? '#111' : '#fff' }, g, sigla);
  return g;
}
function seloSolto(time) {
  const v = el('svg', { viewBox: '0 0 40 40', width: 40, height: 40, 'aria-hidden': 'true' });
  desenharSelo(v, time, 0, 0, 40); return v;
}

/* ---------- gráfico ---------- */
const NS = 'http://www.w3.org/2000/svg';
function el(nome, atr, pai, texto) {
  const n = document.createElementNS(NS, nome);
  for (const k in atr) n.setAttribute(k, atr[k]);
  if (texto != null) n.textContent = texto;
  if (pai) pai.append(n);
  return n;
}
function desenhar(alvo = $('tela'), larguraFixa) {
  const W = larguraFixa || Math.max(300, alvo.clientWidth), curto = W < 640;
  const H = curto ? 400 : Math.min(600, Math.max(460, W * .5));
  const faixa = 30, m = { t: 10, r: curto ? 48 : 216, b: 46, l: curto ? 26 : 36 };
  const HT = H + escolhas.length * faixa + 6;
  const maior = Math.max(...escolhas.map(e => dados(e).pontos[RODADAS - 1]));
  const Y = Math.max(60, Math.ceil((maior + 3) / 10) * 10);
  const pad = curto ? 4 : 9;
  const x = r => m.l + pad + (r - 1) * (W - m.l - m.r - 2 * pad) / (RODADAS - 1);
  const y = p => H - m.b - p * (H - m.t - m.b) / Y;
  const passo = x(2) - x(1);
  alvo.textContent = '';
  const svg = el('svg', { viewBox: `0 0 ${W} ${HT}`, width: W, height: HT, 'font-family': 'Saira, sans-serif', 'font-size': curto ? 12 : 14 }, alvo);

  const pontos = k => limites.map((l, i) => [i + 1, l[k]]).filter(p => p[1] != null);
  const traco = ps => ps.map((p, i) => (i ? 'L' : 'M') + x(p[0]).toFixed(1) + ' ' + y(p[1]).toFixed(1)).join('');
  const cima = pontos('cima'), baixo = pontos('baixo'), p25 = pontos('p25'), p75 = pontos('p75');
  const area = (ps, base) => ps.length ? traco(ps) + `L${x(ps[ps.length - 1][0]).toFixed(1)} ${y(base)}L${x(ps[0][0]).toFixed(1)} ${y(base)}Z` : '';
  el('path', { d: area(p25, Y), fill: '#e0f3e7' }, svg);
  el('path', { d: area(p75, 0), fill: '#fce4e4' }, svg);
  el('path', { d: area(cima, Y), fill: '#b9e3c9' }, svg);
  el('path', { d: area(baixo, 0), fill: '#f5c2c2' }, svg);

  for (let p = 0; p <= Y; p += 10) {
    el('line', { x1: m.l, x2: W - m.r, y1: y(p), y2: y(p), stroke: '#17211c', 'stroke-opacity': p ? .09 : .7 }, svg);
    el('text', { x: m.l - 7, y: y(p) + 4.5, 'text-anchor': 'end', fill: TINTA2 }, svg, p);
  }
  for (let r = 1; r <= RODADAS; r++)
    if (curto ? r === 1 || r % 5 === 0 && r < 36 || r === 38 : passo > 21 || r === 1 || r % 2 === 0)
      el('text', { x: x(r), y: H - m.b + 19, 'text-anchor': 'middle', fill: TINTA2 }, svg, r);
  if (!curto) el('text', { x: W - m.r + 12, y: H - m.b + 19, fill: TINTA2 }, svg, 'rodada');

  const rotulo = { 'font-family': 'Saira Extra Condensed, sans-serif', 'font-weight': 700, 'font-size': curto ? 20 : 27 };
  if (cima.length) el('text', { ...rotulo, x: x(curto ? 5 : 5), y: m.t + (curto ? 24 : 34), fill: VERDE }, svg, 'Ninguém caiu');
  if (baixo.length) el('text', { ...rotulo, x: x(37), y: y(0) - 14, 'text-anchor': 'end', fill: VERMELHO }, svg, 'Ninguém se salvou');

  el('path', { d: traco(cima), fill: 'none', stroke: VERDE, 'stroke-width': 2 }, svg);
  el('path', { d: traco(baixo), fill: 'none', stroke: VERMELHO, 'stroke-width': 2 }, svg);
  el('path', { d: traco(p25), fill: 'none', stroke: VERDE, 'stroke-width': 1.4, 'stroke-dasharray': '5 4' }, svg);
  el('path', { d: traco(p75), fill: 'none', stroke: VERMELHO, 'stroke-width': 1.4, 'stroke-dasharray': '5 4' }, svg);

  const cursor = el('g', {}, svg);
  escolhas.forEach(e => {
    const d = traco(dados(e).pontos.map((p, i) => [i + 1, p]));
    el('path', { d, fill: 'none', stroke: '#fff', 'stroke-width': 6.5, 'stroke-linejoin': 'round' }, svg);
    el('path', { d, fill: 'none', stroke: e.cor, 'stroke-width': 3.2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
  });
  escolhas.filter(e => dados(e).caiu).forEach(e => seta(svg, x(RODADAS), y(dados(e).pontos[RODADAS - 1]) + (curto ? 13 : 16), curto ? 6 : 8, true));

  /* rótulos à direita, afastados para não se cobrirem */
  const rot = escolhas.map(e => ({ v: dados(e).pontos[RODADAS - 1], t: `${e.time} ${e.ano}`, cor: e.cor, time: e.time, caiu: dados(e).caiu }));
  rot.sort((a, b) => b.v - a.v);
  const vao = curto ? 16 : 42; rot.forEach(q => q.y = y(q.v));
  for (let k = 0; k < 60; k++) for (let i = 1; i < rot.length; i++) {
    const f = vao - (rot[i].y - rot[i - 1].y);
    if (f > .1) { rot[i].y += f / 2; rot[i - 1].y -= f / 2; }
  }
  rot.forEach(q => {
    const X = W - m.r + (curto ? 4 : 14);
    el('rect', { x: X, y: q.y - (curto ? 6 : 14), width: curto ? 6 : 8, height: curto ? 12 : 28, rx: 1, fill: q.cor }, svg);
    if (curto) {
      el('text', { x: X + 9, y: q.y + 5, fill: TINTA, 'font-weight': 600 }, svg, q.v);
      if (q.caiu) seta(svg, X + 32, q.y, 4.5);
      return;
    }
    desenharSelo(svg, q.time, X + 14, q.y - 14, 28);
    el('text', { x: X + 50, y: q.y - 1, fill: TINTA, 'font-weight': 600 }, svg, `${q.v}  ${q.t}`);
    if (q.caiu) seta(svg, X + 55, q.y + 10, 5);
    el('text', { x: X + (q.caiu ? 65 : 50), y: q.y + 15, fill: q.caiu ? VERMELHO : TINTA2, 'font-weight': q.caiu ? 600 : 400 }, svg, q.caiu ? 'rebaixado' : 'permaneceu');
  });

  /* faixas de vitórias, empates e derrotas, alinhadas às rodadas */
  escolhas.forEach((e, i) => {
    const cy = H + i * faixa + 4, larg = Math.max(3, Math.min(12, passo * .56)), c = dados(e);
    c.jogos.forEach((j, r) => {
      if (!j) return;
      const X = x(r + 1) - larg / 2;
      if (j.res === 'v') el('rect', { x: X, y: cy - 11, width: larg, height: 11, fill: e.cor }, svg);
      else if (j.res === 'd') el('rect', { x: X + .6, y: cy + .6, width: larg - 1.2, height: 9.8, fill: '#fff', stroke: e.cor, 'stroke-width': 1.2 }, svg);
      else el('rect', { x: X, y: cy - 1.5, width: larg, height: 3, fill: e.cor }, svg);
    });
    if (!curto) el('text', { x: W - m.r + 12, y: cy + 5, fill: TINTA2 }, svg, `${c.v} V  ${c.e} E  ${c.d} D`);
  });
  if (!larguraFixa) {
    geo = { x, y, W, H, HT, m, svg, cursor, passo };
    alvo.setAttribute('aria-label', 'Pontos por rodada. ' + escolhas.map(e => `${e.time} ${e.ano}: ${dados(e).pontos[37]} pontos`).join('; ') + '. Os números de cada rodada estão na tabela no fim da página.');
    marcarCursor();
  }
  return svg;
}

/* triângulo para baixo: time rebaixado */
function seta(pai, cx, cy, t, borda) {
  return el('path', { d: `M${cx - t} ${cy - t * .75}h${2 * t}L${cx} ${cy + t * .75}z`, fill: VERMELHO, ...(borda ? { stroke: '#fff', 'stroke-width': 2, 'paint-order': 'stroke', 'stroke-linejoin': 'round' } : {}) }, pai);
}

/* Pontuações de cada zona numa rodada, em números inteiros */
function zonasDaRodada(l) {
  const faixa = (a, b) => a > b ? null : a === b ? String(a) : `${a} a ${b}`;
  const verde = l.p25 == null ? null : Math.ceil(l.p25);
  const branco = l.p75 != null ? Math.floor(l.p75) + 1 : l.baixo != null ? l.baixo + 1 : 0;
  return [
    ['#b9e3c9', 'ninguém caiu', l.cima == null ? null : `${l.cima} ou mais`],
    ['#e0f3e7', 'menos de 25% caíram', verde == null ? null : faixa(verde, l.cima - 1)],
    ['#ffffff', 'de 25% a 75% caíram', verde == null ? 'todas' : faixa(branco, verde - 1)],
    ['#fce4e4', 'mais de 75% caíram', l.p75 == null ? null : faixa(l.baixo + 1, branco - 1)],
    ['#f5c2c2', 'ninguém se salvou', l.baixo == null ? null : `${l.baixo} ou menos`]
  ];
}
function montarLegenda() {
  $('legenda-titulo').textContent = `Pontuações na ${rodada}ª rodada`;
  $('legenda').replaceChildren(...zonasDaRodada(limites[rodada - 1]).map(([cor, texto, pts]) => {
    const li = document.createElement('li'), q = document.createElement('i'), b = document.createElement('b'), t = document.createElement('span');
    q.style.background = cor; b.textContent = pts || 'nenhuma'; t.textContent = texto; li.append(q, b, t); return li;
  }));
}

function marcarCursor() {
  if (!geo) return;
  const { x, y, H, HT, m, svg } = geo;
  geo.cursor.textContent = '';
  svg.querySelectorAll('.ponto').forEach(n => n.remove());
  for (const [y1, y2] of [[m.t, H - m.b + 4], [H - m.b + 25, HT - 6]])
    el('line', { x1: x(rodada), x2: x(rodada), y1, y2, stroke: '#e0a800', 'stroke-width': 2 }, geo.cursor);
  escolhas.forEach(e => el('circle', { class: 'ponto', cx: x(rodada), cy: y(dados(e).pontos[rodada - 1]), r: 5.5, fill: e.cor, stroke: '#fff', 'stroke-width': 2 }, svg));
}

/* ---------- resumo e tabela ---------- */
function montarResumos() {
  const cx = $('resumos'); cx.textContent = '';
  escolhas.forEach(e => {
    const c = dados(e), z = c.pontos.map((p, r) => zona(p, limites[r]));
    const v = z.filter(k => k === 'v').length, r = z.filter(k => k === 'r').length;
    const s = document.createElement('article'); s.className = 'resumo'; s.style.setProperty('--c', e.cor);
    const par = (t, cl) => { const p = document.createElement('p'); p.textContent = t; if (cl) p.className = cl; s.append(p); };
    const h = document.createElement('h2'); h.textContent = `${e.time} ${e.ano}`; s.append(h);
    par(`Fez ${c.pontos[37]} pontos e ${c.caiu ? 'foi rebaixado' : 'permaneceu na Série A'}.`);
    if (v) par(`Passou ${plural(v, 'rodada', 'rodadas')} na zona em que ninguém caiu, a primeira na ${z.indexOf('v') + 1}ª.`);
    if (r) par(`Passou ${plural(r, 'rodada', 'rodadas')} na zona em que ninguém se salvou, a primeira na ${z.indexOf('r') + 1}ª.`);
    let pior = 7;
    for (let i = 7; i < RODADAS; i++) if (limites[i].chance.de(c.pontos[i]) > limites[pior].chance.de(c.pontos[pior])) pior = i;
    par(`Da 8ª rodada em diante, a maior chance de queda foi de ${pct(limites[pior].chance.de(c.pontos[pior]))}, na ${pior + 1}ª, com ${plural(c.pontos[pior], 'ponto', 'pontos')}.`);
    if (c.obs) par(c.obs, 'obs');
    cx.append(s);
  });
}
function montarTabela() {
  const t = $('tabela'); t.textContent = '';
  const cab = t.createTHead().insertRow();
  ['Rodada', 'Ninguém se salvou', '75% caíram', '25% caíram', 'Ninguém caiu', ...escolhas.map(e => `${e.time} ${e.ano}`)].forEach(n => {
    const h = document.createElement('th'); h.scope = 'col'; h.textContent = n; cab.append(h);
  });
  const corpo = t.createTBody();
  limites.forEach((l, i) => {
    const tr = corpo.insertRow();
    [i + 1, l.baixo, l.p75 && l.p75.toFixed(1), l.p25 && l.p25.toFixed(1), l.cima].forEach(v => tr.insertCell().textContent = num(v));
    escolhas.forEach(e => { const p = dados(e).pontos[i], td = tr.insertCell(); td.textContent = p; td.className = zona(p, l); });
  });
}
function descreverBase() {
  const a = edicoes(), faltam = anos.filter(x => !a.includes(x));
  $('base').textContent = `${plural(a.length, 'edição', 'edições')}, de ${a[0]} a ${a[a.length - 1]}` + (faltam.some(x => x > a[0] && x < a[a.length - 1]) ? `, sem ${faltam.filter(x => x > a[0] && x < a[a.length - 1]).join(', ')}.` : '.');
}

function atualizar(foco) {
  escolhas.forEach(corLivre);
  limites = calcularLimites();
  montarPlacar(); desenhar(); mostrarRodada(); montarResumos(); montarTabela(); descreverBase(); gravarEndereco();
  if (typeof foco === 'string') { const n = document.querySelector(`[data-campo="${foco}"]`); if (n) n.focus(); }
}

/* ---------- ações ---------- */
function avisar(t) { $('aviso').textContent = t; clearTimeout(avisar.t); avisar.t = setTimeout(() => $('aviso').textContent = '', 4000); }

async function baixarImagem() {
  const W = 1200, topo = 96, pe = 108, esc = 2;
  const caixa = document.createElement('div'), svg = desenhar(caixa, W - 48);
  const h = Number(svg.getAttribute('height'));
  const fontes = await Promise.all([['Saira', 400, 'saira-latin-400'], ['Saira', 600, 'saira-latin-600'], ['Saira Extra Condensed', 700, 'saira-extra-condensed-latin-700']].map(async ([f, p, arq]) => {
    const b = new Uint8Array(await (await fetch(`fontes/${arq}-normal.woff2`)).arrayBuffer());
    let s = ''; b.forEach(n => s += String.fromCharCode(n));
    return `@font-face{font-family:"${f}";font-weight:${p};src:url(data:font/woff2;base64,${btoa(s)})}`;
  }));
  const st = el('style', {}, null, fontes.join('')); svg.prepend(st);
  svg.setAttribute('xmlns', NS);
  for (const n of svg.querySelectorAll('image')) {
    const b = await (await fetch(n.getAttribute('href'))).blob();
    n.setAttribute('href', await new Promise(ok => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(b); }));
  }
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
  await img.decode();
  const cv = document.createElement('canvas'); cv.width = W * esc; cv.height = (h + topo + pe) * esc;
  const g = cv.getContext('2d'); g.scale(esc, esc);
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, h + topo + pe);
  g.fillStyle = TINTA; g.font = '700 42px "Saira Extra Condensed"';
  g.fillText(escolhas.map(e => `${e.time} ${e.ano}`).join(', '), 24, 50);
  g.fillStyle = TINTA2; g.font = '400 16px Saira';
  g.fillText(`Pontos por rodada e limites do rebaixamento (${$('base').textContent.replace(/\.$/, '')})`, 24, 76);
  g.drawImage(img, 24, topo, W - 48, h);
  zonasDaRodada(limites[RODADAS - 1]).forEach(([cor, texto, pts], i) => {
    const X = 24 + i * 232, Y = h + topo + 14;
    g.fillStyle = cor; g.fillRect(X, Y, 18, 34); g.strokeStyle = '#8a978f'; g.strokeRect(X + .5, Y + .5, 17, 33);
    g.fillStyle = TINTA; g.font = '600 15px Saira'; g.fillText(pts || 'nenhuma', X + 27, Y + 14);
    g.fillStyle = TINTA2; g.font = '400 14px Saira'; g.fillText(texto, X + 27, Y + 32);
  });
  g.font = '400 13px Saira'; g.fillText('Pontuações das zonas na 38ª rodada. Dados: adaoduque/Brasileirao_Dataset (CC BY 4.0)', 24, h + topo + 82);
  const blob = await new Promise(ok => cv.toBlob(ok, 'image/png'));
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = 'rebaixamento-' + escolhas.map(e => `${e.time}-${e.ano}`).join('_').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '-').toLowerCase() + '.png';
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

function ligar() {
  $('adicionar').onclick = () => {
    if (escolhas.length >= MAX) return;
    const ano = escolhas[escolhas.length - 1].ano;
    const time = Object.values(camp[ano]).sort((a, b) => b.pontos[37] - a.pontos[37]).find(c => !escolhas.some(e => e.time === c.nome && e.ano === ano)).nome;
    escolhas.push({ time, ano }); atualizar('time' + (escolhas.length - 1));
  };
  EXEMPLOS.forEach(([texto, lista]) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = texto;
    b.onclick = () => { escolhas = lista.map(([time, ano]) => ({ time, ano })); atualizar(); };
    $('exemplos').append(b);
  });
  ['op-ultima', 'op-sem', 'op-port'].forEach(id => $(id).onchange = () => atualizar());
  const tela = $('tela');
  const apontar = ev => {
    const q = geo.svg.getBoundingClientRect(), px = (ev.clientX - q.left) * geo.W / q.width;
    const r = Math.min(RODADAS, Math.max(1, Math.round((px - geo.x(1)) / geo.passo) + 1));
    if (r !== rodada) { rodada = r; mostrarRodada(); }
  };
  tela.addEventListener('pointermove', apontar); tela.addEventListener('pointerdown', apontar);
  tela.addEventListener('keydown', ev => {
    const n = { ArrowLeft: rodada - 1, ArrowRight: rodada + 1, Home: 1, End: RODADAS }[ev.key];
    if (n == null) return;
    ev.preventDefault(); rodada = Math.min(RODADAS, Math.max(1, n)); mostrarRodada();
  });
  $('copiar').onclick = async () => {
    try { await navigator.clipboard.writeText(location.href); avisar('Link copiado.'); }
    catch { avisar('O navegador não deixou copiar. Copie o endereço da barra.'); }
  };
  $('baixar').onclick = () => baixarImagem().catch(() => avisar('Não foi possível gerar a imagem neste navegador.'));
  let larg = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== larg) { larg = innerWidth; desenhar(); } });
  addEventListener('hashchange', () => { lerEndereco(); atualizar(); });
}

const ler = u => fetch(u).then(r => { if (!r.ok) throw new Error(u + ': ' + r.status); return r.json(); });
Promise.all([ler('dados.json'), ler('clubes.json')]).then(([j, c]) => {
  clubes = c; preparar(j); lerEndereco(); ligar(); atualizar();
}).catch(erro => {
  console.error(erro);
  const p = document.createElement('p'); p.className = 'erro';
  p.textContent = 'Os dados não carregaram. Confira se dados.json e clubes.json estão na mesma pasta desta página. Se você abriu o arquivo direto do computador, use um servidor local: rode "python3 -m http.server" na pasta e abra http://localhost:8000.';
  document.querySelector('main').replaceChildren(p);
});
})();
