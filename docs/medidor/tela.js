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
  borracha: '<path d="M9 20l-6-6L14 3l7 7-10 10zM8 9l7 7M9 20h12"/>', mover: '<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>', lapis: '<path d="M4 20l1-5L16 4l4 4L9 19z"/>'
};
const ic = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
// computador (mouse e teclado): campo de digitar; celular e tablet: teclado de números na tela
const mesa = matchMedia('(hover: hover) and (pointer: fine)');
const vazia = () => ({ planta: Motor.plantaVazia(), areas: [] });
let obra = vazia(), etapa = 'desenho', ferr = 'parede', sel = null, ativa = 0, texto = '', ver = false, aviso = '', passado = [], vivo = null, folha = null, pt = null;
let vista = { x: 0, y: 0, w: 14000 }, prop = 1.2;
if (!M) try { const g = JSON.parse(localStorage.getItem(CHAVE)); if (g && g.planta && Array.isArray(g.areas)) obra = g; } catch (e) { /* começa vazio */ }
const salvar = () => { if (M) { M.salvar(obra); return; } try { localStorage.setItem(CHAVE, JSON.stringify(obra)); } catch (e) { /* sem memória no navegador */ } };
const px = () => vista.w / (svg.clientWidth || 390);
const portas = () => obra.planta.portas || [];
const portaSel = () => (etapa === 'desenho' && ferr === 'porta' && portas().find((x) => x.id === pt)) || null;
/** falta dizer se corta a porta ou qual acabamento ela leva */
const emAberto = (x) => x.corte == null || !x.acab;
const area = () => obra.areas.find((a) => a.id === sel);

function enquadrar(pts, folga) {
  prop = svg.clientHeight / (svg.clientWidth || 1) || 1.2;
  if (!pts.length) { vista = { x: 0, y: 0, w: 14000 }; return; }
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const w = Math.max((x1 - x0) * (1 + folga * 2), (y1 - y0) * (1 + folga * 2) / prop, 1500);
  vista = { w, x: (x0 + x1) / 2 - w / 2, y: (y0 + y1) / 2 - w * prop / 2 };
}
const enquadrarTudo = () => { const a = etapa === 'medidas' && area(); enquadrar(a ? a.v : obra.planta.nos, a ? 0.16 : 0.12); };

/* ---------- desenho */
function portaSvg(planta, x) {
  const w = Motor.paredeDaPorta(planta, x, 1500);
  if (!w) return '';
  const L = dist(w.a, w.b) || 1, l = Math.min(PORTA, L * 0.8), u = { x: (w.b.x - w.a.x) / L, y: (w.b.y - w.a.y) / L }, t = Math.max(l / 2, Math.min(L - l / 2, dist(w.a, w.q)));
  const A = { x: w.a.x + u.x * (t - l / 2), y: w.a.y + u.y * (t - l / 2) }, B = { x: A.x + u.x * l, y: A.y + u.y * l }, g = x.giro || 0;
  const H = g % 2 ? B : A, F = g % 2 ? A : B, s = g > 1 ? -1 : 1, D = { x: H.x - u.y * l * s, y: H.y + u.x * l * s };
  return `<path class="vao" d="M${A.x} ${A.y}L${B.x} ${B.y}"/><path class="porta" d="M${H.x} ${H.y}L${D.x} ${D.y}A${l} ${l} 0 0 ${(g % 2 === 1) === (g > 1) ? 0 : 1} ${F.x} ${F.y}"/>`;
}
const poli = (v) => 'M' + v.map((p) => p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join('L') + 'Z';
function desenhar() {
  prop = svg.clientHeight / (svg.clientWidth || 1) || prop;
  svg.setAttribute('viewBox', `${vista.x} ${vista.y} ${vista.w} ${vista.w * prop}`);
  const k = px(), h = [], planta = vivo || obra.planta, nos = new Map(planta.nos.map((n) => [n.id, n])), medindo = etapa === 'medidas';
  let g = 1000; while (g / k < 22) g *= 2;
  for (let x = Math.ceil(vista.x / g) * g; x < vista.x + vista.w; x += g) h.push(`<path class="grade" d="M${x} ${vista.y}v${vista.w * prop}"/>`);
  for (let y = Math.ceil(vista.y / g) * g; y < vista.y + vista.w * prop; y += g) h.push(`<path class="grade" d="M${vista.x} ${y}h${vista.w}"/>`);
  if (vivo) Motor.areasFechadas(vivo).forEach((f) => h.push(`<path class="piso" d="${poli(f.vertices)}"/>`));
  else obra.areas.forEach((a) => h.push(`<path class="piso${medindo && a.id !== sel ? ' longe' : ''}${a.fora && etapa !== 'desenho' ? ' semp' : etapa === 'resumo' && pronto(resolver(a)) ? ' feita' : ''}" d="${poli(a.v)}"/>`));
  planta.linhas.forEach((l) => { const a = nos.get(l.a), b = nos.get(l.b); h.push(`<path class="muro${medindo ? ' longe' : ''}" d="M${a.x} ${a.y}L${b.x} ${b.y}"/>`); });
  const eu = medindo && area();
  if (eu) h.push(`<path class="muro" d="${poli(eu.v)}"/>`);
  (planta.portas || []).forEach((x) => {
    const marca = etapa === 'desenho' && ferr === 'porta';
    h.push(`<g class="${marca && x.id === pt ? 'psel' : marca && emAberto(x) ? 'paberta' : ''}">${portaSvg(planta, x)}</g>`);
    const sig = [{ redutor: 'RA', transicao: 'TA' }[x.acab], x.corte && 'corte'].filter(Boolean).join(' · ');
    if (!marca || !sig || vivo) return;
    const w = (sig.length * 6.500 + 12) * k;
    h.push(`<g class="sigla"><rect x="${x.x - w / 2}" y="${x.y - 9 * k}" width="${w}" height="${18 * k}" rx="${9 * k}"/><text x="${x.x}" y="${x.y}" font-size="${11.500 * k}">${sig}</text></g>`);
  });
  if (!vivo) obra.areas.forEach((a) => {
    if (a === eu || (etapa === 'desenho' && !a.nome)) return;
    const r = resolver(a), ok = feita(a), m = a.meio, nome = nomeDe(a), so = etapa === 'desenho', cabe = (t) => m.d / k * 3.5 / t.length;
    const sub = so ? '' : a.fora ? 'não medir' : ok ? (ver ? Motor.m2(r.area / 1e6) : 'medida') : 'medir', f = Math.max(10, Math.min(17, m.d / k * 0.8, cabe(nome))) * k, fs = Math.min(14, cabe(sub), f / k * 0.9) * k, tem = sub && fs > 8.5 * k, y = tem ? m.y - f * 0.55 : m.y;
    h.push(`<text class="nome${medindo ? ' longe' : ''}${so || ok ? '' : ' falta'}" x="${m.x}" y="${y}" font-size="${f}">${esc(nome)}</text>`);
    if (tem) h.push(`<text class="sub ${ok ? '' : 'falta'}" x="${m.x}" y="${y + f * 1.1}" font-size="${fs}">${sub}</text>`);
  });
  if (eu) {
    const v = eu.v, n = v.length, r = resolver(eu), feitas = [], ordem = v.map((_, i) => i).sort((x, y) => (y === ativa) - (x === ativa));
    const A = v[ativa], B = v[(ativa + 1) % n];
    h.push(`<path class="ativa" d="M${A.x} ${A.y}L${B.x} ${B.y}"/>`);
    ordem.forEach((i) => {
      const a = v[i], b = v[(i + 1) % n], L = dist(a, b) || 1, d = { x: -(b.y - a.y) / L, y: (b.x - a.x) / L }, on = i === ativa, med = eu.paredes[i].medida, calc = r.origem[i] === 'calculada';
      const t = on && texto ? texto + ' m' : med != null ? (ver || on ? Motor.metros(med) : '✓') : calc ? (ver || on ? Motor.metros(r.comprimentos[i]) : '=') : '?', w = Math.max(30, t.length * 8.500 + 14) * k;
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
      h.push(`<g class="cota ${on ? 'on' : ruim ? 'ruim' : med != null ? 'ok' : calc ? 'calc' : ''}"><rect x="${x - w / 2}" y="${y - 14 * k}" width="${w}" height="${28 * k}" rx="${14 * k}"/><text x="${x}" y="${y}" font-size="${15 * k}">${t}</text></g>`);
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
      for (const o of antigas) {
        const j = o.v.findIndex((q, x) => dist(q, a) < folga && dist(o.v[(x + 1) % o.v.length], b) < folga);
        if (j >= 0) { p.medida = o.paredes[j].medida; p.eco = o.paredes[j].eco; break; }
      }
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
    for (let q = 0; q < N; q++) {
      let m = q; for (let i = q + 1; i < N; i++) if (Math.abs(M[i][q]) > Math.abs(M[m][q])) m = i;
      [M[q], M[m]] = [M[m], M[q]];
      for (let i = 0; i < N; i++) if (i !== q && M[i][q]) { const f = M[i][q] / M[q][q]; for (let j = q; j <= N; j++) M[i][j] -= f * M[q][j]; }
    }
    return M.map((f, i) => f[N] / f[i]);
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
  (obra.planta.portas || []).forEach((x) => { const w = Motor.paredeDaPorta(obra.planta, x, 1500); if (w) paredes.find((p) => p.id === w.linha.id).portas.push({ t: dist(w.a, w.q) / (dist(w.a, w.b) || 1), largura: 0.8, giro: x.giro || 0, acab: x.acab }); });
  return { paredes, areas };
}
/* fim do núcleo */

/* ---------- painel de baixo */
const FERR = [['parede', 'Parede', 'lapis'], ['porta', 'Porta', 'porta'], ['apagar', 'Apagar', 'borracha'], ['mover', 'Mover', 'mover']];
function contaPortas() {
  const p = portas(), n = (f) => p.filter(f).length, uni = (q, um, mais) => `${q} ${q === 1 ? um : mais}`, r = [uni(p.length, 'porta', 'portas'), uni(n((x) => x.corte), 'para cortar', 'para cortar'), uni(n((x) => x.acab === 'redutor'), 'redutor', 'redutores'), uni(n((x) => x.acab === 'transicao'), 'transição', 'transições')].join(' · '), a = n(emAberto);
  return r + (a ? `. ${uni(a, 'porta sem definir', 'portas sem definir')}` : '');
}
function quadro() {
  $('titulo').textContent = M ? M.titulo() : 'Medidor';
  $('ver').innerHTML = ic(ver ? 'olho' : 'fechado');
  $('ver').setAttribute('aria-label', ver ? 'Esconder medidas' : 'Mostrar medidas');
  $('ver').classList.toggle('on', ver);
  $('volta').disabled = !passado.length;
  const nada = !obra.areas.length;
  $('passos').innerHTML = [['desenho', 'Desenho'], ['medidas', 'Medidas'], ['resumo', 'Resumo']].map(([id, t]) => `<button data-a="passo" data-v="${id}" ${id !== 'desenho' && nada ? 'disabled' : ''} aria-pressed="${etapa === id}">${t}</button>`).join('');
  let h = '';
  const ps = portaSel();
  if (ps) {
    const op = (campo, itens) => `<div class="seg">${itens.map(([v, r]) => `<button data-a="porta" data-v="${campo}:${v}" aria-pressed="${String(ps[campo]) === v}">${r}</button>`).join('')}</div>`;
    h = `<div class="op" role="group" aria-label="Cortar a porta?"><span>Cortar a porta?</span>${op('corte', [['true', 'Sim'], ['false', 'Não']])}</div><div class="op" role="group" aria-label="Acabamento"><span>Acabamento</span>${op('acab', [['nenhum', 'Nenhum'], ['redutor', 'Redutor'], ['transicao', 'Transição']])}</div><div class="linha"><button class="b sec" data-a="porta" data-v="virar">Virar</button><button class="b sec" data-a="porta" data-v="tirar">Tirar</button><button class="b" data-a="porta" data-v="pronto">Pronto</button></div>`;
  } else if (etapa === 'desenho') {
    const soltas = Motor.pontasSoltas(obra.planta).length, n = obra.areas.length;
    const dica = aviso || (ferr === 'parede' ? (!obra.planta.linhas.length ? 'Desenhe a planta inteira com o dedo, em quantos traços quiser. Não precisa ser em escala.' : soltas ? 'As pontas vermelhas ainda não encostam em outra parede.' : `${n} ${n === 1 ? 'área fechada' : 'áreas fechadas'}. Dois dedos aproximam.`)
      : ferr === 'porta' ? portas().some(emAberto) ? 'As portas em vermelho ainda não têm corte ou acabamento definido. Toque nelas.' : 'Toque na parede para pôr a porta. Toque numa porta para mudar.' : ferr === 'apagar' ? 'Toque ou passe o dedo no que quer apagar.' : 'Arraste um canto. As paredes ligadas vão junto.');
    h = `<p class="dica">${dica}</p><div class="ferr" role="toolbar" aria-label="Ferramentas">${FERR.map(([id, t, i]) => `<button data-a="ferr" data-v="${id}" aria-pressed="${ferr === id}">${ic(i)}${t}</button>`).join('')}</div>${n ? '<button class="b" data-a="passo" data-v="medidas">Medir</button>' : obra.planta.linhas.length || (M && !M.demo()) ? '' : '<button class="link" data-a="exemplo">Ver uma casa de exemplo</button>'}`;
  } else if (etapa === 'medidas') {
    const a = area(), r = resolver(a), f = r.fechamento, n = a.paredes.length, ok = feita(a), fez = a.paredes.filter((p) => p.medida != null).length;
    const msg = aviso || (a.fora ? 'Fora do total' : f.situacao === 'erro' ? 'Não fecha. Confira as medidas.' : ok ? (ver ? Motor.m2(r.area / 1e6) : 'Área fechada') : `${fez} de ${n} paredes`);
    const ultima = !obra.areas.some((o) => o !== a && !feita(o));
    const seguir = ultima ? 'Resumo' : 'Próxima área', rot = (!texto && ok ? seguir : 'OK');
    h = `<div class="estado ${ok ? 'bom' : f.situacao === 'erro' ? 'ruim' : ''}"><button class="etq" data-a="nomear">${esc(nomeDe(a))}${ic('lapis')}</button><span>${msg}</span><button class="etq" data-a="fora">${a.fora ? 'Medir' : 'Não medir'}</button></div>`;
    if (mesa.matches) h += `<form id="medida"><label for="campo">Medida da parede em vermelho, em metros</label><div class="linha"><input id="campo" inputmode="decimal" autocomplete="off" placeholder="2,75" value="${esc(texto)}"><button class="b" id="vai" data-seguir="${ok ? seguir : ''}">${rot}</button></div></form><button class="link" data-a="tecla" data-v="pular">Pular esta parede</button>`;
    else h += `<div class="teclas">${['1', '2', '3', 'x', '4', '5', '6', 'pular', '7', '8', '9', 'ok', ',', '0'].map((t) => `<button data-a="tecla" data-v="${t}" class="${t.length > 1 || t === 'x' ? 'f ' + t : ''}" ${t === 'x' ? 'aria-label="Apagar"' : ''}>${t === 'x' ? ic('apaga') : t === 'ok' ? rot : t === 'pular' ? 'Pular' : t}</button>`).join('')}</div>`;
  } else {
    const l = obra.areas.slice().sort((a, b) => a.n - b.n).map((a) => ({ a, r: resolver(a) })), com = l.filter((x) => !x.a.fora), ok = com.filter((x) => pronto(x.r)), m2 = ok.reduce((t, x) => t + x.r.area / 1e6, 0), rod = ok.reduce((t, x) => t + x.r.rodape, 0), oc = '•••';
    h = `<div class="contas"><div><small>Piso${ok.length < com.length ? ' até agora' : ''}</small><b>${ver ? Motor.m2(m2) : oc}</b></div><div><small>Com 10%</small><b>${ver ? Motor.m2(m2 * 1.1) : oc}</b></div><div><small>Rodapé</small><b>${ver ? Motor.metros(rod) : oc}</b></div></div><ul class="lista">${l.map(({ a, r }) => `<li><button data-a="abrir" data-v="${a.id}"><b>${esc(nomeDe(a))}</b><span class="${feita(a) ? '' : 'falta'}">${a.fora ? 'fora do total' : pronto(r) ? (ver ? Motor.m2(r.area / 1e6) + ' · ' + Motor.metros(r.rodape) : 'medida') : 'falta medir'}</span></button></li>`).join('')}</ul>${portas().length ? `<p class="dica">${contaPortas()}</p>` : ''}<div class="linha"><button class="b sec" data-a="copiar" ${ok.length ? '' : 'disabled'}>Copiar resumo</button><button class="b" data-a="apresentar">${ic('cubo')}Ver em 3D</button></div>${aviso ? `<p class="dica" role="status">${aviso}</p>` : ''}`;
  }
  painel.innerHTML = h;
  if (M) M.quadro(etapa, painel);
  if ($('campo') && $('folha').hidden) $('campo').focus({ preventScroll: true });
}
function mostrar(enq) { quadro(); if (enq) enquadrarTudo(); desenhar(); }
function abrirFolha(html) { folha = document.activeElement; $('folha').innerHTML = `<div class="caixa" role="dialog" aria-modal="true">${html}</div>`; $('folha').hidden = false; }
function fecharFolha() { $('folha').hidden = true; if (folha && folha.focus) folha.focus(); }
const nomeLivre = (b) => { let n = b, k = 2; while (obra.areas.some((a) => a.id !== sel && a.nome === n)) n = b + ' ' + k++; return n; };

/* ---------- ações */
const lembrar = () => { passado.push(JSON.stringify(obra)); if (passado.length > 60) passado.shift(); };
function trocar(planta, moveu) {
  if (planta === obra.planta) return;
  lembrar();
  // o motor devolve só nós, linhas e portas: o que mais houver na planta (móveis, por exemplo) continua
  const k = px(); obra.planta = { ...obra.planta, ...planta };
  const perdeu = acertar(obra, (16 * k) ** 2, 26 * k, moveu);
  aviso = perdeu.length ? `${esc(perdeu.join(', '))}: o formato mudou, meça de novo o que falta.` : '';
  salvar(); mostrar();
}
function proxima(a, de) { const n = a.paredes.length; for (let k = 1; k <= n; k++) { const i = (de + k) % n; if (a.paredes[i].medida == null) return i; } return de; }
function focar(a, i) { const mudou = sel !== a.id; sel = a.id; ativa = i == null ? proxima(a, a.paredes.length - 1) : i; if (i == null && a.paredes.every((p) => p.medida != null)) ativa = 0; texto = ''; aviso = ''; mostrar(mudou); }
/** próxima área sem medir, começando pela mais perto; se não houver, resumo */
function adiante(a) { const l = obra.areas.filter((o) => o !== a && !feita(o)).sort((x, y) => dist(x.meio, a.meio) - dist(y.meio, a.meio)); if (l[0]) focar(l[0]); else acoes.passo('resumo'); }
let tres = null, linhaP = 0, corP = PISOS[0].cores[0], altP = 1.05, rodaP = 'branco', tomP = 0;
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
  ferr(v) { ferr = v; pt = null; aviso = ''; mostrar(); },
  porta(v) {
    const x = portaSel(); if (!x) return;
    if (v === 'pronto') { pt = null; mostrar(); return; }
    if (v === 'tirar') { pt = null; trocar(Motor.removerPorta(obra.planta, x.id), true); return; }
    const [campo, valor] = v.split(':');
    trocar(Motor.alterarPorta(obra.planta, x.id, v === 'virar' ? { giro: ((x.giro || 0) + 1) % 4 } : { [campo]: campo === 'corte' ? valor === 'true' : valor }), true);
  },
  passo(v) {
    if (v !== 'desenho' && !obra.areas.length) return;
    etapa = v; pt = null; aviso = ''; texto = '';
    if (v === 'medidas') { const l = obra.areas.slice().sort((a, b) => a.n - b.n), a = l.find((o) => !feita(o)) || l[0]; sel = null; focar(a); return; }
    sel = null; mostrar(true);
  },
  abrir(id) { etapa = 'medidas'; sel = null; focar(obra.areas.find((a) => a.id === id)); },
  volta() { const x = passado.pop(); if (!x) return; obra = JSON.parse(x); aviso = ''; texto = ''; if (etapa !== 'desenho' && !obra.areas.length) etapa = 'desenho'; if (etapa === 'medidas' && !area()) { acoes.passo('medidas'); return; } salvar(); mostrar(); },
  nomear() { abrirFolha(`<h2>Que área é esta?</h2><div class="nomes">${NOMES.map(nomeLivre).map((x) => `<button data-a="nome" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div><form id="outro"><label for="nome">Outro nome</label><div class="linha"><input id="nome" autocomplete="off" maxlength="30"><button class="b">Usar</button></div></form><button class="b sec" data-a="fora">${area().fora ? 'Medir esta área' : 'Não medir esta área'}</button><button class="link" data-a="fecharFolha">Cancelar</button>`); },
  nome(n) { lembrar(); const a = area(); a.nome = n; if (/^(banheiro|lavabo|wc)/i.test(n)) a.fora = true; fecharFolha(); salvar(); mostrar(); },
  fora() {
    lembrar(); const a = area(); a.fora = !a.fora; texto = ''; aviso = '';
    if (!$('folha').hidden) fecharFolha();
    salvar();
    if (a.fora) adiante(a); else mostrar();
  },
  copiar() {
    const l = obra.areas.slice().sort((a, b) => a.n - b.n), ok = l.filter((a) => !a.fora && pronto(resolver(a))), falta = l.filter((a) => !feita(a)), rs = ok.map(resolver);
    const m2 = rs.reduce((t, r) => t + r.area / 1e6, 0), rod = rs.reduce((t, r) => t + r.rodape, 0);
    const txt = ['Medição', ...ok.map((a, i) => `${nomeDe(a)}: ${Motor.m2(rs[i].area / 1e6)} · rodapé ${Motor.metros(rs[i].rodape)}`), '', `Piso: ${Motor.m2(m2)}`, `Piso com 10%: ${Motor.m2(m2 * 1.1)}`, `Rodapé: ${Motor.metros(rod)}`, ...(portas().length ? [contaPortas()] : []), ...(falta.length ? [`Falta medir: ${falta.map(nomeDe).join(', ')}`] : [])].join('\n');
    const manual = () => { abrirFolha(`<h2>Resumo</h2><p>Selecione o texto e copie.</p><textarea id="txt" readonly rows="9">${esc(txt)}</textarea><button class="link" data-a="fecharFolha">Fechar</button>`); $('txt').select(); };
    if (!navigator.clipboard) { manual(); return; }
    navigator.clipboard.writeText(txt).then(() => { aviso = 'Copiado. Agora é só colar no orçamento.'; quadro(); }, manual);
  },
  /** tela do cliente: a casa em 3D, sem nenhuma medida */
  apresentar() {
    const c = $('cliente'); if (tres) return;
    c.innerHTML = `<div class="topo"><b>Charme &amp; Pisos</b><span id="qual" role="status"></span><button class="q" data-a="sair3d" aria-label="Fechar a apresentação">${ic('x')}</button></div><div id="palco"></div>
<div class="barra"><div class="ajustes"><div class="modos" role="group" aria-label="Vista"><button data-a="vista3d" data-v="planta" aria-pressed="false">Planta</button><button data-a="vista3d" data-v="tres" aria-pressed="true">3D</button><button data-a="vista3d" data-v="perto" aria-pressed="false">Perto</button></div><label class="altura"><span>Altura</span><input type="range" id="alt3d" min="0" max="2.4" step="0.05" value="${altP}" aria-label="Altura das paredes"></label></div><div class="ajustes roda"><span>Rodapé</span><div class="modos" role="group" aria-label="Rodapé"><button data-a="rodape3d" data-v="branco" aria-pressed="${rodaP === 'branco'}">Branco</button><button data-a="rodape3d" data-v="piso" aria-pressed="${rodaP === 'piso'}">Cor do piso</button></div></div><div class="linhas" role="group" aria-label="Linha do piso">${PISOS.map((l, i) => `<button data-a="linha3d" data-v="${i}" aria-pressed="${i === linhaP}">${l.linha}</button>`).join('')}</div><div class="tons" id="tons" role="group" aria-label="Cor do piso"></div></div>`;
    c.querySelector('.barra').prepend(c.querySelector('.linhas'), c.querySelector('.tons')); coresNaTela(); c.querySelector('.barra').insertAdjacentHTML('beforebegin', `<div class="escolher"><div class="tintas" role="group" aria-label="Cor das paredes"><span>Parede</span>${TONS_PAREDE.map(([n, h], i) => `<button data-a="parede3d" data-v="${i}" aria-label="${n}" title="${n}" aria-pressed="${i === tomP}"><i style="background:${h}"></i></button>`).join('')}</div>${M ? '<button data-a="escolher3d"></button>' : ''}</div>`); qualPiso(); c.hidden = false; document.querySelector('main').inert = true;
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
  parede3d(v) { tomP = +v; marcar('parede3d', v); if (tres) tres.corParede(TONS_PAREDE[tomP][1]); },
  linha3d(v) { linhaP = +v; marcar('linha3d', v); coresNaTela(); },
  cor3d(v) { corP = PISOS[linhaP].cores[+v]; if (tres) tres.trocarPiso(corP); marcar('cor3d', v); qualPiso(); },
  fecharFolha,
  escolher3d() { M.escolher(escolhaNaTela()); marcarEscolha(); },
  tecla(t) {
    aviso = '';
    const a = area();
    if (t === 'x') texto = texto.slice(0, -1);
    else if (t === 'pular') { if (a.paredes[ativa].medida != null) { lembrar(); medir(obra, a, ativa, null); } texto = ''; ativa = proxima(a, ativa); salvar(); }
    else if (t === 'ok') {
      if (!texto) {
        if (!feita(a)) { aviso = resolver(a).fechamento.situacao === 'erro' ? 'Não fecha. Toque numa parede e corrija.' : 'Digite a medida em metros'; quadro(); return; }
        adiante(a);
        return;
      }
      const mm = Motor.lerMedida(texto);
      if (mm == null || mm < 50) { aviso = 'Medida inválida'; quadro(); return; }
      lembrar(); medir(obra, a, ativa, mm); texto = ''; ativa = proxima(a, ativa); salvar();
    } else if (t === ',') { if (!texto.includes(',')) texto = (texto || '0') + ','; }
    else if (texto.length < 6) texto += t;
    mostrar();
  },
  menu() { if (M) { M.sair(); return; } abrirFolha('<h2>Modelo de teste</h2><p>O desenho fica guardado só neste aparelho. Ainda não use em visita de cliente.</p><button class="b sec" data-a="exemplo">Abrir casa de exemplo</button><button class="b sec" data-a="limpar">Folha em branco</button><button class="link" data-a="fecharFolha">Fechar</button>'); },
  limpar() { lembrar(); obra = vazia(); etapa = 'desenho'; ferr = 'parede'; sel = null; aviso = ''; fecharFolha(); salvar(); mostrar(true); },
  exemplo() {
    lembrar(); obra = vazia(); etapa = 'desenho'; ferr = 'parede'; sel = null; aviso = ''; fecharFolha();
    let p = obra.planta;
    [[[0, 0], [11000, 0], [11000, 12000], [0, 12000], [0, 0]], [[0, 5200], [11000, 5200]], [[6500, 0], [6500, 5200]], [[0, 6700], [11000, 6700]], [[4200, 6700], [4200, 12000]], [[7000, 6700], [7000, 12000]], [[4200, 9500], [7000, 9500]]].forEach((t) => { p = Motor.adicionarTraco(p, t.map(([x, y]) => ({ x, y })), 400); });
    [[0, 4000, 0], [6500, 3800, 0], [3000, 5200, 2], [1000, 6700, 0], [8200, 6700, 0], [5600, 6700, 1], [7000, 10800, 2]].forEach(([x, y, giro]) => { p = Motor.adicionarPorta(p, { x, y }, 300); Object.assign(p.portas[p.portas.length - 1], { giro, corte: giro !== 2, acab: x === 0 ? 'redutor' : x === 7000 ? 'transicao' : 'nenhum' }); });
    obra.planta = p; acertar(obra, 1e5, 100);
    const so = (x, y, nome, meds) => { const a = obra.areas.find((o) => Motor.dentro({ x, y }, o.v)); a.nome = nome; meds.forEach((m, i) => { if (m) medir(obra, a, i, m); }); };
    so(3000, 2500, 'Sala', [5200, 4100, 5200, 4100]); so(8500, 2500, 'Cozinha', [3300, 4100, 3300, 4100]); so(9000, 5900, 'Corredor', [8650, 1100]); so(1500, 9000, 'Quarto', [3200, 4000]); so(9000, 9000, 'Suíte', []); so(5600, 8000, 'Closet', [2700, 2650]); so(5600, 11000, 'Banheiro', []); obra.areas.find((o) => o.nome === 'Banheiro').fora = true;
    salvar(); mostrar(true);
  }
};
document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) acoes[b.dataset.a](b.dataset.v); });
document.addEventListener('submit', (e) => { e.preventDefault(); if (e.target.id === 'medida') { texto = $('campo').value.trim(); acoes.tecla('ok'); return; } const n = $('nome').value.trim(); if (n) acoes.nome(nomeLivre(n)); });
document.addEventListener('input', (e) => { if (e.target.id === 'alt3d') { altP = +e.target.value; if (tres) tres.paredes(altP); return; } if (e.target.id !== 'campo') return; texto = e.target.value = e.target.value.replace('.', ',').replace(/[^\d,]/g, '').slice(0, 6); const v = $('vai'); v.textContent = !texto && v.dataset.seguir || 'OK'; desenhar(); });
mesa.addEventListener('change', () => { texto = ''; mostrar(); });
document.addEventListener('keydown', (e) => {
  if (!$('cliente').hidden) { if (e.key === 'Escape') acoes.sair3d(); return; }
  if (!$('folha').hidden) { if (e.key === 'Escape') fecharFolha(); return; }
  if (etapa !== 'medidas' || mesa.matches || e.target.closest('button, input')) return;
  const t = /^\d$/.test(e.key) ? e.key : { ',': ',', '.': ',', Backspace: 'x', Enter: 'ok' }[e.key];
  if (t) { e.preventDefault(); acoes.tecla(t); }
});
$('ver').onclick = () => { ver = !ver; mostrar(); };
$('enq').onclick = () => { enquadrarTudo(); desenhar(); };

/* ---------- dedo */
const dedos = new Map(); let g = null;
const mundo = (x, y) => { const r = svg.getBoundingClientRect(), k = px(); return { x: vista.x + (x - r.left) * k, y: vista.y + (y - r.top) * k }; };
svg.addEventListener('pointerdown', (e) => {
  e.preventDefault(); try { svg.setPointerCapture(e.pointerId); } catch (x) { /* ponteiro já solto */ }
  dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (dedos.size === 2) { const [a, b] = [...dedos.values()]; vivo = null; g = { t: 'zoom', d: dist(a, b) || 1, m: mundo((a.x + b.x) / 2, (a.y + b.y) / 2), w: vista.w }; desenhar(); return; }
  if (dedos.size > 2) return;
  const p = mundo(e.clientX, e.clientY), k = px();
  g = { t: 'pan', p, cx: e.clientX, cy: e.clientY, v: { ...vista }, andou: false, pts: [p] };
  if (etapa !== 'desenho') return;
  if (ferr === 'parede' || ferr === 'apagar') g.t = 'traco';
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
});
function soltou(e) {
  if (!dedos.delete(e.pointerId) || !g) return;
  if (g.t === 'zoom') { if (!dedos.size) g = null; return; }
  const q = g, k = px(), v = vivo; g = null; vivo = null;
  if (e.type === 'pointercancel') { desenhar(); return; }
  if (q.t === 'no') { if (v) trocar(v, true); return; }
  if (etapa === 'desenho') {
    if (ferr === 'parede') { if (q.andou) { const n = riscar(obra.planta, q.pts, k); if (n === obra.planta) desenhar(); else trocar(n); } else { aviso = 'Arraste o dedo para fazer a parede.'; quadro(); } return; }
    if (ferr === 'apagar') { const x = !q.andou && Motor.portaPerto(obra.planta, q.p, 30 * k); const n = x ? Motor.removerPorta(obra.planta, x.id) : Motor.apagarPerto(obra.planta, q.pts, (q.andou ? 12 : 22) * k); if (n === obra.planta) desenhar(); else trocar(n); return; }
    if (ferr === 'porta' && !q.andou) {
      const x = Motor.portaPerto(obra.planta, q.p, 26 * k);
      if (x) { pt = x.id; aviso = ''; mostrar(); return; }
      const n = Motor.adicionarPorta(obra.planta, q.p, 30 * k);
      if (n === obra.planta) { aviso = pt ? '' : 'Toque em cima de uma parede.'; pt = null; mostrar(); } else { pt = n.portas[n.portas.length - 1].id; trocar(n, true); }
    }
    return;
  }
  if (q.andou) return;
  const a = obra.areas.filter((o) => Motor.dentro(q.p, o.v)).sort((x, y) => chao(x.v) - chao(y.v))[0];
  if (etapa === 'resumo') { if (a) acoes.abrir(a.id); return; }
  // o lado da parede em que se toca diz de qual área é a medida; tocar no meio de outra área muda para ela
  const m = area(), perto = (o) => { let r = null; o.v.forEach((c, i) => { const d = naParede(q.p, c, o.v[(i + 1) % o.v.length]).d; if (d < 44 * k && (!r || d < r.d)) r = { i, d }; }); return r; };
  const alvo = a || m, w = perto(alvo);
  if (alvo === m) { if (w) focar(m, w.i); } else { const n = perto(m); if (n && n.d < 12 * k) focar(m, n.i); else focar(alvo, w ? w.i : null); }
}
svg.addEventListener('pointerup', soltou); svg.addEventListener('pointercancel', soltou);
['touchstart', 'touchmove', 'gesturestart'].forEach((t) => svg.addEventListener(t, (e) => e.preventDefault(), { passive: false }));
svg.addEventListener('wheel', (e) => { e.preventDefault(); const p = mundo(e.clientX, e.clientY), w = Math.max(1500, Math.min(90000, vista.w * Math.pow(1.0015, e.deltaY))), f = w / vista.w; vista = { w, x: p.x - (p.x - vista.x) * f, y: p.y - (p.y - vista.y) * f }; desenhar(); }, { passive: false });
$('menu').innerHTML = ic(M ? 'voltar' : 'menu'); if (M) $('menu').setAttribute('aria-label', 'Voltar para as visitas'); $('enq').innerHTML = ic('enquadra'); $('volta').innerHTML = ic('desfaz');
let alt = 0;
// muda a altura da folha (troca de etapa, girar o aparelho): só reenquadra fora do desenho, para não pular na mão
const obs = new ResizeObserver(() => { if (alt !== svg.clientHeight && !g && (etapa !== 'desenho' || !alt)) enquadrarTudo(); alt = svg.clientHeight; desenhar(); }); obs.observe(svg);
mostrar(true);
/* ---------- ligação com o aplicativo */
if (M) M.ligar({
  Motor, resolver, pronto, feita, nomeDe, emAberto, portaSvg, ic,
  /** troca de obra sem recarregar: nada da anterior (inclusive o desfazer) pode sobrar */
  abrir(desenho, escolha) {
    obra = desenho ? JSON.parse(JSON.stringify(desenho)) : vazia();
    etapa = 'desenho'; ferr = 'parede'; sel = null; ativa = 0; texto = ''; ver = false; aviso = ''; passado = []; vivo = null; pt = null; g = null; dedos.clear(); alt = 0;
    const l = escolha ? PISOS.findIndex((x) => x.id === escolha.linhaId) : -1, c = l < 0 ? null : PISOS[l].cores.find((x) => x.nome === escolha.cor);
    linhaP = c ? l : 0; corP = c || PISOS[0].cores[0]; rodaP = escolha ? escolha.rodape : 'branco'; altP = 1.05; tomP = 0;
    $('folha').hidden = true; if (tres) acoes.sair3d();
    mostrar(true);
  }
});
})();
