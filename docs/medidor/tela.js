(() => {
const $ = (id) => document.getElementById(id), svg = $('tela'), painel = $('painel');
const CHAVE = 'charme-planta-modelo-2', PORTA = 1000;
const NOMES = ['Sala', 'Quarto', 'Suíte', 'Banheiro', 'Cozinha', 'Corredor', 'Escritório', 'Closet', 'Varanda', 'Hall', 'Lavanderia', 'Garagem'];
/** aplicativo de verdade (medidor/): o estado, o salvar e o sair vêm dele; sem ele é a demonstração */
const M = window.MEDIDOR || null;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const IC = {
  cubo: '<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  mais: '<path d="M12 5v14M5 12h14"/>', olho: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  fechado: '<path d="M3 3l18 18M10 5.300a10 10 0 0 1 2-.3c6 0 10 7 10 7a18 18 0 0 1-3 3.800M6 6.500A17 17 0 0 0 2 12s4 7 10 7a9 9 0 0 0 4-1"/>',
  desfaz: '<path d="M8 5L4 9l4 4M4 9h10a5 5 0 0 1 0 10h-3"/>', apaga: '<path d="M20 6H9l-6 6 6 6h11zM12 9.500l5 5M17 9.500l-5 5"/>',
  enquadra: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', voltar: '<path d="M15 5l-7 7 7 7"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  parede: '<path d="M4 20l1-5L16 4l4 4L9 19z"/>', porta: '<path d="M5 20V4M5 4a16 16 0 0 1 15 16M5 20h15"/>',
  movel: '<path d="M4 4h16v14H4zM12 4v14M9 10v2M15 10v2M6 18v2M18 18v2"/>',
  borracha: '<path d="M9 20l-6-6L14 3l7 7-10 10zM8 9l7 7M9 20h12"/>', mover: '<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>', lapis: '<path d="M4 20l1-5L16 4l4 4L9 19z"/>'
};
const ic = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
// computador (mouse e teclado): campo de digitar; celular e tablet: teclado de números na tela
const mesa = matchMedia('(hover: hover) and (pointer: fine)');
const vazia = () => ({ planta: Motor.plantaVazia(), areas: [] });
let obra = vazia(), etapa = 'desenho', ferr = 'parede', sel = null, ativa = 0, texto = '', ver = false, aviso = '', passado = [], vivo = null, folha = null, pt = null;
let vista = { x: 0, y: 0, w: 14000 }, prop = 1.2;
/** móvel selecionado (desenho), medida de porta-janela ou móvel em foco (medidas), já puladas, retângulo sob o dedo */
let mv = null, item = null, previa = null, etqItens = [];
/** aviso de trena (linha própria) e animação do desenho entrando em proporção */
let alerta = null, anim = null;
const pulados = new Set();
if (!M) try { const g = JSON.parse(localStorage.getItem(CHAVE)); if (g && g.planta && Array.isArray(g.areas)) obra = g; } catch (e) { /* começa vazio */ }
/** só o desenho entrou em proporção: guarda sem marcar a medição como alterada */
const salvarQuieto = () => { if (M && M.ajustar) M.ajustar(obra); else salvar(); };
const salvar = () => { if (M) { M.salvar(obra); return; } try { localStorage.setItem(CHAVE, JSON.stringify(obra)); } catch (e) { /* sem memória no navegador */ } };
const px = () => vista.w / (svg.clientWidth || 390);
const portas = () => obra.planta.portas || [];
const portaSel = () => (etapa === 'desenho' && ferr === 'porta' && portas().find((x) => x.id === pt)) || null;
/** falta dizer se corta a porta ou qual acabamento ela leva */
const emAberto = (x) => (x.tipo === 'janela' ? !x.acab : x.corte == null || !x.acab);
const area = () => obra.areas.find((a) => a.id === sel);
const movelSel = () => (etapa === 'desenho' && ferr === 'movel' && moveisDe(obra).find((m) => m.id === mv)) || null;
/** itens da área que ainda serão pedidos: sem medida e não pulados nesta passada */
const aPedir = (a) => itensDe(obra, a).filter((i) => i.valor == null && !pulados.has(i.k));
function proximoItem(a, de) {
  const l = itensDe(obra, a), k = l.findIndex((i) => i.k === de);
  for (let n = 1; n <= l.length; n++) { const i = l[(k + n) % l.length]; if (i.valor == null && !pulados.has(i.k)) return i.k; }
  return null;
}
const itemSel = () => (etapa === 'medidas' && item && area() && itensDe(obra, area()).find((i) => i.k === item)) || null;
const porLetra = () => { mv = null; item = null; previa = null; };

function enquadrar(pts, folga) {
  prop = svg.clientHeight / (svg.clientWidth || 1) || 1.2;
  if (!pts.length) { vista = { x: 0, y: 0, w: 14000 }; return; }
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const w = Math.max((x1 - x0) * (1 + folga * 2), (y1 - y0) * (1 + folga * 2) / prop, 1500);
  vista = { w, x: (x0 + x1) / 2 - w / 2, y: (y0 + y1) / 2 - w * prop / 2 };
}
const enquadrarTudo = () => { const a = etapa === 'medidas' && area(); enquadrar(a ? a.v : obra.planta.nos, a ? 0.16 : 0.12); };

/* ---------- desenho em proporção */
const copiaDoDesenho = () => ({ planta: obra.planta, areas: obra.areas.map((a) => ({ v: a.v, meio: a.meio })), vista: { ...vista } });
/** aplica o ajuste nas mesmas áreas (seleção e parede ativa continuam) e devolve como estava, para animar */
function ajustarDesenho() {
  const antes = copiaDoDesenho(), r = emProporcao(obra);
  if (r.nova) { obra.planta = r.nova.planta; obra.areas.forEach((a, i) => Object.assign(a, r.nova.areas[i])); }
  return { antes: r.nova ? antes : null, travado: r.travado };
}
/** o desenho no meio do caminho (só para mostrar; os dados já são os novos) */
function obraNoCaminho() {
  const t = anim.t, meio = (a, b) => a + (b - a) * t, ponto = (a, b) => ({ ...b, x: meio(a.x, b.x), y: meio(a.y, b.y) });
  const junta = (l, velhos, f) => l && l.map((x) => { const o = velhos && velhos.find((y) => y.id === x.id); return o ? f(o, x) : x; });
  const P = obra.planta, A = anim.antes.planta;
  return { ...obra, planta: { ...P, nos: junta(P.nos, A.nos, ponto), portas: junta(P.portas, A.portas, ponto), moveis: junta(P.moveis, A.moveis, (a, b) => ({ ...ponto(a, b), w: meio(a.w, b.w), h: meio(a.h, b.h) })) },
    areas: obra.areas.map((a, i) => { const o = anim.antes.areas[i]; return { ...a, v: a.v.map((p, k) => ponto(o.v[k], p)), meio: ponto(o.meio, a.meio) }; }) };
}
function pararAnimacao() { if (!anim) return; vista = anim.para; anim = null; }
/** do desenho de antes ao atual em 250 ms, enquadrando a área em medição */
function animar(antes) {
  if (!antes || g) return; // com o dedo na planta, a vista não sai do lugar
  enquadrarTudo();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { desenhar(); return; }
  const esta = anim = { antes, t: 0, para: { ...vista } }, inicio = performance.now();
  const passo = (agora) => {
    if (anim !== esta) return;
    const u = Math.max(0, Math.min(1, (agora - inicio) / 250)), t = u * u * (3 - 2 * u), a = antes.vista, b = anim.para;
    if (u >= 1) { pararAnimacao(); desenhar(); return; }
    anim.t = t; vista = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, w: a.w + (b.w - a.w) * t };
    desenhar(); requestAnimationFrame(passo);
  };
  vista = { ...antes.vista }; desenhar(); requestAnimationFrame(passo);
}
/** ao abrir para medir (inclusive medição antiga): põe o desenho em proporção antes de mostrar */
function abrirEmProporcao(mostra) {
  salvar(); // o que ainda não foi guardado (um desfazer, por exemplo) conta como mudança; o ajuste não
  const r = ajustarDesenho();
  if (r.antes) salvarQuieto();
  mostra();
  animar(r.antes);
}

/* ---------- desenho */
function portaSvg(planta, x, porta = PORTA) {
  const w = Motor.paredeDaPorta(planta, x, 1500);
  if (!w) return '';
  const pj = x.tipo === 'janela', L = dist(w.a, w.b) || 1, l = pj ? Math.min(1800, L * 0.85) : Math.min(porta, L * 0.8), u = { x: (w.b.x - w.a.x) / L, y: (w.b.y - w.a.y) / L }, t = Math.max(l / 2, Math.min(L - l / 2, dist(w.a, w.q)));
  const A = { x: w.a.x + u.x * (t - l / 2), y: w.a.y + u.y * (t - l / 2) }, B = { x: A.x + u.x * l, y: A.y + u.y * l }, g = x.giro || 0;
  if (pj) { // duas folhas de correr: linhas finas paralelas, sem arco
    const p = (t, s) => (A.x + u.x * l * t - u.y * 90 * s) + ' ' + (A.y + u.y * l * t + u.x * 90 * s);
    return `<path class="vao" d="M${A.x} ${A.y}L${B.x} ${B.y}"/><path class="porta" d="M${p(0, 1)}L${p(0.58, 1)}M${p(0.42, -1)}L${p(1, -1)}"/>`;
  }
  const H = g % 2 ? B : A, F = g % 2 ? A : B, s = g > 1 ? -1 : 1, D = { x: H.x - u.y * l * s, y: H.y + u.x * l * s };
  return `<path class="vao" d="M${A.x} ${A.y}L${B.x} ${B.y}"/><path class="porta" d="M${H.x} ${H.y}L${D.x} ${D.y}A${l} ${l} 0 0 ${(g % 2 === 1) === (g > 1) ? 0 : 1} ${F.x} ${F.y}"/>`;
}
/** porta comum de 0,90 m no tamanho do desenho; sem nenhuma parede medida, um tamanho fixo */
function tamanhoPorta(obra) {
  const e = obra.areas.flatMap((a) => { const r = resolver(a), ok = pronto(r); return a.paredes.map((p, i) => dist(a.v[i], a.v[(i + 1) % a.v.length]) / (ok ? r.comprimentos[i] : p.medida)).filter((x) => x > 0 && Number.isFinite(x)); }).sort((a, b) => a - b);
  return e.length ? 900 * e[e.length >> 1] : PORTA;
}
const poli = (v) => 'M' + v.map((p) => p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join('L') + 'Z';
function desenhar() {
  if (!anim) { pintar(); return; }
  const real = obra;
  obra = obraNoCaminho();
  try { pintar(); } finally { obra = real; }
}
function pintar() {
  prop = svg.clientHeight / (svg.clientWidth || 1) || prop;
  svg.setAttribute('viewBox', `${vista.x} ${vista.y} ${vista.w} ${vista.w * prop}`);
  const k = px(), h = [], planta = vivo || obra.planta, nos = new Map(planta.nos.map((n) => [n.id, n])), medindo = etapa === 'medidas', porta = tamanhoPorta(obra);
  let g = 1000; while (g / k < 22) g *= 2;
  for (let x = Math.ceil(vista.x / g) * g; x < vista.x + vista.w; x += g) h.push(`<path class="grade" d="M${x} ${vista.y}v${vista.w * prop}"/>`);
  for (let y = Math.ceil(vista.y / g) * g; y < vista.y + vista.w * prop; y += g) h.push(`<path class="grade" d="M${vista.x} ${y}h${vista.w}"/>`);
  if (vivo) Motor.areasFechadas(vivo).forEach((f) => h.push(`<path class="piso" d="${poli(f.vertices)}"/>`));
  else obra.areas.forEach((a) => h.push(`<path class="piso${medindo && a.id !== sel ? ' longe' : ''}${a.fora && etapa !== 'desenho' ? ' semp' : etapa === 'resumo' && pronto(resolver(a)) ? ' feita' : ''}" d="${poli(a.v)}"/>`));
  planta.linhas.forEach((l) => { const a = nos.get(l.a), b = nos.get(l.b); h.push(`<path class="muro${medindo ? ' longe' : ''}" d="M${a.x} ${a.y}L${b.x} ${b.y}"/>`); });
  const eu = medindo && area();
  if (eu) h.push(`<path class="muro" d="${poli(eu.v)}"/>`);
  const foco = itemSel();
  // móveis vêm sempre da obra (ao arrastar um canto, a planta "viva" do motor não os tem)
  let moveis = moveisDe(obra);
  if (previa) moveis = moveis.some((m) => m.id === previa.id) ? moveis.map((m) => (m.id === previa.id ? previa : m)) : [...moveis, previa];
  if (moveis.length) {
    h.push(`<defs><pattern id="rach" patternUnits="userSpaceOnUse" width="${9 * k}" height="${9 * k}" patternTransform="rotate(45)"><rect width="${9 * k}" height="${9 * k}" fill="#e6eeee"/><path d="M0 0v${9 * k}" stroke="#6f8f8d" stroke-width="${3 * k}"/></pattern></defs>`);
    moveis.forEach((m) => {
      const c = cantosMovel(m), a = areaDe(obra.areas, m), on = (foco && foco.id === m.id) || (etapa === 'desenho' && ferr === 'movel' && (m.id === mv || previa === m));
      h.push(`<g${medindo && (!a || a.id !== sel) ? ' opacity=".45"' : ''}><path class="movel${on ? ' foco' : ''}" fill="url(#rach)" d="${poli(c)}"/>`);
      if (a && !a.fora && !vivo) ladosBaguete(obra, m).forEach((tem, i) => { if (tem) h.push(`<path class="bag" d="M${c[i].x} ${c[i].y}L${c[(i + 1) % 4].x} ${c[(i + 1) % 4].y}"/>`); });
      h.push('</g>');
    });
  }
  (planta.portas || []).forEach((x) => {
    const marca = etapa === 'desenho' && ferr === 'porta';
    h.push(`<g class="${(marca && x.id === pt) || (foco && foco.id === x.id) ? 'psel' : marca && emAberto(x) ? 'paberta' : ''}">${portaSvg(planta, x, porta)}</g>`);
    const sig = siglaPorta(x);
    if (!marca || !sig || vivo) return;
    const w = (sig.length * 6.500 + 12) * k, p = x.tipo === 'janela' ? paraDentro(obra, x, 18 * k) : x;
    h.push(`<g class="sigla"><rect x="${p.x - w / 2}" y="${p.y - 9 * k}" width="${w}" height="${18 * k}" rx="${9 * k}"/><text x="${p.x}" y="${p.y}" font-size="${11.500 * k}">${sig}</text></g>`);
  });
  const contas = !vivo && conta(obra);
  if (!vivo) obra.areas.forEach((a) => {
    if (a === eu || (etapa === 'desenho' && !a.nome)) return;
    const c = contas.por.get(a.id), ok = feita(a) && !c.falta.length, m = a.meio, nome = nomeDe(a), so = etapa === 'desenho', cabe = (t) => m.d / k * 3.5 / t.length;
    const sub = so ? '' : a.fora ? 'não medir' : ok ? (ver ? Motor.m2(c.piso / 1e6) : 'medida') : 'medir', f = Math.max(10, Math.min(17, m.d / k * 0.8, cabe(nome))) * k, fs = Math.min(14, cabe(sub), f / k * 0.9) * k, tem = sub && fs > 8.5 * k, y = tem ? m.y - f * 0.55 : m.y;
    h.push(`<text class="nome${medindo ? ' longe' : ''}${so || ok ? '' : ' falta'}" x="${m.x}" y="${y}" font-size="${f}">${esc(nome)}</text>`);
    if (tem) h.push(`<text class="sub ${ok ? '' : 'falta'}" x="${m.x}" y="${y + f * 1.1}" font-size="${fs}">${sub}</text>`);
  });
  if (eu) {
    const v = eu.v, n = v.length, r = resolver(eu), feitas = [], ordem = v.map((_, i) => i).sort((x, y) => (y === ativa) - (x === ativa));
    const A = v[ativa], B = v[(ativa + 1) % n];
    if (!foco) h.push(`<path class="ativa" d="M${A.x} ${A.y}L${B.x} ${B.y}"/>`);
    ordem.forEach((i) => {
      const a = v[i], b = v[(i + 1) % n], L = dist(a, b) || 1, d = { x: -(b.y - a.y) / L, y: (b.x - a.x) / L }, on = !foco && i === ativa, med = eu.paredes[i].medida, calc = r.origem[i] === 'calculada';
      const sug = on && !texto && sugestaoDe(obra, eu, i);
      const t = sug ? (ver ? Motor.metros(sug.mm) : '•••') : on && texto ? texto + ' m' : med != null ? (ver || on ? Motor.metros(med) : '✓') : calc ? (ver || on ? Motor.metros(r.comprimentos[i]) : '=') : '?', w = Math.max(30, t.length * 8.500 + 14) * k;
      // etiqueta do lado de dentro; se bater em outra, tenta outro ponto da parede ou o lado de fora
      let x, y, menor = Infinity;
      for (const [lado, f] of [[1, 0.5], [1, 0.3], [1, 0.7], [-1, 0.5], [-1, 0.3], [-1, 0.7]]) {
        const cx = a.x + (b.x - a.x) * f + lado * d.x * (12 * k + w / 2), cy = a.y + (b.y - a.y) * f + lado * d.y * 25 * k;
        const fora = cx - w / 2 < vista.x || cx + w / 2 > vista.x + vista.w ? 1e9 : 0;
        const bate = fora + feitas.reduce((s, e) => s + Math.max(0, (e.w + w) / 2 + 3 * k - Math.abs(e.x - cx)) * Math.max(0, 31 * k - Math.abs(e.y - cy)), 0);
        if (bate < menor) { menor = bate; x = cx; y = cy; }
        if (!bate) break;
      }
      feitas.push({ x, y, w });
      const ruim = r.fechamento.situacao === 'erro' && r.fechamento.suspeitas.includes(i);
      h.push(`<g class="cota ${sug ? 'sug' : on ? 'on' : ruim ? 'ruim' : med != null ? 'ok' : calc ? 'calc' : ''}"><rect x="${x - w / 2}" y="${y - 14 * k}" width="${w}" height="${28 * k}" rx="${14 * k}"/><text x="${x}" y="${y}" font-size="${15 * k}">${t}</text></g>`);
    });
    // etiquetas das larguras de porta-janela e das medidas dos móveis
    etqItens = [];
    itensDe(obra, eu).sort((a, b) => (b.k === item) - (a.k === item)).forEach((it) => {
      const on = it.k === item, t = on && texto ? texto + ' m' : it.valor != null ? (ver || on ? Motor.metros(it.valor) : '✓') : '?', w = Math.max(30, t.length * 8.500 + 14) * k, onde = [];
      if (it.tipo === 'pj') { const x = portas().find((p) => p.id === it.id); [24, 56, -28].forEach((q) => onde.push(paraDentro(obra, x, q * k))); }
      else {
        const m = moveisDe(obra).find((o) => o.id === it.id), c = cantosMovel(m), lados = it.campo === 'larg' ? [0, 2] : [1, 3];
        // primeiro o lado que não está na parede
        const soltos = contato(obra, m).map((s) => s.parede);
        lados.sort((i, j) => soltos[i] - soltos[j]);
        [0, 22].forEach((fora) => lados.forEach((i) => [0.5, 0.25, 0.75].forEach((f) => {
          const p = c[i], q = c[(i + 1) % 4], L = dist(p, q) || 1;
          onde.push({ x: p.x + (q.x - p.x) * f + (q.y - p.y) / L * fora * k, y: p.y + (q.y - p.y) * f - (q.x - p.x) / L * fora * k });
        })));
      }
      let p = onde[0], menor = Infinity;
      for (const c of onde) {
        const bate = feitas.reduce((s, e) => s + Math.max(0, (e.w + w) / 2 + 3 * k - Math.abs(e.x - c.x)) * Math.max(0, 31 * k - Math.abs(e.y - c.y)), 0);
        if (bate < menor) { menor = bate; p = c; }
        if (!bate) break;
      }
      feitas.push({ x: p.x, y: p.y, w }); etqItens.push({ x: p.x, y: p.y, w, k: it.k });
      h.push(`<g class="cota ${on ? 'on' : it.valor != null ? 'ok' : ''}"><rect x="${p.x - w / 2}" y="${p.y - 14 * k}" width="${w}" height="${28 * k}" rx="${14 * k}"/><text x="${p.x}" y="${p.y}" font-size="${15 * k}">${t}</text></g>`);
    });
  }
  if (etapa === 'desenho') {
    if (ferr === 'mover') planta.nos.forEach((p) => h.push(`<circle class="canto" cx="${p.x}" cy="${p.y}" r="${8 * k}"/>`));
    Motor.pontasSoltas(planta).forEach((p) => h.push(`<circle class="solta" cx="${p.x}" cy="${p.y}" r="${8 * k}"/>`));
  }
  h.push('<path id="tinta" class="traco" d=""/>');
  svg.innerHTML = h.join('');
}
/** ponto bem dentro do cômodo, para o nome (serve também para formato em L) */
function centro(v) {
  const xs = v.map((p) => p.x), ys = v.map((p) => p.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  let m = null;
  for (let i = 1; i < 14; i++) for (let j = 1; j < 14; j++) {
    const p = { x: x0 + (x1 - x0) * i / 14, y: y0 + (y1 - y0) * j / 14 };
    if (!Motor.dentro(p, v)) continue;
    let d = Infinity;
    v.forEach((a, k) => { d = Math.min(d, naParede(p, a, v[(k + 1) % v.length]).d); });
    d -= Math.hypot(p.x - (x0 + x1) / 2, p.y - (y0 + y1) / 2) * 0.05;
    if (!m || d > m.d) m = { ...p, d };
  }
  return m || { ...v[0], d: 300 };
}
function naParede(p, a, b) { const L2 = dist(a, b) ** 2 || 1, t = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / L2)); return { t, d: dist(p, { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }) }; }
/* limpeza do traço */
/** cantos do traço; quando ele dá a volta, divide no ponto mais longe do começo (senão surge canto torto) */
function cantosDoTraco(p, tol) {
  let k = 0, d = 0;
  p.forEach((q, i) => { const e = dist(q, p[0]); if (e > d) { d = e; k = i; } });
  if (dist(p[0], p[p.length - 1]) > d * 0.5) return Motor.simplificar(p, tol);
  return Motor.simplificar(p.slice(0, k + 1), tol).slice(0, -1).concat(Motor.simplificar(p.slice(k), tol));
}
/** volta completa: junta o fim no começo e troca pedacinho torto entre duas paredes retas por um canto vivo */
function limparVolta(pts, un) {
  let v = pts.map((q) => ({ ...q }));
  if (dist(v[0], v[v.length - 1]) < 34 * un) v.pop();
  const reta = (a, b) => { const x = Math.abs(b.x - a.x), y = Math.abs(b.y - a.y); return y <= x * 0.268 ? 'h' : x <= y * 0.268 ? 'v' : ''; };
  for (let volta = 0; volta < 8; volta++) {
    const n = v.length; let mexeu = false;
    for (let i = 0; i < n && n > 4; i++) {
      const a = v[(i - 1 + n) % n], b = v[i], c = v[(i + 1) % n], e = v[(i + 2) % n], r1 = reta(a, b), r2 = reta(c, e);
      if (dist(b, c) >= 40 * un || reta(b, c) || !r1 || !r2 || r1 === r2) continue;
      const novo = r1 === 'h' ? { x: c.x, y: b.y } : { x: b.x, y: c.y };
      v = v.map((q, j) => (j === i ? novo : q)).filter((_, j) => j !== (i + 1) % n); mexeu = true; break;
    }
    if (!mexeu) break;
  }
  return v;
}
/* fim da limpeza */
/* núcleo */
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const novoId = () => Math.random().toString(36).slice(2, 9);
const chao = (v) => v.reduce((s, a, i) => { const b = v[(i + 1) % v.length]; return s + a.x * b.y - b.x * a.y; }, 0) / 2;
const inclinada = (p) => Math.abs(p.ang - Math.round(p.ang / 90) * 90) > 0.6;
/** Área com as medidas da trena. O desenho é só um croqui: o ângulo de uma parede inclinada sai das outras medidas. */
function resolver(a) {
  let paredes = a.paredes, difere = 0;
  const tortas = paredes.map((p, i) => (inclinada(p) ? i : -1)).filter((i) => i >= 0), k = tortas[0];
  if (tortas.length === 1 && paredes.every((p, i) => i === k || p.medida != null)) {
    let x = 0, y = 0;
    paredes.forEach((p, i) => { if (i !== k) { const g = Math.round(p.ang / 90) * Math.PI / 2; x -= Math.cos(g) * p.medida; y -= Math.sin(g) * p.medida; } });
    const len = Math.hypot(x, y);
    if (len > 50) { if (paredes[k].medida != null) difere = Math.abs(len - paredes[k].medida); paredes = paredes.map((p, i) => (i === k ? { ...p, ang: (Math.atan2(y, x) * 180 / Math.PI + 360) % 360, medida: Math.round(len) } : p)); }
  }
  const r = Motor.resolverComodo({ paredes, obstaculos: [], semRodape: [], foraDeEsquadro: false, diagonal: null });
  if (k != null && a.paredes[k].medida == null && r.origem[k] === 'medida') r.origem[k] = 'calculada';
  if (difere > 50) r.fechamento = { ...r.fechamento, situacao: 'erro', suspeitas: [k] };
  return r;
}
const pronto = (r) => r.fechamento.situacao === 'ok' || r.fechamento.situacao === 'aviso';
/**
 * Depois de mexer no desenho: cada área fechada fica com o nome de quem estava ali e com as medidas
 * das paredes que não mudaram. Devolve os nomes das áreas que perderam alguma medida.
 */
function acertar(obra, minimo, folga, moveu) {
  const antigas = obra.areas, perdeu = new Set(), usadas = new Set();
  obra.areas = Motor.areasFechadas(obra.planta).filter((f) => f.area > minimo).map((f) => {
    const v = Motor.ordenar(f.vertices), paredes = Motor.paredesDeVertices(v), n = v.length;
    const daqui = antigas.filter((o) => !usadas.has(o) && Motor.dentro(o.meio, v));
    const dono = daqui.find((o) => o.nome) || daqui.find((o) => o.paredes.some((p) => p.medida != null)) || daqui[0];
    daqui.forEach((o) => usadas.add(o));
    let giro = -1;
    if (moveu && dono && dono.v.length === n) { let m = Infinity; for (let g = 0; g < n; g++) { const s = v.reduce((t, q, i) => t + dist(q, dono.v[(i + g) % n]), 0); if (s < m) { m = s; giro = g; } } }
    paredes.forEach((p, i) => {
      const a = v[i], b = v[(i + 1) % n];
      if (giro >= 0) { const o = dono.paredes[(i + giro) % n]; p.medida = o.medida; p.eco = o.eco; return; }
      // a mais próxima: paredes curtas vizinhas podem caber as duas dentro da folga
      let perto = folga;
      antigas.forEach((o) => o.v.forEach((q, j) => {
        const d = Math.max(dist(q, a), dist(o.v[(j + 1) % o.v.length], b));
        if (d < perto) { perto = d; p.medida = o.paredes[j].medida; p.eco = o.paredes[j].eco; }
      }));
    });
    const antes = daqui.reduce((s, o) => s + o.paredes.filter((p) => p.medida != null).length, 0);
    const area = { id: dono ? dono.id : novoId(), n: dono ? dono.n : 0, nome: dono ? dono.nome : '', fora: !!(dono && dono.fora), v, paredes, meio: null };
    const m = centro(v); area.meio = { x: m.x, y: m.y, d: m.d };
    if (antes > paredes.filter((p) => p.medida != null).length) perdeu.add(area);
    return area;
  });
  // número na ordem de leitura da planta; depois da primeira medida, quem já tem número fica com ele
  const alto = (a) => Math.min(...a.v.map((q) => q.y)), esq = (a) => Math.min(...a.v.map((q) => q.x));
  if (!obra.areas.some((a) => a.paredes.some((p) => p.medida != null))) obra.areas.forEach((a) => { a.n = 0; });
  obra.areas.slice().sort((a, b) => (Math.abs(alto(a) - alto(b)) > folga ? alto(a) - alto(b) : esq(a) - esq(b))).forEach((a) => { if (a.n) return; let k = 1; while (obra.areas.some((o) => o.n === k)) k++; a.n = k; });
  return [...perdeu].map(nomeDe);
}
/** já resolvida: medida, ou área que não leva piso (banheiro, por exemplo) */
const feita = (a) => a.fora || pronto(resolver(a));
const nomeDe = (a) => a.nome || 'Área ' + a.n;
/** guarda a medida; a mesma parede vista do outro lado recebe o valor, se ainda não foi medida lá */
function medir(obra, a, i, mm) {
  a.paredes[i].medida = mm; a.paredes[i].eco = false;
  const p = a.v[i], q = a.v[(i + 1) % a.v.length];
  obra.areas.forEach((o) => { if (o !== a) o.v.forEach((x, j) => { const y = o.v[(j + 1) % o.v.length], w = o.paredes[j]; if (dist(x, q) < 2 && dist(y, p) < 2 && (w.medida == null || w.eco)) { w.medida = mm; w.eco = mm != null; } }); });
}
/** traço do dedo → paredes retas ligadas ao que já existe; un = tamanho de 1 px no desenho */
function riscar(planta, pts, un) {
  let c = cantosDoTraco(pts, 13 * un);
  if (c.length > 3 && dist(c[0], c[c.length - 1]) < 34 * un) { c = limparVolta(c, un); c.push({ ...c[0] }); }
  const nova = Motor.adicionarTraco(planta, c, 24 * un);
  return nova === planta ? planta : alinhar(nova);
}
/** paredes quase retas ficam retas de verdade: os cantos de uma mesma fileira recebem a mesma altura (ou lado) */
function alinhar(planta) {
  const nos = new Map(planta.nos.map((n) => [n.id, { ...n }]));
  for (const [e, o] of [['y', 'x'], ['x', 'y'], ['y', 'x'], ['x', 'y']]) {
    const dono = new Map([...nos.keys()].map((k) => [k, k])), raiz = (k) => { while (dono.get(k) !== k) k = dono.get(k); return k; };
    planta.linhas.forEach((l) => { const a = nos.get(l.a), b = nos.get(l.b); if (Math.abs(a[e] - b[e]) <= Math.abs(a[o] - b[o]) * 0.3) dono.set(raiz(l.a), raiz(l.b)); });
    const filas = new Map(); nos.forEach((n, k) => { const r = raiz(k); filas.set(r, [...(filas.get(r) || []), n]); });
    filas.forEach((f) => { const m = f.reduce((t, n) => t + n[e], 0) / f.length; f.forEach((n) => { n[e] = m; }); });
  }
  const p = { ...planta, nos: [...nos.values()] };
  p.portas = (p.portas || []).map((x) => { const w = Motor.paredeDaPorta(p, x, 1500); return w ? { ...x, x: w.q.x, y: w.q.y } : x; });
  return p;
}
/** arrastar um canto leva junto as paredes retas ligadas a ele */
function arrastarNo(planta, id, para) {
  const nos = new Map(planta.nos.map((n) => [n.id, n])), de = nos.get(id);
  const corrente = (eixo) => {
    const ja = new Set([id]), fila = [id];
    while (fila.length) { const u = fila.pop(); planta.linhas.forEach((l) => { const o = l.a === u ? l.b : l.b === u ? l.a : null; if (o && !ja.has(o) && Math.abs(nos.get(o)[eixo] - de[eixo]) < 1) { ja.add(o); fila.push(o); } }); }
    return ja;
  };
  const cx = corrente('x'), cy = corrente('y');
  let p = planta;
  new Set([...cx, ...cy]).forEach((k) => { const n = nos.get(k); p = Motor.moverNo(p, k, { x: cx.has(k) ? para.x : n.x, y: cy.has(k) ? para.y : n.y }); });
  return p;
}

/* ---- móveis fixos e porta-janela
 * Móvel no desenho: { id, x, y (centro), w (ao longo de ang), h, ang (direção da parede), larg, prof (mm ou null), lados: [4] }
 * Lados: 0 = -v, 1 = +u, 2 = +v, 3 = -u. larg vale nos lados 0 e 2; prof nos lados 1 e 3.
 * lados[i]: null = automático, true = leva baguete, false = não leva. */
const EPS = 3; // folga fixa, em unidades do desenho, para "encostado": não depende do zoom
const moveisDe = (obra) => obra.planta.moveis || [];
const janelas = (obra) => (obra.planta.portas || []).filter((x) => x.tipo === 'janela');
const siglaPorta = (x) => (x.tipo === 'janela' ? ['PJ', { cantoneira: 'cant.', lalta: 'L alta', lbaixa: 'L baixa' }[x.acab]] : [{ redutor: 'RA', transicao: 'TA' }[x.acab], x.corte && 'corte']).filter(Boolean).join(' · ');
const eixos = (ang) => { const g = ang * Math.PI / 180, c = Math.cos(g), s = Math.sin(g); return { u: { x: c, y: s }, v: { x: -s, y: c } }; };
const emEixos = (p, e) => ({ a: p.x * e.u.x + p.y * e.u.y, b: p.x * e.v.x + p.y * e.v.y });
const deEixos = (a, b, e) => ({ x: a * e.u.x + b * e.v.x, y: a * e.u.y + b * e.v.y });
function cantosMovel(m) { const e = eixos(m.ang), c = emEixos(m, e); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => deEixos(c.a + i * m.w / 2, c.b + j * m.h / 2, e)); }
function caixaEm(pts, e) { const l = pts.map((p) => emEixos(p, e)), a = l.map((p) => p.a), b = l.map((p) => p.b); return { a0: Math.min(...a), a1: Math.max(...a), b0: Math.min(...b), b1: Math.max(...b) }; }
function comCaixa(m, c) { const p = deEixos((c.a0 + c.a1) / 2, (c.b0 + c.b1) / 2, eixos(m.ang)); return { ...m, x: p.x, y: p.y, w: c.a1 - c.a0, h: c.b1 - c.b0 }; }
/** os quatro lados de uma caixa: eixo da linha, onde ela está (c) e de onde até onde vai */
const bordas = (c) => [c.b0, c.a1, c.b1, c.a0].map((v, i) => ({ eixo: i % 2 ? 'a' : 'b', c: v, de: i % 2 ? c.b0 : c.a0, ate: i % 2 ? c.b1 : c.a1 }));
const comum = (s, l) => Math.min(s.ate, l.ate) - Math.max(s.de, l.de);
/** paredes de uma área alinhadas com os eixos (as inclinadas ficam de fora) */
function paredesEm(v, e) {
  const r = [];
  v.forEach((p, i) => {
    const a = emEixos(p, e), b = emEixos(v[(i + 1) % v.length], e), da = Math.abs(b.a - a.a), db = Math.abs(b.b - a.b);
    if (db <= da * 0.03) r.push({ i, eixo: 'b', c: (a.b + b.b) / 2, de: Math.min(a.a, b.a), ate: Math.max(a.a, b.a) });
    else if (da <= db * 0.03) r.push({ i, eixo: 'a', c: (a.a + b.a) / 2, de: Math.min(a.b, b.b), ate: Math.max(a.b, b.b) });
  });
  return r;
}
const areaDe = (areas, p) => areas.filter((a) => Motor.dentro(p, a.v)).sort((x, y) => Math.abs(chao(x.v)) - Math.abs(chao(y.v)))[0] || null;
const dentroMovel = (p, m, folga) => { const e = eixos(m.ang), q = emEixos(p, e), c = emEixos(m, e); return Math.abs(q.a - c.a) <= m.w / 2 + folga && Math.abs(q.b - c.b) <= m.h / 2 + folga; };
const paralelos = (a, b) => Math.abs(Math.sin((a.ang - b.ang) * Math.PI / 90)) < 0.05;
/** por lado: quanto está na parede (0 a 1), quais móveis encostam nele e quanto sobra livre (0 a 1) */
function contato(obra, m) {
  const a = areaDe(obra.areas, m), e = eixos(m.ang), c = caixaEm(cantosMovel(m), e), paredes = a ? paredesEm(a.v, e) : [];
  const outros = moveisDe(obra).filter((o) => o.id !== m.id && paralelos(o, m));
  return bordas(c).map((s, i) => {
    const len = s.ate - s.de || 1;
    const parede = Math.min(1, paredes.reduce((t, l) => t + (l.eixo === s.eixo && Math.abs(l.c - s.c) < EPS ? Math.max(0, comum(s, l)) : 0), 0) / len);
    const viz = [];
    outros.forEach((o) => {
      const f = bordas(caixaEm(cantosMovel(o), e))[(i + 2) % 4], sobre = comum(s, f);
      if (Math.abs(f.c - s.c) >= EPS || sobre <= EPS) return;
      // qual medida do vizinho corre ao longo deste lado
      const par = Math.abs(Math.cos((o.ang - m.ang) * Math.PI / 180)) > 0.7;
      viz.push({ o, frac: Math.min(1, sobre / len), cabe: sobre >= f.ate - f.de - EPS, campo: (i % 2 === 0) === par ? 'larg' : 'prof' });
    });
    const coberto = parede + viz.reduce((t, x) => t + x.frac, 0);
    return { parede, viz, len, livre: (1 - coberto) * len <= EPS ? 0 : 1 - coberto };
  });
}
/** quais lados levam baguete, pelo desenho (vale antes de medir) */
const ladosBaguete = (obra, m) => contato(obra, m).map((s, i) => m.lados[i] ?? s.livre > 0);
/** metros (em mm) de baguete e de rodapé que sai, por um móvel já medido */
function doMovel(obra, m) {
  let baguete = 0, rodape = 0;
  contato(obra, m).forEach((s, i) => {
    const L = i % 2 ? m.prof : m.larg, naParede = s.parede * L;
    const nosMoveis = s.viz.reduce((t, x) => t + (x.frac > 0.999 ? L : x.cabe && x.o[x.campo] > 0 ? x.o[x.campo] : x.frac * L), 0);
    let livre = s.livre ? Math.max(0, L - naParede - nosMoveis) : 0;
    if (livre < 20) livre = 0;
    rodape += naParede;
    baguete += m.lados[i] === false ? 0 : m.lados[i] === true ? livre || L : livre;
  });
  return { baguete, rodape };
}
/** a porta-janela pertence a uma área só: a primeira, pela numeração, que não seja "não medir" */
const donaDe = (obra, x) => obra.areas.filter((a) => !a.fora && a.v.some((p, i) => naParede(x, p, a.v[(i + 1) % a.v.length]).d < 30)).sort((a, b) => a.n - b.n)[0] || null;
/** ponto a uma distância da porta, para dentro da área dela (etiquetas) */
function paraDentro(obra, x, d) {
  const a = donaDe(obra, x) || areaDe(obra.areas, x);
  if (!a) return { x: x.x, y: x.y - d };
  let w = null;
  a.v.forEach((p, i) => { const q = a.v[(i + 1) % a.v.length], n = naParede(x, p, q).d; if (!w || n < w.n) w = { n, p, q }; });
  const L = dist(w.p, w.q) || 1, nx = -(w.q.y - w.p.y) / L, ny = (w.q.x - w.p.x) / L, s = Motor.dentro({ x: x.x + nx * 60, y: x.y + ny * 60 }, a.v) ? 1 : -1;
  return { x: x.x + nx * s * d, y: x.y + ny * s * d };
}
/** o que se pede na área, além das paredes: largura das porta-janelas, depois largura e profundidade de cada móvel */
function itensDe(obra, a) {
  if (a.fora) return [];
  const r = janelas(obra).filter((x) => donaDe(obra, x) === a).map((x) => ({ k: x.id + ':largura', tipo: 'pj', id: x.id, campo: 'largura', valor: x.largura ?? null, nome: 'Porta-janela: largura' }));
  moveisDe(obra).filter((m) => areaDe(obra.areas, m) === a).forEach((m) => [['larg', 'largura'], ['prof', 'profundidade']].forEach(([campo, nome]) => r.push({ k: m.id + ':' + campo, tipo: 'movel', id: m.id, campo, valor: m[campo] ?? null, nome: 'Móvel: ' + nome })));
  return r;
}
/**
 * TODAS as contas de piso, rodapé e acabamentos saem daqui (mm e mm²): planta, Resumo, cópia, envio e imagem do CRM.
 * Móvel sem as duas medidas, ou maior que a área, não desconta nada e aparece como falta.
 */
function conta(obra) {
  const total = { piso: 0, rodape: 0, baguete: 0, cantoneira: 0, lalta: 0, lbaixa: 0 }, por = new Map(), faltam = [];
  const areas = obra.areas.slice().sort((a, b) => a.n - b.n).map((a) => {
    const r = resolver(a), medida = pronto(r), meus = a.fora ? [] : moveisDe(obra).filter((m) => areaDe(obra.areas, m) === a);
    let piso = r.area, rodape = r.rodape, baguete = 0;
    const moveis = meus.map((m) => {
      const falta = !(m.larg > 0 && m.prof > 0);
      if (falta || !medida) return { m, falta, grande: false };
      const d = doMovel(obra, m), c = caixaEm(r.vertices, eixos(m.ang));
      const grande = m.larg > c.a1 - c.a0 + 50 || m.prof > c.b1 - c.b0 + 50 || m.larg * m.prof > piso + 1 || d.rodape > rodape + 50;
      if (!grande) { piso = Math.max(0, piso - m.larg * m.prof); rodape = Math.max(0, rodape - d.rodape); baguete += d.baguete; }
      return { m, falta, grande };
    });
    const pj = janelas(obra).filter((x) => donaDe(obra, x) === a), falta = [];
    if (moveis.some((x) => x.falta || x.grande)) falta.push('móvel');
    // maior que a parede onde está = digitada errada: não conta e aparece como falta
    const cabe = (x) => x.largura > 0 && (!medida || a.v.some((p, i) => naParede(x, p, a.v[(i + 1) % a.v.length]).d < 30 && x.largura <= r.comprimentos[i] + 50));
    const larga = pj.filter((x) => x.largura > 0 && !cabe(x)).map((x) => x.id);
    if (!pj.every(cabe)) falta.push('porta-janela');
    pj.forEach((x) => { if (cabe(x) && x.acab in total) total[x.acab] += x.largura; });
    // no vão da porta-janela não vai rodapé, em nenhum dos lados que levam piso (porta comum não desconta)
    if (!a.fora && medida) janelas(obra).filter((x) => x.largura > 0 && a.v.some((p, i) => naParede(x, p, a.v[(i + 1) % a.v.length]).d < 30 && x.largura <= r.comprimentos[i] + 50)).forEach((x) => { rodape = Math.max(0, rodape - x.largura); });
    if (!a.fora && medida) { total.piso += piso; total.rodape += rodape; total.baguete += baguete; }
    if (!feita(a)) faltam.push(nomeDe(a));
    falta.forEach((f) => faltam.push(nomeDe(a) + ': ' + f));
    const x = { a, r, medida, piso, rodape, moveis, falta, larga };
    por.set(a.id, x);
    return x;
  });
  return { areas, por, total, faltam };
}

/* ---- gesto: marcar, grudar e mover o móvel */
/** encosta nas paredes e nos outros móveis e mantém dentro da área. mover = desloca sem mudar o tamanho; quais = lados que podem grudar */
function encaixar(v, outros, m, tol, mover, quais, ref) {
  const e = eixos(m.ang), paredes = paredesEm(v, e), viz = outros.filter((o) => paralelos(o, m)).map((o) => caixaEm(cantosMovel(o), e));
  let c = caixaEm(cantosMovel(m), e);
  const r = emEixos(ref || m, e), chave = ['b0', 'a1', 'b1', 'a0'];
  /** quanto falta para o lado i encostar no que estiver mais perto */
  const falta = (i) => {
    const s = bordas(c)[i];
    const alvos = paredes.filter((l) => l.eixo === s.eixo && comum(s, l) > EPS).map((l) => l.c).concat(viz.map((o) => bordas(o)[(i + 2) % 4]).filter((f) => comum(s, f) > EPS).map((f) => f.c));
    let d = null;
    alvos.forEach((x) => { const q = x - s.c; if (Math.abs(q) <= tol && (d == null || Math.abs(q) < Math.abs(d))) d = q; });
    return d;
  };
  const anda = (eixo, d) => { c[eixo + '0'] += d; c[eixo + '1'] += d; };
  if (mover) [['b', 0, 2], ['a', 3, 1]].forEach(([eixo, i, j]) => { const d = [falta(i), falta(j)].filter((x) => x != null).sort((x, y) => Math.abs(x) - Math.abs(y))[0]; if (d != null) anda(eixo, d); });
  else [0, 1, 2, 3].forEach((i) => { const d = !quais || quais[i] ? falta(i) : null; if (d != null) { const n = { ...c, [chave[i]]: c[chave[i]] + d }; if (n.a1 - n.a0 > EPS && n.b1 - n.b0 > EPS) c = n; } });
  /** passa o lado para c (marcando, apara; movendo, empurra) */
  const corta = (eixo, x, fim) => { if (mover) anda(eixo, x - c[eixo + (fim ? 1 : 0)]); else c[eixo + (fim ? 1 : 0)] = x; };
  for (let volta = 0; volta < 2; volta++) {
    paredes.forEach((l) => {
      const o = l.eixo === 'a' ? 'b' : 'a';
      if (comum({ de: c[o + '0'], ate: c[o + '1'] }, l) > EPS && l.c > c[l.eixo + '0'] + EPS && l.c < c[l.eixo + '1'] - EPS) corta(l.eixo, l.c, r[l.eixo] < l.c);
    });
    viz.forEach((o) => {
      if (Math.min(c.a1, o.a1) - Math.max(c.a0, o.a0) <= EPS || Math.min(c.b1, o.b1) - Math.max(c.b0, o.b0) <= EPS) return;
      // o lado em que se fica é o de quem começou; começando em cima do vizinho, vale o meio
      const op = [], em = r.a >= o.a0 && r.a <= o.a1 && r.b >= o.b0 && r.b <= o.b1 ? { a: (c.a0 + c.a1) / 2, b: (c.b0 + c.b1) / 2 } : r;
      ['a', 'b'].forEach((x) => { if (em[x] < o[x + '0']) op.push([x, o[x + '0'], true, c[x + '1'] - o[x + '0']]); if (em[x] > o[x + '1']) op.push([x, o[x + '1'], false, o[x + '1'] - c[x + '0']]); });
      const q = op.sort((x, y) => x[3] - y[3])[0];
      if (q) corta(q[0], q[1], q[2]);
    });
  }
  // parede inclinada: encolhe até os cantos ficarem dentro
  for (let i = 0; i < 20; i++) {
    const n = comCaixa(m, c), dentroTodos = cantosMovel(n).every((p) => { const L = dist(p, n) || 1; return Motor.dentro({ x: p.x + (n.x - p.x) / L * 2 * EPS, y: p.y + (n.y - p.y) / L * 2 * EPS }, v); });
    if (dentroTodos) break;
    const da = (c.a1 - c.a0) * 0.03, db = (c.b1 - c.b0) * 0.03; c = { a0: c.a0 + da, a1: c.a1 - da, b0: c.b0 + db, b1: c.b1 - db };
  }
  return c.a1 - c.a0 > 4 * EPS && c.b1 - c.b0 > 4 * EPS ? comCaixa(m, c) : null;
}
/** troca o eixo do móvel em 90°, levando medidas e lados junto (o retângulo não sai do lugar) */
function girar90(m) {
  const l = m.lados, vira = m.ang + 90 >= 180;
  return { ...m, ang: (m.ang + 90) % 180, w: m.h, h: m.w, larg: m.prof, prof: m.larg, lados: vira ? [l[3], l[0], l[1], l[2]] : [l[1], l[2], l[3], l[0]] };
}
/** "largura" é o lado que corre pela parede em que encosta; balcão que só encosta pela ponta usa o lado comprido */
function eixoCerto(v, m) {
  const c = bordas(caixaEm(cantosMovel(m), eixos(m.ang))), paredes = paredesEm(v, eixos(m.ang));
  const na = c.map((s) => paredes.reduce((t, l) => t + (l.eixo === s.eixo && Math.abs(l.c - s.c) < EPS ? Math.max(0, comum(s, l)) : 0), 0));
  const deA = Math.max(na[0], na[2]), deB = Math.max(na[1], na[3]);
  if (deB <= EPS && m.h > m.w * 1.5) return girar90(m);
  if (deA <= EPS && m.w > m.h * 1.5) return m;
  return deB > deA + EPS ? girar90(m) : m;
}
/** retângulo arrastado de p0 a p1 → móvel alinhado à parede mais próxima, já encostado */
function novoMovel(obra, p0, p1, tol) {
  const ref = areaDe(obra.areas, p0) ? p0 : p1, a = areaDe(obra.areas, ref);
  if (!a) return null;
  let melhor = null;
  a.v.forEach((p, i) => {
    const q = a.v[(i + 1) % a.v.length];
    let ang = (Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI + 360) % 180;
    if (Math.abs(ang - Math.round(ang / 90) * 90) <= 0.6) ang = (Math.round(ang / 90) * 90) % 180;
    const e = eixos(ang), c = caixaEm([p0, p1], e), l = paredesEm([p, q], e)[0];
    if (!l) return;
    bordas(c).forEach((s) => {
      if (s.eixo !== l.eixo || comum(s, l) <= 0) return;
      const d = Math.abs(s.c - l.c), perto = d <= tol, nota = perto ? 1e9 + comum(s, l) : -d;
      if (!melhor || nota > melhor.nota) melhor = { nota, ang, c };
    });
  });
  if (!melhor) melhor = { ang: 0, c: caixaEm([p0, p1], eixos(0)) };
  const m = comCaixa({ id: novoId(), x: 0, y: 0, w: 0, h: 0, ang: melhor.ang, larg: null, prof: null, lados: [null, null, null, null] }, melhor.c);
  const n = encaixar(a.v, moveisDe(obra), m, tol, false, null, ref);
  return n && eixoCerto(a.v, n);
}
function moverMovel(obra, m, para, tol) {
  const a = areaDe(obra.areas, para) || areaDe(obra.areas, m);
  if (!a) return m;
  const n = encaixar(a.v, moveisDe(obra).filter((o) => o.id !== m.id), { ...m, x: para.x, y: para.y }, tol, true, null, areaDe(obra.areas, para) ? para : m);
  return n ? eixoCerto(a.v, n) : m;
}
/** as paredes mudaram: o móvel fica na área onde está o centro (e volta a encostar onde encostava); sem área, sai */
function acomodar(obra, antes, tol) {
  const velha = { planta: obra.planta, areas: antes }, lista = [];
  let saiu = 0;
  moveisDe(obra).forEach((m) => {
    const a = areaDe(obra.areas, m), quais = contato(velha, m).map((s) => s.parede > 0);
    const n = a && encaixar(a.v, lista, m, tol, false, quais);
    if (n) lista.push(n); else saiu++;
  });
  return { lista, saiu };
}

/* ---- desenho em proporção, medida sugerida e diferença de trena */
/** parede do outro lado, somada entre dois trechos */
const PAREDE = 120;
/** colunas (c = 'x') ou fileiras ('y'): cantos ligados por paredes retas têm a mesma coordenada */
function fileiras(planta, c) {
  const nos = new Map(planta.nos.map((n) => [n.id, n])), dono = new Map(planta.nos.map((n) => [n.id, n.id])), raiz = (k) => { while (dono.get(k) !== k) k = dono.get(k); return k; };
  planta.linhas.forEach((l) => { if (Math.abs(nos.get(l.a)[c] - nos.get(l.b)[c]) < 1) dono.set(raiz(l.a), raiz(l.b)); });
  return new Map(planta.nos.map((n) => [n.id, raiz(n.id)]));
}
/** as paredes retas como trechos entre duas colunas (deitadas) ou duas fileiras (em pé); lado = para onde fica a área; mm = null quando não se sabe */
function trechos(obra) {
  const col = { x: fileiras(obra.planta, 'x'), y: fileiras(obra.planta, 'y') }, r = [];
  obra.areas.forEach((a) => {
    const res = resolver(a);
    a.paredes.forEach((p, i) => {
      if (inclinada(p)) return;
      const u = a.v[i], w = a.v[(i + 1) % a.v.length], eixo = Math.abs(w.x - u.x) > Math.abs(w.y - u.y) ? 'x' : 'y';
      const [de, ate] = (u[eixo] < w[eixo] ? [u, w] : [w, u]).map((q) => obra.planta.nos.find((n) => dist(n, q) < 2));
      if (!de || !ate) return;
      r.push({ a, i, eixo, lado: Math.sign(w[eixo] - u[eixo]), g0: col[eixo].get(de.id), g1: col[eixo].get(ate.id), p0: de[eixo], p1: ate[eixo], mm: p.medida ?? (pronto(res) ? Math.round(res.comprimentos[i]) : null), digitada: p.medida != null && !p.eco });
    });
  });
  return r;
}
/**
 * Caminhos de trechos emendados da linha g até a linha fim (posição p): soma, emendas com parede e pontas.
 * Todos do mesmo lado: a mesma parede vista pelas duas faces não se mistura.
 */
function caminhos(lista, eixo, g, fim, p, ate = [], saida = []) {
  for (const t of lista) {
    if (saida.length >= 60) break;
    if (t.eixo !== eixo || t.g0 !== g || t.p1 > p + 1 || t.p1 - t.p0 <= 1 || (ate.length && t.lado !== ate[0].lado)) continue;
    const c = [...ate, t];
    if (t.g1 === fim) {
      let soma = 0, emendas = 0;
      c.forEach((x, k) => { soma += x.mm; if (k && c[k - 1].a !== x.a) emendas++; });
      saida.push({ pecas: c, soma, emendas });
    } else caminhos(lista, eixo, t.g1, fim, p, c, saida);
  }
  return saida;
}
/**
 * Medida provável de uma parede reta ainda sem medida, a partir das outras (nunca de outra sugestão).
 * Devolve { mm, motivo } ou null.
 */
function sugestaoDe(obra, a, i) {
  const p = a.paredes[i];
  if (a.fora || !p || p.medida != null || inclinada(p) || resolver(a).origem[i] === 'calculada') return null;
  const todos = trechos(obra), eu = todos.find((t) => t.a === a && t.i === i);
  if (!eu) return null;
  const sei = todos.filter((t) => t.mm != null && !(t.a === a && t.i === i));
  const juntas = (n) => (n ? `soma dos trechos + ${n * PAREDE / 10} cm de parede` : 'soma dos trechos');
  const alinhada = sei.filter((t) => t.eixo === eu.eixo && t.g0 === eu.g0 && t.g1 === eu.g1).map((t) => ({ mm: t.mm, motivo: 'igual à parede alinhada' }));
  const soma = caminhos(sei, eu.eixo, eu.g0, eu.g1, eu.p1).filter((c) => c.pecas.length > 1).map((c) => ({ mm: c.soma + c.emendas * PAREDE, motivo: juntas(c.emendas) }));
  // a parede inteira é conhecida e só falta este pedaço
  const resto = [];
  sei.forEach((t) => {
    if (t.eixo !== eu.eixo || t.p0 > eu.p0 + 1 || t.p1 < eu.p1 - 1 || (t.g0 === eu.g0 && t.g1 === eu.g1)) return;
    const outros = sei.filter((x) => x !== t);
    const vizinhos = outros.filter((x) => x.lado === eu.lado);
    const antes = t.g0 === eu.g0 ? [{ pecas: [], soma: 0, emendas: 0 }] : caminhos(vizinhos, eu.eixo, t.g0, eu.g0, eu.p0);
    const depois = t.g1 === eu.g1 ? [{ pecas: [], soma: 0, emendas: 0 }] : caminhos(vizinhos, eu.eixo, eu.g1, t.g1, t.p1);
    antes.forEach((x) => depois.forEach((y) => {
      const n = x.emendas + y.emendas + (x.pecas.length && x.pecas[x.pecas.length - 1].a !== a ? 1 : 0) + (y.pecas.length && y.pecas[0].a !== a ? 1 : 0);
      resto.push({ mm: t.mm - x.soma - y.soma - n * PAREDE, motivo: 'o que sobra da parede inteira' });
    }));
  });
  const l = [...alinhada, ...soma, ...resto];
  if (!l.length) return null;
  const v = l.map((x) => x.mm);
  return Math.max(...v) - Math.min(...v) <= 50 && l[0].mm >= 100 ? { mm: Math.round(l[0].mm), motivo: l[0].motivo } : null;
}
/** maior diferença entre esta medida digitada e as digitadas na mesma parede, ou alinhada, de outra área */
function diferencaDe(todos, eu) {
  if (!eu || !eu.digitada) return 0;
  return todos.reduce((m, t) => (t.a !== eu.a && t.digitada && t.eixo === eu.eixo && t.g0 === eu.g0 && t.g1 === eu.g1 ? Math.max(m, Math.abs(t.mm - eu.mm)) : m), 0);
}
/** parede inteira x trechos do outro lado: a espessura que sobra por parede tem que ser plausível (50 a 300 mm) */
function trechosNaoBatem(todos, eu) {
  const sei = todos.filter((t) => t.mm != null);
  return sei.some((inteira) => {
    const l = caminhos(sei.filter((x) => x !== inteira), inteira.eixo, inteira.g0, inteira.g1, inteira.p1).filter((c) => c.pecas.length > 1 && c.emendas && (inteira === eu || c.pecas.includes(eu)));
    return l.length > 0 && !l.some((c) => { const e = (inteira.mm - c.soma) / c.emendas; return e >= 50 && e <= 300; });
  });
}
/** aviso depois de medir a parede i; alinhou = o desenho ficou em proporção */
function avisoDeTrena(obra, a, i, alinhou, ver) {
  const todos = trechos(obra), eu = todos.find((t) => t.a === a && t.i === i);
  if (!eu || a.paredes[i].medida == null) return '';
  const d = diferencaDe(todos, eu);
  if (d > 50) return 'Paredes alinhadas com diferença grande. Confira.';
  if (d >= 1) return `Diferença ${ver ? (d < 10 ? `de ${d} mm ` : `de ${Math.round(d / 10)} cm `) : ''}entre os lados.${alinhou ? ' Desenho alinhado.' : ''}`;
  return trechosNaoBatem(todos, eu) ? 'Parede inteira e trechos não batem. Confira.' : '';
}
/**
 * Posições em mm para a TELA: a mesma ideia de emEscala (as medidas mandam, o desenho cuida do resto), mas
 * colunas e fileiras ficam exatas, parede inclinada não muda de ângulo sozinha e a escala do que não foi medido
 * também é incógnita (assim repetir não move nada). null = sem medida ou sem solução.
 */
function posicoesDaTela(obra) {
  const nos = obra.planta.nos, linhas = obra.planta.linhas, ix = new Map(nos.map((n, i) => [n.id, i]));
  const col = fileiras(obra.planta, 'x'), fil = fileiras(obra.planta, 'y'), vx = new Map(), vy = new Map();
  let n = 0;
  nos.forEach((p) => { if (!vx.has(col.get(p.id))) vx.set(col.get(p.id), n++); });
  nos.forEach((p) => { if (!vy.has(fil.get(p.id))) vy.set(fil.get(p.id), n++); });
  const X = (i) => vx.get(col.get(nos[i].id)), Y = (i) => vy.get(fil.get(nos[i].id)), K = n, por = (q) => nos.findIndex((o) => dist(o, q) < 2);
  const eqs = [];
  let medidas = 0;
  obra.areas.forEach((a) => {
    const r = resolver(a), tortas = a.paredes.filter(inclinada).length;
    a.paredes.forEach((p, i) => {
      const j = (i + 1) % a.v.length, u = a.v[i], w = a.v[j], de = por(u), ate = por(w);
      if (de < 0 || ate < 0) return;
      const torta = inclinada(p), L = dist(u, w) || 1, g = p.ang * Math.PI / 180;
      // a inclinada usa o ângulo guardado na área (o mesmo da conta); a reta, o do desenho
      const ux = torta ? Math.cos(g) : (w.x - u.x) / L, uy = torta ? Math.sin(g) : (w.y - u.y) / L;
      // o ângulo sai das outras medidas (ver resolver); senão é o da área, que não pode mudar
      const livre = torta && tortas === 1 && a.paredes.every((q) => q === p || q.medida != null);
      const difx = [[X(ate), 1], [X(de), -1]], dify = [[Y(ate), 1], [Y(de), -1]];
      const len = pronto(r) ? r.comprimentos[i] : p.medida;
      if (len > 0 && !torta) { const emX = Math.abs(ux) > Math.abs(uy); eqs.push([emX ? difx : dify, Math.sign(emX ? ux : uy) * len, 1]); medidas++; }
      else if (len > 0 && pronto(r)) { eqs.push([difx, r.vertices[j].x - r.vertices[i].x, 1], [dify, r.vertices[j].y - r.vertices[i].y, 1]); medidas++; }
      else if (len > 0 && !livre) { eqs.push([difx, ux * len, 1], [dify, uy * len, 1]); medidas++; }
      if (!torta) return;
      if (!livre) eqs.push([[...difx.map(([v, c]) => [v, c * uy]), ...dify.map(([v, c]) => [v, -c * ux])], 0, 1e7]);
      // cantos no meio da parede inclinada continuam em cima dela
      nos.forEach((q, m) => {
        const onde = naParede(q, u, w);
        if (m === de || m === ate || onde.d > 0.5) return;
        eqs.push([[[X(m), 1], [X(de), onde.t - 1], [X(ate), -onde.t]], 0, 1e7], [[[Y(m), 1], [Y(de), onde.t - 1], [Y(ate), -onde.t]], 0, 1e7]);
      });
    });
  });
  if (!medidas || !obra.areas.some((a) => a.paredes.some((p) => p.medida != null))) return null;
  // cada pedaço solto do desenho fica preso no lugar por um canto
  const junto = new Map(nos.map((p, i) => [i, i])), raiz = (i) => { while (junto.get(i) !== i) i = junto.get(i); return i; };
  linhas.forEach((l) => junto.set(raiz(ix.get(l.a)), raiz(ix.get(l.b))));
  let ref = nos.map((p) => ({ x: p.x, y: p.y })), pos = null;
  for (let volta = 0; volta < 8; volta++) {
    const M = Array.from({ length: n + 1 }, () => new Float64Array(n + 2));
    const por1 = ([t, alvo, peso]) => t.forEach(([i, c]) => { t.forEach(([j, d]) => { M[i][j] += peso * c * d; }); M[i][n + 1] += peso * c * alvo; });
    eqs.forEach(por1);
    linhas.forEach((l) => {
      const i = ix.get(l.a), j = ix.get(l.b);
      if (X(i) !== X(j)) por1([[[X(j), 1], [X(i), -1], [K, ref[i].x - ref[j].x]], 0, 1e-4]);
      if (Y(i) !== Y(j)) por1([[[Y(j), 1], [Y(i), -1], [K, ref[i].y - ref[j].y]], 0, 1e-4]);
    });
    nos.forEach((p, i) => { if (raiz(i) === i) { por1([[[X(i), 1], [K, -ref[i].x]], 0, 1]); por1([[[Y(i), 1], [K, -ref[i].y]], 0, 1]); } });
    const s = eliminar(M), k = s[K];
    if (!s.every(Number.isFinite) || !(k > 0)) return null;
    const novo = nos.map((p, i) => ({ x: s[X(i)], y: s[Y(i)] }));
    const andou = pos ? Math.max(...novo.map((p, i) => dist(p, pos[i]))) : Infinity;
    pos = novo; ref = novo.map((p) => ({ x: p.x / k, y: p.y / k }));
    if (andou < 0.05) break;
  }
  return pos;
}
/** móvel na área já redimensionada: lado encostado vai junto com a parede; o resto segue a proporção */
function levarMovel(m, v, nv) {
  const e = eixos(m.ang), velhas = paredesEm(v, e), novas = new Map(paredesEm(nv, e).map((l) => [l.i, l.c])), c = caixaEm(cantosMovel(m), e), cv = caixaEm(v, e), cn = caixaEm(nv, e);
  const mapa = (eixo) => {
    const pts = [[cv[eixo + '0'], cn[eixo + '0']], [cv[eixo + '1'], cn[eixo + '1']], ...velhas.filter((l) => l.eixo === eixo && novas.has(l.i)).map((l) => [l.c, novas.get(l.i)])].sort((p, q) => p[0] - q[0]);
    const l = pts.filter((p, i) => !i || (p[0] - pts[i - 1][0] > EPS && p[1] >= pts[i - 1][1]));
    return (x) => {
      const i = l.findIndex((p) => p[0] >= x);
      if (i === 0) return x + l[0][1] - l[0][0];
      if (i < 0) return x + l[l.length - 1][1] - l[l.length - 1][0];
      const [a, b] = [l[i - 1], l[i]];
      return a[1] + (x - a[0]) / (b[0] - a[0]) * (b[1] - a[1]);
    };
  };
  const f = { a: mapa('a'), b: mapa('b') }, lado = bordas(c).map((s) => {
    const l = velhas.filter((p) => p.eixo === s.eixo && Math.abs(p.c - s.c) < EPS && comum(s, p) > EPS && novas.has(p.i)).sort((x, y) => comum(s, y) - comum(s, x))[0];
    return l ? novas.get(l.i) : f[s.eixo](s.c);
  });
  return comCaixa(m, { b0: lado[0], a1: lado[1], b1: lado[2], a0: lado[3] });
}
/** dois segmentos se cruzam ou se tocam */
function tocam(a, b, c, d) {
  const lado = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  return (lado(a, b, c) * lado(a, b, d) < 0 && lado(c, d, a) * lado(c, d, b) < 0) || naParede(a, c, d).d < 1 || naParede(b, c, d).d < 1 || naParede(c, a, b).d < 1 || naParede(d, a, b).d < 1;
}
/** a trava: depois do ajuste, paredes, áreas e TODAS as contas têm que ser as mesmas */
function continuaIgual(antes, depois) {
  const P = antes.planta, Q = depois.planta, de = new Map(P.nos.map((n) => [n.id, n])), para = new Map(Q.nos.map((n) => [n.id, n]));
  if (!Q.nos.every((n) => Number.isFinite(n.x) && Number.isFinite(n.y))) return false;
  const vira = (a, b, c, d) => (b.x - a.x) * (d.x - c.x) + (b.y - a.y) * (d.y - c.y) <= 0;
  const L = P.linhas;
  for (let i = 0; i < L.length; i++) {
    if (vira(de.get(L[i].a), de.get(L[i].b), para.get(L[i].a), para.get(L[i].b))) return false;
    for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j];
      if (a.a === b.a || a.a === b.b || a.b === b.a || a.b === b.b) continue;
      if (tocam(para.get(a.a), para.get(a.b), para.get(b.a), para.get(b.b)) && !tocam(de.get(a.a), de.get(a.b), de.get(b.a), de.get(b.b))) return false;
    }
  }
  const faces = (p) => Motor.areasFechadas(p).map((f) => f.vertices), f0 = faces(P), f1 = faces(Q);
  if (f0.length !== f1.length || String(f0.map((f) => f.length).sort()) !== String(f1.map((f) => f.length).sort())) return false;
  // área menor que isto some na próxima edição do desenho (ver trocar/acertar): 20 px com a planta inteira na tela
  const xs = Q.nos.map((n) => n.x), ys = Q.nos.map((n) => n.y), px1 = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 1500) * 1.24 / 390;
  if (!depois.areas.every((a, k) => {
    const o = antes.areas[k], n = a.v.length, novas = Motor.paredesDeVertices(a.v);
    if (Math.abs(chao(a.v)) < Math.min(Math.abs(chao(o.v)), (20 * px1) ** 2)) return false;
    if (!(chao(a.v) * chao(o.v) > 0) || !a.v.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))) return false;
    if (o.v.some((p, i) => vira(p, o.v[(i + 1) % n], a.v[i], a.v[(i + 1) % n]))) return false;
    return a.paredes.every((p, i) => inclinada(p) === inclinada(o.paredes[i]) && inclinada(novas[i]) === inclinada(o.paredes[i]) && p.medida === o.paredes[i].medida && p.eco === o.paredes[i].eco);
  })) return false;
  const onde = (obra, x) => { const w = Motor.paredeDaPorta(obra.planta, x, 1500), dona = donaDe(obra, x); return (w ? w.linha.id : '') + ' ' + (dona ? dona.id : ''); };
  if ((P.portas || []).some((x, i) => onde(antes, x) !== onde(depois, Q.portas[i]))) return false;
  if (moveisDe(antes).some((m, i) => (areaDe(antes.areas, m) || {}).id !== (areaDe(depois.areas, moveisDe(depois)[i]) || {}).id)) return false;
  const c0 = conta(antes), c1 = conta(depois), perto = (a, b, t) => Math.abs(a - b) <= t;
  if (!perto(c0.total.piso, c1.total.piso, 1000) || ['rodape', 'baguete', 'cantoneira', 'lalta', 'lbaixa'].some((k) => !perto(c0.total[k], c1.total[k], 1))) return false;
  if (String(c0.faltam) !== String(c1.faltam)) return false;
  return antes.areas.every((a) => {
    const x = c0.por.get(a.id), y = c1.por.get(a.id);
    if (x.r.fechamento.situacao !== y.r.fechamento.situacao || String(x.larga) !== String(y.larga) || String(x.moveis.map((m) => m.grande)) !== String(y.moveis.map((m) => m.grande))) return false;
    return !x.medida || (perto(x.piso, y.piso, 1000) && perto(x.rodape, y.rodape, 1) && x.r.comprimentos.every((v, i) => perto(v, y.r.comprimentos[i], 1)));
  });
}
/**
 * O desenho em proporção com as medidas, do mesmo tamanho na tela. Não muda `obra`.
 * { nova: { planta, areas } | null, travado } — nova null e travado false: já está em proporção (ou nada medido).
 */
function emProporcao(obra) {
  const nada = { nova: null, travado: false }, preso = { nova: null, travado: true };
  if (!obra.areas.some((a) => a.paredes.some((p) => p.medida != null))) return nada;
  // planta impossível (área que não fecha, ou paredes alinhadas muito diferentes): não mexe
  const todos = trechos(obra);
  if (obra.areas.some((a) => resolver(a).fechamento.situacao === 'erro') || todos.some((t) => diferencaDe(todos, t) > 50)) return preso;
  const pos = posicoesDaTela(obra);
  if (!pos) return preso;
  const nos = obra.planta.nos, caixa = (l) => { const x = l.map((p) => p.x), y = l.map((p) => p.y), x0 = Math.min(...x), x1 = Math.max(...x), y0 = Math.min(...y), y1 = Math.max(...y); return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, d: Math.hypot(x1 - x0, y1 - y0) }; };
  const de = caixa(nos), para = caixa(pos), s = de.d / para.d;
  if (!Number.isFinite(s) || !(s > 0)) return preso;
  const novos = nos.map((n, i) => ({ ...n, x: de.x + (pos[i].x - para.x) * s, y: de.y + (pos[i].y - para.y) * s }));
  if (novos.every((n, i) => dist(n, nos[i]) < 1)) return nada;
  const porId = new Map(novos.map((n) => [n.id, n]));
  const planta = { ...obra.planta, nos: novos };
  if (planta.portas) planta.portas = planta.portas.map((x) => {
    const w = Motor.paredeDaPorta(obra.planta, x, 1500);
    if (!w) return x;
    const t = dist(w.a, w.q) / (dist(w.a, w.b) || 1), a = porId.get(w.linha.a), b = porId.get(w.linha.b);
    return { ...x, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  });
  const areas = obra.areas.map((a) => {
    const v = a.v.map((q) => { const i = nos.findIndex((n) => dist(n, q) < 2); return i < 0 ? { ...q } : { x: novos[i].x, y: novos[i].y }; });
    const linhas = Motor.paredesDeVertices(v), m = centro(v);
    // o ângulo guardado não muda: apagar uma medida volta a fazer a mesma conta de antes
    return { ...a, v, paredes: a.paredes.map((p, i) => ({ ...p, nominal: linhas[i].nominal })), meio: { x: m.x, y: m.y, d: m.d } };
  });
  if (planta.moveis) planta.moveis = planta.moveis.map((m) => { const k = obra.areas.indexOf(areaDe(obra.areas, m)); return k < 0 ? m : levarMovel(m, obra.areas[k].v, areas[k].v); });
  const nova = { ...obra, planta, areas };
  return continuaIgual(obra, nova) ? { nova: { planta, areas }, travado: false } : preso;
}

/** resolve o sistema (matriz com a coluna do resultado no fim) */
function eliminar(M) {
  const N = M.length;
  for (let q = 0; q < N; q++) {
    let m = q; for (let i = q + 1; i < N; i++) if (Math.abs(M[i][q]) > Math.abs(M[m][q])) m = i;
    [M[q], M[m]] = [M[m], M[q]];
    for (let i = 0; i < N; i++) if (i !== q && M[i][q]) { const f = M[i][q] / M[q][q]; for (let j = q; j <= N; j++) M[i][j] -= f * M[q][j]; }
  }
  return M.map((f, i) => f[N] / f[i]);
}

/**
 * A casa em metros para o 3D. O desenho não tem escala, então cada canto vai para onde as medidas mandam
 * (mínimos quadrados); o que ainda não foi medido segue a proporção do desenho.
 */
function emEscala(obra) {
  const nos = obra.planta.nos, ix = new Map(nos.map((n, i) => [n.id, i])), N = nos.length;
  const eqs = [[], []], escalas = [], por = (q) => nos.findIndex((n) => dist(n, q) < 2);
  obra.areas.forEach((a) => {
    const r = resolver(a);
    a.paredes.forEach((p, i) => {
      const len = pronto(r) ? r.comprimentos[i] : p.medida; if (len == null || !(len > 0) || inclinada(p)) return;
      const u = a.v[i], w = a.v[(i + 1) % a.v.length], de = por(u), ate = por(w); if (de < 0 || ate < 0) return;
      const e = Math.abs(w.x - u.x) > Math.abs(w.y - u.y) ? 0 : 1, d = e ? w.y - u.y : w.x - u.x;
      eqs[e].push([de, ate, Math.sign(d) * len, 1]); escalas.push(len / Math.abs(d));
    });
  });
  escalas.sort((a, b) => a - b);
  const media = obra.areas.reduce((s, a) => s + Math.abs(chao(a.v)), 0) / (obra.areas.length || 1);
  const k = escalas.length ? escalas[escalas.length >> 1] : Math.sqrt(12e6 / (media || 12e6));
  obra.planta.linhas.forEach((l) => {
    const i = ix.get(l.a), j = ix.get(l.b), a = nos[i], b = nos[j], dx = b.x - a.x, dy = b.y - a.y;
    eqs[0].push([i, j, dx * k, Math.abs(dx) < 1 ? 5 : 0.0005]); eqs[1].push([i, j, dy * k, Math.abs(dy) < 1 ? 5 : 0.0005]);
  });
  const xy = ['x', 'y'].map((c, e) => {
    const M = nos.map((n, i) => { const f = new Float64Array(N + 1); f[i] = 1e-7; f[N] = 1e-7 * n[c] * k; return f; });
    eqs[e].forEach(([i, j, d, w]) => { M[i][i] += w; M[j][j] += w; M[i][j] -= w; M[j][i] -= w; M[i][N] -= w * d; M[j][N] += w * d; });
    return eliminar(M);
  });
  let pos = nos.map((n, i) => ({ x: xy[0][i], y: xy[1][i] }));
  const leva = (q) => { // ponto do desenho → ponto na escala: pelo canto, ou pela parede onde ele está
    const i = por(q); if (i >= 0) return pos[i];
    const l = obra.planta.linhas.map((o) => ({ o, ...naParede(q, nos[ix.get(o.a)], nos[ix.get(o.b)]) })).sort((a, b) => a.d - b.d)[0], a = pos[ix.get(l.o.a)], b = pos[ix.get(l.o.b)];
    return { x: a.x + (b.x - a.x) * l.t, y: a.y + (b.y - a.y) * l.t };
  };
  // croqui muito fora de proporção pode virar uma área do avesso: aí vale o desenho
  const certo = pos.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)) && obra.areas.every((a) => chao(a.v.map(leva)) * Math.sign(chao(a.v)) > 1e5);
  if (!certo) pos = nos.map((n) => ({ x: n.x * k, y: n.y * k }));
  const mt = (q) => ({ x: q.x / 1000, y: q.y / 1000 });
  const areas = obra.areas.map((a) => { const v = a.v.map(leva), c = centro(v); return { v: v.map(mt), nome: a.nome, fora: a.fora, meio: mt(c) }; });
  const paredes = obra.planta.linhas.map((l) => {
    const a = mt(pos[ix.get(l.a)]), b = mt(pos[ix.get(l.b)]), L = dist(a, b) || 1, n = { x: -(b.y - a.y) / L * 0.15, y: (b.x - a.x) / L * 0.15 }, m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    return { a, b, portas: [], id: l.id, lados: [1, -1].map((s) => areas.some((o) => !o.fora && Motor.dentro({ x: m.x + n.x * s, y: m.y + n.y * s }, o.v))) };
  });
  (obra.planta.portas || []).forEach((x) => {
    const w = Motor.paredeDaPorta(obra.planta, x, 1500);
    if (!w) return;
    const d = { t: dist(w.a, w.q) / (dist(w.a, w.b) || 1), largura: 0.9, giro: x.giro || 0, acab: x.acab };
    if (x.tipo === 'janela') { d.janela = true; d.largura = (x.largura || 1600) / 1000; }
    paredes.find((p) => p.id === w.linha.id).portas.push(d);
  });
  return { paredes, areas, moveis: moveisEmEscala(obra, leva, k) };
}
/** móveis com as medidas reais (ou a proporção do desenho), encostados nas mesmas paredes e vizinhos. Metros. */
function moveisEmEscala(obra, leva, k) {
  const FACE = 60, postos = new Map(), lista = moveisDe(obra).map((m) => ({ m, a: areaDe(obra.areas, m), s: contato(obra, m) })).filter((x) => x.a);
  lista.sort((x, y) => y.s.filter((s) => s.parede > 0).length - x.s.filter((s) => s.parede > 0).length);
  lista.forEach(({ m, a, s }) => {
    const e = eixos(m.ang), paredes = paredesEm(a.v, e), c = caixaEm(cantosMovel(m), e), v3 = a.v.map(leva), em3 = caixaEm(v3, e), em2 = caixaEm(a.v, e), centro2 = emEixos(m, e);
    /** onde o lado i encosta, já na escala */
    const apoio = (i) => {
      const b = bordas(c)[i], fim = i === 1 || i === 2;
      const l = paredes.filter((p) => p.eixo === b.eixo && Math.abs(p.c - b.c) < EPS && comum(b, p) > EPS).sort((x, y) => comum(b, y) - comum(b, x))[0];
      if (l) { const p = emEixos(v3[l.i], e), q = emEixos(v3[(l.i + 1) % v3.length], e); return (p[b.eixo] + q[b.eixo]) / 2 + (fim ? -FACE : FACE); }
      const viz = s[i].viz.find((x) => postos.has(x.o.id));
      return viz ? bordas(caixaEm(cantosMovel(postos.get(viz.o.id)), e))[(i + 2) % 4].c : null;
    };
    const eixo = (nome, ini, fim, medida, desenho) => {
      const lo = apoio(ini), hi = apoio(fim), min = em3[nome + '0'] + FACE, max = em3[nome + '1'] - FACE;
      if (lo != null && hi != null && hi > lo) return [lo, hi];
      const t = Math.min(medida || desenho * k, max - min);
      const meio = em3[nome + '0'] + (centro2[nome] - em2[nome + '0']) / ((em2[nome + '1'] - em2[nome + '0']) || 1) * (em3[nome + '1'] - em3[nome + '0']);
      // sem atravessar parede
      const ini3 = Math.max(min, Math.min(max - t, lo != null ? lo : hi != null ? hi - t : meio - t / 2));
      return [ini3, ini3 + t];
    };
    const [a0, a1] = eixo('a', 3, 1, m.larg, m.w), [b0, b1] = eixo('b', 0, 2, m.prof, m.h);
    postos.set(m.id, comCaixa(m, { a0, a1, b0, b1 }));
  });
  return [...postos.values()].map((m) => ({ x: m.x / 1000, y: m.y / 1000, larg: m.w / 1000, prof: m.h / 1000, ang: m.ang }));
}
/* fim do núcleo */

/* ---------- painel de baixo */
const FERR = [['parede', 'Parede', 'lapis'], ['porta', 'Porta', 'porta'], ['movel', 'Móvel', 'movel'], ['apagar', 'Apagar', 'borracha'], ['mover', 'Mover', 'mover']];
function contaPortas() {
  const todas = portas(), p = todas.filter((x) => x.tipo !== 'janela'), pj = todas.length - p.length, n = (f) => p.filter(f).length, uni = (q, um, mais) => `${q} ${q === 1 ? um : mais}`, r = [uni(p.length, 'porta', 'portas'), ...(pj ? [uni(pj, 'porta-janela', 'porta-janelas')] : []), uni(n((x) => x.corte), 'para cortar', 'para cortar'), uni(n((x) => x.acab === 'redutor'), 'redutor', 'redutores'), uni(n((x) => x.acab === 'transicao'), 'transição', 'transições')].join(' · '), a = todas.filter(emAberto).length;
  return r + (a ? `. ${uni(a, 'porta sem definir', 'portas sem definir')}` : '');
}
/** acabamentos em metros que existem nesta obra: [nome, mm] */
const acabamentos = (t) => [['Baguete', t.baguete], ['Cantoneira', t.cantoneira], ['L alta', t.lalta], ['L baixa', t.lbaixa]].filter(([, mm]) => mm > 0);
const GRANDE = 'O móvel ficou maior que a área. Confira.';
function quadro() {
  $('titulo').textContent = M ? M.titulo() : 'Medidor';
  $('ver').innerHTML = ic(ver ? 'olho' : 'fechado');
  $('ver').setAttribute('aria-label', ver ? 'Esconder medidas' : 'Mostrar medidas');
  $('ver').classList.toggle('on', ver);
  $('volta').disabled = !passado.length;
  const nada = !obra.areas.length;
  $('passos').innerHTML = [['desenho', 'Desenho'], ['medidas', 'Medidas'], ['resumo', 'Resumo']].map(([id, t]) => `<button data-a="passo" data-v="${id}" ${id !== 'desenho' && nada ? 'disabled' : ''} aria-pressed="${etapa === id}">${t}</button>`).join('');
  let h = '';
  const ps = portaSel(), ms = movelSel();
  if (ps) {
    const op = (campo, itens) => `<div class="seg">${itens.map(([v, r]) => `<button data-a="porta" data-v="${campo}:${v}" aria-pressed="${String(ps[campo]) === v}">${r}</button>`).join('')}</div>`;
    const pj = ps.tipo === 'janela', tipo = `<div class="seg" role="group" aria-label="Tipo">${[['porta', 'Porta'], ['janela', 'Porta-janela']].map(([v, r]) => `<button data-a="porta" data-v="tipo:${v}" aria-pressed="${pj === (v === 'janela')}">${r}</button>`).join('')}</div>`;
    if (pj) h = `${tipo}<div class="op col" role="group" aria-label="Acabamento"><span>Acabamento</span>${op('acab', [['cantoneira', 'Cantoneira'], ['lalta', 'L alta'], ['lbaixa', 'L baixa'], ['nenhum', 'Nenhum']])}</div><div class="linha"><button class="b sec" data-a="porta" data-v="tirar">Tirar</button><button class="b" data-a="porta" data-v="pronto">Pronto</button></div>`;
    else h = `${tipo}<div class="op" role="group" aria-label="Cortar a porta?"><span>Cortar a porta?</span>${op('corte', [['true', 'Sim'], ['false', 'Não']])}</div><div class="op" role="group" aria-label="Acabamento"><span>Acabamento</span>${op('acab', [['nenhum', 'Nenhum'], ['redutor', 'Redutor'], ['transicao', 'Transição']])}</div><div class="linha"><button class="b sec" data-a="porta" data-v="virar">Virar</button><button class="b sec" data-a="porta" data-v="tirar">Tirar</button><button class="b" data-a="porta" data-v="pronto">Pronto</button></div>`;
  } else if (ms) {
    const tem = ladosBaguete(obra, ms), c = cantosMovel(ms);
    // o nome de cada lado segue o que se vê na tela
    const nome = (i) => { const x = (c[i].x + c[(i + 1) % 4].x) / 2 - ms.x, y = (c[i].y + c[(i + 1) % 4].y) / 2 - ms.y, e = eixos(ms.ang), n = i % 2 ? e.u : e.v, s = Math.sign(x * n.x + y * n.y); return Math.abs(n.x) > Math.abs(n.y) ? (n.x * s > 0 ? 'Direita' : 'Esquerda') : n.y * s > 0 ? 'Baixo' : 'Cima'; };
    h = `<p class="dica">${aviso || 'Toque num lado do móvel para pôr ou tirar a baguete.'}</p><div class="op col" role="group" aria-label="Baguete nos lados"><span>Baguete nos lados</span><div class="seg">${[0, 1, 2, 3].map((i) => `<button data-a="lado" data-v="${i}" aria-pressed="${tem[i]}">${nome(i)}</button>`).join('')}</div></div><div class="linha"><button class="b sec" data-a="tirarMovel">Tirar</button><button class="b" data-a="prontoMovel">Pronto</button></div>`;
  } else if (etapa === 'desenho') {
    const soltas = Motor.pontasSoltas(obra.planta).length, n = obra.areas.length;
    const dica = aviso || (ferr === 'parede' ? (!obra.planta.linhas.length ? 'Desenhe a planta inteira com o dedo, em quantos traços quiser. Não precisa ser em escala.' : soltas ? 'As pontas vermelhas ainda não encostam em outra parede.' : `${n} ${n === 1 ? 'área fechada' : 'áreas fechadas'}. Dois dedos aproximam.`)
      : ferr === 'porta' ? portas().some(emAberto) ? 'As portas em vermelho ainda não têm corte ou acabamento definido. Toque nelas.' : 'Toque na parede para pôr a porta. Toque numa porta para mudar.' : ferr === 'movel' ? (!n ? 'Feche uma área primeiro.' : moveisDe(obra).length ? 'Toque num móvel para mudar. Arraste num espaço vazio para marcar outro.' : 'Arraste o dedo dentro de uma área para marcar o móvel fixo.') : ferr === 'apagar' ? 'Toque ou passe o dedo no que quer apagar.' : 'Arraste um canto. As paredes ligadas vão junto.');
    h = `<p class="dica">${dica}</p><div class="ferr" role="toolbar" aria-label="Ferramentas">${FERR.map(([id, t, i]) => `<button data-a="ferr" data-v="${id}" aria-pressed="${ferr === id}">${ic(i)}${t}</button>`).join('')}</div>${n ? '<button class="b" data-a="passo" data-v="medidas">Medir</button>' : obra.planta.linhas.length || (M && !M.demo()) ? '' : '<button class="link" data-a="exemplo">Ver uma casa de exemplo</button>'}`;
  } else if (etapa === 'medidas') {
    const a = area(), r = resolver(a), f = r.fechamento, n = a.paredes.length, ok = feita(a), fez = a.paredes.filter((p) => p.medida != null).length;
    const c = conta(obra).por.get(a.id), it = itemSel();
    const msg = aviso || (a.fora ? 'Fora do total' : it ? it.nome : f.situacao === 'erro' ? 'Não fecha. Confira as medidas.' : c.moveis.some((x) => x.grande) ? GRANDE : ok ? (ver ? Motor.m2(c.piso / 1e6) : 'Área fechada') : `${fez} de ${n} paredes`);
    const ultima = !obra.areas.some((o) => o !== a && (!feita(o) || aPedir(o).length));
    const avanca = ok && !aPedir(a).length, seguir = ultima ? 'Resumo' : 'Próxima área', rot = (!texto && avanca ? seguir : 'OK');
    h = `<div class="estado ${ok ? 'bom' : f.situacao === 'erro' ? 'ruim' : ''}"><button class="etq" data-a="nomear">${esc(nomeDe(a))}${ic('lapis')}</button><span>${msg}</span><button class="etq" data-a="fora">${a.fora ? 'Medir' : 'Não medir'}</button></div>`;
    const trena = alerta && alerta.id === a.id && avisoDeTrena(obra, a, alerta.i, alerta.alinhou, ver);
    if (trena) h += `<p class="alerta" role="status">${trena}</p>`;
    // sugestão: só aparece; não conta até o OK
    // digitando ela some, mas guarda o lugar para a planta não pular
    const sug = !it && sugestaoDe(obra, a, ativa);
    if (sug) h += `<p class="sug-linha" id="sug"${texto ? ' style="visibility:hidden"' : ''}><b>${ver ? Motor.metros(sug.mm) : '•••'}</b><span>Sugestão: ${sug.motivo}${ver ? '' : '. Toque no olho para ver'}</span></p>`;
    if (mesa.matches) h += `<form id="medida"><label for="campo">${it ? it.nome + ', em metros' : 'Medida da parede em vermelho, em metros'}</label><div class="linha"><input id="campo" inputmode="decimal" autocomplete="off" placeholder="${sug ? (ver ? Motor.metros(sug.mm) : '•••') : '2,75'}"${sug ? ' class="sug"' : ''} value="${esc(texto)}"><button class="b" id="vai" data-seguir="${avanca ? seguir : ''}">${rot}</button></div></form><button class="link" data-a="tecla" data-v="pular">${it ? 'Pular esta medida' : 'Pular esta parede'}</button>`;
    else h += `<div class="teclas">${['1', '2', '3', 'x', '4', '5', '6', 'pular', '7', '8', '9', 'ok', ',', '0'].map((t) => `<button data-a="tecla" data-v="${t}" class="${t.length > 1 || t === 'x' ? 'f ' + t : ''}" ${t === 'x' ? 'aria-label="Apagar"' : ''}>${t === 'x' ? ic('apaga') : t === 'ok' ? rot : t === 'pular' ? 'Pular' : t}</button>`).join('')}</div>`;
  } else {
    const c = conta(obra), l = c.areas, com = l.filter((x) => !x.a.fora), ok = com.filter((x) => x.medida), t = c.total, oc = '•••';
    const caixa = (nome, valor) => `<div><small>${nome}</small><b>${ver ? valor : oc}</b></div>`;
    const linha = ({ a, r, medida, piso, rodape, falta }) => {
      const t = a.fora ? 'fora do total' : medida ? (ver ? Motor.m2(piso / 1e6) + ' · ' + Motor.metros(rodape) : 'medida') : 'falta medir';
      return `<li><button data-a="abrir" data-v="${a.id}"><b>${esc(nomeDe(a))}</b><span class="${feita(a) && !falta.length ? '' : 'falta'}">${t}${medida && falta.length ? `<br>falta medir: ${falta.join(', ')}` : ''}</span></button></li>`;
    };
    const grande = l.some((x) => x.moveis.some((m) => m.grande));
    h = `<div class="contas">${caixa(`Piso${ok.length < com.length ? ' até agora' : ''}`, Motor.m2(t.piso / 1e6))}${caixa('Com 10%', Motor.m2(t.piso / 1e6 * 1.1))}${caixa('Rodapé', Motor.metros(t.rodape))}${acabamentos(t).map(([n, mm]) => caixa(n, Motor.metros(mm))).join('')}</div><ul class="lista">${l.map(linha).join('')}</ul>${grande ? `<p class="dica">${GRANDE}</p>` : ''}${portas().length ? `<p class="dica">${contaPortas()}</p>` : ''}<div class="linha"><button class="b sec" data-a="copiar" ${ok.length ? '' : 'disabled'}>Copiar resumo</button><button class="b" data-a="apresentar">${ic('cubo')}Ver em 3D</button></div>${aviso ? `<p class="dica" role="status">${aviso}</p>` : ''}`;
  }
  painel.innerHTML = h;
  if (M) M.quadro(etapa, painel);
  if ($('campo') && $('folha').hidden) $('campo').focus({ preventScroll: true });
}
function mostrar(enq) { anim = null; quadro(); if (enq) enquadrarTudo(); desenhar(); }
function abrirFolha(html) { folha = document.activeElement; $('folha').innerHTML = `<div class="caixa" role="dialog" aria-modal="true">${html}</div>`; $('folha').hidden = false; }
function fecharFolha() { $('folha').hidden = true; if (folha && folha.focus) folha.focus(); }
const nomeLivre = (b) => { let n = b, k = 2; while (obra.areas.some((a) => a.id !== sel && a.nome === n)) n = b + ' ' + k++; return n; };

/* ---------- ações */
const lembrar = () => { passado.push(JSON.stringify(obra)); if (passado.length > 60) passado.shift(); };
function trocar(planta, moveu) {
  if (planta === obra.planta) return;
  lembrar();
  // o motor devolve só nós, linhas e portas: o que mais houver na planta (móveis, por exemplo) continua
  const antes = obra.areas, paredes = JSON.stringify([obra.planta.nos, obra.planta.linhas]);
  const k = px(); obra.planta = { ...obra.planta, ...planta };
  const perdeu = acertar(obra, (16 * k) ** 2, 26 * k, moveu);
  aviso = perdeu.length ? `${esc(perdeu.join(', '))}: o formato mudou, meça de novo o que falta.` : '';
  if (moveisDe(obra).length && paredes !== JSON.stringify([obra.planta.nos, obra.planta.linhas])) {
    const r = acomodar(obra, antes, 26 * k); obra.planta = { ...obra.planta, moveis: r.lista };
    if (r.saiu) aviso = [aviso, r.saiu === 1 ? 'Um móvel ficou fora das áreas e foi tirado.' : r.saiu + ' móveis ficaram fora das áreas e foram tirados.'].filter(Boolean).join(' ');
  }
  salvar(); mostrar();
}
function proxima(a, de) { const n = a.paredes.length; for (let k = 1; k <= n; k++) { const i = (de + k) % n; if (a.paredes[i].medida == null) return i; } return de; }
/** só os móveis mudam: as paredes e as áreas ficam como estão */
function mudarMoveis(lista) { lembrar(); obra.planta = { ...obra.planta, moveis: lista }; aviso = ''; salvar(); mostrar(); }
function alternarLado(i) {
  const m = movelSel(); if (!m) return;
  const lados = m.lados.slice(), auto = contato(obra, m)[i].livre > 0, novo = !(lados[i] ?? auto);
  lados[i] = novo === auto ? null : novo;
  mudarMoveis(moveisDe(obra).map((o) => (o.id === m.id ? { ...m, lados } : o)));
}
/** sem parede escolhida e com a área fechada, o foco segue para o que falta medir nela */
function focar(a, i) { const mudou = sel !== a.id; sel = a.id; alerta = null; ativa = i == null ? proxima(a, a.paredes.length - 1) : i; if (i == null && a.paredes.every((p) => p.medida != null)) ativa = 0; item = i == null && feita(a) ? proximoItem(a) : null; texto = ''; aviso = ''; mostrar(mudou); }
/** guarda a largura da porta-janela ou a medida do móvel (null apaga) */
function medirItem(it, mm) {
  lembrar();
  const chave = it.tipo === 'pj' ? 'portas' : 'moveis';
  obra.planta = { ...obra.planta, [chave]: obra.planta[chave].map((x) => (x.id === it.id ? { ...x, [it.campo]: mm } : x)) };
  salvar();
}
/** próxima área sem medir, começando pela mais perto; se não houver, resumo */
function adiante(a) { const l = obra.areas.filter((o) => o !== a && (!feita(o) || aPedir(o).length)).sort((x, y) => dist(x.meio, a.meio) - dist(y.meio, a.meio)); if (l[0]) focar(l[0]); else acoes.passo('resumo'); }
let tres = null, linhaP = 0, corP = PISOS[0].cores[0], altP = 1.05, rodaP = 'branco', tomP = 0, secaoP = 'piso';
/** pintura da parede, só para o cliente se enxergar na casa dele: não entra na medição nem na escolha */
const TONS_PAREDE = [['Branca', '#fbfaf7'], ['Bege', '#cdb894'], ['Cinza clara', '#b4b7b8'], ['Cinza escura', '#7b8082']];
const marcar = (a, v) => document.querySelectorAll(`#cliente [data-a=${a}]`).forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === v));
const qualPiso = () => { $('qual').textContent = PISOS.find((l) => l.cores.includes(corP)).linha + ' · ' + corP.nome; marcarEscolha(); };
const escolhaNaTela = () => { const l = PISOS.find((x) => x.cores.includes(corP)); return { linhaId: l.id, linha: l.linha, cor: corP.nome, rodape: rodaP }; };
/** "Escolhido" só quando a combinação na tela é a gravada */
function marcarEscolha() {
  const b = M && $('cliente').querySelector('[data-a=escolher3d]'); if (!b) return;
  const e = M.escolha(), n = escolhaNaTela(), sim = !!e && e.linhaId === n.linhaId && e.cor === n.cor && e.rodape === n.rodape;
  b.textContent = sim ? 'Escolhido' : 'Escolher este piso'; b.setAttribute('aria-pressed', sim);
}
function coresNaTela() { $('tons').innerHTML = PISOS[linhaP].cores.map((c, i) => `<button data-a="cor3d" data-v="${i}" aria-pressed="${c === corP}"><img src="${c.img}" alt=""><span>${esc(c.nome)}</span></button>`).join(''); $('tons').scrollLeft = 0; }
const acoes = {
  ferr(v) { ferr = v; pt = null; porLetra(); aviso = ''; mostrar(); },
  lado(v) { alternarLado(+v); },
  prontoMovel() { mv = null; aviso = ''; mostrar(); },
  tirarMovel() { const id = mv; mv = null; mudarMoveis(moveisDe(obra).filter((m) => m.id !== id)); },
  porta(v) {
    const x = portaSel(); if (!x) return;
    if (v === 'pronto') { pt = null; mostrar(); return; }
    if (v === 'tirar') { pt = null; trocar(Motor.removerPorta(obra.planta, x.id), true); return; }
    const [campo, valor] = v.split(':');
    if (campo === 'tipo') { // trocar o tipo zera o que era do outro: a largura de porta comum não é medida
      if ((x.tipo === 'janela') === (valor === 'janela')) return;
      trocar(Motor.alterarPorta(obra.planta, x.id, { tipo: valor, largura: valor === 'janela' ? null : 900, acab: undefined, corte: undefined }), true);
      return;
    }
    trocar(Motor.alterarPorta(obra.planta, x.id, v === 'virar' ? { giro: ((x.giro || 0) + 1) % 4 } : { [campo]: campo === 'corte' ? valor === 'true' : valor }), true);
  },
  passo(v) {
    if (v !== 'desenho' && !obra.areas.length) return;
    etapa = v; pt = null; porLetra(); pulados.clear(); aviso = ''; texto = '';
    if (v === 'medidas') { const l = obra.areas.slice().sort((a, b) => a.n - b.n), a = l.find((o) => !feita(o) || aPedir(o).length) || l[0]; sel = null; abrirEmProporcao(() => focar(a)); return; }
    sel = null; mostrar(true);
  },
  abrir(id) { etapa = 'medidas'; sel = null; porLetra(); pulados.clear(); abrirEmProporcao(() => focar(obra.areas.find((a) => a.id === id))); },
  volta() { const x = passado.pop(); if (!x) return; const nos = JSON.stringify(obra.planta.nos); obra = JSON.parse(x); aviso = ''; alerta = null; texto = ''; porLetra(); pulados.clear(); if (etapa !== 'desenho' && !obra.areas.length) etapa = 'desenho'; if (etapa === 'medidas' && !area()) { acoes.passo('medidas'); return; } salvar(); mostrar(etapa === 'medidas' && nos !== JSON.stringify(obra.planta.nos)); },
  nomear() { abrirFolha(`<h2>Que área é esta?</h2><div class="nomes">${NOMES.map(nomeLivre).map((x) => `<button data-a="nome" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div><form id="outro"><label for="nome">Outro nome</label><div class="linha"><input id="nome" autocomplete="off" maxlength="30"><button class="b">Usar</button></div></form><button class="b sec" data-a="fora">${area().fora ? 'Medir esta área' : 'Não medir esta área'}</button><button class="link" data-a="fecharFolha">Cancelar</button>`); },
  nome(n) { lembrar(); const a = area(); a.nome = n; if (/^(banheiro|lavabo|wc)/i.test(n)) a.fora = true; fecharFolha(); salvar(); mostrar(); },
  fora() {
    lembrar(); const a = area(); a.fora = !a.fora; item = null; texto = ''; aviso = '';
    if (!$('folha').hidden) fecharFolha();
    salvar();
    if (a.fora) adiante(a); else mostrar();
  },
  copiar() {
    const c = conta(obra), ok = c.areas.filter((x) => !x.a.fora && x.medida), t = c.total;
    const txt = ['Medição', ...ok.map((x) => `${nomeDe(x.a)}: ${Motor.m2(x.piso / 1e6)} · rodapé ${Motor.metros(x.rodape)}`), '', `Piso: ${Motor.m2(t.piso / 1e6)}`, `Piso com 10%: ${Motor.m2(t.piso / 1e6 * 1.1)}`, `Rodapé: ${Motor.metros(t.rodape)}`, ...acabamentos(t).map(([n, mm]) => `${n}: ${Motor.metros(mm)}`), ...(portas().length ? [contaPortas()] : []), ...(c.faltam.length ? [`Falta medir: ${c.faltam.join(', ')}`] : []), ...(M && M.resumo ? M.resumo() : [])].join('\n');
    const manual = () => { abrirFolha(`<h2>Resumo</h2><p>Selecione o texto e copie.</p><textarea id="txt" readonly rows="9">${esc(txt)}</textarea><button class="link" data-a="fecharFolha">Fechar</button>`); $('txt').select(); };
    if (!navigator.clipboard) { manual(); return; }
    navigator.clipboard.writeText(txt).then(() => { aviso = 'Copiado. Agora é só colar no orçamento.'; quadro(); }, manual);
  },
  /** tela do cliente: a casa em 3D, sem nenhuma medida */
  apresentar() {
    const c = $('cliente'); if (tres) return;
    c.innerHTML = `<div class="topo"><b>Charme &amp; Pisos</b><span id="qual" role="status"></span><button class="q" data-a="sair3d" aria-label="Fechar a apresentação">${ic('x')}</button></div><div id="palco"></div>
<div class="barra"><div class="ajustes"><div class="modos" role="group" aria-label="Vista"><button data-a="vista3d" data-v="planta" aria-pressed="false">Planta</button><button data-a="vista3d" data-v="tres" aria-pressed="true">3D</button><button data-a="vista3d" data-v="perto" aria-pressed="false">Perto</button></div>${M ? '<button class="escolher" data-a="escolher3d"></button>' : ''}</div>
<div class="abas" role="group" aria-label="O que mudar">${[['piso', 'Piso'], ['paredes', 'Paredes'], ['rodape', 'Rodapé']].map(([v, t]) => `<button data-a="secao3d" data-v="${v}">${t}</button>`).join('')}</div>
<div class="secoes"><div class="secao" data-s="piso"><div class="linhas" role="group" aria-label="Linha do piso">${PISOS.map((l, i) => `<button data-a="linha3d" data-v="${i}" aria-pressed="${i === linhaP}">${l.linha}</button>`).join('')}</div><div class="tons" id="tons" role="group" aria-label="Cor do piso"></div></div>
<div class="secao" data-s="paredes"><label class="altura"><span>Altura</span><input type="range" id="alt3d" min="0" max="2.4" step="0.05" value="${altP}" aria-label="Altura das paredes"></label><div class="tintas" role="group" aria-label="Cor das paredes">${TONS_PAREDE.map(([n, h], i) => `<button data-a="parede3d" data-v="${i}" aria-pressed="${i === tomP}"><i style="background:${h}"></i><span>${n}</span></button>`).join('')}</div></div>
<div class="secao" data-s="rodape"><div class="modos" role="group" aria-label="Rodapé"><button data-a="rodape3d" data-v="branco" aria-pressed="${rodaP === 'branco'}">Branco</button><button data-a="rodape3d" data-v="piso" aria-pressed="${rodaP === 'piso'}">Cor do piso</button></div></div></div></div>`;
    acoes.secao3d(secaoP); coresNaTela(); qualPiso(); c.hidden = false; document.querySelector('main').inert = true;
    try { tres = Casa3D.montar($('palco'), emEscala(obra), { piso: corP, altura: altP, rodape: rodaP, parede: TONS_PAREDE[tomP][1], parado: matchMedia('(prefers-reduced-motion: reduce)').matches }); }
    catch (e) { console.error(e); $('palco').innerHTML = '<p>Este aparelho não conseguiu abrir o 3D.</p>'; }
    c.querySelector('[data-a=sair3d]').focus({ preventScroll: true });
  },
  sair3d() { if (tres) tres.fechar(); tres = null; $('cliente').hidden = true; $('cliente').innerHTML = ''; document.querySelector('main').inert = false; const b = document.querySelector('[data-a=apresentar]'); if (b) b.focus({ preventScroll: true }); },
  vista3d(v) {
    if (v === 'perto' && (altP < 0.4 || altP > 1.3)) { altP = 1.05; $('alt3d').value = altP; if (tres) tres.paredes(altP); } // sem parede não há rodapé; alta demais, tampa a vista
    if (tres) tres.ver(v); marcar('vista3d', v); },
  rodape3d(v) {
    rodaP = v; marcar('rodape3d', v); marcarEscolha(); if (!tres) return; tres.rodape(v);
    if (tres.distancia() > 6) acoes.vista3d('perto'); // de longe o rodapé é um risco: chega perto para comparar
  },
  secao3d(v) { secaoP = v; marcar('secao3d', v); document.querySelectorAll('#cliente .secao').forEach((s) => { s.inert = s.dataset.s !== v; }); },
  parede3d(v) { tomP = +v; marcar('parede3d', v); if (tres) tres.corParede(TONS_PAREDE[tomP][1]); },
  linha3d(v) { linhaP = +v; marcar('linha3d', v); coresNaTela(); },
  cor3d(v) { corP = PISOS[linhaP].cores[+v]; if (tres) tres.trocarPiso(corP); marcar('cor3d', v); qualPiso(); },
  fecharFolha,
  escolher3d() { M.escolher(escolhaNaTela()); marcarEscolha(); },
  tecla(t) {
    aviso = ''; alerta = null;
    const a = area(), it = itemSel();
    let antes = null;
    /** a medida e o ajuste do desenho são um passo só (um desfazer) */
    const gravarParede = (mm) => {
      const i = ativa;
      lembrar(); medir(obra, a, i, mm);
      const r = ajustarDesenho();
      antes = r.antes;
      alerta = { id: a.id, i, alinhou: !r.travado };
      salvar();
    };
    if (t === 'x') texto = texto.slice(0, -1);
    else if (t === 'pular') {
      if (it) { if (it.valor != null) medirItem(it, null); pulados.add(it.k); item = proximoItem(a, it.k) || (feita(a) ? it.k : null); }
      else { if (a.paredes[ativa].medida != null) gravarParede(null); else salvar(); ativa = proxima(a, ativa); }
      texto = '';
    } else if (t === 'ok') {
      // campo vazio com sugestão na tela: OK aceita
      const sug = !texto && !it && sugestaoDe(obra, a, ativa);
      if (!texto && !sug) {
        if (it && it.valor == null && !pulados.has(it.k)) aviso = 'Digite a medida em metros';
        else if (!feita(a)) aviso = resolver(a).fechamento.situacao === 'erro' ? 'Não fecha. Toque numa parede e corrija.' : 'Digite a medida em metros';
        else if (aPedir(a).length) item = proximoItem(a, item);
        else { adiante(a); return; }
        mostrar();
        return;
      }
      const mm = sug ? sug.mm : Motor.lerMedida(texto);
      if (mm == null || mm < 50) { aviso = 'Medida inválida'; quadro(); return; }
      texto = '';
      if (it) {
        medirItem(it, mm);
        const da = conta(obra).por.get(a.id), grande = da.moveis.some((x) => x.grande && x.m.id === it.id), larga = da.larga.includes(it.id);
        // sem próximo item, o foco fica neste: o número seguinte não pode cair numa parede já medida
        if (grande) aviso = GRANDE; else if (larga) aviso = 'Mais larga que a parede. Confira.'; else item = proximoItem(a, it.k) || (feita(a) ? it.k : null);
      } else {
        gravarParede(mm); ativa = proxima(a, ativa);
        if (feita(a)) item = proximoItem(a);
      }
    } else if (t === ',') { if (!texto.includes(',')) texto = (texto || '0') + ','; }
    else if (texto.length < 6) texto += t;
    mostrar();
    animar(antes);
  },
  menu() { if (M) { M.sair(); return; } abrirFolha('<h2>Modelo de teste</h2><p>O desenho fica guardado só neste aparelho. Ainda não use em visita de cliente.</p><button class="b sec" data-a="exemplo">Abrir casa de exemplo</button><button class="b sec" data-a="limpar">Folha em branco</button><button class="link" data-a="fecharFolha">Fechar</button>'); },
  limpar() { lembrar(); obra = vazia(); etapa = 'desenho'; ferr = 'parede'; sel = null; porLetra(); pulados.clear(); aviso = ''; fecharFolha(); salvar(); mostrar(true); },
  exemplo() {
    lembrar(); obra = vazia(); etapa = 'desenho'; ferr = 'parede'; sel = null; porLetra(); pulados.clear(); aviso = ''; fecharFolha();
    let p = obra.planta;
    [[[0, 0], [11000, 0], [11000, 12000], [0, 12000], [0, 0]], [[0, 5200], [11000, 5200]], [[6500, 0], [6500, 5200]], [[0, 6700], [11000, 6700]], [[4200, 6700], [4200, 12000]], [[7000, 6700], [7000, 12000]], [[4200, 9500], [7000, 9500]]].forEach((t) => { p = Motor.adicionarTraco(p, t.map(([x, y]) => ({ x, y })), 400); });
    [[0, 4000, 0], [6500, 3800, 0], [3000, 5200, 2], [1000, 6700, 0], [8200, 6700, 0], [5600, 6700, 1], [7000, 10800, 2]].forEach(([x, y, giro]) => { p = Motor.adicionarPorta(p, { x, y }, 300); Object.assign(p.portas[p.portas.length - 1], { giro, corte: giro !== 2, acab: x === 0 ? 'redutor' : x === 7000 ? 'transicao' : 'nenhum' }); });
    p = Motor.adicionarPorta(p, { x: 3000, y: 0 }, 300); Object.assign(p.portas[p.portas.length - 1], { tipo: 'janela', largura: 2000, acab: 'lbaixa' });
    obra.planta = p; acertar(obra, 1e5, 100);
    const so = (x, y, nome, meds) => { const a = obra.areas.find((o) => Motor.dentro({ x, y }, o.v)); a.nome = nome; meds.forEach((m, i) => { if (m) medir(obra, a, i, m); }); };
    so(3000, 2500, 'Sala', [5200, 4100, 5200, 4100]); so(8500, 2500, 'Cozinha', [3300, 4100, 3300, 4100]); so(9000, 5900, 'Corredor', [8650, 1100]); so(1500, 9000, 'Quarto', [3200, 4000]); so(9000, 9000, 'Suíte', []); so(5600, 8000, 'Closet', [2700, 2650]); so(5600, 11000, 'Banheiro', []); obra.areas.find((o) => o.nome === 'Banheiro').fora = true;
    // armário do Quarto, 2,40 x 0,60, encostado na parede de baixo
    const armario = novoMovel(obra, { x: 500, y: 11150 }, { x: 3650, y: 11950 }, 300);
    obra.planta.moveis = [{ ...armario, larg: 2400, prof: 600 }];
    salvar(); mostrar(true);
  }
};
document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) { pararAnimacao(); acoes[b.dataset.a](b.dataset.v); } });
document.addEventListener('submit', (e) => { e.preventDefault(); pararAnimacao(); if (e.target.id === 'medida') { texto = $('campo').value.trim(); acoes.tecla('ok'); return; } const n = $('nome').value.trim(); if (n) acoes.nome(nomeLivre(n)); });
document.addEventListener('input', (e) => { if (e.target.id === 'alt3d') { altP = +e.target.value; if (tres) tres.paredes(altP); return; } if (e.target.id !== 'campo') return; texto = e.target.value = e.target.value.replace('.', ',').replace(/[^\d,]/g, '').slice(0, 6); const v = $('vai'); v.textContent = !texto && v.dataset.seguir || 'OK'; if ($('sug')) $('sug').style.visibility = texto ? 'hidden' : ''; desenhar(); });
mesa.addEventListener('change', () => { texto = ''; mostrar(); });
document.addEventListener('keydown', (e) => {
  if (!$('cliente').hidden) { if (e.key === 'Escape') acoes.sair3d(); return; }
  if (!$('folha').hidden) { if (e.key === 'Escape') fecharFolha(); return; }
  if (etapa !== 'medidas' || mesa.matches || e.target.closest('button, input')) return;
  const t = /^\d$/.test(e.key) ? e.key : { ',': ',', '.': ',', Backspace: 'x', Enter: 'ok' }[e.key];
  if (t) { e.preventDefault(); pararAnimacao(); acoes.tecla(t); }
});
$('ver').onclick = () => { pararAnimacao(); ver = !ver; mostrar(); };
$('enq').onclick = () => { anim = null; enquadrarTudo(); desenhar(); };

/* ---------- dedo */
const dedos = new Map(); let g = null;
const mundo = (x, y) => { const r = svg.getBoundingClientRect(), k = px(); return { x: vista.x + (x - r.left) * k, y: vista.y + (y - r.top) * k }; };
svg.addEventListener('pointerdown', (e) => {
  e.preventDefault(); try { svg.setPointerCapture(e.pointerId); } catch (x) { /* ponteiro já solto */ }
  dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (dedos.size === 2) { const [a, b] = [...dedos.values()]; vivo = null; previa = null; g = { t: 'zoom', d: dist(a, b) || 1, m: mundo((a.x + b.x) / 2, (a.y + b.y) / 2), w: vista.w }; desenhar(); return; }
  if (dedos.size > 2) return;
  const p = mundo(e.clientX, e.clientY), k = px();
  // toque durante a animação: vale o que estava na tela; depois o desenho pula para o fim
  const visto = anim ? { areas: obraNoCaminho().areas, etq: etqItens, k } : null;
  if (visto) { pararAnimacao(); desenhar(); }
  g = { t: 'pan', p, cx: e.clientX, cy: e.clientY, v: { ...vista }, andou: false, pts: [p], visto };
  if (etapa !== 'desenho') return;
  if (ferr === 'parede' || ferr === 'apagar') g.t = 'traco';
  if (ferr === 'movel') {
    const s = movelSel();
    if (s && dentroMovel(p, s, 8 * k)) { g.t = 'mm'; g.m = s; }
    else if (!moveisDe(obra).some((m) => dentroMovel(p, m, 0)) && obra.areas.some((a) => Motor.dentro(p, a.v) || a.v.some((c, i) => naParede(p, c, a.v[(i + 1) % a.v.length]).d < 14 * k))) g.t = 'novo';
  }
  if (ferr === 'mover') { const no = Motor.noPerto(obra.planta, p, 32 * k); if (no) { g.t = 'no'; g.no = no; } }
});
svg.addEventListener('pointermove', (e) => {
  if (!dedos.has(e.pointerId) || !g) return;
  dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (g.t === 'zoom') {
    if (dedos.size < 2) return;
    const [a, b] = [...dedos.values()], w = Math.max(1500, Math.min(90000, g.w * g.d / (dist(a, b) || 1))), r = svg.getBoundingClientRect();
    vista = { w, x: g.m.x - ((a.x + b.x) / 2 - r.left) / r.width * w, y: g.m.y - ((a.y + b.y) / 2 - r.top) / r.width * w }; desenhar(); return;
  }
  if (!g.andou && Math.hypot(e.clientX - g.cx, e.clientY - g.cy) < 8) return;
  g.andou = true;
  const p = mundo(e.clientX, e.clientY), k = px();
  if (g.t === 'pan') { vista = { ...g.v, x: g.v.x - (e.clientX - g.cx) * k, y: g.v.y - (e.clientY - g.cy) * k }; desenhar(); }
  else if (g.t === 'traco') { g.pts.push(p); const t = $('tinta'); t.setAttribute('class', 'traco' + (ferr === 'apagar' ? ' borracha' : '')); t.setAttribute('d', 'M' + g.pts.map((q) => q.x + ' ' + q.y).join('L')); }
  else if (g.t === 'no') { vivo = arrastarNo(obra.planta, g.no, p); desenhar(); }
  else if (g.t === 'novo') { previa = novoMovel(obra, g.p, p, 18 * k); desenhar(); }
  else if (g.t === 'mm') { previa = moverMovel(obra, g.m, { x: g.m.x + p.x - g.p.x, y: g.m.y + p.y - g.p.y }, 18 * k); desenhar(); }
});
function soltou(e) {
  if (!dedos.delete(e.pointerId) || !g) return;
  if (g.t === 'zoom') { if (!dedos.size) g = null; return; }
  const q = g, k = px(), v = vivo, feito = previa; g = null; vivo = null; previa = null;
  if (e.type === 'pointercancel') { desenhar(); return; }
  if (q.t === 'no') { if (v) trocar(v, true); return; }
  if (etapa === 'desenho') {
    if (ferr === 'parede') { if (q.andou) { const n = riscar(obra.planta, q.pts, k); if (n === obra.planta) desenhar(); else trocar(n); } else { aviso = 'Arraste o dedo para fazer a parede.'; quadro(); } return; }
    if (ferr === 'apagar') {
      const x = !q.andou && Motor.portaPerto(obra.planta, q.p, 30 * k);
      if (x) { trocar(Motor.removerPorta(obra.planta, x.id)); return; }
      const lista = moveisDe(obra), passou = q.andou ? q.pts : [q.p];
      // um pouco para dentro da borda: tocar em cima da parede apaga a parede, não o móvel encostado nela
      const fica = lista.filter((m) => !passou.some((p) => dentroMovel(p, m, -Math.min(8 * k, m.w / 4, m.h / 4))));
      let n = !q.andou && fica.length < lista.length ? obra.planta : Motor.apagarPerto(obra.planta, q.pts, (q.andou ? 12 : 22) * k);
      if (fica.length < lista.length) n = { ...n, moveis: fica };
      if (n === obra.planta) desenhar(); else trocar(n);
      return;
    }
    if (ferr === 'movel') {
      if (q.andou && q.t === 'mm') { if (feito) mudarMoveis(moveisDe(obra).map((m) => (m.id === feito.id ? feito : m))); return; }
      if (q.andou && q.t === 'novo') {
        if (feito && Math.min(feito.w, feito.h) >= 12 * k) { mv = feito.id; mudarMoveis([...moveisDe(obra), feito]); } else { aviso = 'Arraste um pouco mais para marcar o móvel.'; mostrar(); }
        return;
      }
      if (q.andou) return;
      const s = movelSel();
      if (s && dentroMovel(q.p, s, 22 * k)) {
        const c = cantosMovel(s), d = c.map((a, i) => ({ i, d: naParede(q.p, a, c[(i + 1) % 4]).d })).sort((a, b) => a.d - b.d)[0];
        if (d.d < 22 * k) alternarLado(d.i);
        return;
      }
      const m = moveisDe(obra).find((o) => dentroMovel(q.p, o, 4 * k));
      mv = m ? m.id : null; aviso = m ? '' : 'Arraste o dedo dentro de uma área para marcar o móvel.'; mostrar();
      return;
    }
    if (ferr === 'porta' && !q.andou) {
      const x = Motor.portaPerto(obra.planta, q.p, 26 * k);
      if (x) { pt = x.id; aviso = ''; mostrar(); return; }
      const n = Motor.adicionarPorta(obra.planta, q.p, 30 * k);
      if (n === obra.planta) { aviso = pt ? '' : 'Toque em cima de uma parede.'; pt = null; mostrar(); } else { pt = n.portas[n.portas.length - 1].id; trocar(n, true); }
    }
    return;
  }
  if (q.andou) return;
  const vistas = q.visto ? q.visto.areas : obra.areas, real = (o) => o && obra.areas.find((x) => x.id === o.id);
  const a = vistas.filter((o) => Motor.dentro(q.p, o.v)).sort((x, y) => chao(x.v) - chao(y.v))[0];
  if (etapa === 'resumo') { if (a) acoes.abrir(a.id); return; }
  const et = (q.visto ? q.visto.etq : etqItens).find((t) => Math.abs(t.x - q.p.x) <= t.w / 2 + 6 * k && Math.abs(t.y - q.p.y) <= 22 * k);
  if (et && area()) { item = et.k; texto = ''; aviso = ''; mostrar(); return; }
  // o lado da parede em que se toca diz de qual área é a medida; tocar no meio de outra área muda para ela
  const m = vistas.find((o) => o.id === sel), t = q.visto ? q.visto.k : k, perto = (o) => { let r = null; o.v.forEach((c, i) => { const d = naParede(q.p, c, o.v[(i + 1) % o.v.length]).d; if (d < 44 * t && (!r || d < r.d)) r = { i, d }; }); return r; };
  const alvo = a || m, w = perto(alvo);
  if (alvo === m) { if (w) focar(real(m), w.i); } else { const n = perto(m); if (n && n.d < 12 * t) focar(real(m), n.i); else focar(real(alvo), w ? w.i : null); }
}
svg.addEventListener('pointerup', soltou); svg.addEventListener('pointercancel', soltou);
['touchstart', 'touchmove', 'gesturestart'].forEach((t) => svg.addEventListener(t, (e) => e.preventDefault(), { passive: false }));
svg.addEventListener('wheel', (e) => { e.preventDefault(); const p = mundo(e.clientX, e.clientY), w = Math.max(1500, Math.min(90000, vista.w * Math.pow(1.0015, e.deltaY))), f = w / vista.w; vista = { w, x: p.x - (p.x - vista.x) * f, y: p.y - (p.y - vista.y) * f }; desenhar(); }, { passive: false });
$('menu').innerHTML = ic(M ? 'voltar' : 'menu'); if (M) $('menu').setAttribute('aria-label', 'Voltar para as visitas'); $('enq').innerHTML = ic('enquadra'); $('volta').innerHTML = ic('desfaz');
let alt = 0;
// muda a altura da folha (troca de etapa, girar o aparelho): só reenquadra fora do desenho, para não pular na mão
const obs = new ResizeObserver(() => { if (alt !== svg.clientHeight && !g && (etapa !== 'desenho' || !alt)) { enquadrarTudo(); if (anim) anim.para = { ...vista }; } alt = svg.clientHeight; desenhar(); }); obs.observe(svg);
mostrar(true);
/* ---------- ligação com o aplicativo */
if (M) M.ligar({
  Motor, resolver, pronto, feita, nomeDe, emAberto, portaSvg, tamanhoPorta, ic, conta, siglaPorta, cantosMovel, ladosBaguete,
  /** troca de obra sem recarregar: nada da anterior (inclusive o desfazer) pode sobrar */
  abrir(desenho, escolha) {
    obra = desenho ? JSON.parse(JSON.stringify(desenho)) : vazia();
    etapa = 'desenho'; ferr = 'parede'; sel = null; ativa = 0; texto = ''; ver = false; aviso = ''; alerta = null; anim = null; passado = []; vivo = null; pt = null; porLetra(); pulados.clear(); etqItens = []; g = null; dedos.clear(); alt = 0;
    const l = escolha ? PISOS.findIndex((x) => x.id === escolha.linhaId) : -1, c = l < 0 ? null : PISOS[l].cores.find((x) => x.nome === escolha.cor);
    linhaP = c ? l : 0; corP = c || PISOS[0].cores[0]; rodaP = escolha ? escolha.rodape : 'branco'; altP = 1.05; tomP = 0; secaoP = 'piso';
    $('folha').hidden = true; if (tres) acoes.sair3d();
    mostrar(true);
  }
});
})();
