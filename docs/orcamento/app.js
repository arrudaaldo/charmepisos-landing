// Página do orçamento por link. Tudo o que aparece vem de `dados` (CRM) e das fotos de pisos.json.
import { esc, rs, diferenca, dataBR, temGota, rotuloRodape, nomeRodape, gruposRodape, linkSeguro, visitaAtual, MEIA_HORA, nomeArquivo, textoFavorito, escolhaNaTela } from './regras.js';
import { formaParaCasa, decorar } from './moveis.js';

const $ = (i) => document.getElementById(i);
const CORACAO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5C5 15.5 3 12 3 8.8A4.8 4.8 0 0 1 12 6.6a4.8 4.8 0 0 1 9 2.2c0 3.2-2 6.7-9 11.7Z"/></svg>';
const GOTA = '<svg class="gota" viewBox="0 0 12 16" aria-hidden="true"><path d="M6 .8C6 .8 1 7 1 10.4a5 5 0 0 0 10 0C11 7 6 .8 6 .8Z" fill="#00a1a5"/><path d="M3.6 10.6a2.4 2.4 0 0 0 2 2.300" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round" opacity=".8"/></svg>';
const TONS = [['Branca', '#ffffff'], ['Bege', '#cdb894'], ['Cinza clara', '#b4b7b8'], ['Cinza escura', '#7b8082']];

/* ------------------------------------------------------------------ aparelho e endereço */
const guarda = {
  ler(k) { try { return localStorage.getItem(k); } catch { return null; } },
  por(k, v) { try { localStorage.setItem(k, v); } catch { /* armazenamento bloqueado */ } }
};
const busca = new URLSearchParams(location.search);
let loja = guarda.ler('orc-loja') === '1';
if (busca.get('loja') === '1') {
  loja = true; guarda.por('orc-loja', '1'); busca.delete('loja');
  const q = busca.toString();
  history.replaceState(history.state, '', location.pathname + (q ? '?' + q : '') + location.hash);
}
const token = location.hash.slice(1).toLowerCase();
addEventListener('hashchange', () => location.reload());

/* ------------------------------------------------------------------ conversa com o CRM */
/** text/plain: o Apps Script não aceita a pergunta prévia (preflight) do navegador */
async function api(corpo, prazo = 30000) {
  const corta = new AbortController(), relogio = setTimeout(() => corta.abort(), prazo);
  try {
    const r = await fetch(window.CRM, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(corpo), credentials: 'omit', referrerPolicy: 'no-referrer', signal: corta.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    if (!j || typeof j.ok !== 'boolean') throw new Error('resposta estranha');
    return j;
  } finally { clearTimeout(relogio); }
}

/* ------------------------------------------------------------------ visita e eventos */
const chaveVisita = 'orc-v-' + token;
let visita = null, fila = [], segEnviado = -1, tique = 0, ultimoTique = 0, contando = false;
// só a chamada "orcamento" cria a visita no CRM: antes dela, os eventos esperam
let registrada = false, registrando = false;
function carregaVisita() {
  let g = null;
  try { g = JSON.parse(guarda.ler(chaveVisita)); } catch { /* estragada: nova */ }
  visita = visitaAtual(g || visita, Date.now());
  guarda.por(chaveVisita, JSON.stringify(visita));
}
function anota(codigo, detalhe = '') {
  if (loja || !contando) return;
  confereParada();
  const d = String(detalhe).slice(0, 60), u = fila[fila.length - 1];
  if (!u || u[0] !== codigo || u[1] !== d) fila.push([codigo, d]);
  if (fila.length > 60) fila.shift();
}
async function registra() {
  if (registrando || travado) return;
  registrando = true;
  const id = visita.id;
  try {
    const x = await api({ api: 'orcamento', t: token, visita: id, loja });
    if (x.vencido) vencido(x.dados);
    else if (x.ok) registrada = id === visita.id;
    else if (x.motivo === 'indisponivel') falha('indisponivel');
  } catch { /* sem internet: tenta no próximo envio */ }
  registrando = false;
}
function manda(saindo) {
  if (loja || !contando) return;
  if (!registrada) { if (!saindo) registra(); return; }
  const segundos = Math.min(3600, Math.floor(visita.seg));
  if (!fila.length && segundos === segEnviado) return;
  const eventos = fila.splice(0), antes = segEnviado, id = visita.id;
  const devolve = () => { if (id === visita.id) { fila = eventos.concat(fila).slice(-60); segEnviado = antes; } };
  segEnviado = segundos;
  const texto = JSON.stringify({ api: 'orcamentoEventos', t: token, visita: id, segundos, eventos });
  if (saindo && navigator.sendBeacon && navigator.sendBeacon(window.CRM, texto)) return;
  fetch(window.CRM, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: texto, keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer' })
    .then(async (x) => { if (!x.ok) throw new Error(); const j = await x.json(); if (!j.ok && j.motivo === 'erro') devolve(); })
    .catch(devolve);
}
/** parado mais de 30 minutos: é outra visita, e o CRM precisa saber dela */
function confereParada() {
  if (!contando || Date.now() - visita.ult < MEIA_HORA) return;
  manda(false);
  carregaVisita(); segEnviado = -1; fila = []; registrada = false;
  registra();
}
function comecaContar() {
  if (contando) return;
  contando = true; ultimoTique = Date.now();
  setInterval(() => {
    const agora = Date.now();
    if (document.visibilityState === 'visible') {
      confereParada();
      visita.seg = Math.min(3600, visita.seg + Math.min(2000, agora - ultimoTique) / 1000);
      visita.ult = agora;
      guarda.por(chaveVisita, JSON.stringify(visita));
      if (++tique % 15 === 0) manda(false);
    }
    ultimoTique = agora;
  }, 1000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') manda(true);
    else { confereParada(); ultimoTique = Date.now(); }
  });
  addEventListener('pagehide', () => manda(true));
}

/* ------------------------------------------------------------------ telas */
const TELAS = ['carregando', 'erro', 'pdf', 'cliente']; // o link abre direto na proposta (pdf)
let dados = null, travado = false, ultimaEscolha = null;
function mostra(n) {
  TELAS.forEach((i) => { $(i).hidden = i !== n; });
  scrollTo(0, 0);
}
const ERROS = {
  indisponivel: ['Orçamento indisponível', 'Este link não está mais disponível. Fale com a loja para receber o seu orçamento.', false, true],
  rede: ['Sem conexão', 'Não foi possível abrir o seu orçamento. Verifique a internet e tente de novo.', true, false],
  erro: ['Algo deu errado', 'Não foi possível abrir o seu orçamento agora. Tente de novo em instantes.', true, true]
};
function falha(tipo, texto) {
  const [t, p, deNovo, zap] = ERROS[tipo] || [texto[0], texto[1], false, true];
  travado = true; fechaDialogo();
  $('erroT').textContent = t; $('erroP').textContent = p;
  $('erroDeNovo').hidden = !deNovo; $('erroZap').hidden = !zap;
  mostra('erro');
}
const vencido = (d = {}) => falha('vencido', ['Orçamento vencido', `${d.cliente ? d.cliente + ', o' : 'O'} orçamento ${d.numero || ''} era válido até ${dataBR(d.validade)}. Fale com a loja para atualizar os valores.`]);

function abre(n) {
  history.pushState({ tela: n }, '');
  entra(n);
}
function entra(n) {
  if (!dados || travado) return;
  fechaDialogo();
  mostra(n);
  if (n === 'pdf') abrePdf();
  if (n === 'cliente') abreAmbiente();
}
addEventListener('popstate', (e) => entra((e.state && e.state.tela) || 'pdf'));
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

async function inicia() {
  if (!/^[0-9a-f]{32}$/.test(token)) return falha('indisponivel');
  travado = false; mostra('carregando');
  carregaVisita();
  // o documento é pedido junto, para a proposta aparecer mais depressa; se falhar, a tela dele pede de novo
  if (!arquivo) pedidoPdf = api({ api: 'orcamentoPdf', t: token }, 90000).catch(() => null);
  carregaScript('pdfjs/pdf.min.js').catch(() => {});
  let r;
  try { r = await api({ api: 'orcamento', t: token, visita: visita.id, loja }); } catch { return falha('rede'); }
  if (!r.ok) return falha(r.motivo === 'indisponivel' ? 'indisponivel' : 'erro');
  if (r.vencido) return vencido(r.dados);
  try { montaTextos(r.dados); } catch (e) { console.error(e); return falha('indisponivel'); }
  ultimaEscolha = r.escolha || null;
  registrada = true;
  comecaContar();
  history.replaceState({ tela: 'pdf' }, '');
  entra('pdf');
}
$('erroDeNovo').onclick = inicia;

const linhasDe = (d) => (d.fotos && Array.isArray(d.linhas) ? d.linhas : []);
function montaTextos(d) {
  dados = d;
  const final = d.tipo === 'final', nome = String(d.cliente || '').trim(), fotos = linhasDe(d).length > 0;
  const ref = final ? `Proposta nº ${d.numero}\nválida até ${dataBR(d.validade)}` : `Orçamento ${d.numero}\nválido até ${dataBR(d.validade)}`;
  document.querySelectorAll('.ref').forEach((x) => { x.textContent = ref; });
  $('ola2').textContent = nome ? `${nome}, este é o seu piso novo.` : 'Este é o seu piso novo.';
  document.querySelectorAll('.volta').forEach((x) => { x.textContent = final ? 'Ver minha proposta formal' : 'Ver meu orçamento'; });
  $('f3d').hidden = !fotos;
  noCelular(d, final, nome, fotos);
  textosDaPorta(!d.forma);
}
/** a mesma proposta em letra grande, só no celular; o documento do CRM continua logo abaixo */
function noCelular(d, final, nome, fotos) {
  const doc = final ? 'proposta' : 'orçamento';
  $('docT').textContent = fotos ? 'Documento completo' : final ? 'Sua proposta' : 'Seu orçamento';
  $('docP').textContent = fotos ? `${final ? 'A' : 'O'} ${doc} como na folha impressa, com as observações.` : 'Aumente as letras e arraste para o lado para ler.';
  $('cel').hidden = !fotos;
  if (!fotos) return;
  const base = d.base || {}, rod = (d.rodapes || [])[base.rodape], valor = (x) => x.precos[base.rodape] || x.precos[0];
  const x = d.linhas[base.linha] || d.linhas[0], [total, parcela, pix] = valor(x), outras = d.linhas.filter((y) => y !== x);
  const promo = d.promo ? `<em class="promo">${esc(d.promo)}</em>` : '';
  $('cel').innerHTML = `${nome ? `<p class="para">Para ${esc(nome)}</p>` : ''}<h1>Seu piso novo, já instalado.</h1>
    <div class="op"><div class="cab"><div><small>${esc(x.marca)}</small><h2>${esc(x.linha)}</h2><p>Cor: ${esc(base.cor || 'a definir')}</p></div>${x.selo || promo ? `<div class="selos">${x.selo ? `<em>${esc(x.selo)}</em>` : ''}${promo}</div>` : ''}</div>
    <div class="at">${atributos(x)}</div>
    <div class="val"><p>10x sem juros de</p><b>${rs(parcela, true)}</b><p>Total <strong>${rs(total)}</strong></p></div>
    ${pix == null ? '' : `<div class="val"><p>Pagando no Pix</p><b>${rs(pix)}</b><p>Economia de <strong>${rs(total - pix)}</strong></p></div>`}</div>
    <h2>O que está incluído</h2><ul class="inc">${[...(d.inclusos || []), ...(rod ? [nomeRodape(rod)] : [])].map((y) => `<li>${esc(y)}</li>`).join('')}</ul>
    ${outras.length ? `<h2>Outras linhas</h2>${outras.map((y) => { const [t, p, v] = valor(y); return `<div class="out"><span><b>${esc(y.linha)}</b><small>${esc(y.marca)}</small></span><span><b>10x ${rs(p, true)}</b><small>${v == null ? 'Total ' + rs(t) : rs(v) + ' no Pix'}</small></span></div>`; }).join('')}` : ''}`;
}
$('letras').onclick = () => {
  const g = $('paginas').classList.toggle('grande');
  $('letras').setAttribute('aria-pressed', g); $('letras').textContent = g ? 'Ver a folha inteira' : 'Aumentar letras';
};
function textosDaPorta(semPlanta) {
  $('f3d').textContent = semPlanta ? 'Ver no ambiente' : 'Ver proposta em 3D';
}
const verAmbiente = () => abre('cliente');
$('f3d').onclick = verAmbiente;
document.addEventListener('click', (e) => {
  if (!e.target.closest('[data-volta]')) return;
  if (history.state && history.state.tela !== 'pdf') history.back(); else entra('pdf');
});

/* ------------------------------------------------------------------ PDF */
const scripts = {};
/** script clássico (o 3D e o pdf.js não são módulos); se falhar, a próxima tentativa carrega de novo */
function carregaScript(src) {
  return scripts[src] || (scripts[src] = new Promise((ok, erro) => {
    const s = document.createElement('script');
    s.src = src; s.onload = ok; s.onerror = () => { delete scripts[src]; s.remove(); erro(new Error(src)); };
    document.head.append(s);
  }));
}
let arquivo = null, pedidoPdf = null, abrindoPdf = false, pdfPronto = false;
async function abrePdf() {
  if (pdfPronto || abrindoPdf) return;
  abrindoPdf = true; $('pdfErro').hidden = true; $('pdfEspera').hidden = false;
  try {
    if (!arquivo) {
      const antes = pedidoPdf; pedidoPdf = null;
      const r = (antes && await antes) || await api({ api: 'orcamentoPdf', t: token }, 90000);
      if (r.motivo === 'vencido') return vencido(dados);
      if (!r.ok) { if (r.motivo === 'indisponivel') return falha('indisponivel'); throw new Error('sem PDF'); }
      const bin = atob(r.pdf), bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      arquivo = { nome: nomeArquivo(r.nome), bytes, blob: new Blob([bytes], { type: 'application/pdf' }) };
      $('baixar').disabled = false; // baixar já funciona, mesmo que o desenho das páginas falhe
    }
    await carregaScript('pdfjs/pdf.min.js');
    await desenhaPdf();
    pdfPronto = true; $('letras').hidden = false;
  } catch (e) {
    console.error(e); $('pdfErro').hidden = false;
  } finally { abrindoPdf = false; $('pdfEspera').hidden = true; }
}
async function desenhaPdf() {
  const lib = window.pdfjsLib, caixa = $('paginas');
  lib.GlobalWorkerOptions.workerSrc = new URL('pdfjs/pdf.worker.min.js', document.baseURI).href;
  const tarefa = lib.getDocument({ data: arquivo.bytes.slice(), isEvalSupported: false, standardFontDataUrl: new URL('pdfjs/standard_fonts/', document.baseURI).href });
  const doc = await tarefa.promise;
  caixa.replaceChildren();
  try {
    // o iPhone tem teto de memória para canvas: divide o total entre as páginas
    const teto = Math.min(5e6, 36e6 / doc.numPages);
    const largura = (caixa.clientWidth || Math.min(innerWidth, 1080) - 32) * Math.min(devicePixelRatio || 1, 3) * 1.5;
    for (let n = 1; n <= doc.numPages; n++) {
      const pag = await doc.getPage(n), um = pag.getViewport({ scale: 1 });
      const escala = Math.min(largura / um.width, Math.sqrt(teto / (um.width * um.height)), 4096 / um.width);
      const vista = pag.getViewport({ scale: escala });
      const folha = document.createElement('div'), tela = document.createElement('canvas');
      folha.className = 'pagina';
      tela.width = Math.floor(vista.width); tela.height = Math.floor(vista.height);
      tela.setAttribute('role', 'img'); tela.setAttribute('aria-label', `Página ${n} de ${doc.numPages}`);
      folha.append(tela); caixa.append(folha);
      $('pdfEspera').hidden = true;
      await pag.render({ canvasContext: tela.getContext('2d'), viewport: vista }).promise;
      for (const a of await pag.getAnnotations()) {
        const url = a.subtype === 'Link' && linkSeguro(a.url);
        if (!url) continue;
        const [x1, y1, x2, y2] = vista.convertToViewportRectangle(a.rect), el = document.createElement('a');
        el.href = url; el.target = '_blank'; el.rel = 'noopener noreferrer'; el.setAttribute('aria-label', url);
        Object.assign(el.style, { left: Math.min(x1, x2) / vista.width * 100 + '%', top: Math.min(y1, y2) / vista.height * 100 + '%', width: Math.abs(x2 - x1) / vista.width * 100 + '%', height: Math.abs(y2 - y1) / vista.height * 100 + '%' });
        folha.append(el);
      }
    }
  } finally { tarefa.destroy(); }
}
$('pdfDeNovo').onclick = abrePdf;
$('baixar').onclick = () => {
  if (!arquivo) return;
  const a = document.createElement('a'), url = URL.createObjectURL(arquivo.blob);
  a.href = url; a.download = arquivo.nome; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  anota('baixou');
};

/* ------------------------------------------------------------------ ambiente (3D ou sala) */
let L = null, R = [], tres = null, sem3d = false, carregando3d = false;
let l = 0, c = 0, r = 0, rBase = 0, tom = 0, altP = 0.6, perto = false;
const fav = new Set();

function temWebGL() {
  try { const g = document.createElement('canvas').getContext('webgl2'); if (g) { const x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } return !!g; } catch { return false; }
}
async function abreAmbiente() {
  if (L || carregando3d) return;
  carregando3d = true; $('espera3d').hidden = false; $('erro3d').hidden = true;
  try {
    const usa3d = !!dados.forma && temWebGL();
    const [pisos, ok3d] = await Promise.all([
      fetch('pisos.json').then((x) => { if (!x.ok) throw new Error('pisos'); return x.json(); }),
      usa3d ? carregaScript('casa3d.js').then(() => true, () => false) : false
    ]);
    const linhas = linhasDe(dados).map((d, i) => ({ ...d, orig: i, cores: (pisos.find((p) => p.id === d.id) || {}).cores || [] })).filter((x) => x.cores.length);
    if (!linhas.length) throw new Error('sem fotos');
    L = linhas;
    R = dados.rodapes || [];
    const base = dados.base || {};
    l = Math.max(0, L.findIndex((x) => x.orig === base.linha));
    r = rBase = R[base.rodape] ? base.rodape : 0;
    c = Math.max(0, L[l].cores.findIndex((x) => x.nome === base.cor));
    // quem já mandou uma escolha reabre com ela
    const v = escolhaNaTela(ultimaEscolha, L, R, TONS.map((x) => x[0]), { l, c, r, tom });
    ({ l, c, r, tom } = v);
    v.fav.forEach((k) => fav.add(k));
    $('espera3d').hidden = true; $('corpo').hidden = false;
    if (ok3d) monta3d();
    sem3d = !tres;
    if (sem3d) textosDaPorta(true);
    modoSala(!tres);
    pinta();
  } catch (e) {
    console.error(e); $('espera3d').hidden = true; $('erro3d').hidden = false;
  } finally { carregando3d = false; }
}
$('deNovo3d').onclick = abreAmbiente;

function monta3d() {
  const caixa = $('v3');
  caixa.hidden = false;
  try {
    const casa = formaParaCasa(dados.forma);
    casa.enfeites = decorar(casa);
    tres = window.Casa3D.montar(caixa, casa, { piso: L[l].cores[c], altura: altP, parede: TONS[tom][1], parado: matchMedia('(prefers-reduced-motion: reduce)').matches });
    caixa.querySelector('canvas').style.touchAction = 'pan-y'; // o dedo de cima para baixo rola a página; de lado, gira a casa
    for (const n of ['touchstart', 'touchmove']) caixa.addEventListener(n, (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false }); // dois dedos: zoom só na casa
    for (const n of ['gesturestart', 'gesturechange']) caixa.addEventListener(n, (e) => e.preventDefault());
    caixa.addEventListener('wheel', (e) => { if (!e.ctrlKey) e.stopPropagation(); }, true); // a roda desce a página; Ctrl + roda aproxima
  } catch (e) {
    console.error(e); tres = null; caixa.replaceChildren(); caixa.hidden = true;
  }
}
function modoSala(s) {
  $('sala').hidden = !s; $('v3').hidden = s;
  ['perto', 'zoom', 'lAlt', 'dica3'].forEach((i) => { $(i).hidden = s; });
  $('dicaS').hidden = !s;
  tons();
}

const preco = (a, i = r) => L[a].precos[i] || L[a].precos[0];
const cor = (a, b) => L[a].cores[b];
const chave = (a, b) => a + '-' + b;
const atributos = (n) => `<span><small>Garantia</small>${esc(n.garantia || '-')}</span><span><small>Água</small>${temGota(n.agua) ? GOTA : ''}${esc(n.agua || '-')}</span><span><small>Riscos</small>${esc(n.riscos || '-')}</span>`;
const listaCores = (a) => L[a].cores.map((y, i) => `<div class="cor"><button data-c="${chave(a, i)}" aria-pressed="${a === l && i === c}"><img src="${esc(y.img)}" alt="">${esc(y.nome)}</button><button class="fav" data-f="${chave(a, i)}" aria-pressed="${fav.has(chave(a, i))}" aria-label="Favoritar ${esc(y.nome)}">${CORACAO}</button></div>`).join('');

function pinta() {
  const x = cor(l, c), [, parcela, pix] = preco(l), rod = R[r], topo = L[0];
  $('chao').style.backgroundImage = `url("${x.img}")`;
  $('rod').style.height = (rod && rod.altura > 0 ? rod.altura : 7) * 2.2 + 'px';
  $('lg1').textContent = x.nome;
  $('lg2').textContent = L[l].linha + (rod ? ' · ' + rotuloRodape(rod) : '');
  $('fav0').innerHTML = CORACAO; $('fav0').setAttribute('aria-pressed', fav.has(chave(l, c)));
  const fita = $('fita'), rolado = fita.scrollLeft;
  fita.innerHTML = L[l].cores.map((y, i) => `<button data-c="${chave(l, i)}" aria-pressed="${i === c}" aria-label="${esc(y.nome)}" style="background-image:url(${esc(y.img)})"></button>`).join('');
  fita.scrollLeft = rolado;

  $('dMarca').textContent = topo.marca || ''; $('dLinha').textContent = topo.linha;
  $('dSelo').textContent = topo.selo || ''; $('dSelo').hidden = !topo.selo;
  $('dPromo').textContent = dados.promo || ''; $('dPromo').hidden = !dados.promo;
  $('dat').innerHTML = atributos(topo); $('cores2').innerHTML = listaCores(0);

  $('secComp').hidden = L.length < 2;
  $('compP').textContent = `O mesmo serviço, mudando só o piso. Total em até 10x no cartão e a diferença para a ${topo.linha}.`;
  $('linhas').innerHTML = L.map((y, i) => {
    if (!i) return '';
    const v = preco(i)[0];
    return `<div><button class="ln" data-l="${i}" aria-pressed="${i === l}" aria-expanded="${i === l}"><span><b>${esc(y.linha)}</b><br><small>${esc(y.marca)}</small></span><span class="pr"><b>${rs(v)}</b><br><small>${diferenca(v, preco(0)[0])}</small></span><span class="at">${atributos(y)}</span></button>${i === l ? `<div class="lc"><div class="cores">${listaCores(i)}</div></div>` : ''}</div>`;
  }).join('') + (l ? `<button class="bt s" data-l="0">Voltar para a ${esc(topo.linha)}</button>` : '');

  $('secRod').hidden = !R.length;
  $('tRod').textContent = R.every((y) => /-B$/i.test(y.cod || '')) ? 'Rodapé branco' : 'Rodapé';
  const mini = (i) => {
    const y = R[i], alt = y.altura > 0 ? y.altura : 7;
    return `<button class="rd${y.material === 'Poliestireno' ? ' po' : ''}" data-r="${i}" aria-pressed="${i === r}"><i style="--h:${Math.min(alt, 15) * 2.7}px;--f:url(${esc(x.img)})"></i><b>${y.altura > 0 ? esc(y.altura) + ' cm' : 'Este'}</b><small>${i === r ? 'escolhido' : diferenca(preco(l, i)[0], preco(l)[0])}</small></button>`;
  };
  $('rods').innerHTML = gruposRodape(R, rBase).map((g) => `<div class="mt"><h3>${esc(g.titulo)}</h3><p>${esc(g.texto)}</p><div class="mn">${g.itens.map(mini).join('')}</div></div>`).join('');

  if (tres) { tres.trocarPiso(x); if (rod && rod.altura > 0) tres.alturaRodape(rod.altura / 100); }
  $('inc').innerHTML = [`Piso ${L[l].linha}, ${x.nome}`, ...(dados.inclusos || []), ...(rod ? [nomeRodape(rod)] : [])].map((y) => `<li>${esc(y)}</li>`).join('');
  $('b2').textContent = rs(parcela, true);
  $('b3').textContent = pix == null ? '' : `ou ${rs(pix)} no Pix`; $('b3').hidden = pix == null;
}

function favorita(k) {
  const [a, i] = k.split('-').map(Number), nome = textoFavorito(cor(a, i).nome, L[a].linha); // v279: a linha vai junto, para o CRM
  if (fav.has(k)) { fav.delete(k); anota('desfav', nome); }
  else if (fav.size < 20) { fav.add(k); anota('fav', nome); }
  pinta();
}
function ver(p) {
  perto = p;
  if (p && (altP < 0.3 || altP > 1.3)) altura(0.6);
  $('perto').textContent = p ? 'Ver a casa toda' : 'Ver de perto';
  if (tres) tres.ver(p ? 'perto' : 'tres');
}
$('fav0').onclick = () => favorita(chave(l, c));
$('perto').onclick = () => ver(!perto);
$('corpo').addEventListener('click', (e) => {
  const b = e.target.closest('[data-l],[data-c],[data-f],[data-r]');
  if (!b) return;
  const d = b.dataset, antes = b.getBoundingClientRect().top, naFita = !!b.closest('#fita');
  const acha = (s) => [...$('corpo').querySelectorAll(s)].find((y) => !!y.closest('#fita') === naFita); // a mesma cor aparece na fita e na lista
  if (d.f) { favorita(d.f); acha(`[data-f="${d.f}"]`)?.focus({ preventScroll: true }); return; }
  if (d.l) { if (+d.l !== l) { l = +d.l; c = 0; } }
  else if (d.c) [l, c] = d.c.split('-').map(Number);
  else { r = +d.r; ver(true); }
  pinta();
  const a = Object.keys(d)[0];
  const eu = acha(`[data-${a}="${d[a]}"]`);
  eu?.focus({ preventScroll: true });
  // ao abrir ou fechar uma linha, o que foi tocado fica no mesmo lugar da tela
  if (eu && d.l !== '0') scrollBy(0, eu.getBoundingClientRect().top - antes);
  if (d.l === '0') $('ola2').scrollIntoView();
});

function altura(v) { altP = v; $('altura').value = v; if (tres) tres.paredes(v); }
function tons() {
  $('tons').innerHTML = TONS.map((y, i) => `<button data-t="${i}" aria-pressed="${i === tom}"><i style="background:${y[1]}"></i>${y[0]}</button>`).join('');
  $('sala').style.background = TONS[tom][1];
}
function secao(p) {
  $('par').hidden = !p; $('fita').hidden = p;
  $('cPiso').setAttribute('aria-pressed', !p); $('cPar').setAttribute('aria-pressed', p);
}
$('cPiso').onclick = () => secao(false);
$('cPar').onclick = () => secao(true);
$('tons').onclick = (e) => {
  const k = e.target.closest('[data-t]');
  if (!k) return;
  tom = +k.dataset.t; tons();
  if (tres) tres.corParede(TONS[tom][1]);
  $('tons').children[tom].focus({ preventScroll: true });
};
$('altura').oninput = (e) => altura(+e.target.value);
$('mais').onclick = () => tres && tres.zoom(0.72);
$('menos').onclick = () => tres && tres.zoom(1.39);

/* ------------------------------------------------------------------ "Quero este" */
const dlg = $('dlg');
function abreDialogo(html) {
  $('dlc').innerHTML = html;
  if (dlg.open || dlg.hasAttribute('open')) return;
  if (dlg.showModal) dlg.showModal(); else { dlg.classList.add('velho'); dlg.setAttribute('open', ''); }
}
function fechaDialogo() {
  if (dlg.close && dlg.open) dlg.close(); else dlg.removeAttribute('open');
}
/** a escolha é uma foto do momento: o que vai para a loja é o que está no resumo */
let escolha = null, enviando = false;
$('quero').onclick = () => {
  const [total, parcela, pix] = preco(l), rod = R[r];
  escolha = {
    linha: L[l].id, cor: cor(l, c).nome, rodape: rod ? rod.cod : '', parede: TONS[tom][0],
    favoritos: [...fav].map((k) => { const [a, i] = k.split('-').map(Number); return textoFavorito(cor(a, i).nome, L[a].linha); })
  };
  const linha = (t, v) => `<dt>${t}</dt><dd>${esc(v)}</dd>`;
  abreDialogo(`<h2 id="dt">Suas escolhas</h2><dl>${linha('Piso', `${L[l].linha}, ${cor(l, c).nome}`)}${rod ? linha('Rodapé', rotuloRodape(rod)) : ''}${dados.promo ? linha('Promoção', dados.promo) : ''}${linha('Total', rs(total))}${linha('Cartão', '10x de ' + rs(parcela, true))}${pix == null ? '' : linha('Pix', rs(pix))}</dl><p class="nota">Conferimos as medidas e o estoque da cor e confirmamos com você.</p><p class="falha" id="falha" role="alert" hidden></p><button class="bt" data-ok>Enviar para a loja</button><button class="bt s" data-x>Continuar escolhendo</button>`);
};
dlg.addEventListener('click', async (e) => {
  if (e.target === dlg || e.target.closest('[data-x]')) return fechaDialogo();
  const b = e.target.closest('[data-ok]');
  if (!b || enviando) return;
  enviando = true; b.disabled = true; b.textContent = 'Enviando…'; $('falha').hidden = true;
  confereParada();
  manda(false); // as curtidas vão antes da escolha, para a loja ver na ordem certa
  let res = null;
  try { res = await api({ api: 'orcamentoEscolha', t: token, visita: visita.id, escolha }); } catch { /* sem internet */ }
  enviando = false;
  if (res && res.ok) return abreDialogo('<h2 id="dt">Recebemos suas escolhas</h2><p>Vamos conferir e chamar você no WhatsApp.</p><button class="bt" data-x>Fechar</button>');
  if (res && res.motivo === 'vencido') return vencido(dados);
  if (res && res.motivo === 'indisponivel') return falha('indisponivel');
  b.disabled = false; b.textContent = 'Enviar para a loja';
  const f = $('falha');
  if (!f) return;
  f.textContent = !res ? 'Não foi possível enviar. Verifique a internet e tente de novo.'
    : res.motivo === 'escolha' ? 'Não foi possível enviar estas escolhas. O orçamento pode ter sido atualizado: abra o link de novo.'
    : 'Não foi possível enviar agora. Tente de novo.';
  f.hidden = false;
});

inicia();
