// Regras puras da página (sem tela): textos, preços, rodapés, links e a visita.

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');

/** centavos só quando houver; `sempre` força (parcela) */
export function rs(v, sempre) {
  const c = Math.round(Number(v) * 100), casas = sempre || c % 100 ? 2 : 0;
  return 'R$ ' + (c / 100).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
}
/** diferença entre dois preços que já vieram prontos (não é cálculo de desconto) */
export function diferenca(a, b) {
  const d = Math.round(a * 100) - Math.round(b * 100);
  return d ? (d > 0 ? '+ ' : '− ') + rs(Math.abs(d) / 100) : 'mesmo valor';
}
export const dataBR = (s) => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(s || ''); return m ? `${m[3]}/${m[2]}/${m[1]}` : String(s || ''); };

/** resistência à água: a gotinha só quando há resistência */
export const temGota = (agua) => { const s = String(agua || '').trim(); return !!s && !/^n[aã]o/i.test(s); };

export const rotuloRodape = (r) => (r.material === 'Outro' || !(r.altura > 0) ? String(r.nome || 'Rodapé') : `${r.material} ${r.altura} cm`);
export function nomeRodape(r) {
  const n = String(r.nome || '').trim() || `${r.material === 'Outro' ? '' : r.material + ' '}${r.altura} cm`.trim();
  return /rodap/i.test(n) ? n : 'Rodapé ' + n;
}
const SOBRE = { Poliestireno: 'Mais resistente: não estraga com umidade nem cupim.' };
/** um cartão por material; cada "Outro" tem o seu. `base` = índice do rodapé que está no orçamento */
export function gruposRodape(rodapes, base) {
  const grupos = [];
  rodapes.forEach((r, i) => {
    const titulo = r.material === 'Outro' ? String(r.nome || 'Outro') : r.material;
    let g = r.material !== 'Outro' && grupos.find((x) => x.material === r.material);
    if (!g) grupos.push((g = { material: r.material, titulo, itens: [] }));
    g.itens.push(i);
  });
  grupos.forEach((g) => {
    const b = g.itens.includes(base) ? rodapes[base] : null;
    g.texto = [SOBRE[g.material], b && (b.altura > 0 ? `O de ${b.altura} cm já está no seu orçamento.` : 'Já está no seu orçamento.')].filter(Boolean).join(' ');
  });
  return grupos;
}

/** só links http e https saem do PDF para a tela */
export function linkSeguro(u) {
  try { const x = new URL(String(u)); return x.protocol === 'http:' || x.protocol === 'https:' ? x.href : null; } catch { return null; }
}

export const MEIA_HORA = 30 * 60 * 1000;
export function idNovo() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
}
/** a mesma visita continua se a última atividade foi há menos de 30 minutos */
export function visitaAtual(guardada, agora, novo = idNovo) {
  const g = guardada;
  if (g && /^[a-z0-9]{16,40}$/i.test(g.id) && agora - g.ult < MEIA_HORA && agora >= g.ult) return { id: g.id, ult: agora, seg: Number(g.seg) || 0 };
  return { id: novo(), ult: agora, seg: 0 };
}

export const textoFavorito = (cor, linha) => `${cor} · ${linha}`.slice(0, 60);

/**
 * A última escolha enviada, levada de volta às posições da tela. O que não existe mais fica como no orçamento.
 * linhas = [{ id, linha, cores: [{ nome }] }]; escolha.linha é o id e escolha.rodape o cod (nunca a posição).
 */
export function escolhaNaTela(escolha, linhas, rodapes, tons, padrao) {
  const e = escolha || {}, r = { ...padrao, fav: [] };
  const l = linhas.findIndex((x) => x.id === e.linha);
  if (l >= 0) { r.l = l; const c = linhas[l].cores.findIndex((x) => x.nome === e.cor); r.c = Math.max(0, c); }
  const rod = rodapes.findIndex((x) => x.cod === e.rodape);
  if (rod >= 0) r.r = rod;
  const tom = tons.indexOf(e.parede);
  if (tom >= 0) r.tom = tom;
  const quer = Array.isArray(e.favoritos) ? e.favoritos : [];
  linhas.forEach((x, i) => x.cores.forEach((y, j) => { if (quer.includes(textoFavorito(y.nome, x.linha))) r.fav.push(i + '-' + j); }));
  return r;
}

export const nomeArquivo = (n) => { const s = String(n || 'orcamento').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').trim() || 'orcamento'; return /\.pdf$/i.test(s) ? s : s + '.pdf'; };
