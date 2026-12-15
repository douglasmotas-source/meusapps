/* Finanças do casal: quanto ainda dá para gastar hoje. */
const VERSION = '0.9.1';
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
let TAB = 'hoje';
let MES_EXT = mesDe(hojeISO());
let MES_CONTAS = mesDe(hojeISO());
let FILTRO = 'todos';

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
  const incl = l => { const d = l.bancoData || l.data; return d < SB.dia || (d === SB.dia && ids.has(l.id)); };   // lançado à mão e confirmado: vale a data do banco
  const val = l => parcelado(l) ? parcela(l, 1) : l.v;
  const ev = [];   // {data, v (+ entra, − sai), nome, k}
  const add = (data, v, nome, k) => { if (v) ev.push({ data: data < hoje ? hoje : data, atras: data < hoje, v, nome, k }); };
  /* faturas dos cartões que o robô acompanha */
  const fats = {};   // cartaoId -> [{data, v, nome}]
  const robo = new Set();
  for (const c of (bk.contas || []).filter(c => c.tipo === 'CREDIT' && c.cartao)) {
    const cd = cartao(c.cartao); robo.add(c.cartao);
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
  /* lançamentos */
  let antes = 0, entrou = 0, deHoje = 0, saidasHoje = 0;
  for (const l of vivos(D.lanc)) {
    const card = l.pag && l.pag.startsWith('card:') ? l.pag.slice(5) : null;
    if (l.tipo === 'receita') { if (l.data > hoje) add(l.data, l.v, l.desc || 'Entrada', 'rec'); else if (!incl(l)) { antes += l.v; entrou += l.v; } continue; }
    if (l.tipo === 'economia') { if (l.data > hoje) add(l.data, -l.v, l.desc || 'Economia', 'economia'); else if (!incl(l)) antes -= l.v; continue; }
    if (l.tipo !== 'gasto') continue;
    if (l.data === hoje && !l.saida) deHoje += val(l);
    if (card && robo.has(card)) { if (!incl(l) || l.data > hoje) naFatura(card, l.data, val(l)); continue; }   // vai para a fatura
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
      if (r.cartao && robo.has(r.cartao) && !ok) { if (naFatura(r.cartao, data, v)) continue; }
      add(pagaDepois && data > hoje ? hoje : data, -v, r.nome, 'fixa');
    }
    /* cartões lançados à mão (sem robô): fatura calculada pelos gastos */
    for (const f of faturas(m)) if (!robo.has(f.c.id) && f.v && f.vence >= hoje) add(f.vence, -f.v, `Fatura ${f.c.nome}`, 'fatura');
  }
  for (const lista of Object.values(fats)) for (const f of lista) if (f.data >= hoje || f.aberta) add(f.data, -f.v, f.nome, 'fatura');
  ev.sort((a, b) => a.data < b.data ? -1 : a.data > b.data ? 1 : a.v - b.v);
  return { ev, antes, entrou, deHoje, saidasHoje };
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
  return { ...M, frente: true, guardado, metaFalta, SB, saldo, depois: -Math.min(0, X.antes - X.entrou) + X.saidasHoje, entrou: X.entrou, receber, pagar, doMes, base, hoje, dia, ult, deHoje: X.deHoje, ateHoje, restam, porDia, podeHoje, media, sobra, esperado: 0, amanha, livreFim: base - X.deHoje };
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
    const gasto = d === hoje ? Math.max(diario, H.deHoje) : diario;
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
  s.innerHTML = `<div class="hd"><h2>${esc(title)}</h2><button class="x" data-a="fechar" aria-label="Fechar">×</button></div><div class="bd">${body}</div>${foot ? `<div class="ft">${foot}</div>` : ''}`;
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

/* ---------- topo, abas ---------- */
const TABS = [['hoje', 'Hoje'], ['extrato', 'Extrato'], ['contas', 'Contas'], ['ajustes', 'Ajustes']];
function renderShell() {
  $('#tabs').hidden = false; $('#fab').hidden = TAB === 'ajustes';
  $('#tabs').innerHTML = TABS.map(([k, n]) => `<button data-tab="${k}" class="${TAB === k ? 'on' : ''}">${IC[k]}<span>${n}</span></button>`).join('');
  const d = $('#sdot');
  d.hidden = S.mode !== 'cloud';
  d.className = 'sdot ' + (SYNC.offline ? 'off' : SYNC.pending ? 'pend' : 'ok');
  d.title = SYNC.offline ? 'Sem internet: as mudanças vão quando a conexão voltar' : SYNC.pending ? 'Enviando…' : 'Tudo sincronizado';
}
$('#tabs').addEventListener('click', e => {
  const b = e.target.closest('[data-tab]'); if (!b) return;
  TAB = b.dataset.tab; $('#main').scrollTop = 0; render();
});
$('#fab').addEventListener('click', () => editarLanc(null));

function render() {
  if (!S) return;
  renderShell();
  const f = { hoje: renderHoje, extrato: renderExtrato, contas: renderContas, ajustes: renderAjustes }[TAB];
  f();
}

/* ---------- Hoje ---------- */
function itemLanc(l, extra, valor) {
  const pg = pagNome(l);
  const parc = parcelado(l) ? ` · ${l.parc}x` : '';
  const quem = S.mode === 'cloud' && l.by ? ` · ${esc(nomeDe(l.by))}` : '';
  const sinal = l.tipo === 'receita' ? '+' : '';
  const tag = (l.tipo === 'gasto' && l.saida ? ' · saída' : '') + (l.pg && l.by !== 'banco' ? ' · <em class="conf">confirmado</em>' : '');
  return `<button class="it" data-a="lanc" data-id="${l.id}"><i class="cat">${l.tipo === 'receita' ? IC.entrada : l.tipo === 'economia' ? IC.economia : catIc(l.cat)}</i><span class="tx"><b>${esc(l.desc || (l.tipo === 'economia' ? 'Economia' : catNome(l.cat)))}</b><span>${extra || diaCurto(l.data)} · ${esc(pg)}${parc}${tag}${quem}</span></span><span class="v num ${l.tipo === 'receita' ? 'pos' : ''}">${valor != null ? brl(valor) : `${sinal}${brl(l.v)}${parcelado(l) ? `<small>${brl(parcela(l, 2))}/mês</small>` : ''}`}</span></button>`;
}
/* gasto que o robô já trouxe do banco: mesmo valor, até 3 dias de diferença */
function doBanco(l) {
  const t = new Date(l.data + 'T12:00').getTime();
  return vivos(D.lanc).find(x => x.by === 'banco' && x.tipo === 'gasto' && Math.abs(x.v - l.v) <= 1 && Math.abs(new Date(x.data + 'T12:00').getTime() - t) <= 3 * 864e5);
}
function pagNome(l) {
  if (l.tipo === 'receita') return 'Entrada';
  if (l.tipo === 'economia') return 'Economia';
  if (!l.pag) return 'Pix';
  if (l.pag.startsWith('card:')) { const c = cartao(l.pag.slice(5)); return c ? c.nome : 'Cartão'; }
  return { pix: 'Pix', debito: 'Débito', dinheiro: 'Dinheiro' }[l.pag] || l.pag;
}

function renderHoje() {
  const H = calcHoje();
  $('#title').textContent = 'Hoje';
  $('#sub').textContent = diaSemana(H.hoje);
  const sem = H.receitas === 0 && !H.frente;
  const neg = H.podeHoje < 0;
  const pctGasto = H.livre > 0 ? Math.min(100, H.ateHoje * 100 / H.livre) : (H.ateHoje > 0 ? 100 : 0);
  const marca = H.livre > 0 ? Math.min(100, H.esperado * 100 / H.livre) : 0;
  let h = `<section class="hero">
    <div class="k">${neg ? 'Hoje passou do limite em' : 'Ainda dá para gastar hoje'}</div>
    <div class="big num ${neg ? 'neg' : ''}">${brl(Math.abs(H.podeHoje))}</div>
    <div class="sub">${H.deHoje ? `Gasto hoje ${brl(H.deHoje)} de ${brl(Math.max(0, H.porDia))}` : `Limite de hoje ${brl(Math.max(0, H.porDia))}`}</div>
    <div class="bar" aria-label="Gasto do mês"><i class="${H.ateHoje > H.esperado ? 'over' : ''}" style="width:${pctGasto}%"></i><u style="left:${marca}%"></u></div>
    <div class="row3">
      <div><b class="num">${brl0(H.ateHoje)}</b><span>gasto no mês</span></div>
      <div><b class="num">${brl0(H.livreFim)}</b><span>livre até o fim</span></div>
      <div><b class="num">${H.restam} ${H.restam === 1 ? 'dia' : 'dias'}</b><span>até o fim do mês</span></div>
    </div>
  </section>`;
  if (sem) {
    h += `<div class="card"><b>Comece pelas entradas e contas fixas</b><p class="muted">Cadastre o salário de cada um e as contas que se repetem todo mês. Com isso o app calcula quanto dá para gastar por dia.</p><button class="btn ok full" data-a="go-contas">Cadastrar entradas e fixas</button></div>`;
  }
  if (H.frente) {
    const L = (n, v, cls = '') => `<div class="row" style="padding:3px 0"><span class="sp muted">${n}</span><b class="num ${cls}">${v}</b></div>`;
    const SB = H.SB, q = new Date(SB.ts || Date.now());
    const fat = H.doMes.filter(e => e.k === 'fatura').reduce((a, e) => a - e.v, 0);
    h += `<div class="lbl">Como chegamos no limite do dia</div><div class="card" data-a="go-saldo">
      ${L(`Conta corrente ${SB.fonte === 'banco' ? 'nos bancos' : '(ajustada)'} em ${diaCurto(SB.dia)}`, brl(SB.v))}
      ${H.saldo !== SB.v ? L('Lançado depois disso', (H.saldo >= SB.v ? '+ ' : '− ') + brl(Math.abs(H.saldo - SB.v)), H.saldo >= SB.v ? 'pos' : 'neg') : ''}
      ${L('Ainda vai entrar até o dia ' + H.ult, '+ ' + brl(H.receber), 'pos')}
      ${L(fat ? 'Contas e faturas que vencem até o dia ' + H.ult : 'Contas que vencem até o dia ' + H.ult, '− ' + brl(H.pagar), 'neg')}
      ${H.meta ? L(H.guardado ? `Meta: falta guardar (já guardou ${brl(H.guardado)})` : 'Meta de poupança', '− ' + brl(H.metaFalta), 'neg') : ''}
      <div style="border-top:1px solid var(--ln);margin-top:6px;padding-top:6px">${L(`Livre ÷ ${H.restam} ${H.restam === 1 ? 'dia' : 'dias'}`, brl(H.porDia), H.porDia < 0 ? 'neg' : '')}</div>
      <p class="muted" style="margin:6px 0 0;font-size:12px">${SB.fonte === 'banco' ? `Saldo das contas correntes, atualizado ${diaCurto(isoDia(q))} às ${pad(q.getHours())}:${pad(q.getMinutes())}.` : 'Saldo ajustado à mão.'} As faturas do cartão entram no dia do vencimento. Toque para ajustar o saldo.</p></div>`;
    const P = projecao(somaMes(mesDe(H.hoje), 2)), neg = P && primeiroNegativo(P.dias);
    if (neg) h += `<button class="card prev" style="width:100%;text-align:left;font:inherit;color:inherit" data-a="ver-proj" data-m="${mesDe(neg.d)}"><i class="ic neg">!</i><div class="sp"><div class="muted">Saldo previsto fica negativo em ${diaCurto(neg.d)}</div><b class="num neg">− ${brl(-neg.bal)}</b><div class="muted">Gastando ${brl(P.diario)} por dia. Toque para ver dia a dia.</div></div></button>`;
  }
  const fim = H.sobra - H.meta;
  h += `<div class="lbl">Previsão para o fim do mês</div>
    <div class="card prev"><i class="ic ${H.sobra >= 0 ? 'pos' : 'neg'}">${H.sobra >= 0 ? '+' : '−'}</i><div class="sp">
      <div class="muted">${H.sobra >= 0 ? 'Vai sobrar' : 'Vai faltar'}, no ritmo atual</div>
      <b class="num ${H.sobra >= 0 ? 'pos' : 'neg'}">${brl(Math.abs(H.sobra))}</b>
      ${H.meta ? `<div class="muted">Meta de poupança ${brl(H.meta)}: ${fim >= 0 ? `<span class="pos">garantida, e ainda sobram ${brl(fim)}</span>` : `<span class="neg">faltam ${brl(-fim)}</span>`}</div>` : `<div class="muted">Gasto médio ${brl(H.media)} por dia</div>`}
    </div></div>`;

  /* contas que vencem nos próximos 7 dias e não foram pagas */
  const prox = proximasContas(H.hoje, 7);
  if (prox.length) {
    h += `<div class="lbl">Contas a pagar</div><div class="card list">${prox.map(p => `<button class="it" data-a="${p.fat ? 'go-contas' : 'marc'}" data-id="${p.id || ''}"><i class="cat">${p.fat ? IC.cartao : IC.fixa}</i><span class="tx"><b>${esc(p.nome)}</b><span>${p.data < H.hoje ? 'venceu' : 'vence'} ${diaCurto(p.data)}${p.fat ? ' · já contada nos gastos' : ''}</span></span><span class="v num ${p.data < H.hoje ? 'neg' : ''}">${brl(p.v)}</span></button>`).join('')}</div>`;
  }

  const ult = vivos(D.lanc).filter(l => l.data <= H.hoje).sort(ordemLanc).slice(0, 6);
  h += `<div class="lbl">Últimos lançamentos${ult.length ? '<button data-a="go-extrato">Ver todos</button>' : ''}</div>`;
  h += ult.length ? `<div class="card list">${ult.map(l => itemLanc(l)).join('')}</div>` : `<div class="card empty">Nenhum gasto lançado ainda. Toque no + para lançar.</div>`;
  $('#main').innerHTML = h;
}
const ordemLanc = (a, b) => (b.data > a.data ? 1 : b.data < a.data ? -1 : (b.criado || 0) - (a.criado || 0));

function proximasContas(hoje, dias) {
  const out = [];
  const lim = isoDia(new Date(new Date(hoje + 'T12:00').getTime() + dias * 864e5));
  for (const mes of [mesDe(hoje), mesDe(lim)].filter((m, i, a) => a.indexOf(m) === i)) {
    for (const r of recAtivos(mes).filter(r => r.tipo === 'fixa')) {
      const data = `${mes}-${pad(Math.min(r.dia || 1, ultimoDia(mes)))}`;
      const m = marcDe(r.id, mes);
      if (m && m.ok) continue;
      if (data <= lim && (data >= hoje || mes === mesDe(hoje))) out.push({ id: `${r.id}_${mes}`, nome: r.nome, data, v: valorRec(r, mes) });
    }
    for (const f of faturas(mes)) if (f.v && f.vence >= hoje && f.vence <= lim) out.push({ fat: true, nome: `Fatura ${f.c.nome}`, data: f.vence, v: f.v });
  }
  return out.sort((a, b) => a.data < b.data ? -1 : 1);
}

/* ---------- Extrato ---------- */
function renderExtrato() {
  $('#title').textContent = 'Extrato'; $('#sub').textContent = '';
  const M = contaMes(MES_EXT);
  let L = vivos(D.lanc).filter(l => mesDe(l.data) === MES_EXT);
  const pessoas = S.mode === 'cloud' ? (S.casa.membros || []) : [];
  const filtros = [['todos', 'Todos'], ['gasto', 'Gastos'], ['receita', 'Entradas'], ['cartao', 'Cartão'], ...pessoas.map(u => ['p:' + u, nomeDe(u) || 'Alguém'])];
  if (FILTRO === 'gasto') L = L.filter(l => l.tipo === 'gasto');
  else if (FILTRO === 'receita') L = L.filter(l => l.tipo === 'receita');
  else if (FILTRO === 'cartao') L = L.filter(l => l.pag && l.pag.startsWith('card:'));
  else if (FILTRO.startsWith('p:')) L = L.filter(l => l.by === FILTRO.slice(2));
  const gastoVar = M.variaveis.reduce((a, l) => a + l.v, 0);
  let h = `<div class="mnav"><button data-a="mes-1" aria-label="Mês anterior">‹</button><b>${nomeMes(MES_EXT)}</b><button data-a="mes+1" aria-label="Próximo mês">›</button></div>
    <div class="sum"><div><b class="num pos">${brl0(M.receitas)}</b><span>entradas</span></div><div><b class="num">${brl0(M.fixas)}</b><span>fixas e parcelas</span></div><div><b class="num">${brl0(gastoVar)}</b><span>gastos do dia a dia</span></div></div>
    <div class="chips" style="margin:14px 0 4px;flex-wrap:nowrap;overflow-x:auto">${filtros.map(([k, n]) => `<button class="chip ${FILTRO === k ? 'on' : ''}" data-a="filtro" data-k="${esc(k)}">${esc(n)}</button>`).join('')}</div>`;
  if (!L.length) h += `<div class="card empty" style="margin-top:12px">Nada lançado ${FILTRO === 'todos' ? 'neste mês' : 'com esse filtro'}.</div>`;
  const dias = {};
  for (const l of L.sort(ordemLanc)) (dias[l.data] = dias[l.data] || []).push(l);
  for (const [d, ls] of Object.entries(dias)) {
    const tot = ls.filter(l => l.tipo === 'gasto').reduce((a, l) => a + l.v, 0);
    h += `<div class="day">${esc(diaSemana(d))}<span class="num">${tot ? brl(tot) : ''}</span></div><div class="card list" style="padding:4px 14px">${ls.map(l => itemLanc(l)).join('')}</div>`;
  }
  if (M.parcelas.length && (FILTRO === 'todos' || FILTRO === 'cartao' || FILTRO === 'gasto')) {
    h += `<div class="lbl">Parcelas que caem neste mês</div><div class="card list" style="padding:4px 14px">${M.parcelas.map(p => itemLanc(p.l, `parcela ${p.k} de ${p.l.parc}`, p.v)).join('')}</div>`;
  }
  /* gasto por categoria */
  const cats = {};
  for (const l of M.variaveis) cats[l.cat || 'outros'] = (cats[l.cat || 'outros'] || 0) + l.v;
  const cs = Object.entries(cats).sort((a, b) => b[1] - a[1]);
  if (cs.length && FILTRO === 'todos') {
    const max = cs[0][1];
    h += `<div class="lbl">Gastos do dia a dia por categoria</div><div class="card">${cs.map(([k, v]) => `<div class="cbar"><span class="nm">${esc(catNome(k))}</span><span class="tr"><i style="width:${v * 100 / max}%"></i></span><span class="vv num">${brl(v)}</span></div>`).join('')}</div>`;
  }
  $('#main').innerHTML = h;
}

/* ---------- Contas: entradas, fixas, cartões ---------- */
/* previsão de gasto diário: créditos previstos − gastos previstos (fixas, parcelas e meta) ÷ dias do mês */
function cardPrevisao(mes, M) {
  const dias = ultimoDia(mes), diario = M.livre / dias;
  const L = (n, v, cls = '') => `<div class="row" style="padding:3px 0"><span class="sp muted">${n}</span><b class="num ${cls}">${v}</b></div>`;
  let real = '';
  if (mes === mesDe(hojeISO())) {
    const H = calcHoje(), acima = H.media > diario;
    real = `<div class="row" style="padding:10px 0 0;margin-top:8px;border-top:1px solid var(--ln)"><span class="sp muted">Seu gasto médio até hoje</span><b class="num ${acima ? 'neg' : 'pos'}">${brl(H.media)}/dia</b></div>`;
  } else if (mes < mesDe(hojeISO())) {
    const gasto = M.variaveis.reduce((a, l) => a + l.v, 0);
    real = `<div class="row" style="padding:10px 0 0;margin-top:8px;border-top:1px solid var(--ln)"><span class="sp muted">Gasto médio real</span><b class="num ${gasto / dias > diario ? 'neg' : 'pos'}">${brl(gasto / dias)}/dia</b></div>`;
  }
  return `<div class="card" style="margin-top:12px"><div class="lbl" style="margin:0 0 6px">Previsão do mês</div>
    ${L('Créditos previstos', '+' + brl(M.receitas), 'pos')}
    ${L('Gastos previstos (fixas e parcelas)', '−' + brl(M.fixas))}
    ${M.meta ? L('Meta de poupança', '−' + brl(M.meta)) : ''}
    ${L('Sobra para o dia a dia', brl(M.livre))}
    <div class="row" style="padding:12px 0 2px"><span class="sp"><b>Previsão de gasto diário</b><div class="muted">${brl(M.livre)} ÷ ${dias} dias</div></span><b class="num ${diario < 0 ? 'neg' : ''}" style="font-size:24px">${brl(diario)}</b></div>
    ${real}</div>`;
}

function cardProjecao(mes) {
  const hoje = hojeISO();
  if (mes < mesDe(hoje)) return '';
  const P = projecao(mes); if (!P) return '';
  const H = calcHoje();
  const doMes = P.dias.filter(x => mesDe(x.d) === mes);
  const ini = P.dias.find(x => mesDe(x.d) === mes), fim = doMes[doMes.length - 1];
  const inicio = ini ? ini.bal - ini.evs.reduce((a, e) => a + e.v, 0) + ini.gasto : 0;
  const min = doMes.reduce((m, x) => x.bal < m.bal ? x : m, doMes[0]);
  const SEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const lin = (cls, ch, nome, v) => `<div class="pv ${cls}"><i>${ch}</i><span>${esc(nome)}</span><b class="num">${brl(Math.abs(v))}</b></div>`;
  const linhas = doMes.map(x => {
    const ent = x.evs.filter(e => e.v > 0), eco = x.evs.filter(e => e.v < 0 && e.k === 'economia'), sai = x.evs.filter(e => e.v < 0 && e.k !== 'economia');
    const hj = x.d === hoje, wd = SEM[new Date(x.d + 'T12:00').getDay()];
    return `<div class="pj ${hj ? 'hj' : ''}"><span class="dd"><b>${x.d.slice(8)}</b><small>${hj ? 'hoje' : wd}</small></span><span class="tx">
      ${ent.map(e => lin('en', '↓', e.nome, e.v)).join('')}${sai.map(e => lin('sa', '↑', e.nome + (e.atras ? ' (atrasada)' : ''), e.v)).join('')}
      ${lin('di', 'D', hj && H.deHoje > P.diario ? 'Gasto de hoje' : 'Diário', x.gasto)}${eco.map(e => lin('ec', '$', e.nome, e.v)).join('')}</span>
      <b class="num sd ${x.bal < 0 ? 'neg' : ''}">${brl(x.bal)}</b></div>`;
  }).join('');
  return `<div class="card" style="margin-top:12px"><div class="lbl" style="margin:0 0 6px">Saldo previsto na conta</div>
    <div class="row" style="padding:3px 0"><span class="sp muted">${mes === mesDe(hoje) ? 'Hoje' : 'No começo do mês'}</span><b class="num">${brl(inicio)}</b></div>
    <div class="row" style="padding:3px 0"><span class="sp muted">No fim do mês</span><b class="num ${fim.bal < 0 ? 'neg' : 'pos'}">${brl(fim.bal)}</b></div>
    ${min.bal < 0 ? `<div class="row" style="padding:3px 0"><span class="sp muted">Mais baixo: dia ${min.d.slice(8)}</span><b class="num neg">${brl(min.bal)}</b></div>` : ''}
    <button class="row" data-a="diario" style="width:100%;padding:8px 0 4px;background:none;border:0;font:inherit;color:inherit;text-align:left"><span class="sp muted">Previsão de diário${P.auto ? ' (o limite de hoje)' : ' (gastos do mês ÷ 30)'}</span><b class="num">${brl(P.diario)}</b><span class="pill" style="margin-left:8px">mudar</span></button>
    <div class="pjl">${linhas}</div></div>`;
}

function renderContas() {
  $('#title').textContent = 'Contas do mês'; $('#sub').textContent = '';
  const mes = MES_CONTAS, M = contaMes(mes), hoje = hojeISO();
  const recs = recAtivos(mes).sort((a, b) => (a.dia || 0) - (b.dia || 0));
  const linha = r => {
    const m = marcDe(r.id, mes), ok = m && m.ok, v = valorRec(r, mes);
    const data = `${mes}-${pad(Math.min(r.dia || 1, ultimoDia(mes)))}`;
    const atras = !ok && data < hoje;
    const st = r.tipo === 'receita' ? (ok ? '<span class="pill ok">recebido</span>' : '<span class="pill">previsto</span>') : (ok ? '<span class="pill ok">pago</span>' : atras ? '<span class="pill bad">atrasado</span>' : '<span class="pill">a pagar</span>');
    return `<button class="it" data-a="marc" data-id="${r.id}_${mes}"><i class="cat">${r.tipo === 'receita' ? IC.entrada : catIc(r.cat)}</i><span class="tx"><b>${esc(r.nome)}</b><span>dia ${r.dia || 1} ${st}</span></span><span class="v num ${r.tipo === 'receita' ? 'pos' : ''}">${brl(v)}${m && m.v != null && m.v !== r.v ? `<small>previsto ${brl(r.v)}</small>` : ''}</span></button>`;
  };
  const ent = recs.filter(r => r.tipo === 'receita'), fix = recs.filter(r => r.tipo === 'fixa');
  const fats = faturas(mes);
  let h = `<div class="mnav"><button data-a="cmes-1" aria-label="Mês anterior">‹</button><b>${nomeMes(mes)}</b><button data-a="cmes+1" aria-label="Próximo mês">›</button></div>
    ${saldoBase() && mes >= mesDe(hoje) ? cardProjecao(mes) : cardPrevisao(mes, M)}
    <div class="lbl">Entradas<button data-a="nova-rec" data-t="receita">+ Entrada</button></div>
    ${ent.length ? `<div class="card list" style="padding:4px 14px">${ent.map(linha).join('')}</div>` : `<div class="card empty">Cadastre os salários e outras entradas de todo mês.</div>`}
    <div class="lbl">Contas fixas<button data-a="nova-rec" data-t="fixa">+ Fixa</button></div>
    ${fix.length ? `<div class="card list" style="padding:4px 14px">${fix.map(linha).join('')}</div>` : `<div class="card empty">Aluguel, escola, luz, internet, assinaturas…</div>`}`;
  if (M.fixasParc) h += `<p class="muted" style="margin:8px 4px">Mais ${brl(M.fixasParc)} de parcelas de cartão que caem neste mês.</p>`;
  if (M.meta) h += `<p class="muted" style="margin:8px 4px">Meta de poupança: ${brl(M.meta)} (muda em Ajustes).</p>`;
  h += `<div class="lbl">Cartões e faturas<button data-a="novo-cartao">+ Cartão</button></div>`;
  h += fats.length ? `<div class="card list" style="padding:4px 14px">${fats.map(f => `<button class="it" data-a="cartao" data-id="${f.c.id}"><i class="cat">${IC.cartao}</i><span class="tx"><b>${esc(f.c.nome)}</b><span>fecha dia ${f.c.fecha} · vence ${diaCurto(f.vence)} · ${f.n} ${f.n === 1 ? 'compra' : 'compras'}</span></span><span class="v num">${brl(f.v)}<small>fatura</small></span></button>`).join('')}</div>
    <p class="muted" style="margin:8px 4px">As compras no cartão já contam no dia em que foram feitas. A fatura aparece aqui só para lembrar do pagamento, sem descontar de novo.</p>` : `<div class="card empty">Cadastre os cartões para separar as compras e ver a fatura de cada mês.</div>`;
  $('#main').innerHTML = h;
}

/* ---------- Ajustes ---------- */
function renderAjustes() {
  $('#title').textContent = 'Ajustes'; $('#sub').textContent = '';
  const c = cfg();
  const lix = lixeira();
  const pd = prevDiario();
  let h = `<div class="lbl">Previsão de diário</div><div class="card"><div class="row"><div class="sp"><b>${pd != null ? brl(pd) + ' por dia' : 'Não definida'}</b><div class="muted">${pd != null ? `${prevItens().length} ${prevItens().length === 1 ? 'item' : 'itens'}, ${brl(prevItens().reduce((a, x) => a + x.v, 0))} por mês ÷ 30` : 'Gastos do mês aproximados (mercado, gasolina...) ÷ 30. Usada na projeção do saldo.'}</div></div><button class="btn sm g" data-a="diario">${pd != null ? 'Mudar' : 'Definir'}</button></div></div>
  <div class="lbl">Meta de poupança</div><div class="card"><div class="row"><div class="sp"><b>${c.metaPct ? `${c.metaPct}% das entradas` : c.meta ? brl(c.meta) + ' por mês' : 'Sem meta'}</b><div class="muted">Sai do valor livre antes de calcular o limite do dia.</div></div><button class="btn sm g" data-a="meta">Mudar</button></div></div>`;
  if (S.mode === 'cloud') {
    const cs = S.casa;
    h += `<div class="lbl">Nossa casa</div><div class="card">
      <div class="row"><div class="sp"><b>${esc(cs.nome)}</b><div class="muted">${(cs.membros || []).map(u => esc(nomeDe(u) || '?')).join(' e ')}</div></div></div>
      <p class="muted" style="margin:14px 0 4px">Este é o código da casa. Com ele a outra pessoa entra, e vocês entram de novo se trocarem de celular. Guarde bem e não passe para mais ninguém.</p>
      <div class="code">${esc(cs.id)}</div>
      <button class="btn ok full" data-a="convidar">Enviar convite</button>
      <button class="btn g full" style="margin-top:8px" data-a="copiar">Copiar código</button></div>
      <div class="lbl">Este celular</div><div class="card"><div class="row"><div class="sp"><b>${esc(S.me.nome)}</b><div class="muted">Conectado sem senha. Para sair, tenha o código guardado.</div></div><button class="btn sm g" data-a="sair">Sair</button></div></div>`;
  } else {
    h += `<div class="lbl">Sincronização</div><div class="card"><b>Dados só neste aparelho</b><p class="muted">Quando o Firebase estiver configurado, o app passa a pedir login e os dados ficam iguais nos dois celulares. O que estiver aqui sobe junto.</p></div>`;
  }
  const bk = D.cfg.find(c => c.id === 'banco');
  if (bk) {
    const quando = new Date(bk.ultima);
    h += `<div class="lbl">Bancos</div><div class="card list" style="padding:4px 14px">${(bk.contas || []).map(a => `<div class="it"><i class="cat">${a.tipo === 'CREDIT' ? IC.cartao : IC.debito}</i><span class="tx"><b>${esc(a.nome)}</b><span>${a.tipo === 'CREDIT' ? (a.venceAberto ? `fatura aberta, vence ${diaCurto(a.venceAberto)}${a.fechada ? ` · fechada ${brl(a.fechada)} vence ${diaCurto(a.venceFechada)}` : ''}` : 'fatura aberta') : 'saldo da conta corrente'}</span></span><span class="v num">${a.tipo === 'CREDIT' ? (a.aberto != null ? brl(a.aberto) : '—') : brl(a.saldo || 0)}</span></div>`).join('')}</div>
      <button class="btn g full" style="margin-top:8px" data-a="saldo">Ajustar saldo à mão</button>
      <p class="muted" style="margin:8px 4px">Os gastos do cartão, débito e Pix chegam sozinhos, duas vezes por dia. Atualizado em ${diaCurto(isoDia(quando))} às ${pad(quando.getHours())}:${pad(quando.getMinutes())}.</p>`;
  }
  h += `<div class="lbl">Lixeira</div><div class="card list" style="padding:4px 14px">${lix.length ? lix.map(([col, x]) => `<div class="it"><i class="cat">${col === 'lanc' ? catIc(x.cat) : col === 'cartoes' ? IC.cartao : IC.fixa}</i><span class="tx"><b>${esc(x.desc || x.nome || catNome(x.cat))}</b><span>${x.v != null ? brl(x.v) + ' · ' : ''}excluído ${diaCurto(isoDia(new Date(x.delAt)))}${S.mode === 'cloud' && x.by ? ' por ' + esc(nomeDe(x.by)) : ''}</span></span><button class="btn sm g" data-a="restaurar" data-col="${col}" data-id="${x.id}">Desfazer</button></div>`).join('') : '<div class="empty">Vazia. O que for excluído fica aqui por 30 dias.</div>'}</div>
    <div class="lbl">Cópia dos dados</div><div class="card"><button class="btn g full" data-a="csv">Baixar planilha (CSV)</button></div>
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
  else if (a === 'go-contas') { TAB = 'contas'; render(); }
  else if (a === 'go-extrato') { TAB = 'extrato'; render(); }
  else if (a === 'mes-1' || a === 'mes+1') { MES_EXT = somaMes(MES_EXT, a === 'mes-1' ? -1 : 1); render(); }
  else if (a === 'cmes-1' || a === 'cmes+1') { MES_CONTAS = somaMes(MES_CONTAS, a === 'cmes-1' ? -1 : 1); render(); }
  else if (a === 'filtro') { FILTRO = b.dataset.k; render(); }
  else if (a === 'nova-rec') editarRec(null, b.dataset.t);
  else if (a === 'marc') editarMarc(id);
  else if (a === 'novo-cartao') editarCartao(null);
  else if (a === 'cartao') editarCartao(D.cartoes.find(c => c.id === id));
  else if (a === 'meta') editarMeta();
  else if (a === 'go-saldo' || a === 'saldo') ajustarSaldo();
  else if (a === 'ver-proj') { MES_CONTAS = b.dataset.m; TAB = 'contas'; render(); }
  else if (a === 'diario') editarDiario();
  else if (a === 'restaurar') { const x = D[b.dataset.col].find(x => x.id === id); if (x) { S.put(b.dataset.col, { ...x, del: false, delAt: null }); toast('Voltou da lixeira'); } }
  else if (a === 'copiar') { navigator.clipboard && navigator.clipboard.writeText(S.casa.id).then(() => toast('Código copiado'), () => {}); }
  else if (a === 'convidar') { convidar(); }
  else if (a === 'sair') { ST.sair().then(() => location.reload()); }
  else if (a === 'csv') baixarCSV();
});

/* ---------- lançar / editar gasto ou entrada ---------- */
function editarLanc(l) {
  const novo = !l;
  l = l ? { ...l } : { id: uid(), tipo: 'gasto', saida: false, v: 0, desc: '', cat: '', data: hojeISO(), pag: ultimoPag(), parc: 1, criado: Date.now() };
  const cards = vivos(D.cartoes);
  const R = { k: 'nao', n: '' };   // repetir (só ao lançar)
  const REP = [['nao', 'Não repete'], ['mensal', 'Mensalmente'], ['semanal', 'Semanalmente'], ['diario', 'Diariamente'], ['parcelado', 'Parcelado']];
  const draw = () => {
    const isCard = l.pag && l.pag.startsWith('card:');
    const tp = tipoDe(l);
    const ajuda = { diario: 'Gasto do dia a dia: sai inteiro do limite de hoje.', saida: 'Gasto fora do dia a dia: é dividido pelos dias que faltam no mês.', entrada: 'Dinheiro que entrou na conta.', economia: 'Dinheiro guardado: sai da conta e conta para a meta do mês.' }[tp];
    return `${novo ? '<button class="btn g full" data-a="prints" style="margin-bottom:12px">Ler prints ou colar texto (vários de uma vez)</button>' : ''}<div class="seg seg4">${TIPOS.map(([k, n]) => `<button data-a="tipo" data-t="${k}" class="${tp === k ? 'on' : ''}">${n}</button>`).join('')}</div><p class="muted" style="margin:6px 2px 0;font-size:12px">${ajuda}${l.tipo === 'gasto' && (l.pag || '').startsWith('card:') ? ' No cartão, o valor também soma na fatura.' : ''}</p>
      <label class="f" for="fv">Valor</label><input id="fv" class="money num" inputmode="decimal" placeholder="0,00" value="${paraCampo(l.v)}" autocomplete="off">
      <label class="f" for="fd">Descrição</label><input id="fd" maxlength="80" placeholder="${{ diario: 'Ex.: Padaria', saida: 'Ex.: Conserto do carro', entrada: 'Ex.: Freela', economia: 'Ex.: Reserva' }[tp]}" value="${esc(l.desc)}" autocomplete="off">
      ${l.tipo === 'gasto' ? `<label class="f">Categoria</label><div class="chips">${CATS.map(([k, n]) => `<button class="chip ${l.cat === k ? 'on' : ''}" data-a="cat" data-k="${k}">${CAT[k].ic}${n}</button>`).join('')}</div>
      <label class="f">Como pagou</label><div class="chips">${[['pix', 'Pix'], ['debito', 'Débito'], ['dinheiro', 'Dinheiro']].map(([k, n]) => `<button class="chip ${l.pag === k ? 'on' : ''}" data-a="pag" data-k="${k}">${IC[k]}${n}</button>`).join('')}${cards.map(c => `<button class="chip ${l.pag === 'card:' + c.id ? 'on' : ''}" data-a="pag" data-k="card:${c.id}">${IC.cartao}${esc(c.nome)}</button>`).join('')}${cards.length ? '' : '<button class="chip" data-a="add-card">+ Cartão</button>'}</div>
      ${novo ? '' : isCard ? `<label class="f" for="fp">Parcelas</label><select id="fp">${Array.from({ length: 24 }, (_, i) => `<option value="${i + 1}" ${+l.parc === i + 1 ? 'selected' : ''}>${i === 0 ? 'À vista' : `${i + 1}x`}</option>`).join('')}</select>` : ''}` : ''}
      <label class="f" for="fdt">Data</label><input id="fdt" type="date" value="${l.data}">
      ${novo ? `<label class="f" for="fr">Repetir</label><select id="fr">${REP.map(([k, n]) => `<option value="${k}" ${R.k === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
      ${R.k !== 'nao' ? `<label class="f" for="fn">${R.k === 'parcelado' ? 'Número de parcelas' : 'Quantas vezes'}</label><input id="fn" inputmode="numeric" placeholder="${{ mensal: 'vazio = todo mês, sem fim', semanal: 'Ex.: 4', diario: 'Ex.: 7', parcelado: 'Ex.: 3' }[R.k]}" value="${R.n}">
      <p class="muted" style="margin:6px 2px 0;font-size:12px">${{ mensal: 'Repete o mesmo valor todo mês, no mesmo dia. Sem número, vira uma conta fixa (ou entrada do mês) em Contas.', semanal: 'Repete o mesmo valor toda semana.', diario: 'Repete o mesmo valor todo dia.', parcelado: isCard ? 'O valor é dividido nas faturas do cartão.' : 'Divide o valor pelo número de parcelas, uma por mês.' }[R.k]}</p>` : ''}` : l.grp ? `<p class="muted" style="margin:10px 2px 0">Repetição: ${l.gk} de ${l.gn}.</p>` : ''}
      ${!novo && l.pg && l.by !== 'banco' ? `<p class="who">Confirmado pelo banco${l.bancoData ? ' em ' + diaCurto(l.bancoData) : ''}: o robô achou este gasto e não lançou de novo.</p>` : ''}
      ${!novo && S.mode === 'cloud' ? `<p class="who">Lançado por ${esc(nomeDe(l.by) || '?')}${l.upd ? ' · alterado em ' + new Date(l.upd).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : ''}</p>` : ''}`;
  };
  const foot = `${novo ? '' : `<button class="btn d" data-a="excluir">${l.grp ? 'Excluir este' : 'Excluir'}</button>`}${!novo && l.grp && l.gk < l.gn ? '<button class="btn d" data-a="excluir-prox">E os próximos</button>' : ''}<button class="btn ok" data-a="salvar">${novo ? 'Lançar' : 'Salvar'}</button>`;
  const ler = s => {
    l.v = centavos(s.querySelector('#fv').value);
    l.desc = s.querySelector('#fd').value.trim();
    l.data = s.querySelector('#fdt').value || hojeISO();
    const fp = s.querySelector('#fp'); l.parc = fp ? +fp.value : (l.parc || 1);
    const fr = s.querySelector('#fr'); if (fr) R.k = fr.value;
    const fn = s.querySelector('#fn'); if (fn) R.n = fn.value.replace(/\D/g, '');
  };
  let avisou = false;
  const s = sheet(novo ? 'Novo lançamento' : 'Editar lançamento', draw(), foot, (a, b, s) => {
    if (a === 'salvar') {
      ler(s);
      if (!l.v) { s.querySelector('#fv').focus(); return toast('Digite o valor'); }
      if (l.tipo === 'gasto' && !l.cat) l.cat = 'outros';
      if (l.tipo === 'receita' || l.tipo === 'economia') { l.cat = ''; l.pag = ''; l.parc = 1; l.saida = false; }
      if (!(l.pag || '').startsWith('card:')) l.parc = 1;
      if (l.tipo === 'gasto') localStorage.setItem('financas-ultimo-pag', l.pag);
      if (novo && R.k !== 'nao') {
        const n = Math.min(R.k === 'diario' ? 90 : 60, +R.n || 0);
        if (R.k === 'parcelado' && n < 2) { s.querySelector('#fn').focus(); return toast('Diga em quantas parcelas'); }
        if (R.k !== 'mensal' && R.k !== 'parcelado' && n < 2) { s.querySelector('#fn').focus(); return toast('Diga quantas vezes'); }
        repetir(l, R.k, n); closeSheet(); toast('Lançado com repetição'); return;
      }
      const jaVeio = novo && l.tipo === 'gasto' && !avisou ? doBanco(l) : null;
      if (jaVeio) {
        avisou = true; b.textContent = 'Lançar mesmo assim';
        const p = s.querySelector('#dup') || s.querySelector('.bd').appendChild(Object.assign(document.createElement('p'), { id: 'dup', className: 'aviso' }));
        if (p) p.innerHTML = `Parece que o banco já trouxe este gasto: <b>${esc(jaVeio.desc || '')}</b>, ${brl(jaVeio.v)} em ${diaCurto(jaVeio.data)}. Se for o mesmo, feche sem lançar.`;
        if (p) p.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        toast('Parece que o banco já trouxe este gasto'); return;
      }
      S.put('lanc', l); closeSheet(); toast(novo ? 'Lançado' : 'Salvo');
      return;
    }
    if (a === 'excluir-prox') {
      const prox = vivos(D.lanc).filter(x => x.grp === l.grp && x.gk >= l.gk);
      S.bulk(prox.map(x => ['lanc', { ...x, del: true, delAt: Date.now() }])); closeSheet(); toast(`${prox.length} excluídos. Dá para desfazer em Ajustes › Lixeira`); return;
    }
    if (a === 'excluir') { S.put('lanc', { ...l, del: true, delAt: Date.now() }); closeSheet(); toast('Excluído. Dá para desfazer em Ajustes › Lixeira'); return; }
    if (a === 'add-card') { closeSheet(true); editarCartao(null); return; }
    if (a === 'prints') { closeSheet(true); lerPrints(); return; }
    ler(s);
    if (a === 'tipo') { const t = b.dataset.t; l.tipo = t === 'entrada' ? 'receita' : t === 'economia' ? 'economia' : 'gasto'; l.saida = t === 'saida'; if (l.tipo === 'gasto' && !l.pag) l.pag = ultimoPag(); }
    if (a === 'cat') l.cat = b.dataset.k;
    if (a === 'pag') l.pag = b.dataset.k;
    const bd = s.querySelector('.bd'), top = bd.scrollTop;
    bd.innerHTML = draw(); bd.scrollTop = top;
  });
  s.addEventListener('change', e => {   // trocar o "Repetir" mostra o campo de quantas vezes
    if (e.target.id !== 'fr') return;
    ler(s); const bd = s.querySelector('.bd'), top = bd.scrollTop; bd.innerHTML = draw(); bd.scrollTop = top;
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
function ultimoPag() {
  const p = localStorage.getItem('financas-ultimo-pag') || 'pix';
  if (p.startsWith('card:') && !vivos(D.cartoes).some(c => 'card:' + c.id === p)) return 'pix';
  return p;
}

/* ---------- entradas e contas fixas que se repetem ---------- */
function editarRec(r, tipo) {
  const novo = !r;
  r = r ? { ...r } : { id: uid(), tipo, nome: '', v: 0, dia: 5, cat: tipo === 'fixa' ? 'contas' : '', ini: MES_CONTAS, fim: '' };
  const body = `<label class="f" for="rn">Nome</label><input id="rn" maxlength="60" placeholder="${r.tipo === 'receita' ? 'Ex.: Salário Douglas' : 'Ex.: Aluguel'}" value="${esc(r.nome)}">
    <label class="f" for="rv">Valor por mês</label><input id="rv" class="money num" inputmode="decimal" placeholder="0,00" value="${paraCampo(r.v)}">
    <div class="grid2"><div><label class="f" for="rd">${r.tipo === 'receita' ? 'Dia que cai' : 'Dia do vencimento'}</label><input id="rd" inputmode="numeric" value="${r.dia}"></div>
    <div><label class="f" for="ri">A partir de</label><input id="ri" type="month" value="${r.ini}"></div></div>
    ${r.tipo === 'fixa' ? `<label class="f">Categoria</label><div class="chips">${CATS.map(([k, n]) => `<button class="chip ${r.cat === k ? 'on' : ''}" data-a="cat" data-k="${k}">${n}</button>`).join('')}</div>` : ''}
    <label class="f" for="rf">Até (deixe vazio se não tem fim)</label><input id="rf" type="month" value="${r.fim || ''}">`;
  const foot = `${novo ? '' : '<button class="btn d" data-a="excluir">Excluir</button>'}<button class="btn ok" data-a="salvar">Salvar</button>`;
  sheet(novo ? (r.tipo === 'receita' ? 'Nova entrada do mês' : 'Nova conta fixa') : 'Editar', body, foot, (a, b, s) => {
    if (a === 'cat') { r.cat = b.dataset.k; s.querySelectorAll('[data-a=cat]').forEach(x => x.classList.toggle('on', x === b)); return; }
    if (a === 'excluir') { S.put('rec', { ...r, del: true, delAt: Date.now() }); closeSheet(); toast('Excluído. Dá para desfazer em Ajustes › Lixeira'); return; }
    if (a === 'salvar') {
      r.nome = s.querySelector('#rn').value.trim(); r.v = centavos(s.querySelector('#rv').value);
      r.dia = Math.min(31, Math.max(1, parseInt(s.querySelector('#rd').value) || 1));
      r.ini = s.querySelector('#ri').value || MES_CONTAS; r.fim = s.querySelector('#rf').value || '';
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
  $('#tabs').hidden = true; $('#fab').hidden = true;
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
setInterval(() => { if (hojeISO() !== diaAtual) { diaAtual = hojeISO(); MES_EXT = MES_CONTAS = mesDe(diaAtual); render(); } }, 60000);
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
