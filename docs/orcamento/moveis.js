// Lógica pura (sem tela): monta a casa do 3D a partir de `dados.forma` e põe poucos móveis nela.
// Pontos em metros, y para baixo na folha (vira z no 3D). Nada aqui é sorteado: a mesma planta dá a mesma casa.

/* ------------------------------------------------------------------ geometria */
const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
const soma = (a, b, k = 1) => ({ x: a.x + b.x * k, y: a.y + b.y * k });
const comp = (v) => Math.hypot(v.x, v.y);

export function areaDe(v) {
  let s = 0;
  for (let i = 0, j = v.length - 1; i < v.length; j = i++) s += v[j].x * v[i].y - v[i].x * v[j].y;
  return Math.abs(s) / 2;
}
export function dentro(p, v) {
  let d = false;
  for (let i = 0, j = v.length - 1; i < v.length; j = i++)
    if ((v[i].y > p.y) !== (v[j].y > p.y) && p.x < (v[j].x - v[i].x) * (p.y - v[i].y) / (v[j].y - v[i].y) + v[i].x) d = !d;
  return d;
}
function distSeg(p, a, b) {
  const d = sub(b, a), l = d.x * d.x + d.y * d.y;
  const t = l ? Math.max(0, Math.min(1, ((p.x - a.x) * d.x + (p.y - a.y) * d.y) / l)) : 0;
  return comp(sub(p, soma(a, d, t)));
}
const distBorda = (p, v) => Math.min(...v.map((a, i) => distSeg(p, a, v[(i + 1) % v.length])));

/** o ponto de dentro mais longe das bordas (serve para o nome da área, mesmo em L) */
export function miolo(v) {
  const xs = v.map((p) => p.x), ys = v.map((p) => p.y);
  let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  let melhor = null;
  for (let volta = 0; volta < 3; volta++) {
    const px = (x1 - x0) / 30, py = (y1 - y0) / 30;
    for (let i = 0; i <= 30; i++) for (let j = 0; j <= 30; j++) {
      const p = { x: x0 + px * i, y: y0 + py * j };
      if (!dentro(p, v)) continue;
      const d = distBorda(p, v);
      if (!melhor || d > melhor.d + 1e-9) melhor = { x: p.x, y: p.y, d };
    }
    if (!melhor) break;
    x0 = melhor.x - px; x1 = melhor.x + px; y0 = melhor.y - py; y1 = melhor.y + py;
  }
  return melhor || { x: v[0].x, y: v[0].y, d: 0 };
}

/* ------------------------------------------------------------------ forma → casa */
/** o servidor manda inteiros: acima de 1, a fração veio em milésimos */
const fracao = (n) => { const v = Number(n) || 0; return Math.max(0, Math.min(1, v > 1 ? v / 1000 : v)); };

/**
 * forma = { p: [[ax,ay,bx,by,[[t,giro,fraçãoDaJanela|0]]]], a: [[nome, fora, [x,y,...]]] }
 * A escala é inventada: 12 m² por área em média, total entre 25 e 160 m². Portas de 0,90 m.
 */
export function formaParaCasa(forma) {
  const brutas = forma.a.map(([nome, fora, xy]) => {
    const v = [];
    for (let i = 0; i + 1 < xy.length; i += 2) v.push({ x: Number(xy[i]), y: Number(xy[i + 1]) });
    return { nome: String(nome || ''), fora: !!Number(fora), v };
  }).filter((a) => a.v.length > 2);
  const total = Math.max(25, Math.min(160, 12 * brutas.length));
  const desenho = brutas.reduce((s, a) => s + areaDe(a.v), 0);
  if (!(desenho > 0) || !forma.p.length) throw new Error('forma vazia');
  const k = Math.sqrt(total / desenho), mt = (p) => ({ x: p.x * k, y: p.y * k });
  const areas = brutas.map((a) => { const v = a.v.map(mt), m = miolo(v); return { v, nome: a.nome, fora: a.fora, meio: { x: m.x, y: m.y } }; });
  const paredes = forma.p.map(([ax, ay, bx, by, portas]) => {
    const a = mt({ x: Number(ax), y: Number(ay) }), b = mt({ x: Number(bx), y: Number(by) });
    const L = comp(sub(b, a)) || 1, n = { x: -(b.y - a.y) / L * 0.15, y: (b.x - a.x) / L * 0.15 }, m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    return {
      a, b,
      portas: (portas || []).map(([t, giro, j]) => {
        const jan = fracao(j);
        return jan ? { t: fracao(t), largura: jan * L, janela: true } : { t: fracao(t), largura: 0.9, giro: (Number(giro) || 0) & 3 };
      }),
      lados: [1, -1].map((s) => areas.some((o) => !o.fora && dentro(soma(m, n, s), o.v)))
    };
  });
  return { paredes, areas };
}

/* ------------------------------------------------------------------ móveis */
/** pegada de cada peça no chão, em metros: [x0, x1, z0, z1] no próprio eixo (z0 = costas). Medidas de montar-casa3d.mjs. */
export const PEGADA = {
  poltrona: [-0.45, 0.45, -0.42, 0.37],
  mesinha: [-0.24, 0.24, -0.24, 0.24],
  luminaria: [-0.21, 0.21, -0.21, 0.21],
  planta: [-0.3, 0.3, -0.3, 0.3],
  escrivaninha: [-0.48, 0.48, -0.25, 0.64], // com a cadeira na frente
  chaise: [-0.87, 0.74, -0.31, 0.31]        // o encosto inclinado passa da base
};
const COSTAS = 0.11;      // do eixo da parede até as costas da peça (meia parede + rodapé + folga)
const MAX_AREA = 4, MAX_CASA = 10, MAX_CHAO = 0.25, AREA_MIN = 5, LARGURA_MIN = 1.6;

/** a porta como o 3D a desenha: mesmo corte de largura e mesmo centro preso na parede */
export function vao(p, d) {
  const r = sub(p.b, p.a), L = comp(r), u = { x: r.x / L, y: r.y / L };
  const l = Math.min(d.largura, L * (d.janela ? 0.96 : 0.8)), c = Math.max(l / 2, Math.min(L - l / 2, d.t * L));
  return { u, n: { x: -u.y, y: u.x }, l, de: c - l / 2, ate: c + l / 2, a: p.a, janela: !!d.janela, giro: d.giro || 0 };
}

/** polígonos convexos que ficam livres: a passagem dos dois lados e o arco de abertura */
function zonasLivres(paredes) {
  const zonas = [];
  paredes.forEach((p) => {
    if (comp(sub(p.b, p.a)) < 0.02) return;
    p.portas.forEach((d) => {
      const v = vao(p, d), fundo = v.janela ? 0.55 : 0.7;
      const q = (s, f) => soma(soma(v.a, v.u, s), v.n, f);
      zonas.push([q(v.de - 0.1, -fundo), q(v.ate + 0.1, -fundo), q(v.ate + 0.1, fundo), q(v.de - 0.1, fundo)]);
      if (v.janela) return;
      const h = q(v.giro % 2 ? v.ate : v.de, 0), dir = v.giro % 2 ? -1 : 1, lado = v.giro > 1 ? -1 : 1;
      const raio = (v.l + 0.08) / Math.cos(Math.PI / 24), arco = [h];
      for (let i = 0; i <= 6; i++) {
        const g = i * Math.PI / 12;
        arco.push(soma(soma(h, v.u, Math.cos(g) * dir * raio), v.n, Math.sin(g) * lado * raio));
      }
      zonas.push(arco);
    });
  });
  return zonas;
}

/** separação por eixos: true se os dois polígonos convexos se cruzam */
function cruzam(A, B) {
  for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], e = { x: a.y - b.y, y: b.x - a.x };
    if (!e.x && !e.y) continue;
    const pa = A.map((p) => p.x * e.x + p.y * e.y), pb = B.map((p) => p.x * e.x + p.y * e.y);
    if (Math.max(...pa) <= Math.min(...pb) || Math.max(...pb) <= Math.min(...pa)) return false;
  }
  return true;
}
function segNoPoligono(a, b, P) {
  return dentro(a, P) || dentro(b, P) || cruzam(P, [a, b]);
}

/** cantos da pegada; n = para onde a frente da peça olha, folga engorda o retângulo */
function cantos(q, centro, n, folga = 0) {
  const [x0, x1, z0, z1] = PEGADA[q], t = { x: n.y, y: -n.x };
  return [[x0 - folga, z0 - folga], [x1 + folga, z0 - folga], [x1 + folga, z1 + folga], [x0 - folga, z1 + folga]]
    .map(([x, z]) => soma(soma(centro, t, x), n, z));
}

/** nome da área → o que ela pode receber */
export function tipoDe(nome) {
  const s = String(nome || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (/banh|lavabo|\bwc\b|\bbwc\b|corredor|\bhall\b|circula|sacada|varanda|terraco|closet|escada/.test(s)) return 'nada';
  if (/\bsala\b|\bestar\b|living|estudio|studio|loft/.test(s)) return 'sala';
  if (/suite/.test(s)) return 'suite';
  if (/quarto|dorm|escritorio|office|estudo|gabinete/.test(s)) return 'quarto';
  if (/cozinha|\bcopa\b|servico|lavand|despensa|deposito|garagem/.test(s)) return 'nada';
  return 'outro';
}

/** lugares encostados nas paredes da área onde a peça cabe sem atrapalhar */
function lugares(q, area, casa, zonas, postos) {
  const v = area.v, achados = [];
  v.forEach((a, i) => {
    const b = v[(i + 1) % v.length], r = sub(b, a), L = comp(r);
    if (L < 0.6) return;
    const u = { x: r.x / L, y: r.y / L };
    let n = { x: -u.y, y: u.x };
    if (!dentro(soma(soma(a, u, L / 2), n, 0.05), v)) n = { x: -n.x, y: -n.y };
    const passos = Math.floor(L / 0.1);
    for (let k = 0; k <= passos; k++) {
      const pe = soma(a, u, k * 0.1), c = soma(pe, n, COSTAS - PEGADA[q][2]);
      const gordo = cantos(q, c, n, 0.09); // nas laterais também: meia parede (6 cm) + rodapé
      if (!gordo.every((p) => dentro(p, v))) continue;
      if (v.some((p, j) => segNoPoligono(p, v[(j + 1) % v.length], gordo))) continue;
      if (casa.paredes.some((p) => segNoPoligono(p.a, p.b, gordo))) continue;
      // as costas têm de estar mesmo numa parede (não numa divisa sem parede)
      if (!casa.paredes.some((p) => distSeg(soma(c, n, PEGADA[q][2] - COSTAS), p.a, p.b) < 0.2)) continue;
      const justo = cantos(q, c, n);
      if (zonas.some((z) => cruzam(justo, z))) continue;
      const folgado = cantos(q, c, n, 0.06);
      if (postos.some((o) => cruzam(folgado, o.cantos))) continue;
      achados.push({
        c, n, L, cantos: justo,
        canto: Math.min(...justo.flatMap((p) => v.map((w) => comp(sub(p, w))))),
        porta: zonas.length ? Math.min(...zonas.map((z) => comp(sub(c, z[0])))) : 3
      });
    }
  });
  return achados;
}

/** escolhe de um jeito estável: a menor nota; no empate, a primeira */
const menor = (lista, nota) => lista.reduce((m, x) => (!m || nota(x) < nota(m) - 1e-9 ? x : m), null);

export function decorar(casa) {
  const zonas = zonasLivres(casa.paredes), enfeites = [], postos = [];
  const lista = casa.areas.map((a, i) => ({ a, i, m2: areaDe(a.v), tipo: tipoDe(a.nome), largura: miolo(a.v).d * 2 }))
    .filter((x) => !x.a.fora && x.tipo !== 'nada' && x.m2 >= AREA_MIN && x.largura >= LARGURA_MIN);
  const maior = (t) => lista.filter((x) => x.tipo === t).sort((x, y) => y.m2 - x.m2)[0];
  const sala = maior('sala') || maior('outro'), suite = maior('suite'), quarto = maior('quarto');
  const ordem = [sala, suite, quarto, ...lista.slice().sort((x, y) => y.m2 - x.m2)].filter((x, k, l) => x && l.indexOf(x) === k);

  ordem.forEach((x) => {
    let n = 0, chao = 0, principal = null;
    const por = (q, nota) => {
      const [x0, x1, z0, z1] = PEGADA[q], m2 = (x1 - x0) * (z1 - z0);
      if (n >= MAX_AREA || enfeites.length >= MAX_CASA || chao + m2 > x.m2 * MAX_CHAO) return null;
      const l = menor(lugares(q, x.a, casa, zonas, postos), nota);
      if (!l) return null;
      n++; chao += m2; postos.push(l);
      enfeites.push({ q, x: +l.c.x.toFixed(3), y: +l.c.y.toFixed(3), ang: +(Math.atan2(l.n.x, l.n.y) * 180 / Math.PI).toFixed(1), area: x.i });
      return l;
    };
    const noCanto = (l) => l.canto - Math.min(l.L, 5) * 0.12 - Math.min(l.porta, 3) * 0.1;
    const junto = (l) => comp(sub(l.c, principal.c));
    const planta = () => por('planta', (l) => l.canto - (principal ? Math.min(junto(l), 4) * 0.3 : Math.min(l.porta, 3) * 0.2));
    if (x === sala) {
      principal = por('poltrona', noCanto);
      if (principal) {
        por('mesinha', junto);
        por('luminaria', (l) => junto(l) + l.canto * 0.3);
      }
      planta();
    } else if (x === suite) {
      principal = por('chaise', noCanto);
      if (principal) por('luminaria', (l) => junto(l) + l.canto * 0.3);
      else planta();
    } else if (x === quarto) {
      principal = por('escrivaninha', noCanto);
      if (!principal || x.m2 >= 9) planta();
    } else planta();
  });
  return enfeites;
}
