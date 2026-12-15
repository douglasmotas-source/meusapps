/* Finanças do casal: quanto ainda dá para gastar hoje. */
const VERSION = '1.0.1';
import * as ST from './store.js';
import { lerTexto } from './leitor.js';

/* ---------- utilidades ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const brl = c => (c < 0 ? '-' : '') + 'R$ ' + (Math.abs(Math.round(c)) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const brl0 = c => (c < 0 ? '-' : '') + 'R$ ' + Math.round(Math.abs(c) / 100).toLocaleString('pt-BR');
const pad = n => String(n).padStart(2, '0');
const isoDia = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hojeISO = () => isoDia(new Date());
const mesDe = iso => iso.slice(0, 7);
const ultimoDia = mes => new Date(+mes.slice(0, 4), +mes.slice(5, 7), 0).getDate();
const somaMes = (mes, n) => { const d = new Date(+mes.slice(0, 4), +mes.slice(5, 7) - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const nomeMes = mes => { const m = MESES[+mes.slice(5, 7) - 1]; return m[0].toUpperCase() + m.slice(1) + ' ' + mes.slice(0, 4); };
const diaSemana = iso => new Date(iso + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
const diaCurto = iso => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
/* "1.234,56", "12,5", "12.50", "R$ 30" viram centavos */
function centavos(s) {
  s = String(s || '').replace(/[^\d,.-]/g, '');
  if (!s) return 0;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/\.\d{3}$/.test(s) && !/\.\d{1,2}$/.test(s)) s = s.replace(/\./g, '');
  const v = Math.round(parseFloat(s) * 100);
  return isFinite(v) ? Math.max(0, v) : 0;
}
const paraCampo = c => c ? (c / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '';

/* ---------- ícones ---------- */
const P = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const IC = {
  hoje: P('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
  extrato: P('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>'),
  contas: P('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
  ajustes: P('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  cartao: P('<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6 15h4"/>'),
  pix: P('<path d="M12 3l9 9-9 9-9-9z"/><path d="M8 12h8"/>'),
  dinheiro: P('<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>'),
  debito: P('<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19"/>'),
  entrada: P('<path d="M12 19V5M6 11l6-6 6 6"/>'),
  economia: P('<path d="M5 11a7 6 0 0 1 13-2h2v4l-2 1v3h-3v-1.5H9V18H6v-3a6 6 0 0 1-1-4z"/><path d="M10 6.5h4"/>'),
  fixa: P('<path d="M4 12a8 8 0 1 0 2.3-5.6L4 8.7"/><path d="M4 4v4.7h4.7"/>'),
};
const CATS = [
  ['mercado', 'Mercado', '<path d="M3 4h2l2.4 11h11l2-8H6.3"/><circle cx="9" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/>'],
  ['restaurante', 'Restaurante', '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 0-3 2-3 6v4h3v8"/>'],
  ['transporte', 'Transporte', '<path d="M5 16V9l2-4h10l2 4v7z"/><path d="M5 12h14"/><circle cx="8" cy="18.5" r="1.5"/><circle cx="16" cy="18.5" r="1.5"/>'],
  ['saude', 'Saúde', '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>'],
  ['casa', 'Casa', '<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-5h4v5"/>'],
  ['lazer', 'Lazer', '<circle cx="12" cy="12" r="8.5"/><path d="M9 10h.01M15 10h.01M8.5 14a4 4 0 0 0 7 0"/>'],
  ['compras', 'Compras', '<path d="M6 8h12l-1 12H7z"/><path d="M9 8a3 3 0 0 1 6 0"/>'],
  ['educacao', 'Educação', '<path d="M2.5 9L12 5l9.5 4-9.5 4z"/><path d="M6.5 11v4.5c3 2 8 2 11 0V11"/>'],
  ['contas', 'Contas', '<path d="M13 3L5 13h6l-1 8 8-10h-6z"/>'],
  ['outros', 'Outros', '<circle cx="6" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18" cy="12" r="1.3"/>'],
];
const CAT = Object.fromEntries(CATS.map(([k, n, d]) => [k, { n, ic: P(d) }]));
const catIc = k => (CAT[k] || CAT.outros).ic;
const catNome = k => (CAT[k] || CAT.outros).n;

/* ---------- estado ---------- */
let S = null;          // store (local ou nuvem)
let D = { lanc: [], rec: [], marc: [], cartoes: [], cfg: [] };
let SYNC = { pending: false, offline: false };
let TAB = 'saldos';
let MES = mesDe(hojeISO());

const vivos = arr => arr.filter(x => !x.del);
const cartao = id => D.cartoes.find(c => c.id === id);
const cfg = () => D.cfg.find(c => c.id === 'geral') || { id: 'geral', meta: 0, metaPct: 0 };
const nomeDe = u => u === 'banco' ? 'Banco' : (S && S.casa && S.casa.nomes && S.casa.nomes[u]) || (u === 'local' ? 'Você' : '');
const marcDe = (recId, mes) => D.marc.find(m => m.id === `${recId}_${mes}`);

/* mês (AAAA-MM) da fatura em que cai uma compra feita no cartão */
function mesFatura(data, c) {
  if (!c) return mesDe(data);
  const dia = +data.slice(8, 10);
  let fecha = mesDe(data);
  if (dia >= c.fecha) fecha = somaMes(fecha, 1);
  return c.vence > c.fecha ? fecha : somaMes(fecha, 1);
}
/* tipos de lançamento: Entrada (receita), Saída (gasto com saida), Diário (gasto), Economia */
const tipoDe = l => l.tipo === 'receita' ? 'entrada' : l.tipo === 'economia' ? 'economia' : l.saida ? 'saida' : 'diario';
const TIPOS = [['diario', 'Diário'], ['saida', 'Saída'], ['entrada', 'Entrada'], ['economia', 'Economia']];
/* previsão de diário: soma dos gastos mensais aproximados ÷ 30 */
const prevItens = () => (cfg().prevDiario || []).filter(x => x && x.v > 0);
const prevDiario = () => { const it = prevItens(); return it.length ? Math.round(it.reduce((a, x) => a + x.v, 0) / 30) : null; };
const parcelado = l => l.tipo === 'gasto' && (l.parc || 1) > 1 && l.pag && l.pag.startsWith('card:');
/* valor da parcela k (1..n): a primeira leva os centavos que sobram */
const parcela = (l, k) => { const n = l.parc, b = Math.floor(l.v / n); return k === 1 ? l.v - b * (n - 1) : b; };

function recAtivos(mes) {
  return vivos(D.rec).filter(r => (r.ini || '0000-00') <= mes && (!r.fim || r.fim >= mes));
}
const valorRec = (r, mes) => { const m = marcDe(r.id, mes); return m && m.v != null ? m.v : r.v; };

/* tudo o que entra na conta do mês */
function contaMes(mes) {
  const L = vivos(D.lanc);
  const recs = recAtivos(mes);
  const receitasRec = recs.filter(r => r.tipo === 'receita').reduce((a, r) => a + valorRec(r, mes), 0);
  const receitasAv = L.filter(l => l.tipo === 'receita' && mesDe(l.data) === mes).reduce((a, l) => a + l.v, 0);
  const fixasRec = recs.filter(r => r.tipo === 'fixa').reduce((a, r) => a + valorRec(r, mes), 0);
  const parcelas = [];
  for (const l of L.filter(parcelado)) {
    const m1 = mesFatura(l.data, cartao(l.pag.slice(5)));
    for (let k = 1; k <= l.parc; k++) if (somaMes(m1, k - 1) === mes) parcelas.push({ l, k, v: parcela(l, k) });
  }
  const fixasParc = parcelas.reduce((a, p) => a + p.v, 0);
  const variaveis = L.filter(l => l.tipo === 'gasto' && !parcelado(l) && mesDe(l.data) === mes);
  const receitas = receitasRec + receitasAv, fixas = fixasRec + fixasParc;
  const c = cfg();
  const meta = c.metaPct ? Math.round(receitas * c.metaPct / 100) : (c.meta || 0);
  return { mes, receitas, fixas, fixasRec, fixasParc, parcelas, variaveis, meta, livre: receitas - fixas - meta };
}

/* saldo de partida: o dos bancos (conta corrente − cartão em aberto) ou o ajustado à mão, o mais novo */
function saldoBase() {
  const bk = (D.cfg.find(c => c.id === 'banco') || {}).saldo;
  const mn = cfg().saldoManual;
  const b = bk && bk.dia ? { ...bk, fonte: 'banco' } : null, m = mn && mn.dia ? { ...mn, fonte: 'manual' } : null;
  if (b && m) return (m.ts || 0) > (b.ts || 0) ? m : b;
  return b || m;
}
/* ---------- olhando para frente ----------
   saldo da conta corrente + o que ainda entra − o que ainda sai (fixas, faturas no vencimento) − meta, ÷ dias que faltam.
   A mesma lista de entradas e saídas dá o saldo previsto dia a dia, mês a mês. */
const diaMais = (iso, n) => isoDia(new Date(new Date(iso + 'T12:00').getTime() + n * 864e5));
const dataNoMes = (mes, dia) => `${mes}-${pad(Math.min(dia || 1, ultimoDia(mes)))}`;
function movimentos(SB, ateMes) {
  const hoje = hojeISO(), mesHoje = mesDe(hoje), bk = D.cfg.find(c => c.id === 'banco') || {};
  const ids = new Set(SB.ids || []);
  const incl = l => l.data < SB.dia || (l.data === SB.dia && ids.has(l.id));
  const val = l => parcelado(l) ? parcela(l, 1) : l.v;
  const ev = [];   // {data, v (+ entra, − sai), nome, k}
  const add = (data, v, nome, k) => { if (v) ev.push({ data: data < hoje ? hoje : data, atras: data < hoje, v, nome, k }); };
  /* faturas dos cartões que o robô acompanha */
  const fats = {};   // cartaoId -> [{data, v, nome}]
  const robo = new Map();   // cartaoId -> conta do banco
  for (const c of (bk.contas || []).filter(c => c.tipo === 'CREDIT' && c.cartao)) {
    const cd = cartao(c.cartao); robo.set(c.cartao, c);
    const nome = `Fatura ${cd ? cd.nome : c.nome}`;
    const lista = fats[c.cartao] = [];
    if (c.fechada && c.venceFechada) lista.push({ data: c.venceFechada, v: c.fechada, nome });
    let venc = c.venceAberto || dataNoMes(somaMes(mesHoje, 1), cd ? cd.vence : 10);
    lista.push({ data: venc, v: c.aberto || 0, nome, aberta: true });
    for (let m = somaMes(mesDe(venc), 1); m <= somaMes(ateMes, 1); m = somaMes(m, 1)) {   // um mês a mais: fixa no cartão do fim do mês cai na fatura seguinte
      venc = dataNoMes(m, +venc.slice(8, 10));
      let v = 0;   // parcelas de compras antigas que caem nessa fatura
      for (const l of vivos(D.lanc).filter(l => parcelado(l) && l.pag === 'card:' + c.cartao)) {
        const m1 = mesFatura(l.data, cd);
        for (let k = 2; k <= l.parc; k++) if (somaMes(m1, k - 1) === m) v += parcela(l, k);
      }
      lista.push({ data: venc, v, nome });
    }
  }
  const naFatura = (cid, data, v) => { const f = (fats[cid] || []).find(f => f.data > data); if (f) f.v += v; return !!f; };
  /* compra lançada à mão num cartão que o banco acompanha: a fatura aberta já tem o que o banco mostra
     (compras até ateCompra); o que foi lançado depois soma. Compras de faturas seguintes sempre somam. */
  const compraNoCartao = (cid, l) => {
    const c = robo.get(cid), cd = cartao(cid), lista = fats[cid] || [];
    const mf = cd ? mesFatura(l.data, cd) : null;
    const f = (mf && lista.find(f => mesDe(f.data) === mf)) || lista.find(f => f.data > l.data);
    if (!f) return;
    if (f.aberta && (!c.ateCompra || l.data <= c.ateCompra)) return;   // o banco já contou
    if (!f.aberta && lista.indexOf(f) < lista.findIndex(x => x.aberta)) return;   // fatura fechada: vale a do banco
    f.v += parcelado(l) ? parcela(l, 1) : l.v;
  };
  /* lançamentos */
  let antes = 0, entrou = 0, deHoje = 0, deHojeCartao = 0, saidasHoje = 0;
  for (const l of vivos(D.lanc)) {
    const card = l.pag && l.pag.startsWith('card:') ? l.pag.slice(5) : null;
    if (l.tipo === 'receita') { if (l.data > hoje) add(l.data, l.v, l.desc || 'Entrada', 'rec'); else if (!incl(l)) { antes += l.v; entrou += l.v; } continue; }
    if (l.tipo === 'economia') { if (l.data > hoje) add(l.data, -l.v, l.desc || 'Economia', 'economia'); else if (!incl(l)) antes -= l.v; continue; }
    if (l.tipo !== 'gasto') continue;
    if (l.data === hoje && !l.saida) { deHoje += val(l); if (card) deHojeCartao += val(l); }
    if (card && robo.has(card)) { compraNoCartao(card, l); continue; }   // vai para a fatura
    if (card) continue;   // cartão lançado à mão: entra pela fatura calculada abaixo
    if (l.data > hoje) { add(l.data, -l.v, l.desc || catNome(l.cat), 'gasto'); continue; }
    if (l.data === hoje) { if (l.saida && !incl(l)) saidasHoje += l.v; else if (!l.saida && incl(l)) antes += l.v; continue; }
    if (!incl(l)) antes -= l.v;
  }
  /* fixas e entradas cadastradas */
  for (let m = mesDe(SB.dia) > mesHoje ? mesHoje : mesDe(SB.dia); m <= ateMes; m = somaMes(m, 1)) {
    for (const r of recAtivos(m)) {
      const data = dataNoMes(m, r.dia), mk = marcDe(r.id, m), ok = mk && mk.ok, v = valorRec(r, m);
      if (r.tipo === 'receita') { if (!ok && data > SB.dia) add(data, v, r.nome, 'rec'); continue; }
      if (r.tipo !== 'fixa') continue;
      const pagaDepois = ok && mk.by !== 'banco' && (mk.upd || 0) > (SB.ts || 0);
      if (ok && !pagaDepois) continue;
      if (data <= SB.dia && m < mesHoje) continue;   // mês passado: fica para trás
      if (r.cartao && robo.has(r.cartao)) { compraNoCartao(r.cartao, { tipo: 'gasto', data, v }); continue; }   // cobrada no cartão: vai para a fatura
      add(pagaDepois && data > hoje ? hoje : data, -v, r.nome, 'fixa');
    }
    /* cartões lançados à mão (sem robô): fatura calculada pelos gastos */
    for (const f of faturas(m)) if (!robo.has(f.c.id) && f.v && f.vence >= hoje) add(f.vence, -f.v, `Fatura ${f.c.nome}`, 'fatura');
  }
  for (const lista of Object.values(fats)) for (const f of lista) if (f.data >= hoje || f.aberta) add(f.data, -f.v, f.nome, 'fatura');
  ev.sort((a, b) => a.data < b.data ? -1 : a.data > b.data ? 1 : a.v - b.v);
  return { ev, antes, entrou, deHoje, deHojeCartao, saidasHoje, fats };
}
function calcFrente(SB) {
  const hoje = hojeISO(), mes = mesDe(hoje), M = contaMes(mes);
  const dia = +hoje.slice(8, 10), ult = ultimoDia(mes), restam = ult - dia + 1, fimMes = `${mes}-${pad(ult)}`;
  const X = movimentos(SB, mes);
  const saldo = SB.v + X.antes - X.saidasHoje;   // começo de hoje (gastos de hoje ainda não descontados)
  const doMes = X.ev.filter(e => e.data <= fimMes);
  const receber = doMes.filter(e => e.v > 0).reduce((a, e) => a + e.v, 0);
  const pagar = -doMes.filter(e => e.v < 0).reduce((a, e) => a + e.v, 0);
  const guardado = vivos(D.lanc).filter(l => l.tipo === 'economia' && mesDe(l.data) === mes && l.data <= hoje).reduce((a, l) => a + l.v, 0);
  const metaFalta = Math.max(0, M.meta - guardado);   // o que já foi guardado saiu do saldo
  const base = saldo + receber - pagar - metaFalta;
  const porDia = base / restam, podeHoje = porDia - X.deHoje;
  const ateHoje = M.variaveis.filter(l => l.data <= hoje).reduce((a, l) => a + l.v, 0);
  const media = ateHoje / dia;
  const sobra = base + metaFalta - X.deHoje - media * (restam - 1);
  const amanha = restam > 1 ? (base - X.deHoje) / (restam - 1) : null;
  return { ...M, frente: true, guardado, metaFalta, SB, saldo, depois: -Math.min(0, X.antes - X.entrou) + X.saidasHoje, entrou: X.entrou, receber, pagar, doMes, base, hoje, dia, ult, deHoje: X.deHoje, deHojeCartao: X.deHojeCartao, ateHoje, restam, porDia, podeHoje, media, sobra, esperado: 0, amanha, livreFim: base - X.deHoje };
}
/* saldo previsto dia a dia até o fim de "ateMes", gastando o diário previsto */
function projecao(ateMes) {
  const SB = saldoBase(); if (!SB) return null;
  const H = calcHoje(), hoje = H.hoje, X = movimentos(SB, ateMes);
  const pd = prevDiario();
  const diario = pd != null ? pd : Math.max(0, Math.round(H.porDia));
  const fim = `${ateMes}-${pad(ultimoDia(ateMes))}`, dias = [];
  let bal = H.saldo, i = 0;
  for (let d = hoje; d <= fim; d = diaMais(d, 1)) {
    const evs = []; while (i < X.ev.length && X.ev[i].data === d) evs.push(X.ev[i++]);
    const gasto = d === hoje ? Math.max(diario, H.deHoje) - (H.deHojeCartao || 0) : diario;   // compra no cartão de hoje já está na fatura
    bal += evs.reduce((a, e) => a + e.v, 0) - gasto;
    dias.push({ d, evs, gasto, bal });
  }
  return { dias, diario, auto: pd == null };
}
const primeiroNegativo = (dias) => dias.find(x => x.bal < 0);

/* o número do dia e a previsão de fechamento */
function calcHoje() {
  const SB = saldoBase();
  if (SB) return calcFrente(SB);
  const hoje = hojeISO(), mes = mesDe(hoje), M = contaMes(mes);
  const dia = +hoje.slice(8, 10), ult = ultimoDia(mes);
  const antes = M.variaveis.filter(l => l.data < hoje).reduce((a, l) => a + l.v, 0);
  const deHoje = M.variaveis.filter(l => l.data === hoje).reduce((a, l) => a + l.v, 0);
  const ateHoje = antes + deHoje;
  const restam = ult - dia + 1;
  const porDia = (M.livre - antes) / restam;
  const podeHoje = porDia - deHoje;
  const media = ateHoje / dia;
  const sobra = M.receitas - M.fixas - ateHoje - media * (ult - dia);   // antes da meta
  const esperado = M.livre > 0 ? M.livre * dia / ult : 0;
  const amanha = restam > 1 ? (M.livre - ateHoje) / (restam - 1) : null;
  return { ...M, hoje, dia, ult, antes, deHoje, ateHoje, restam, porDia, podeHoje, media, sobra, esperado, amanha, livreFim: M.livre - ateHoje };
}

/* faturas de cada cartão com vencimento no mês */
function faturas(mes) {
  const out = [];
  for (const c of vivos(D.cartoes)) {
    let v = 0, n = 0;
    for (const l of vivos(D.lanc).filter(l => l.tipo === 'gasto' && l.pag === 'card:' + c.id)) {
      const m1 = mesFatura(l.data, c);
      if (parcelado(l)) { for (let k = 1; k <= l.parc; k++) if (somaMes(m1, k - 1) === mes) { v += parcela(l, k); n++; } }
      else if (m1 === mes) { v += l.v; n++; }
    }
    out.push({ c, v, n, vence: `${mes}-${pad(Math.min(c.vence, ultimoDia(mes)))}` });
  }
  return out;
}

/* ---------- altura no iPhone (igual aos outros apps) ---------- */
function fitHeight() {
  const h = Math.max(innerHeight, document.documentElement.clientHeight);
  document.documentElement.style.setProperty('--apph', h + 'px');
  const sa = window.navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const gap = Math.max(screen.width, screen.height) - h;
  document.documentElement.style.setProperty('--sabx', sa && innerHeight >= innerWidth && gap >= 20 ? '0px' : 'env(safe-area-inset-bottom)');
}
fitHeight(); addEventListener('resize', fitHeight); addEventListener('orientationchange', () => setTimeout(fitHeight, 300));

/* ---------- avisos e folhas ---------- */
function toast(msg) {
  document.querySelectorAll('.toast').forEach(t => t.remove());
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 2400);
}
let SHEET = null;
function sheet(title, body, foot, onClick) {
  closeSheet(true);
  const v = document.createElement('div'); v.className = 'veil';
  const s = document.createElement('div'); s.className = 'sheet'; s.setAttribute('role', 'dialog');
  s.innerHTML = `${title == null ? '' : `<div class="hd"><h2>${esc(title)}</h2><button class="x" data-a="fechar" aria-label="Fechar">×</button></div>`}<div class="bd">${body}</div>${foot ? `<div class="ft">${foot}</div>` : ''}`;
  v.onclick = () => closeSheet();
  s.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'fechar') return closeSheet();
    onClick && onClick(b.dataset.a, b, s);
  });
  document.body.append(v, s);
  SHEET = { v, s };
  return s;
}
function closeSheet(now) {
  if (!SHEET) return;
  const { v, s } = SHEET; SHEET = null;
  if (now) { v.remove(); s.remove(); return; }
  v.classList.add('out'); s.classList.add('out');
  setTimeout(() => { v.remove(); s.remove(); }, 200);
}

/* ---------- topo, abas (desenho parecido com o app do Breno) ---------- */
const TABS = [['saldos', 'saldos'], ['totais', 'totais'], ['+', ''], ['contas', 'contas'], ['menu', 'menu']];
const TICO = {
  saldos: P('<path d="M3 5h18M3 10h18M3 15h18M3 20h18M8 5v15M15 5v15"/>'),
  totais: P('<path d="M4 7h7M7.5 3.5v7M14 5l5 5M19 5l-5 5M4 17h7M14 15h5M14 19h5"/>'),
  contas: P('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
  menu: P('<path d="M4 7h16M4 12h16M4 17h16"/>'),
};
/* cores e letras dos tipos */
const TP = { en: ['E', 'entradas'], sa: ['S', 'saídas'], di: ['D', 'diários'], ec: ['E', 'economias'], cc: ['C', 'gastos com cartão'] };
const bola = (k, cls = '') => `<i class="tb ${k} ${cls}">${k === 'en' ? '↙' : k === 'sa' ? '↗' : TP[k][0]}</i>`;
const mesCurto = mes => ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][+mes.slice(5, 7) - 1] + '/' + mes.slice(2, 4);

function renderShell() {
  $('#tabs').hidden = false;
  $('#tabs').innerHTML = TABS.map(([k, n]) => k === '+' ? `<button class="mais" data-tab="+" aria-label="Adicionar"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>` : `<button data-tab="${k}" class="${TAB === k ? 'on' : ''}">${TICO[k]}<span>${n}</span></button>`).join('');
  const comMes = TAB !== 'menu';
  $('#hnav').hidden = !comMes; $('#title').hidden = comMes;
  if (comMes) $('#hnav').innerHTML = `<button class="cal" data-h="hoje" aria-label="Voltar para hoje"><b>${+hojeISO().slice(8, 10)}</b></button><button class="seta" data-h="-1" aria-label="Mês anterior">‹</button><b class="mt">${mesCurto(MES)}</b><button class="seta" data-h="+1" aria-label="Próximo mês">›</button><span class="hsp"></span>`;
  else $('#title').textContent = 'menu';
  $('#sub').textContent = '';
  const d = $('#sdot');
  d.hidden = S.mode !== 'cloud';
  d.className = 'sdot ' + (SYNC.offline ? 'off' : SYNC.pending ? 'pend' : 'ok');
  d.title = SYNC.offline ? 'Sem internet: as mudanças vão quando a conexão voltar' : SYNC.pending ? 'Enviando…' : 'Tudo sincronizado';
}
$('#tabs').addEventListener('click', e => {
  const b = e.target.closest('[data-tab]'); if (!b) return;
  if (b.dataset.tab === '+') return adicionar();
  if (TAB === b.dataset.tab) { $('#main').scrollTo({ top: 0, behavior: 'smooth' }); return; }
  TAB = b.dataset.tab; $('#main').scrollTop = 0; render();
});
$('#hnav').addEventListener('click', e => {
  const b = e.target.closest('[data-h]'); if (!b) return;
  MES = b.dataset.h === 'hoje' ? mesDe(hojeISO()) : somaMes(MES, +b.dataset.h);
  $('#main').scrollTop = 0; render();
  if (b.dataset.h === 'hoje' && TAB === 'saldos') rolarHoje();
});

function render() {
  if (!S) return;
  renderShell();
  ({ saldos: renderSaldos, totais: renderTotais, contas: renderContas, menu: renderMenu })[TAB]();
}

/* ---------- itens ---------- */
function itemLanc(l, extra, valor) {
  const pg = pagNome(l);
  const parc = parcelado(l) ? ` · ${l.parc}x` : '';
  const quem = S.mode === 'cloud' && l.by ? ` · ${esc(nomeDe(l.by))}` : '';
  const k = tipoK(l);
  return `<button class="it" data-a="lanc" data-id="${l.id}">${bola(k)}<span class="tx"><b>${esc(l.desc || (l.tipo === 'economia' ? 'Economia' : catNome(l.cat)))}</b><span>${extra || diaCurto(l.data)} · ${esc(pg)}${parc}${quem}</span></span><span class="v num ${l.tipo === 'receita' ? 'pos' : ''}">${valor != null ? brl(valor) : `${brl(l.v)}${parcelado(l) ? `<small>${brl(parcela(l, 2))}/mês</small>` : ''}`}</span></button>`;
}
const tipoK = l => l.tipo === 'receita' ? 'en' : l.tipo === 'economia' ? 'ec' : l.saida ? 'sa' : 'di';
const ehCartao = l => l.tipo === 'gasto' && (l.pag || '').startsWith('card:');
function pagNome(l) {
  if (l.tipo === 'receita') return 'entrada';
  if (l.tipo === 'economia') return 'economia';
  if (!l.pag) return 'Pix';
  if (l.pag.startsWith('card:')) { const c = cartao(l.pag.slice(5)); return c ? c.nome : 'Cartão'; }
  return { pix: 'Pix', debito: 'Débito', dinheiro: 'Dinheiro', conta: 'conta' }[l.pag] || l.pag;
}
const ordemLanc = (a, b) => (b.data > a.data ? 1 : b.data < a.data ? -1 : (b.criado || 0) - (a.criado || 0));

/* ---------- saldos: grade dia a dia ---------- */
/* cada dia: entradas, saídas, diários, economias e cartão; saldo da conta no fim do dia.
   Dias passados: o que foi lançado. Hoje em diante: previsão (fixas, faturas, previsão de diário). */
function gradeMes(mes) {
  const hoje = hojeISO(), SB = saldoBase(), H = SB ? calcHoje() : null;
  const ult = ultimoDia(mes), dias = [];
  const L = vivos(D.lanc).filter(l => mesDe(l.data) === mes);
  const P = SB && mes >= mesDe(hoje) ? projecao(mes) : null;
  const porDia = P ? Object.fromEntries(P.dias.map(x => [x.d, x])) : {};
  if (!SB && mes >= mesDe(hoje)) {   // sem saldo informado: mostra o que está previsto (faturas, fixas), sem o saldo
    const X = movimentos({ v: 0, dia: hoje, ids: [], ts: 0 }, mes), pd = prevDiario() || 0;
    for (let d = hoje; d <= `${mes}-${pad(ult)}`; d = diaMais(d, 1)) porDia[d] = { d, evs: X.ev.filter(e => e.data === d), gasto: d === hoje ? Math.max(pd, X.deHoje) - X.deHojeCartao : pd, bal: null };
  }
  for (let i = 1; i <= ult; i++) {
    const d = `${mes}-${pad(i)}`, x = { d, en: 0, sa: 0, di: 0, ec: 0, cc: 0, bal: null, prev: false, itens: L.filter(l => l.data === d), evs: [] };
    const pj = porDia[d];
    if (pj) {   // hoje e futuro: previsão
      x.prev = d > hoje; x.bal = pj.bal; x.evs = pj.evs; x.di = pj.gasto;
      for (const e of pj.evs) {
        if (e.k === 'rec') x.en += e.v;
        else if (e.k === 'economia') x.ec -= e.v;
        else if (e.k === 'fatura') x.cc -= e.v;
        else x.sa -= e.v;
      }
      if (d === hoje) for (const l of x.itens) { if (l.tipo === 'receita') x.en += l.v; else if (l.tipo === 'economia') x.ec += l.v; else { if (l.saida) x.sa += l.v; if (ehCartao(l)) { x.cc += parcelado(l) ? parcela(l, 1) : l.v; if (!l.saida) x.di += parcelado(l) ? parcela(l, 1) : l.v; } } }
    } else {    // passado (ou mês sem saldo informado): o que foi lançado
      x.net = 0;   // o que mexeu na conta (compra no cartão só sai na fatura)
      for (const l of x.itens) {
        if (l.tipo === 'receita') { x.en += l.v; x.net += l.v; continue; }
        if (l.tipo === 'economia') { x.ec += l.v; x.net -= l.v; continue; }
        const v = parcelado(l) ? parcela(l, 1) : l.v;
        if (l.saida) x.sa += v; else x.di += v;
        if (ehCartao(l)) x.cc += v; else x.net -= v;
      }
      for (const r of recAtivos(mes).filter(r => !r.cartao)) {   // contas e entradas de todo mês já marcadas
        const mk = marcDe(r.id, mes), v = valorRec(r, mes);
        if (!(mk && mk.ok && dataNoMes(mes, r.dia) === d)) continue;
        if (r.tipo === 'receita') { x.en += v; x.net += v; x.evs.push({ v, nome: r.nome, k: 'rec', id: r.id }); }
        else { x.sa += v; x.net -= v; x.evs.push({ v: -v, nome: r.nome, k: 'fixa', id: r.id }); }
      }
    }
    dias.push(x);
  }
  /* saldo dos dias que já passaram: de trás para frente, a partir do começo de hoje */
  if (H && H.frente) {
    let i = dias.findIndex(x => x.d === hoje), bal = H.saldo;
    if (i < 0 && mes < mesDe(hoje)) {   // mês passado: desconta tudo o que veio depois
      for (let m = somaMes(mes, 1); m <= mesDe(hoje); m = somaMes(m, 1)) {
        for (const l of vivos(D.lanc).filter(l => mesDe(l.data) === m && l.data < hoje && !ehCartao(l))) bal -= l.tipo === 'receita' ? l.v : -l.v;
      }
      i = dias.length;
    }
    for (let j = i - 1; j >= 0; j--) {
      dias[j].bal = bal;
      bal -= dias[j].net || 0;
    }
  }
  /* "sem o cartão": saldo menos as faturas que ainda vão vencer (compras já feitas no cartão) */
  if (SB) {
    const fat = movimentos(SB, somaMes(mes, 3)).ev.filter(e => e.k === 'fatura');
    for (const x of dias) if (x.bal != null) x.livre = x.bal + fat.filter(e => e.data > x.d).reduce((a, e) => a + e.v, 0);
  }
  return { dias, P, H };
}
let FILTRO_G = 'todas', MODO_S = localStorage.getItem('financas-modo-saldo') || 'conta';
function renderSaldos() {
  const hoje = hojeISO(), mes = MES, G = gradeMes(mes), H = G.H;
  let h = '';
  if (!saldoBase()) h += `<button class="aviso-saldo" data-a="saldo"><b>Quanto tem na conta corrente hoje?</b><span>Informe o saldo para o app prever os próximos dias e o limite de cada dia.</span></button>`;
  if (H && H.frente && mes === mesDe(hoje)) {
    const neg = H.podeHoje < 0, P2 = projecao(somaMes(mes, 2)), n1 = P2 && primeiroNegativo(P2.dias);
    h += `<button class="lim" data-a="limite"><span class="k">${neg ? 'hoje passou do limite em' : 'hoje ainda dá para gastar'}</span><b class="num ${neg ? 'neg' : ''}">${brl(Math.abs(H.podeHoje))}</b><span class="s">limite do dia ${brl(Math.max(0, H.porDia))}${H.deHoje ? ` · gasto hoje ${brl(H.deHoje)}` : ''}${n1 ? ` · <em>negativo em ${diaCurto(n1.d)}</em>` : ''}</span></button>`;
  }
  const FIL = [['todas', 'todas'], ['en', 'entradas'], ['sa', 'saídas'], ['di', 'diários'], ['ec', 'economias'], ['cc', 'cartão']];
  const ks = FILTRO_G === 'todas' ? ['en', 'sa', 'di', 'ec', 'cc'] : [FILTRO_G];
  h += `<div class="gh"><span>dia</span><label class="fsel">${P('<circle cx="6" cy="8" r="1.6"/><circle cx="12" cy="5" r="1.6"/><circle cx="18" cy="8" r="1.6"/><circle cx="9" cy="14" r="1.6"/><circle cx="15" cy="14" r="1.6"/>')}<select id="gfil">${FIL.map(([k, n]) => `<option value="${k}" ${FILTRO_G === k ? 'selected' : ''}>${n}</option>`).join('')}</select><i>⌄</i></label><button class="r modo" data-a="modo">${MODO_S === 'livre' ? 'sem o cartão' : 'na conta'} ⇅</button></div><div class="grade">`;
  for (const x of G.dias) {
    const hj = x.d === hoje, passado = x.d < hoje;
    h += `<button class="gd ${hj ? 'hj' : ''} ${passado ? 'pa' : ''}" data-a="dia" data-d="${x.d}" id="d${x.d}"><span class="gn">${+x.d.slice(8)}</span><span class="gl">${ks.map(k => `<span class="gr ${x[k] ? '' : 'z'}">${bola(k, x[k] ? '' : 'z')}<b class="num">${brl(x[k])}</b></span>`).join('')}</span>${(() => { const v = MODO_S === 'livre' && x.livre != null ? x.livre : x.bal; return `<span class="gs ${v == null ? 'nd' : v < 0 ? 'neg' : ''} ${MODO_S === 'livre' ? 'lv' : ''}"><b class="num">${v == null ? '' : brl(v)}</b></span>`; })()}</button>`;
  }
  h += `</div>`;
  if (G.P) h += `<p class="muted gp">Do dia ${hj2(hoje, mes)} em diante, o diário é a previsão (${brl(G.P.diario)} por dia${G.P.auto ? ', o limite de hoje' : ''}). Toque num dia para ver e lançar.</p>`;
  $('#main').innerHTML = h;
  if (mes === mesDe(hoje) && !renderSaldos.rolou) { renderSaldos.rolou = true; rolarHoje(); }
}
const hj2 = (hoje, mes) => mes === mesDe(hoje) ? +hoje.slice(8) : 1;
function rolarHoje() { requestAnimationFrame(() => { const el = document.getElementById('d' + hojeISO()); if (el) $('#main').scrollTop = Math.max(0, el.offsetTop - 150); }); }
$('#main').addEventListener('change', e => { if (e.target.id === 'gfil') { FILTRO_G = e.target.value; render(); } });

/* um dia: o que foi lançado e o que está previsto */
function verDia(d) {
  const G = gradeMes(mesDe(d)), x = G.dias.find(y => y.d === d), hoje = hojeISO();
  const ev = x.evs.map(e => `<div class="it">${bola(e.k === 'rec' ? 'en' : e.k === 'economia' ? 'ec' : e.k === 'fatura' ? 'cc' : 'sa')}<span class="tx"><b>${esc(e.nome)}</b><span>${e.k === 'fatura' ? 'fatura do cartão' : e.k === 'rec' ? 'entrada prevista' : e.k === 'fixa' ? 'conta fixa' : 'previsto'}${e.atras ? ' · atrasada' : ''}</span></span><span class="v num">${brl(Math.abs(e.v))}</span></div>`).join('');
  const prev = x.prev || d === hoje ? `<div class="it">${bola('di')}<span class="tx"><b>previsão de diário</b><span>${d === hoje ? 'o maior entre a previsão e o gasto de hoje' : 'gasto do dia a dia previsto'}</span></span><span class="v num">${brl(x.di)}</span></div>` : '';
  const body = `<div class="card list">${x.itens.sort(ordemLanc).map(l => itemLanc(l)).join('')}${ev}${prev}${!x.itens.length && !ev && !prev ? '<div class="empty">Nada neste dia.</div>' : ''}</div>
    ${x.bal != null ? `<div class="row" style="padding:4px 6px"><span class="sp muted">na conta no fim do dia</span><b class="num ${x.bal < 0 ? 'neg' : ''}">${brl(x.bal)}</b></div>` : ''}
    ${x.livre != null && x.livre !== x.bal ? `<div class="row" style="padding:4px 6px"><span class="sp muted">sem o cartão (faturas a vencer: ${brl(x.bal - x.livre)})</span><b class="num ${x.livre < 0 ? 'neg' : ''}">${brl(x.livre)}</b></div>` : ''}`;
  sheet(diaSemana(d), body, `<button class="btn ok" data-a="add">adicionar neste dia</button>`, (a, b) => {
    if (a === 'add') { closeSheet(true); adicionar(d); }
    if (a === 'lanc') { closeSheet(true); editarLanc(D.lanc.find(l => l.id === b.dataset.id)); }
  });
}
/* como chegamos no limite do dia */
function verLimite() {
  const H = calcHoje(); if (!H.frente) return;
  const L = (n, v, cls = '') => `<div class="row" style="padding:5px 0"><span class="sp muted">${n}</span><b class="num ${cls}">${v}</b></div>`;
  const SB = H.SB, fat = H.doMes.filter(e => e.k === 'fatura').reduce((a, e) => a - e.v, 0);
  const body = `<div class="card">
      ${L(`Conta corrente em ${diaCurto(SB.dia)}`, brl(SB.v))}
      ${H.saldo !== SB.v ? L('Lançado depois disso', (H.saldo >= SB.v ? '+ ' : '− ') + brl(Math.abs(H.saldo - SB.v)), H.saldo >= SB.v ? 'pos' : 'neg') : ''}
      ${L('Ainda vai entrar até o dia ' + H.ult, '+ ' + brl(H.receber), 'pos')}
      ${L(fat ? 'Contas e faturas até o dia ' + H.ult : 'Contas até o dia ' + H.ult, '− ' + brl(H.pagar), 'neg')}
      ${H.meta ? L(H.guardado ? `Meta: falta guardar (já guardou ${brl(H.guardado)})` : 'Meta de poupança', '− ' + brl(H.metaFalta), 'neg') : ''}
      <div style="border-top:1px solid var(--ln);margin-top:6px;padding-top:6px">${L(`Livre ÷ ${H.restam} ${H.restam === 1 ? 'dia' : 'dias'}`, brl(H.porDia), H.porDia < 0 ? 'neg' : '')}</div></div>
    <p class="muted" style="margin:0 4px">As faturas do cartão entram no dia do vencimento, com o valor que o banco mostra mais as compras lançadas depois.</p>`;
  sheet('limite do dia', body, `<button class="btn g" data-a="saldo">ajustar saldo</button>`, a => { if (a === 'saldo') { closeSheet(true); ajustarSaldo(); } });
}

/* ---------- totais do mês ---------- */
function totaisMes(mes) {
  const L = vivos(D.lanc).filter(l => mesDe(l.data) === mes), M = contaMes(mes), hoje = hojeISO();
  const soma = f => L.filter(f).reduce((a, l) => a + (parcelado(l) ? parcela(l, 1) : l.v), 0);
  const en = M.receitas, ec = soma(l => l.tipo === 'economia');
  const di = soma(l => l.tipo === 'gasto' && !l.saida && !parcelado(l));
  const sa = M.fixasRec + soma(l => l.tipo === 'gasto' && l.saida && !parcelado(l)) + M.fixasParc;
  const cc = soma(ehCartao);
  const decorridos = mes < mesDe(hoje) ? ultimoDia(mes) : mes > mesDe(hoje) ? 0 : +hoje.slice(8);
  return { L, M, en, sa, di, ec, cc, decorridos };
}
function renderTotais() {
  const mes = MES, T = totaisMes(mes), M = T.M, hoje = hojeISO();
  const perf = T.en - T.sa - T.di - T.ec, custo = T.sa + T.di;
  const pct = M.meta ? Math.round(T.ec * 100 / M.meta) : (T.en ? Math.round(T.ec * 100 / T.en) : 0);
  const media = T.decorridos ? T.di / T.decorridos : 0, pd = prevDiario();
  const linha = (nome, form, v, sub, a = '') => `<button class="tl" ${a}><span class="tx"><b>${nome}</b><span class="fm">${form}</span></span><span class="v"><b class="num">${v}</b><small>${sub}</small></span></button>`;
  let h = `<div class="sec">cálculos do mês</div>
    ${linha('performance', `${bola('en', 'sm')}−${bola('sa', 'sm')}−${bola('di', 'sm')}−${bola('ec', 'sm')}`, brl(perf), perf > 0 ? 'positivo' : perf < 0 ? 'negativo' : 'zerado')}
    ${linha('economizado', `${bola('ec', 'sm')}<span class="eb"><i style="width:${Math.min(100, Math.max(0, pct))}%"></i></span>${M.meta ? 'meta' : ''}`, pct + '%', T.ec ? brl(T.ec) + ' guardado' : 'nada guardado', 'data-a="meta"')}
    ${linha('custo de vida', `${bola('sa', 'sm')}+${bola('di', 'sm')}`, brl(custo), custo ? '' : 'zerado')}
    ${linha('diário médio', `${bola('di', 'sm')}/${T.decorridos || ultimoDia(mes)}`, brl(media), pd != null ? `previsão ${brl(pd)}` : '', 'data-a="diario"')}`;
  if (mes === mesDe(hoje) && saldoBase()) {
    const H = calcHoje(), fim = H.sobra - H.meta;
    h += linha('fim do mês', 'no ritmo atual', brl(H.sobra), H.sobra >= 0 ? (H.meta ? (fim >= 0 ? 'meta garantida' : `faltam ${brl(-fim)} da meta`) : 'vai sobrar') : 'vai faltar', 'data-a="limite"');
  }
  h += `<div class="sec">movimentações do mês</div>
    ${[['en', T.en], ['sa', T.sa], ['di', T.di], ['ec', T.ec], ['cc', T.cc]].map(([k, v]) => `<button class="tl mv" data-a="lista" data-k="${k}">${bola(k)}<span class="tx"><b>${TP[k][1]}</b></span><span class="v"><b class="num">${brl(v)}</b></span></button>`).join('')}
    <button class="tl mv" data-a="lista" data-k="todas"><i class="tb to">⁘</i><span class="tx"><b>ver todas</b></span></button>`;
  const restam = mes === mesDe(hoje) ? ultimoDia(mes) - +hoje.slice(8) + 1 : mes > mesDe(hoje) ? ultimoDia(mes) : 0;
  if (restam) {
    const P2 = projecao(mes), dv = pd != null ? pd : (P2 ? P2.diario : 0);
    h += `<div class="sec">previsão de diários do mês</div>
      <button class="tl mv" data-a="diario"><i class="tb di pr">D</i><span class="tx"><b>previsão de diário ×${restam}</b></span><span class="v"><b class="num">${brl(dv * restam)}</b></span></button>`;
  }
  /* gasto por categoria */
  const cats = {};
  for (const l of T.L.filter(l => l.tipo === 'gasto')) cats[l.cat || 'outros'] = (cats[l.cat || 'outros'] || 0) + (parcelado(l) ? parcela(l, 1) : l.v);
  const cs = Object.entries(cats).sort((a, b) => b[1] - a[1]);
  if (cs.length) {
    const max = cs[0][1];
    h += `<div class="sec">gastos por categoria</div><div class="pad">${cs.map(([k, v]) => `<div class="cbar"><span class="nm">${esc(catNome(k))}</span><span class="tr"><i style="width:${v * 100 / max}%"></i></span><span class="vv num">${brl(v)}</span></div>`).join('')}</div>`;
  }
  $('#main').innerHTML = h;
}
function verLista(k) {
  const T = totaisMes(MES), M = T.M;
  let L = T.L;
  if (k === 'en') L = L.filter(l => l.tipo === 'receita');
  else if (k === 'sa') L = L.filter(l => l.tipo === 'gasto' && l.saida);
  else if (k === 'di') L = L.filter(l => l.tipo === 'gasto' && !l.saida);
  else if (k === 'ec') L = L.filter(l => l.tipo === 'economia');
  else if (k === 'cc') L = L.filter(ehCartao);
  let body = L.length ? `<div class="card list">${L.sort(ordemLanc).map(l => itemLanc(l)).join('')}</div>` : '';
  const recs = recAtivos(MES).filter(r => (k === 'en' && r.tipo === 'receita') || (k === 'sa' && r.tipo === 'fixa') || (k === 'todas'));
  if (recs.length) body += `<div class="sec" style="margin:14px 4px 6px">${k === 'en' ? 'entradas de todo mês' : 'contas fixas'}</div><div class="card list">${recs.map(r => { const mk = marcDe(r.id, MES); return `<button class="it" data-a="marc" data-id="${r.id}_${MES}">${bola(r.tipo === 'receita' ? 'en' : r.cartao ? 'cc' : 'sa')}<span class="tx"><b>${esc(r.nome)}</b><span>dia ${r.dia} · ${mk && mk.ok ? (r.tipo === 'receita' ? 'recebido' : 'pago') : 'previsto'}</span></span><span class="v num">${brl(valorRec(r, MES))}</span></button>`; }).join('')}</div>`;
  if ((k === 'sa' || k === 'todas') && M.parcelas.length) body += `<div class="sec" style="margin:14px 4px 6px">parcelas do cartão</div><div class="card list">${M.parcelas.map(p => itemLanc(p.l, `parcela ${p.k} de ${p.l.parc}`, p.v)).join('')}</div>`;
  if (!body) body = '<div class="empty">Nada neste mês.</div>';
  sheet(k === 'todas' ? 'todas de ' + mesCurto(MES) : TP[k][1], body, '', (a, b) => {
    if (a === 'lanc') { closeSheet(true); editarLanc(D.lanc.find(l => l.id === b.dataset.id)); }
    if (a === 'marc') { closeSheet(true); editarMarc(b.dataset.id); }
  });
}

/* ---------- contas: entradas e contas de todo mês, cartões ---------- */
function renderContas() {
  const mes = MES, hoje = hojeISO(), M = contaMes(mes);
  const recs = recAtivos(mes).sort((a, b) => (a.dia || 0) - (b.dia || 0));
  const linha = r => {
    const m = marcDe(r.id, mes), ok = m && m.ok, v = valorRec(r, mes);
    const data = dataNoMes(mes, r.dia), atras = !ok && data < hoje;
    const st = r.tipo === 'receita' ? (ok ? '<span class="pill ok">recebido</span>' : '<span class="pill">previsto</span>') : (ok ? '<span class="pill ok">pago</span>' : atras ? '<span class="pill bad">atrasado</span>' : '<span class="pill">a pagar</span>');
    return `<button class="it" data-a="marc" data-id="${r.id}_${mes}">${bola(r.tipo === 'receita' ? 'en' : r.cartao ? 'cc' : 'sa')}<span class="tx"><b>${esc(r.nome)}</b><span>dia ${r.dia || 1}${r.cartao ? ' · no cartão' : ''} ${st}</span></span><span class="v num">${brl(v)}${m && m.v != null && m.v !== r.v ? `<small>previsto ${brl(r.v)}</small>` : ''}</span></button>`;
  };
  const ent = recs.filter(r => r.tipo === 'receita'), fix = recs.filter(r => r.tipo === 'fixa');
  let h = `<div class="sec">entradas de todo mês<button data-a="nova-rec" data-t="receita">+ entrada</button></div>
    ${ent.length ? `<div class="list pad">${ent.map(linha).join('')}</div>` : `<div class="empty">Cadastre os salários e outras entradas de todo mês.</div>`}
    <div class="sec">contas fixas<button data-a="nova-rec" data-t="fixa">+ fixa</button></div>
    ${fix.length ? `<div class="list pad">${fix.map(linha).join('')}</div>` : `<div class="empty">Aluguel, escola, luz, internet, assinaturas…</div>`}`;
  if (M.fixasParc) h += `<p class="muted pad">Mais ${brl(M.fixasParc)} de parcelas de cartão que caem neste mês.</p>`;
  /* cartões: fatura com vencimento neste mês */
  const SB = saldoBase() || { v: 0, dia: hoje, ids: [] };
  const X = movimentos(SB, somaMes(mes, 1)), bk = D.cfg.find(c => c.id === 'banco') || {};
  const fats = faturas(mes);
  h += `<div class="sec">cartões e faturas<button data-a="novo-cartao">+ cartão</button></div>`;
  h += fats.length ? `<div class="list pad">${fats.map(f => {
    const lb = X.fats[f.c.id], cb = (bk.contas || []).find(c => c.cartao === f.c.id);
    const rb = lb && lb.find(x => mesDe(x.data) === mes);   // cada fatura aparece só no mês em que vence
    if (lb && !rb) return `<button class="it" data-a="cartao" data-id="${f.c.id}">${bola('cc')}<span class="tx"><b>${esc(f.c.nome)}</b><span>sem fatura com vencimento neste mês</span></span></button>`;
    const v = rb ? rb.v : f.v, venc = rb ? rb.data : f.vence;
    const sub = rb ? (rb.aberta ? `aberta · banco ${brl(cb.aberto || 0)}${rb.v !== (cb.aberto || 0) ? ` + lançadas ${brl(rb.v - (cb.aberto || 0))}` : ''}` : 'fechada') : `${f.n} ${f.n === 1 ? 'compra' : 'compras'}`;
    return `<button class="it" data-a="cartao" data-id="${f.c.id}">${bola('cc')}<span class="tx"><b>${esc(f.c.nome)}</b><span>vence ${diaCurto(venc)} · ${sub}</span></span><span class="v num">${brl(v)}<small>fatura</small></span></button>`;
  }).join('')}</div>
    <p class="muted pad">Compras no cartão contam no dia (diário ou saída) e a fatura sai da conta no vencimento.${bk.ultima ? ` O banco ajusta o valor da fatura aberta duas vezes por dia (último: ${diaCurto(isoDia(new Date(bk.ultima)))} às ${pad(new Date(bk.ultima).getHours())}:${pad(new Date(bk.ultima).getMinutes())}).` : ''}</p>` : `<div class="empty">Cadastre os cartões para ver a fatura de cada mês.</div>`;
  $('#main').innerHTML = h;
}

/* ---------- menu ---------- */
function renderMenu() {
  const c = cfg(), lix = lixeira(), pd = prevDiario(), SB = saldoBase();
  const item = (a, nome, sub, dir = '') => `<button class="tl mn" data-a="${a}"><span class="tx"><b>${nome}</b>${sub ? `<span class="fm">${sub}</span>` : ''}</span><span class="v">${dir}<i class="chev">›</i></span></button>`;
  let h = `<div class="sec">previsão</div>
    ${item('saldo', 'saldo da conta corrente', SB ? `informado em ${diaCurto(SB.dia)}` : 'ainda não informado', SB ? `<b class="num">${brl(SB.v)}</b>` : '')}
    ${item('diario', 'previsão de diário', pd != null ? `${prevItens().length} ${prevItens().length === 1 ? 'item' : 'itens'} ÷ 30` : 'gastos do mês aproximados ÷ 30', pd != null ? `<b class="num">${brl(pd)}</b>` : '')}
    ${item('meta', 'meta de poupança', 'sai do livre antes do limite do dia', `<b class="num">${c.metaPct ? c.metaPct + '%' : c.meta ? brl(c.meta) : '—'}</b>`)}
    <div class="sec">lançar</div>
    ${item('prints', 'ler prints ou colar texto', 'vários lançamentos de uma vez')}`;
  if (S.mode === 'cloud') {
    const cs = S.casa;
    h += `<div class="sec">nossa casa</div><div class="pad"><b>${esc(cs.nome)}</b><div class="muted">${(cs.membros || []).map(u => esc(nomeDe(u) || '?')).join(' e ')}</div>
      <p class="muted" style="margin:12px 0 4px">Código da casa. Com ele a outra pessoa entra, e vocês entram de novo se trocarem de celular.</p>
      <div class="code">${esc(cs.id)}</div>
      <button class="btn ok full" data-a="convidar">Enviar convite</button>
      <button class="btn g full" style="margin-top:8px" data-a="copiar">Copiar código</button></div>
      ${item('sair', 'sair deste celular', esc(S.me.nome) + ' · tenha o código guardado')}`;
  }
  const bk = D.cfg.find(c => c.id === 'banco');
  if (bk) {
    const q = new Date(bk.ultima);
    h += `<div class="sec">bancos</div><div class="list pad">${(bk.contas || []).filter(a => a.tipo === 'CREDIT').map(a => `<div class="it">${bola('cc')}<span class="tx"><b>${esc(a.nome)}</b><span>fatura aberta${a.venceAberto ? `, vence ${diaCurto(a.venceAberto)}` : ''}${a.ateCompra ? ` · compras até ${diaCurto(a.ateCompra)}` : ''}</span></span><span class="v num">${a.aberto != null ? brl(a.aberto) : '—'}</span></div>`).join('')}</div>
      <p class="muted pad">O banco só ajusta o valor das faturas; gastos e saldo são lançados aqui. Atualizado em ${diaCurto(isoDia(q))} às ${pad(q.getHours())}:${pad(q.getMinutes())}.</p>`;
  }
  h += `<div class="sec">lixeira</div><div class="list pad">${lix.length ? lix.map(([col, x]) => `<div class="it">${col === 'lanc' ? bola(tipoK(x)) : bola(col === 'cartoes' ? 'cc' : 'sa')}<span class="tx"><b>${esc(x.desc || x.nome || catNome(x.cat))}</b><span>${x.v != null ? brl(x.v) + ' · ' : ''}excluído ${diaCurto(isoDia(new Date(x.delAt)))}${S.mode === 'cloud' && x.by ? ' por ' + esc(nomeDe(x.by)) : ''}</span></span><button class="btn sm g" data-a="restaurar" data-col="${col}" data-id="${x.id}">Desfazer</button></div>`).join('') : '<div class="empty">Vazia. O que for excluído fica aqui por 30 dias.</div>'}</div>
    <div class="sec">cópia dos dados</div>${item('csv', 'baixar planilha (CSV)', '')}
    <p class="foot">Finanças v${VERSION}${S.mode === 'local' ? ' · dados só neste aparelho' : ''}</p>`;
  $('#main').innerHTML = h;
}

function lixeira() {
  const lim = Date.now() - 30 * 864e5, out = [];
  for (const col of ['lanc', 'rec', 'cartoes']) for (const x of D[col]) if (x.del && (x.delAt || 0) > lim) out.push([col, x]);
  return out.sort((a, b) => b[1].delAt - a[1].delAt);
}

/* ---------- cliques na área principal ---------- */
$('#main').addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const a = b.dataset.a, id = b.dataset.id;
  if (a === 'lanc') editarLanc(D.lanc.find(l => l.id === id));
  else if (a === 'dia') verDia(b.dataset.d);
  else if (a === 'modo') { MODO_S = MODO_S === 'livre' ? 'conta' : 'livre'; localStorage.setItem('financas-modo-saldo', MODO_S); const t = $('#main').scrollTop; render(); $('#main').scrollTop = t; toast(MODO_S === 'livre' ? 'Saldo sem o cartão: já descontando as faturas que vão vencer' : 'Saldo na conta: o que estará no banco em cada dia'); }
  else if (a === 'limite') verLimite();
  else if (a === 'lista') verLista(b.dataset.k);
  else if (a === 'nova-rec') editarRec(null, b.dataset.t);
  else if (a === 'marc') editarMarc(id);
  else if (a === 'novo-cartao') editarCartao(null);
  else if (a === 'cartao') editarCartao(D.cartoes.find(c => c.id === id));
  else if (a === 'meta') editarMeta();
  else if (a === 'saldo') ajustarSaldo();
  else if (a === 'diario') editarDiario();
  else if (a === 'prints') lerPrints();
  else if (a === 'restaurar') { const x = D[b.dataset.col].find(x => x.id === id); if (x) { S.put(b.dataset.col, { ...x, del: false, delAt: null }); toast('Voltou da lixeira'); } }
  else if (a === 'copiar') { navigator.clipboard && navigator.clipboard.writeText(S.casa.id).then(() => toast('Código copiado'), () => {}); }
  else if (a === 'convidar') { convidar(); }
  else if (a === 'sair') { ST.sair().then(() => location.reload()); }
  else if (a === 'csv') baixarCSV();
});

/* + : escolher o tipo, como no app do Breno */
function adicionar(data) {
  const op = [['en', 'entrada', 'salário, freela, reembolso'], ['sa', 'saída', 'gastos fora do dia a dia, boletos, aluguel'], ['di', 'diário', 'gastos variáveis do dia a dia, compras'], ['ec', 'economia', 'reserva, investimento']];
  const body = `<div class="list">${op.map(([k, n, d]) => `<button class="tl ad" data-a="t" data-k="${k}">${bola(k, 'lg')}<span class="tx"><b>${n}</b><span class="fm">${d}</span></span></button>`).join('')}
    <button class="tl ad" data-a="prints"><i class="tb to lg">⧉</i><span class="tx"><b>ler prints ou colar texto</b><span class="fm">vários de uma vez</span></span></button></div>
    <p class="muted" style="margin:10px 4px 0;font-size:13px">Compra no cartão é diário ou saída: ligue "no cartão" e o valor também soma na fatura do cartão.</p>`;
  sheet('adicionar', body, '', (a, b) => {
    if (a === 'prints') { closeSheet(true); lerPrints(); return; }
    if (a === 't') { closeSheet(true); editarLanc(null, { k: b.dataset.k, data }); }
  });
}

/* ---------- lançar / editar gasto ou entrada ---------- */
function editarLanc(l, pre) {
  const novo = !l;
  l = l ? { ...l } : { id: uid(), tipo: 'gasto', saida: false, v: 0, desc: '', cat: '', data: (pre && pre.data) || hojeISO(), pag: 'conta', parc: 1, criado: Date.now() };
  if (novo && pre && pre.k) { l.tipo = pre.k === 'en' ? 'receita' : pre.k === 'ec' ? 'economia' : 'gasto'; l.saida = pre.k === 'sa'; }
  const cards = vivos(D.cartoes);
  const R = { k: 'nao', n: '' };   // repetir (só ao lançar)
  const REP = [['nao', 'não repete'], ['mensal', 'mensalmente'], ['semanal', 'semanalmente'], ['diario', 'diariamente'], ['parcelado', 'parcelado']];
  const NOMES = { en: 'entrada', sa: 'saída', di: 'diário', ec: 'economia' };
  const ICL = {
    desc: P('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'),
    data: P('<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
    rep: P('<rect x="3.5" y="5" width="14" height="14" rx="2.5"/><path d="M3.5 10h14M7.5 3v4M13.5 3v4"/><path d="M15 17.5a3.5 3.5 0 1 0 1-2.5"/><path d="M16 13v2.5h2.5"/>'),
    cat: P('<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8" r="1.3"/>'),
    pag: IC.cartao,
  };
  const linha = (ic, conteudo, cls = '') => `<label class="fl ${cls}"><span class="fi">${ic}</span>${conteudo}<i class="chev">⌄</i></label>`;
  const draw = () => {
    const isCard = (l.pag || '').startsWith('card:'), k = tipoK(l), gasto = l.tipo === 'gasto';
    return `<div class="vtop"><span>R$</span><input id="fv" class="num" inputmode="decimal" placeholder="0,00" value="${paraCampo(l.v)}" autocomplete="off"><button class="x" data-a="fechar" aria-label="Fechar">×</button></div>
      ${linha(bola(k), `<select id="ft">${Object.entries(NOMES).map(([kk, n]) => `<option value="${kk}" ${k === kk ? 'selected' : ''}>${n}</option>`).join('')}</select>`, 'tp')}
      <label class="fl"><span class="fi">${ICL.desc}</span><input id="fd" maxlength="80" placeholder="descrição" value="${esc(l.desc)}" autocomplete="off"></label>
      ${gasto ? linha(ICL.cat, `<select id="fc"><option value="">categoria</option>${CATS.map(([kk, n]) => `<option value="${kk}" ${l.cat === kk ? 'selected' : ''}>${n}</option>`).join('')}</select>`) : ''}
      ${gasto ? `<label class="fl sw"><span class="fi">${ICL.pag}</span><b class="fdl">no cartão</b><input id="fcc" type="checkbox" ${isCard ? 'checked' : ''}><i class="tg"></i></label>` : ''}
      ${gasto && isCard ? `<div class="fl cards">${cards.map(c => `<button class="chip ${l.pag === 'card:' + c.id ? 'on' : ''}" data-a="card" data-k="card:${c.id}">${esc(c.nome)}</button>`).join('')}<button class="chip" data-a="add-card">+ cartão</button></div>` : ''}
      ${gasto && !novo && isCard ? linha(ICL.pag, `<select id="fp">${Array.from({ length: 24 }, (_, i) => `<option value="${i + 1}" ${+l.parc === i + 1 ? 'selected' : ''}>${i === 0 ? 'à vista' : `${i + 1} parcelas`}</option>`).join('')}</select>`) : ''}
      <label class="fl"><span class="fi">${ICL.data}</span><b class="fdl">data</b><input id="fdt" type="date" value="${l.data}"></label>
      ${novo ? linha(ICL.rep, `<select id="fr">${REP.map(([kk, n]) => `<option value="${kk}" ${R.k === kk ? 'selected' : ''}>${n}</option>`).join('')}</select>`) : ''}
      ${novo && R.k !== 'nao' ? `<label class="fl"><span class="fi"></span><input id="fn" inputmode="numeric" placeholder="${{ mensal: 'quantas vezes (vazio = todo mês, sem fim)', semanal: 'quantas vezes (ex.: 4)', diario: 'quantas vezes (ex.: 7)', parcelado: 'número de parcelas (ex.: 3)' }[R.k]}" value="${R.n}"></label>
        <p class="muted fh">${{ mensal: 'Sem número, vira uma conta fixa (ou entrada) de todo mês em contas.', semanal: 'Repete o mesmo valor toda semana.', diario: 'Repete o mesmo valor todo dia.', parcelado: isCard ? 'O valor é dividido nas faturas do cartão.' : 'Divide o valor pelo número de parcelas, uma por mês.' }[R.k]}</p>` : ''}
      ${!novo && l.grp ? `<p class="muted fh">Repetição: ${l.gk} de ${l.gn}.</p>` : ''}
      <p class="muted fh">${{ di: 'Gasto do dia a dia: sai do limite do dia.', sa: 'Gasto fora do dia a dia: dividido pelos dias que faltam no mês.', en: 'Dinheiro que entrou na conta.', ec: 'Dinheiro guardado: sai da conta e conta para a meta.' }[k]}${gasto && isCard ? ' No cartão, também soma na fatura aberta (ou na seguinte, se ela já fechou).' : ''}</p>
      ${!novo && S.mode === 'cloud' ? `<p class="who">Lançado por ${esc(nomeDe(l.by) || '?')}${l.upd ? ' · alterado em ' + new Date(l.upd).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : ''}</p>` : ''}`;
  };
  const foot = () => `${novo ? '' : `<button class="btn d" data-a="excluir">${l.grp ? 'excluir este' : 'excluir'}</button>`}${!novo && l.grp && l.gk < l.gn ? '<button class="btn d" data-a="excluir-prox">e os próximos</button>' : ''}<button class="btn tbtn ${tipoK(l)}" data-a="salvar">${novo ? 'adicionar ' + NOMES[tipoK(l)] : 'salvar'}</button>`;
  const ler = s => {
    l.v = centavos(s.querySelector('#fv').value);
    l.desc = s.querySelector('#fd').value.trim();
    l.data = s.querySelector('#fdt').value || hojeISO();
    const t = s.querySelector('#ft').value; l.tipo = t === 'en' ? 'receita' : t === 'ec' ? 'economia' : 'gasto'; l.saida = t === 'sa';
    const fc = s.querySelector('#fc'); if (fc) l.cat = fc.value;
    const fcc = s.querySelector('#fcc');
    if (fcc) { if (!fcc.checked) l.pag = 'conta'; else if (!(l.pag || '').startsWith('card:')) l.pag = ultimoCartao(); }
    const fp = s.querySelector('#fp'); l.parc = fp ? +fp.value : (l.parc || 1);
    const fr = s.querySelector('#fr'); if (fr) R.k = fr.value;
    const fn = s.querySelector('#fn'); if (fn) R.n = fn.value.replace(/\D/g, '');
  };
  const redesenhar = s => { const bd = s.querySelector('.bd'), top = bd.scrollTop; bd.innerHTML = draw(); bd.scrollTop = top; s.querySelector('.ft').innerHTML = foot(); };
  const s = sheet(null, draw(), foot(), (a, b, s) => {
    if (a === 'salvar') {
      ler(s);
      if (!l.v) { s.querySelector('#fv').focus(); return toast('Digite o valor'); }
      if (l.tipo === 'gasto' && !l.cat) l.cat = 'outros';
      if (l.tipo === 'receita' || l.tipo === 'economia') { l.cat = ''; l.pag = ''; l.parc = 1; l.saida = false; }
      if (!(l.pag || '').startsWith('card:')) l.parc = 1;
      if (l.tipo === 'gasto' && (l.pag || '').startsWith('card:')) localStorage.setItem('financas-ultimo-cartao', l.pag);
      if (l.tipo === 'gasto' && (l.pag || '').startsWith('card:') && !cartao(l.pag.slice(5))) { return toast('Escolha o cartão'); }
      if (novo && R.k !== 'nao') {
        const n = Math.min(R.k === 'diario' ? 90 : 60, +R.n || 0);
        if (R.k === 'parcelado' && n < 2) { s.querySelector('#fn').focus(); return toast('Diga em quantas parcelas'); }
        if (R.k !== 'mensal' && R.k !== 'parcelado' && n < 2) { s.querySelector('#fn').focus(); return toast('Diga quantas vezes'); }
        repetir(l, R.k, n); closeSheet(); toast('Lançado com repetição'); return;
      }
      S.put('lanc', l); closeSheet(); toast(novo ? 'Lançado' : 'Salvo');
      return;
    }
    if (a === 'excluir-prox') {
      const prox = vivos(D.lanc).filter(x => x.grp === l.grp && x.gk >= l.gk);
      S.bulk(prox.map(x => ['lanc', { ...x, del: true, delAt: Date.now() }])); closeSheet(); toast(`${prox.length} excluídos. Dá para desfazer no menu › lixeira`); return;
    }
    if (a === 'excluir') { S.put('lanc', { ...l, del: true, delAt: Date.now() }); closeSheet(); toast('Excluído. Dá para desfazer no menu › lixeira'); return; }
    if (a === 'add-card') { closeSheet(true); editarCartao(null); return; }
    if (a === 'card') { ler(s); l.pag = b.dataset.k; redesenhar(s); }
  });
  s.classList.add('form');
  s.addEventListener('change', e => {
    if (['ft', 'fr', 'fcc'].includes(e.target.id)) { ler(s); redesenhar(s); }
  });
  if (novo) setTimeout(() => s.querySelector('#fv').focus(), 320);
}
/* cria as repetições de um lançamento novo */
function repetir(l, k, n) {
  const card = (l.pag || '').startsWith('card:');
  if (k === 'parcelado' && card) { S.put('lanc', { ...l, parc: n }); return; }   // cartão: parcelas nas faturas
  if (k === 'mensal' && !n) {   // sem fim: vira conta fixa ou entrada do mês, a partir do mês que vem
    S.put('lanc', l);
    const r = { id: uid(), tipo: l.tipo === 'receita' ? 'receita' : 'fixa', nome: l.desc || (l.tipo === 'economia' ? 'Economia' : catNome(l.cat)), v: l.v, dia: +l.data.slice(8, 10), cat: l.cat || '', ini: somaMes(mesDe(l.data), 1), fim: '' };
    if (card) r.cartao = l.pag.slice(5);
    S.put('rec', r); return;
  }
  const grp = uid(), itens = [];
  for (let i = 0; i < n; i++) {
    let data = l.data;
    if (k === 'semanal') data = diaMais(l.data, 7 * i);
    else if (k === 'diario') data = diaMais(l.data, i);
    else data = dataNoMes(somaMes(mesDe(l.data), i), +l.data.slice(8, 10));
    const v = k === 'parcelado' ? parcela({ v: l.v, parc: n }, i + 1) : l.v;
    const desc = k === 'parcelado' ? `${l.desc || catNome(l.cat)} (${i + 1}/${n})` : l.desc;
    itens.push(['lanc', { ...l, id: i ? uid() : l.id, data, v, desc, grp, gk: i + 1, gn: n, parc: 1, criado: Date.now() + i }]);
  }
  S.bulk(itens);
}
/* ---------- lançar a partir de prints (notificações, fatura) ou texto colado ---------- */
const OCR_JS = 'https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/tesseract.min.js';
let OCR = null;   // worker do Tesseract, criado na primeira vez (baixa ~3 MB, depois fica no aparelho)
function carregarScript(src) {
  return new Promise((ok, erro) => { if (window.Tesseract) return ok(); const t = document.createElement('script'); t.src = src; t.onload = ok; t.onerror = () => erro(new Error('sem internet')); document.head.append(t); });
}
async function ocr(arquivo, aviso) {
  if (!OCR) { aviso('Preparando a leitura (só na primeira vez)...'); await carregarScript(OCR_JS); OCR = await window.Tesseract.createWorker('por'); }
  const { data } = await OCR.recognize(arquivo);
  return data.text || '';
}
function lerPrints() {
  const body = `<p class="muted" style="margin:0 2px 12px">Escolha prints de notificações do banco ou da fatura. A leitura acontece no próprio celular; as imagens não saem dele. Depois você confere tudo antes de lançar.</p>
    <label class="btn ok full" style="display:grid;place-items:center">Escolher prints<input id="pf" type="file" accept="image/*" multiple hidden></label>
    <div id="pst" class="muted" style="margin:10px 2px;min-height:20px"></div>
    <label class="f" for="pt">Ou cole o texto</label><textarea id="pt" rows="5" placeholder="No iPhone: abra o print, toque e segure no texto, Selecionar Tudo, Copiar, e cole aqui." style="width:100%;border:1px solid var(--ln2);border-radius:14px;padding:12px;font:inherit;background:var(--card)"></textarea>
    <button class="btn g full" data-a="ler-texto" style="margin-top:8px">Ler texto colado</button>`;
  const s = sheet('Lançar de prints', body, '', (a, b, s) => {
    if (a === 'ler-texto') { const t = s.querySelector('#pt').value; const it = lerTexto(t, hojeISO()); if (!it.length) return toast('Não achei valores nesse texto'); closeSheet(true); revisarLote(it); }
  });
  s.querySelector('#pf').addEventListener('change', async e => {
    const fs = [...e.target.files]; if (!fs.length) return;
    const st = s.querySelector('#pst'), aviso = t => { st.textContent = t; };
    let texto = '';
    try {
      for (let i = 0; i < fs.length; i++) { aviso(`Lendo ${i + 1} de ${fs.length}...`); texto += '\n\n' + await ocr(fs[i], aviso); }
    } catch (err) { aviso('Não consegui ler agora (precisa de internet na primeira vez). Tente de novo ou cole o texto.'); return; }
    const it = lerTexto(texto, hojeISO());
    if (!it.length) { aviso('Não achei valores nesses prints. Tente colar o texto.'); return; }
    closeSheet(true); revisarLote(it);
  });
}
function revisarLote(itens) {
  const cards = vivos(D.cartoes), L = vivos(D.lanc);
  const cartaoDe = f4 => f4 ? cards.find(c => String(c.nome).includes(f4)) : null;
  const vistos = [];
  const rows = itens.map(x => {
    let pag = x.pag === 'card' ? (cartaoDe(x.final4) || (cards.length === 1 ? cards[0] : null)) : null;
    pag = pag ? 'card:' + pag.id : x.pag === 'card' ? (cards[0] ? 'card:' + cards[0].id : 'pix') : x.pag || (x.final4 ? 'pix' : ultimoPag());
    const dia = t => new Date(t + 'T12:00').getTime();
    const rep = L.find(l => l.v === x.v && l.tipo === (x.tipo === 'receita' ? 'receita' : 'gasto') && Math.abs(dia(l.data) - dia(x.data)) <= 3 * 864e5)
      || vistos.find(o => o.v === x.v && o.data === x.data && o.desc === x.desc);
    vistos.push(x);
    const nota = rep ? 'parece já lançado' : x.parcela ? `parcela ${x.parcela}` : x.estorno ? 'estorno' : '';
    return { ...x, pag: x.tipo === 'receita' ? '' : pag, t: x.tipo === 'receita' ? 'entrada' : 'diario', ok: !nota, nota };
  });
  const opPag = r => [['pix', 'Pix'], ['debito', 'Débito'], ['dinheiro', 'Dinheiro'], ...cards.map(c => ['card:' + c.id, c.nome])].map(([k, n]) => `<option value="${k}" ${r.pag === k ? 'selected' : ''}>${esc(n)}</option>`).join('');
  const draw = () => `<p class="muted" style="margin:0 2px 10px">Confira e ajuste. Só os marcados serão lançados.</p>
    <div class="row" style="gap:8px;margin-bottom:6px"><span class="sp muted">Mudar a forma de pagar de todos</span><select id="lpall" style="border:1px solid var(--ln2);border-radius:10px;padding:8px;font:inherit;background:var(--card);max-width:55%"><option value="">escolher...</option>${opPag({ pag: '' })}</select></div>
    ${rows.map((r, i) => `<div class="lote ${r.ok ? '' : 'off'}" data-i="${i}">
      <label class="ck"><input type="checkbox" class="lk" ${r.ok ? 'checked' : ''}></label>
      <div class="lc">
        <div class="l1"><input class="ld" value="${esc(r.desc)}" maxlength="60"><input class="lv money num" inputmode="decimal" value="${paraCampo(r.v)}"></div>
        <div class="l2"><input class="ldt" type="date" value="${r.data}"><select class="lt">${TIPOS.map(([k, n]) => `<option value="${k}" ${r.t === k ? 'selected' : ''}>${n}</option>`).join('')}</select>${r.t === 'entrada' || r.t === 'economia' ? '' : `<select class="lp">${opPag(r)}</select>`}</div>
        ${r.nota ? `<div class="ln">${esc(r.nota)}</div>` : ''}
      </div></div>`).join('')}`;
  const ler = s => s.querySelectorAll('.lote').forEach(el => {
    const r = rows[+el.dataset.i];
    r.ok = el.querySelector('.lk').checked; r.desc = el.querySelector('.ld').value.trim(); r.v = centavos(el.querySelector('.lv').value);
    r.data = el.querySelector('.ldt').value || r.data; r.t = el.querySelector('.lt').value; const lp = el.querySelector('.lp'); if (lp) r.pag = lp.value;
  });
  const foot = () => `<button class="btn ok" data-a="lancar">Lançar ${rows.filter(r => r.ok).length}</button>`;
  const s = sheet(`${rows.length} ${rows.length === 1 ? 'lançamento encontrado' : 'lançamentos encontrados'}`, draw(), foot(), (a, b, s) => {
    if (a !== 'lancar') return;
    ler(s);
    const sel = rows.filter(r => r.ok && r.v);
    if (!sel.length) return toast('Nada marcado');
    S.bulk(sel.map((r, i) => {
      const tipo = r.t === 'entrada' ? 'receita' : r.t === 'economia' ? 'economia' : 'gasto';
      const l = { id: uid(), tipo, saida: r.t === 'saida', v: r.v, desc: r.desc, cat: tipo === 'gasto' ? 'outros' : '', data: r.data, pag: tipo === 'gasto' ? r.pag : '', parc: 1, criado: Date.now() + i };
      return ['lanc', l];
    }));
    closeSheet(); toast(`${sel.length} lançados`);
  });
  s.addEventListener('change', e => {
    if (e.target.id === 'lpall') { ler(s); if (e.target.value) rows.forEach(r => { if (r.t !== 'entrada' && r.t !== 'economia') r.pag = e.target.value; }); const bd = s.querySelector('.bd'), top = bd.scrollTop; bd.innerHTML = draw(); bd.scrollTop = top; return; }
    if (!e.target.closest('.lote')) return;
    ler(s);
    if (e.target.classList.contains('lk')) e.target.closest('.lote').classList.toggle('off', !e.target.checked);
    if (e.target.classList.contains('lt')) { const bd = s.querySelector('.bd'), top = bd.scrollTop; bd.innerHTML = draw(); bd.scrollTop = top; }
    s.querySelector('.ft').innerHTML = foot();
  });
}
function ultimoCartao() {
  const p = localStorage.getItem('financas-ultimo-cartao') || '', cs = vivos(D.cartoes);
  return cs.some(c => 'card:' + c.id === p) ? p : cs.length ? 'card:' + cs[0].id : 'card:';
}
function ultimoPag() {
  const p = localStorage.getItem('financas-ultimo-pag') || 'pix';
  if (p.startsWith('card:') && !vivos(D.cartoes).some(c => 'card:' + c.id === p)) return 'pix';
  return p;
}

/* ---------- entradas e contas fixas que se repetem ---------- */
function editarRec(r, tipo) {
  const novo = !r;
  r = r ? { ...r } : { id: uid(), tipo, nome: '', v: 0, dia: 5, cat: tipo === 'fixa' ? 'contas' : '', ini: MES, fim: '' };
  const body = `<label class="f" for="rn">Nome</label><input id="rn" maxlength="60" placeholder="${r.tipo === 'receita' ? 'Ex.: Salário Douglas' : 'Ex.: Aluguel'}" value="${esc(r.nome)}">
    <label class="f" for="rv">Valor por mês</label><input id="rv" class="money num" inputmode="decimal" placeholder="0,00" value="${paraCampo(r.v)}">
    <div class="grid2"><div><label class="f" for="rd">${r.tipo === 'receita' ? 'Dia que cai' : 'Dia do vencimento'}</label><input id="rd" inputmode="numeric" value="${r.dia}"></div>
    <div><label class="f" for="ri">A partir de</label><input id="ri" type="month" value="${r.ini}"></div></div>
    ${r.tipo === 'fixa' ? `<label class="f">Categoria</label><div class="chips">${CATS.map(([k, n]) => `<button class="chip ${r.cat === k ? 'on' : ''}" data-a="cat" data-k="${k}">${n}</button>`).join('')}</div>` : ''}
    <label class="f" for="rf">Até (deixe vazio se não tem fim)</label><input id="rf" type="month" value="${r.fim || ''}">`;
  const foot = `${novo ? '' : '<button class="btn d" data-a="excluir">Excluir</button>'}<button class="btn ok" data-a="salvar">Salvar</button>`;
  sheet(novo ? (r.tipo === 'receita' ? 'Nova entrada do mês' : 'Nova conta fixa') : 'Editar', body, foot, (a, b, s) => {
    if (a === 'cat') { r.cat = b.dataset.k; s.querySelectorAll('[data-a=cat]').forEach(x => x.classList.toggle('on', x === b)); return; }
    if (a === 'excluir') { S.put('rec', { ...r, del: true, delAt: Date.now() }); closeSheet(); toast('Excluído. Dá para desfazer no menu › lixeira'); return; }
    if (a === 'salvar') {
      r.nome = s.querySelector('#rn').value.trim(); r.v = centavos(s.querySelector('#rv').value);
      r.dia = Math.min(31, Math.max(1, parseInt(s.querySelector('#rd').value) || 1));
      r.ini = s.querySelector('#ri').value || MES; r.fim = s.querySelector('#rf').value || '';
      if (!r.nome) return toast('Dê um nome');
      if (!r.v) return toast('Digite o valor');
      S.put('rec', r); closeSheet(); toast('Salvo');
    }
  });
}

/* marcar pago/recebido e ajustar o valor deste mês */
function editarMarc(mid) {
  const i = mid.lastIndexOf('_'), recId = mid.slice(0, i), mes = mid.slice(i + 1);
  const r = D.rec.find(x => x.id === recId); if (!r) return;
  const m = marcDe(recId, mes) || { id: mid, rec: recId, mes, ok: false };
  const rec = r.tipo === 'receita';
  const body = `<p class="muted" style="margin-top:0">${nomeMes(mes)} · previsto ${brl(r.v)} no dia ${r.dia}</p>
    <label class="f" for="mv">Valor deste mês</label><input id="mv" class="money num" inputmode="decimal" value="${paraCampo(m.v != null ? m.v : r.v)}">
    <button class="btn ${m.ok ? 'g' : 'ok'} full" style="margin-top:14px" data-a="ok">${m.ok ? (rec ? 'Marcar como não recebido' : 'Marcar como não pago') : (rec ? 'Recebido' : 'Pago')}</button>`;
  sheet(r.nome, body, `<button class="btn g" data-a="editar">Editar a conta</button><button class="btn" data-a="salvar">Salvar valor</button>`, (a, b, s) => {
    const v = centavos(s.querySelector('#mv').value);
    const val = v && v !== r.v ? v : null;
    if (a === 'ok') { S.put('marc', { ...m, v: val, ok: !m.ok }); closeSheet(); toast(m.ok ? 'Desmarcado' : rec ? 'Marcado como recebido' : 'Marcado como pago'); }
    if (a === 'salvar') { S.put('marc', { ...m, v: val }); closeSheet(); toast('Salvo'); }
    if (a === 'editar') { closeSheet(true); editarRec(r); }
  });
}

/* ---------- cartões ---------- */
function editarCartao(c) {
  const novo = !c;
  c = c ? { ...c } : { id: uid(), nome: '', fecha: 1, vence: 10 };
  const body = `<label class="f" for="cn">Nome</label><input id="cn" maxlength="30" placeholder="Ex.: Nubank Douglas" value="${esc(c.nome)}">
    <div class="grid2"><div><label class="f" for="cf">Dia que fecha</label><input id="cf" inputmode="numeric" value="${c.fecha}"></div><div><label class="f" for="cv">Dia que vence</label><input id="cv" inputmode="numeric" value="${c.vence}"></div></div>
    <p class="muted">Compras feitas no dia do fechamento ou depois vão para a fatura seguinte.</p>`;
  sheet(novo ? 'Novo cartão' : 'Editar cartão', body, `${novo ? '' : '<button class="btn d" data-a="excluir">Excluir</button>'}<button class="btn ok" data-a="salvar">Salvar</button>`, (a, b, s) => {
    if (a === 'excluir') { S.put('cartoes', { ...c, del: true, delAt: Date.now() }); closeSheet(); toast('Cartão excluído'); return; }
    if (a === 'salvar') {
      c.nome = s.querySelector('#cn').value.trim();
      c.fecha = Math.min(31, Math.max(1, parseInt(s.querySelector('#cf').value) || 1));
      c.vence = Math.min(31, Math.max(1, parseInt(s.querySelector('#cv').value) || 1));
      if (!c.nome) return toast('Dê um nome ao cartão');
      S.put('cartoes', c); closeSheet(); toast('Cartão salvo');
    }
  });
}

function ajustarSaldo() {
  const SB = saldoBase();
  const body = `<label class="f" for="sv">Quanto vocês têm hoje</label><input id="sv" class="money num" inputmode="decimal" placeholder="0,00" value="${SB ? paraCampo(Math.max(0, Math.round(SB.v))) : ''}">
    <p class="muted">Some o que tem hoje na conta corrente dos dois. O cartão não entra aqui: a fatura entra no dia do vencimento. Os gastos de hoje que já estão lançados continuam contando no dia. Na próxima atualização dos bancos, o saldo automático volta a valer.</p>`;
  sheet('Ajustar saldo', body, '<button class="btn ok" data-a="salvar">Salvar</button>', (a, b, s) => {
    if (a !== 'salvar') return;
    const raw = s.querySelector('#sv').value.trim(), neg = raw.startsWith('-');
    const v = centavos(raw.replace('-', '')) * (neg ? -1 : 1);
    if (!raw) { s.querySelector('#sv').focus(); return toast('Digite o saldo'); }
    const hoje = hojeISO();
    S.put('cfg', { ...cfg(), saldoManual: { v, dia: hoje, ids: vivos(D.lanc).filter(l => l.data === hoje).map(l => l.id), ts: Date.now() } });
    closeSheet(); toast('Saldo ajustado');
  });
}
function editarDiario() {
  const c = { ...cfg() }, H = calcHoje();
  let itens = (c.prevDiario && c.prevDiario.length ? c.prevDiario : [['Mercado'], ['Gasolina'], ['Restaurantes'], ['Lazer']].map(([nome]) => ({ nome, v: 0 }))).map(x => ({ ...x }));
  const ler = s => { s.querySelectorAll('.pdi').forEach((r, i) => { itens[i].nome = r.querySelector('.pn').value.trim(); itens[i].v = centavos(r.querySelector('.pv').value); }); };
  const draw = () => {
    const tot = itens.reduce((a, x) => a + (x.v || 0), 0);
    return `<p class="muted" style="margin:0 2px 10px">Quanto vocês gastam por mês, mais ou menos, em cada coisa do dia a dia. O total dividido por 30 é o gasto previsto de cada dia nos meses à frente.</p>
    ${itens.map((x, i) => `<div class="pdi" style="display:flex;gap:8px;align-items:center;margin-bottom:8px"><input class="pn" maxlength="40" placeholder="Ex.: Farmácia" value="${esc(x.nome)}" style="flex:1.3"><input class="pv money num" inputmode="decimal" placeholder="0,00" value="${x.v ? paraCampo(x.v) : ''}" style="flex:1;min-width:0;font-size:17px"><button class="x" data-a="del" data-i="${i}" aria-label="Tirar">×</button></div>`).join('')}
    <button class="btn g full" data-a="add">+ Adicionar item</button>
    <div class="row" style="padding:14px 2px 2px"><span class="sp muted">Total do mês</span><b class="num">${brl(tot)}</b></div>
    <div class="row" style="padding:4px 2px"><span class="sp"><b>Previsão de diário</b><div class="muted">${brl(tot)} ÷ 30</div></span><b class="num" style="font-size:22px">${brl(Math.round(tot / 30))}</b></div>
    <p class="muted" style="font-size:12px;margin:6px 2px 0">Sem nenhum valor, a projeção usa o limite de hoje (${brl(Math.max(0, H.porDia))}).</p>`;
  };
  sheet('Previsão de diário', draw(), '<button class="btn ok" data-a="salvar">Salvar</button>', (a, b, s) => {
    ler(s);
    if (a === 'salvar') { c.prevDiario = itens.filter(x => x.nome || x.v).map(x => ({ nome: x.nome || 'Outros', v: x.v || 0 })); delete c.diario; S.put('cfg', c); closeSheet(); toast('Previsão salva'); return; }
    if (a === 'add') itens.push({ nome: '', v: 0 });
    if (a === 'del') itens.splice(+b.dataset.i, 1);
    const bd = s.querySelector('.bd'), top = bd.scrollTop; bd.innerHTML = draw(); bd.scrollTop = top;
  });
}
function editarMeta() {
  const c = { ...cfg() };
  let modo = c.metaPct ? 'pct' : 'valor';
  const draw = () => `<div class="seg"><button data-a="modo" data-k="valor" class="${modo === 'valor' ? 'on' : ''}">Valor fixo</button><button data-a="modo" data-k="pct" class="${modo === 'pct' ? 'on' : ''}">% das entradas</button></div>
    ${modo === 'valor' ? `<label class="f" for="mt">Guardar por mês</label><input id="mt" class="money num" inputmode="decimal" placeholder="0,00" value="${paraCampo(c.meta)}">` : `<label class="f" for="mt">Porcentagem das entradas</label><input id="mt" class="money num" inputmode="decimal" placeholder="10" value="${c.metaPct || ''}">`}
    <p class="muted">Use zero para não ter meta. Dá para mudar quando quiser.</p>`;
  sheet('Meta de poupança', draw(), '<button class="btn ok" data-a="salvar">Salvar</button>', (a, b, s) => {
    if (a === 'modo') { modo = b.dataset.k; s.querySelector('.bd').innerHTML = draw(); return; }
    if (a === 'salvar') {
      const v = s.querySelector('#mt').value;
      if (modo === 'valor') { c.meta = centavos(v); c.metaPct = 0; }
      else { c.metaPct = Math.min(90, Math.max(0, Math.round(parseFloat(String(v).replace(',', '.')) || 0))); c.meta = 0; }
      S.put('cfg', c); closeSheet(); toast('Meta salva');
    }
  });
}

/* ---------- planilha ---------- */
function baixarCSV() {
  const q = s => `"${String(s ?? '').replace(/"/g, '""')}"`;
  const rows = [['data', 'tipo', 'descricao', 'categoria', 'pagamento', 'parcelas', 'valor', 'lancado_por']];
  for (const l of vivos(D.lanc).sort((a, b) => a.data < b.data ? -1 : 1)) rows.push([l.data, { diario: 'diário', saida: 'saída', entrada: 'entrada', economia: 'economia' }[tipoDe(l)], l.desc, l.tipo === 'gasto' ? catNome(l.cat) : '', pagNome(l), l.parc || 1, (l.v / 100).toFixed(2).replace('.', ','), nomeDe(l.by)]);
  rows.push([]); rows.push(['recorrentes']); rows.push(['tipo', 'nome', 'dia', 'valor', 'de', 'ate']);
  for (const r of vivos(D.rec)) rows.push([r.tipo, r.nome, r.dia, (r.v / 100).toFixed(2).replace('.', ','), r.ini, r.fim]);
  const blob = new Blob(['﻿' + rows.map(r => r.map(q).join(';')).join('\n')], { type: 'text/csv' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `financas-${hojeISO()}.csv`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/* ---------- entrada no app: login e casa (só com Firebase) ---------- */
const params = new URLSearchParams(location.search);
const EMU = params.get('emu');   /* testes: ?emu=127.0.0.1 usa os emuladores do Firebase */
async function config() {
  if (EMU) return { apiKey: 'demo', authDomain: 'demo-financas.firebaseapp.com', projectId: 'demo-financas', appId: 'demo' };
  if (params.has('local')) return null;
  try { return (await import('./firebase-config.js')).default || null; } catch (e) { return null; }
}

/* Entrada igual ao Cofrinho: sem e-mail nem senha. O código da casa é a chave.
   O aparelho fica conectado sozinho (login anônimo guardado no aparelho). */
function erroAuth(e) {
  const c = (e && e.code) || '';
  if (c.includes('network') || c.includes('unavailable')) return 'Sem internet. Tente de novo quando conectar.';
  if (c.includes('too-many')) return 'Muitas tentativas. Espere um pouco.';
  if (c.includes('operation-not-allowed') || c.includes('admin-restricted')) return 'A entrada pelo código ainda não está ligada no servidor.';
  return 'Não deu certo (' + (c || (e && e.message) || 'erro') + ').';
}

function telaEntrada(user, nomeSalvo, msg) {
  $('#title').textContent = 'Finanças'; $('#sub').textContent = '';
  $('#tabs').hidden = true; $('#hnav').hidden = true; $('#title').hidden = false;
  const cod = (params.get('c') || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  $('#main').innerHTML = `<div class="auth"><h2>Bem-vindo!</h2><p class="muted">Aqui vocês dois veem quanto ainda dá para gastar hoje.</p>
    <label class="f" for="an">Seu nome</label><input id="an" maxlength="40" autocomplete="given-name" value="${esc(nomeSalvo || '')}">
    <div class="card" style="margin-top:16px"><b>Recebeu um código?</b><p class="muted">Digite o código da casa que a outra pessoa mandou.</p>
    <input id="cc" placeholder="Código da casa" autocapitalize="characters" autocomplete="off" value="${esc(cod)}" style="text-transform:uppercase;letter-spacing:.08em">
    <button class="btn ok full" style="margin-top:10px" id="centrar">Entrar na casa</button></div>
    <div class="card"><b>Primeira vez?</b><p class="muted">Crie a casa e depois mande o código para a outra pessoa.</p>
    <button class="btn full" style="margin-top:4px" id="ccriar">Criar a casa</button></div>
    <div class="err" id="cerr">${esc(msg || '')}</div></div>`;
  const nome = () => $('#an').value.trim();
  const travar = on => { $('#centrar').disabled = on; $('#ccriar').disabled = on; };
  const pronto = async () => {
    if (!nome()) { $('#cerr').textContent = 'Digite seu nome primeiro.'; $('#an').focus(); return null; }
    $('#cerr').textContent = ''; travar(true);
    try { return user || (user = await ST.entrarAnonimo()); } catch (e) { $('#cerr').textContent = erroAuth(e); travar(false); return null; }
  };
  $('#centrar').onclick = async () => {
    const code = $('#cc').value; if (!code.trim()) { $('#cerr').textContent = 'Digite o código da casa.'; return; }
    const u = await pronto(); if (!u) return;
    try {
      const r = await ST.entrarCasa(u.uid, nome(), code);
      if (!r.ok) { $('#cerr').textContent = r.why === 'cheia' ? 'Essa casa já está cheia.' : 'Não achei essa casa. Confira o código.'; travar(false); return; }
      history.replaceState(null, '', location.pathname + (EMU ? '?emu=' + EMU : ''));
      abrirCasa(u, nome(), r.id);
    } catch (e) { $('#cerr').textContent = erroAuth(e); travar(false); }
  };
  $('#ccriar').onclick = async () => {
    const u = await pronto(); if (!u) return;
    try {
      const id = await ST.criarCasa(u.uid, nome(), 'Casa de ' + nome());
      await abrirCasa(u, nome(), id, true);
    } catch (e) { $('#cerr').textContent = erroAuth(e); travar(false); }
  };
}

async function depoisDoLogin(user) {
  const p = await ST.perfil(user.uid);
  if (!p || !p.casa) return telaEntrada(user, p && p.nome);
  abrirCasa(user, p.nome || 'Você', p.casa);
}

function convidar() {
  const code = S.casa.id;
  const link = location.origin + location.pathname + '?c=' + code;
  const txt = `Oi! Vamos cuidar do nosso dinheiro juntos no app Finanças. 💚\n\n1. Abra este link no Safari do iPhone:\n${link}\n\n2. Para virar app: toque em Compartilhar e depois em "Adicionar à Tela de Início".\n\n3. Abra o app pelo ícone, digite seu nome e este código da casa: ${code}\nDepois toque em "Entrar na casa".\n\nNão precisa de e-mail nem senha.`;
  if (navigator.share) navigator.share({ text: txt }).catch(() => {});
  else if (navigator.clipboard) navigator.clipboard.writeText(txt).then(() => toast('Convite copiado'), () => {});
}

async function abrirCasa(user, nome, casaId, nova) {
  S = ST.cloudStore(user, nome, casaId);
  /* casa nova: o que já estava só neste aparelho sobe junto */
  if (nova) {
    const L = ST.localStore(), itens = [];
    L.watch(d => { for (const c of ST.COLS) for (const x of d[c]) itens.push([c, x]); })();
    if (itens.length) { await S.bulk(itens); L.wipe(); toast('Os dados deste aparelho foram para a casa'); }
  }
  ligar();
}

let desligar = null;
function ligar() {
  if (desligar) desligar();
  desligar = S.watch((d, sy) => { D = d; SYNC = sy; render(); }, err => {
    if (err && err.code === 'permission-denied') { toast('Sem acesso a essa casa'); }
  });
}

/* o dia muda com o app aberto */
let diaAtual = hojeISO();
setInterval(() => { if (hojeISO() !== diaAtual) { diaAtual = hojeISO(); MES = mesDe(diaAtual); render(); } }, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && S) render(); });

(async function iniciar() {
  const cfgFb = await config();
  if (!cfgFb) { S = ST.localStore(); ligar(); return; }
  try {
    await ST.startCloud(cfgFb, EMU);
    const u = await ST.currentUser();
    if (!u) return telaEntrada(null);
    await depoisDoLogin(u);
  } catch (e) {
    console.error(e);
    $('#main').innerHTML = `<div class="card empty">Não consegui abrir agora. Confira a internet e abra de novo.<br><small>${esc(e && (e.code || e.message))}</small></div>`;
  }
})();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { r.update(); document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update(); }); }).catch(() => {});
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloaded || !navigator.serviceWorker.controller) return; reloaded = true; location.reload(); });
}

/* para testes */
window.__fin = { calcHoje, contaMes, faturas, mesFatura, centavos };
