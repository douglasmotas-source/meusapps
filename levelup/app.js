'use strict';
const VERSION = '1.3.4';
const KEY = 'levelup.v1';

/* ---------- utilidades ---------- */
const $ = s => document.querySelector(s);
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseISO = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => iso(new Date());
const addDays = (s, n) => { const d = parseISO(s); d.setDate(d.getDate() + n); return iso(d); };
const daysBetween = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 86400000);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => { if (v === '' || v == null) return null; const n = Number(String(v).replace(',', '.')); return isFinite(n) ? n : null; };
const fmt = (n, d = 1) => n == null ? '—' : (Math.round(n * 10 ** d) / 10 ** d).toLocaleString('pt-BR');
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const fmtDate = s => { const d = parseISO(s); return `${DIAS[d.getDay()]}, ${d.getDate()} ${MESES[d.getMonth()]}`; };
const fmtShort = s => { const d = parseISO(s); return `${d.getDate()}/${pad(d.getMonth() + 1)}`; };
const range = s => { const m = String(s || '').match(/(\d+)\s*(?:-|a|–)\s*(\d+)/); if (m) return [+m[1], +m[2]]; const n = parseInt(s, 10); return isFinite(n) ? [n, n] : null; };
const rangeTxt = r => r ? (r[0] === r[1] ? `${r[0]}` : `${r[0]} a ${r[1]}`) : '';
const epley = (load, reps) => (load > 0 && reps > 0) ? load * (1 + reps / 30) : null;

/* ---------- dados iniciais ---------- */
const GROUPS = ['Peito', 'Costas', 'Ombros', 'Bíceps', 'Tríceps', 'Quadríceps', 'Posteriores', 'Glúteos', 'Core', 'Corpo inteiro'];
const GOALS = ['Força', 'Potência', 'Hipertrofia', 'Resistência', 'Manutenção'];
const E = (id, name, group, measure = 'load', perSide = false, inc) => ({ id, name, group, measure, perSide, inc: inc ?? (perSide ? 1 : 2.5) });
const SEED_EX = [
  E('supino-reto', 'Supino reto', 'Peito', 'load', true), E('supino-maquina', 'Supino máquina', 'Peito'),
  E('flexao', 'Flexão de braço', 'Peito', 'reps'), E('triceps-polia', 'Tríceps polia', 'Tríceps'),
  E('pulley-frente', 'Pulley frente', 'Costas'), E('barra-fixa', 'Barra fixa', 'Costas', 'reps'),
  E('pull-down', 'Pull down', 'Costas'), E('remada-aberta', 'Remada máquina pegada aberta', 'Costas'),
  E('remada-maquina', 'Remada máquina', 'Costas'), E('biceps-polia', 'Bíceps polia', 'Bíceps'),
  E('agachamento-smith', 'Agachamento Smith', 'Quadríceps', 'load', true), E('agachamento-livre', 'Agachamento barra livre', 'Quadríceps', 'load', true),
  E('agachamento-hex', 'Agachamento com salto (hexagonal)', 'Quadríceps'), E('leg-press-maquina', 'Leg press máquina', 'Quadríceps'),
  E('leg-press-45', 'Leg press 45°', 'Quadríceps', 'load', true), E('salto-vertical', 'Salto vertical', 'Quadríceps', 'reps'),
  E('salto-horizontal', 'Salto horizontal', 'Quadríceps', 'reps'), E('hang-clean', 'Hang clean', 'Corpo inteiro'),
  E('levantamento-terra', 'Levantamento terra', 'Posteriores', 'load', true), E('elevacao-pelvica', 'Elevação pélvica', 'Glúteos'),
];
const I = (ex, sets, reps, pct, extra = {}) => ({ ex, sets, reps, pct, ...extra });
const SEED_TPL = [
  { id: 'tpl-base', name: 'Base', items: [
    I('supino-reto', '2-3', '6-8', 85, { alts: ['supino-maquina'] }), I('triceps-polia', '2-3', '6-8', 85),
    I('pulley-frente', '2-3', '6-8', 85, { alts: ['barra-fixa'] }), I('remada-aberta', '2-3', '6-8', 85),
    I('biceps-polia', '2-3', '6-8', 85), I('agachamento-smith', '2-3', '6-8', 85, { alts: ['agachamento-livre'] }),
    I('leg-press-maquina', '2-3', '6-8', 85, { alts: ['leg-press-45'] }) ] },
  { id: 'tpl-especifico', name: 'Específico', items: [
    I('hang-clean', '3', '6', 70), I('supino-reto', '2-3', '6', 70, { alts: ['supino-maquina'] }), I('flexao', '2-3', '4', null, { pair: true }),
    I('pulley-frente', '2-3', '6', 70, { alts: ['barra-fixa'] }), I('pull-down', '2-3', '6', 50, { pair: true }),
    I('agachamento-hex', '2-3', '6', 70, { alts: ['agachamento-livre'] }), I('salto-vertical', '2-3', '3', null, { pair: true }),
    I('leg-press-maquina', '2-3', '6', 70, { alts: ['leg-press-45'] }), I('salto-horizontal', '2-3', '1', null, { pair: true }) ] },
  { id: 'tpl-competitivo', name: 'Competitivo', items: [
    I('hang-clean', '2-3', '4-6', 55), I('supino-maquina', '2-3', '4-6', 55), I('remada-maquina', '2-3', '4-6', 55),
    I('agachamento-hex', '2-3', '4-6', 55, { alts: ['agachamento-livre'] }), I('salto-vertical', '2-3', '4-6', null),
    I('leg-press-maquina', '2-3', '4-6', 55, { alts: ['leg-press-45'] }), I('salto-horizontal', '2-3', '4-6', null) ] },
];
const fresh = () => ({ v: 1, exercises: SEED_EX.map(x => ({ ...x })), templates: JSON.parse(JSON.stringify(SEED_TPL)), programs: [], workouts: [], freeGoal: 'Força e potência', prefs: { sort: 'recent' } });

let S;
function load() {
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
  if (!S || !S.exercises) S = fresh();
  S.prefs = S.prefs || { sort: 'recent' };
  if (!S.mode) S.mode = (S.programs || []).some(p => p.active) ? 'program' : 'free';
  S.split = S.split || { letters: 'ABC', tpls: {} };
  S.fullbody = S.fullbody || { perWeek: 3, tpl: null };
}
function save() { localStorage.setItem(KEY, JSON.stringify(S)); }
load();
/* iOS 26: no app da Tela de Início o 100dvh pode ficar mais curto que a janela; usa a altura real da janela */
function fitHeight() {
  const h = Math.max(innerHeight, document.documentElement.clientHeight);
  document.documentElement.style.setProperty('--apph', h + 'px');
  /* se o iOS já deixou a faixa do indicador de início fora da janela, não soma o recuo de novo */
  const sa = window.navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const gap = Math.max(screen.width, screen.height) - h;
  document.documentElement.style.setProperty('--sabx', sa && innerHeight >= innerWidth && gap >= 20 ? '0px' : 'env(safe-area-inset-bottom)');
}
fitHeight(); addEventListener('resize', fitHeight); addEventListener('orientationchange', () => setTimeout(fitHeight, 300));

const exById = id => S.exercises.find(x => x.id === id);
const tplById = id => S.templates.find(x => x.id === id);
const unitTxt = ex => ex && ex.perSide ? 'kg por lado' : 'kg';

/* ---------- programa e fase ---------- */
function activeProgram() { return S.programs.find(p => p.active); }
function programEnd(p) { return addDays(p.start, p.phases.reduce((a, f) => a + f.weeks, 0) * 7 - 1); }
function programAt(date) { return S.programs.find(p => date >= p.start && date <= programEnd(p)); }
function phaseAt(p, date) {
  const w = Math.floor(daysBetween(p.start, date) / 7) + 1;
  let acc = 0;
  for (let i = 0; i < p.phases.length; i++) {
    const f = p.phases[i];
    if (w <= acc + f.weeks) return { idx: i, phase: f, week: w, wip: w - acc, total: acc + 0 };
    acc += f.weeks;
  }
  return null;
}
const MODES = { program: 'Periodizado', split: 'Fichas', fullbody: 'Full Body', free: 'Treino livre' };
const SPLIT_DEF = {
  AB: { A: ['Superiores', ['supino-reto', 'pulley-frente', 'remada-maquina', 'triceps-polia', 'biceps-polia']], B: ['Inferiores', ['agachamento-livre', 'leg-press-45', 'levantamento-terra', 'elevacao-pelvica']] },
  ABC: { A: ['Peito e tríceps', ['supino-reto', 'supino-maquina', 'flexao', 'triceps-polia']], B: ['Costas e bíceps', ['pulley-frente', 'remada-aberta', 'remada-maquina', 'biceps-polia']], C: ['Pernas', ['agachamento-livre', 'leg-press-45', 'levantamento-terra', 'elevacao-pelvica']] },
  ABCD: { A: ['Peito e tríceps', ['supino-reto', 'supino-maquina', 'flexao', 'triceps-polia']], B: ['Costas e bíceps', ['pulley-frente', 'remada-aberta', 'remada-maquina', 'biceps-polia']], C: ['Quadríceps', ['agachamento-livre', 'agachamento-smith', 'leg-press-45', 'leg-press-maquina']], D: ['Posteriores e glúteos', ['levantamento-terra', 'elevacao-pelvica', 'hang-clean']] },
};
function ensureSplitTpls(scheme) {
  const def = SPLIT_DEF[scheme];
  for (const L of scheme.split('')) {
    if (S.split.tpls[L] && tplById(S.split.tpls[L])) continue;
    const id = `tpl-${scheme.toLowerCase()}-${L.toLowerCase()}`;
    if (!tplById(id)) S.templates.push({ id, name: `${scheme} · ${L}: ${def[L][0]}`, items: def[L][1].filter(exById).map(ex => I(ex, '3', '8-12', null)) });
    S.split.tpls[L] = id;
  }
}
function ensureFullBodyTpl() {
  if (S.fullbody.tpl && tplById(S.fullbody.tpl)) return;
  if (!tplById('tpl-fullbody')) S.templates.push({ id: 'tpl-fullbody', name: 'Full Body', items: ['supino-reto', 'pulley-frente', 'agachamento-livre', 'remada-maquina', 'elevacao-pelvica', 'triceps-polia'].filter(exById).map(ex => I(ex, '3', '8-12', null)) });
  S.fullbody.tpl = 'tpl-fullbody';
}
const isDoneW = w => !w.planned;
function nextLetter(exclude) {
  const letters = S.split.letters.split('');
  const last = S.workouts.filter(w => isDoneW(w) && w.id !== exclude && letters.includes(w.split)).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : 0)[0];
  return last ? letters[(letters.indexOf(last.split) + 1) % letters.length] : letters[0];
}
function weekStart(date) { const d = parseISO(date); return addDays(date, -((d.getDay() + 6) % 7)); }
function weekDone(date, exclude) { const a = weekStart(date), b = addDays(a, 6); return S.workouts.filter(w => isDoneW(w) && w.id !== exclude && w.date >= a && w.date <= b).length; }
function lastOfLetter(L) { return S.workouts.filter(w => isDoneW(w) && w.split === L).map(w => w.date).sort().pop(); }
function context(date, opt = {}) {
  const mode = S.mode || 'free';
  if (mode === 'split') {
    ensureSplitTpls(S.split.letters);
    const letters = S.split.letters.split('');
    const letter = letters.includes(opt.letter) ? opt.letter : nextLetter(opt.exclude);
    return { program: null, mode, letters, letter, tpl: tplById(S.split.tpls[letter]), goal: S.split.goal || 'Hipertrofia' };
  }
  if (mode === 'fullbody') {
    ensureFullBodyTpl();
    return { program: null, mode, tpl: tplById(S.fullbody.tpl), perWeek: S.fullbody.perWeek, weekDone: weekDone(date, opt.exclude), goal: S.fullbody.goal || 'Hipertrofia' };
  }
  const p = mode === 'program' ? activeProgram() : null;
  if (p && date >= p.start && date <= programEnd(p)) {
    const ph = phaseAt(p, date);
    const total = p.phases.reduce((a, f) => a + f.weeks, 0);
    return { program: p, mode: 'program', phaseIdx: ph.idx, phase: ph.phase, week: ph.week, wip: ph.wip, total, tpl: tplById(ph.phase.template), goal: ph.phase.goal };
  }
  return { program: null, mode: 'free', goal: S.freeGoal };
}
function repsFor(ctx, item) {
  const ph = ctx.phase;
  const ex = exById(item.ex);
  if (ph && ph.strategy === 'regress' && ex && ex.measure === 'load') {
    const a = range(ph.repsStart), b = range(ph.repsEnd);
    if (a && b) {
      const t = ph.weeks > 1 ? (ctx.wip - 1) / (ph.weeks - 1) : 1;
      return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t)];
    }
  }
  return range(item.reps);
}
function ctxLine(ctx) {
  if (ctx.program) return `Semana ${ctx.week} de ${ctx.total} · ${ctx.phase.name} · ${ctx.goal}`;
  if (ctx.mode === 'split') return `Fichas ${ctx.letters.join('')} · Treino ${ctx.letter} · ${ctx.goal}`;
  if (ctx.mode === 'fullbody') return `Full Body · ${ctx.weekDone} de ${ctx.perWeek} na semana · ${ctx.goal}`;
  return `Treino livre${S.freeGoal ? ' · ' + S.freeGoal : ''}`;
}

/* ---------- histórico, 1RM e previsão ---------- */
function sessions(exId, excludeId) {
  const out = [];
  for (const w of S.workouts) {
    if (w.id === excludeId) continue;
    for (const en of w.entries) if (en.ex === exId && en.sets.some(s => s.reps > 0 || s.load > 0)) out.push({ date: w.date, w, en });
  }
  return out.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
}
const topSet = en => en.sets.filter(s => s.reps > 0).reduce((b, s) => (!b || (s.load ?? 0) > (b.load ?? 0) || ((s.load ?? 0) === (b.load ?? 0) && s.reps > b.reps)) ? s : b, null);
const bestE1 = en => en.sets.reduce((m, s) => Math.max(m, epley(s.load, s.reps) || 0), 0) || null;
function est1RM(exId, excludeId) {
  const ss = sessions(exId, excludeId);
  if (!ss.length) return null;
  const last = ss[ss.length - 1].date;
  let best = 0;
  for (const s of ss) if (daysBetween(s.date, last) <= 42) best = Math.max(best, bestE1(s.en) || 0);
  return best || null;
}
function ratios(exIds, excludeId) {
  const r = [];
  for (const w of S.workouts.slice().sort((a, b) => a.date < b.date ? -1 : 1)) {
    if (w.id === excludeId) continue;
    for (const en of w.entries) {
      if (!exIds.includes(en.ex) || !en.pred || en.pred.method !== 'pct' || !(en.pred.raw > 0)) continue;
      const t = topSet(en);
      if (t && t.load > 0) r.push(t.load / en.pred.raw);
    }
  }
  return r;
}
function weighted(r) {
  const last = r.slice(-6);
  if (!last.length) return null;
  let s = 0, wsum = 0;
  last.forEach((v, i) => { const w = i + 1; s += v * w; wsum += w; });
  return s / wsum;
}
function factorFor(ex, excludeId) {
  const own = weighted(ratios([ex.id], excludeId));
  if (own) return { f: own, src: 'seu histórico' };
  const grp = S.exercises.filter(x => x.group === ex.group && x.id !== ex.id).map(x => x.id);
  const g = weighted(ratios(grp, excludeId));
  if (g) return { f: g, src: `grupo ${ex.group.toLowerCase()}` };
  return { f: 1, src: null };
}
function predict(exId, ctx, item, excludeId) {
  const ex = exById(exId);
  if (!ex || ex.measure !== 'load') return null;
  const ss = sessions(exId, excludeId);
  const pct = item && item.pct ? item.pct : null;
  const e1 = est1RM(exId, excludeId);
  const round = v => Math.max(0, Math.round(v / ex.inc) * ex.inc);
  if (pct && e1) {
    const raw = e1 * pct / 100;
    const fx = factorFor(ex, excludeId);
    return { load: round(raw * fx.f), raw, method: 'pct', pct, e1, f: fx.f, src: fx.src };
  }
  if (ss.length) { const t = topSet(ss[ss.length - 1].en); if (t && t.load != null) return { load: t.load, method: 'last' }; }
  return null;
}
function predText(p, ex) {
  if (!p) return 'Sem histórico ainda: a previsão aparece depois do primeiro registro.';
  if (p.method === 'pct') {
    let s = `Previsão <b>${fmt(p.load)} ${unitTxt(ex)}</b>: ${p.pct}% do 1RM estimado de ${fmt(p.e1)}`;
    if (p.src && Math.abs(p.f - 1) > 0.005) s += `, ajustado pelo ${p.src} (${p.f > 1 ? '+' : ''}${fmt((p.f - 1) * 100, 0)}%)`;
    return s;
  }
  return `Previsão <b>${fmt(p.load)} ${unitTxt(ex)}</b>: mesma carga da última vez.`;
}
function lastTxt(exId, excludeId) {
  const ss = sessions(exId, excludeId);
  if (!ss.length) return 'Primeira vez';
  const s = ss[ss.length - 1], ex = exById(exId);
  const sets = s.en.sets.filter(x => x.reps > 0);
  const parts = ex.measure === 'load' ? sets.map(x => `${fmt(x.load)}×${x.reps}`) : sets.map(x => `${x.reps}`);
  return `Última (${fmtShort(s.date)}): ${parts.join(', ')}${ex.measure === 'load' && ex.perSide ? ' por lado' : ''}`;
}

/* ---------- animação: janelas que crescem do toque ---------- */
let lastTap = { x: innerWidth / 2, y: innerHeight / 2 };
document.addEventListener('pointerdown', e => { lastTap = { x: e.clientX, y: e.clientY }; }, true);
const stack = [];
function openSheet({ title, sub = '', body, foot, onClose, origin }) {
  const o = origin || lastTap;
  const veil = document.createElement('div'); veil.className = 'veil';
  const sh = document.createElement('section'); sh.className = 'sheet'; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-label', title);
  sh.innerHTML = `<div class="hd"><div class="sp"><h2>${esc(title)}</h2>${sub ? `<div class="muted">${sub}</div>` : ''}</div><button class="x" aria-label="Fechar">×</button></div><div class="bd"></div>${foot ? '<div class="ft"></div>' : ''}`;
  document.body.append(veil, sh);
  const r = sh.getBoundingClientRect();
  sh.style.transformOrigin = `${o.x - r.left}px ${o.y - r.top}px`;
  const entry = { veil, sh, onClose };
  stack.push(entry);
  const close = () => closeSheet(entry);
  veil.addEventListener('click', close);
  sh.querySelector('.x').addEventListener('click', close);
  const bd = sh.querySelector('.bd');
  body(bd, close, sh);
  if (foot) foot(sh.querySelector('.ft'), close);
  return { close, bd, sh, sub: t => { const m = sh.querySelector('.hd .muted'); if (m) m.innerHTML = t; } };
}
function closeSheet(entry) {
  const i = stack.indexOf(entry); if (i < 0) return;
  stack.splice(i, 1);
  entry.veil.classList.add('out'); entry.sh.classList.add('out');
  setTimeout(() => { entry.veil.remove(); entry.sh.remove(); }, 200);
  if (entry.onClose) entry.onClose();
}
function openMenu(x, y, title, items) {
  const veil = document.createElement('div'); veil.className = 'veil'; veil.style.zIndex = 30; veil.style.background = 'rgba(27,42,74,.18)';
  const m = document.createElement('div'); m.className = 'menu'; m.setAttribute('role', 'menu');
  m.innerHTML = `<div class="t">${esc(title)}</div>` + items.map((it, i) => `<button role="menuitem" data-i="${i}" class="${it.danger ? 'd' : ''}">${esc(it.label)}</button>`).join('');
  document.body.append(veil, m);
  const w = 210, h = m.offsetHeight;
  const left = Math.min(Math.max(x - 24, 10), innerWidth - w - 10), top = Math.min(Math.max(y - 24, 10), innerHeight - h - 10);
  m.style.left = left + 'px'; m.style.top = top + 'px'; m.style.transformOrigin = `${x - left}px ${y - top}px`;
  const close = () => { veil.classList.add('out'); m.style.animation = 'shrink .18s ease-in both'; setTimeout(() => { veil.remove(); m.remove(); }, 180); };
  veil.addEventListener('click', close);
  m.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; close(); items[+b.dataset.i].act(); });
}
function openInfo(x, y, title, html) {
  const veil = document.createElement('div'); veil.className = 'veil'; veil.style.zIndex = 30;
  const m = document.createElement('div'); m.className = 'infopop'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', title);
  m.innerHTML = `<h3>${esc(title)}</h3>${html}<button class="btn full" type="button">Entendi</button>`;
  document.body.append(veil, m);
  const w = m.offsetWidth, h = m.offsetHeight;
  const left = (innerWidth - w) / 2, top = Math.min(Math.max(y - h / 2, 16), innerHeight - h - 16);
  m.style.left = left + 'px'; m.style.top = top + 'px'; m.style.transformOrigin = `${x - left}px ${y - top}px`;
  const close = () => { veil.classList.add('out'); m.style.animation = 'shrink .18s ease-in both'; setTimeout(() => { veil.remove(); m.remove(); }, 180); };
  veil.addEventListener('click', close); m.querySelector('button').addEventListener('click', close);
}
const INFO = {
  rpe: ['Esforço (RPE)', `<p>RPE é a <b>percepção de esforço</b>: uma nota de 6 a 10 para o quanto a série foi pesada, contando quantas repetições ainda sobravam.</p>
    <div class="rpetab">
      <div><b>10</b><span>No limite, não saía mais nenhuma</span></div>
      <div><b>9</b><span>Ainda saía 1 repetição</span></div>
      <div><b>8</b><span>Ainda saíam 2</span></div>
      <div><b>7</b><span>Ainda saíam 3</span></div>
      <div><b>6</b><span>Ainda saíam 4 ou mais</span></div>
    </div>
    <p class="muted">Opcional. Ajuda a comparar dias com a mesma carga, mas um bem mais difícil que o outro.</p>`],
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-info]'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const r = b.getBoundingClientRect(); const [t, h] = INFO[b.dataset.info];
  openInfo(r.left + r.width / 2, r.top + r.height / 2, t, h);
}, true);
function longPress(el, cb) {
  let t = null, sx = 0, sy = 0;
  const cancel = () => { clearTimeout(t); t = null; };
  el.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; cancel(); t = setTimeout(() => { t = null; if (navigator.vibrate) navigator.vibrate(15); cb(sx, sy); }, 450); });
  el.addEventListener('pointermove', e => { if (t && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) cancel(); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => el.addEventListener(ev, cancel));
  el.addEventListener('contextmenu', e => e.preventDefault());
}
function toast(msg) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.append(t);
  setTimeout(() => { t.style.animation = 'fadeo .3s both'; setTimeout(() => t.remove(), 300); }, 1800);
}

/* ---------- seletor de exercícios (botão +) ---------- */
function lastUsed() {
  const m = {};
  for (const w of S.workouts) for (const en of w.entries) if (!m[en.ex] || m[en.ex] < w.date) m[en.ex] = w.date;
  return m;
}
function openPicker({ title = 'Escolher exercício', prefer = [], onPick }) {
  openSheet({ title, sub: 'Toque para escolher', body(bd, close) {
    let q = '';
    const draw = () => {
      const lu = lastUsed();
      let xs = S.exercises.filter(x => !q || x.name.toLowerCase().includes(q) || x.group.toLowerCase().includes(q));
      const sort = S.prefs.sort;
      const byName = (a, b) => a.name.localeCompare(b.name, 'pt-BR');
      if (sort === 'name') xs.sort(byName);
      else if (sort === 'group') xs.sort((a, b) => (GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group)) || byName(a, b));
      else xs.sort((a, b) => ((lu[b.id] || '') > (lu[a.id] || '') ? 1 : (lu[b.id] || '') < (lu[a.id] || '') ? -1 : byName(a, b)));
      const pref = prefer.map(exById).filter(Boolean);
      let html = `<div class="chips" style="margin-bottom:10px">${[['name', 'Nome'], ['group', 'Grupo muscular'], ['recent', 'Últimos usados']].map(([k, l]) => `<button class="chip ${sort === k ? 'on' : ''}" data-sort="${k}">${l}</button>`).join('')}</div>`;
      html += `<input type="search" placeholder="Buscar" value="${esc(q)}" id="pq" aria-label="Buscar exercício">`;
      if (pref.length && !q) html += `<div class="lbl">Sugeridos (mesmo grupo)</div><div class="card list" style="padding:4px 12px">${pref.map(itemHtml).join('')}</div>`;
      let cur = null; html += '<div class="card list" style="padding:4px 12px;margin-top:12px">';
      for (const x of xs) {
        if (sort === 'group' && x.group !== cur) { cur = x.group; html += `<div class="lbl" style="margin:12px 0 2px">${esc(cur)}</div>`; }
        html += itemHtml(x, lu);
      }
      html += '</div><button class="btn g full" id="newex">Criar exercício novo</button>';
      bd.innerHTML = html;
      function itemHtml(x) { return `<button class="it" data-id="${x.id}"><div class="sp"><div style="font-weight:600">${esc(x.name)}</div><div class="muted">${esc(x.group)}${lu[x.id] ? ' · ' + fmtShort(lu[x.id]) : ''}</div></div><span class="pill">${x.measure === 'load' ? 'carga' : x.measure === 'reps' ? 'reps' : 'tempo'}</span></button>`; }
      const inp = bd.querySelector('#pq');
      inp.addEventListener('input', () => { q = inp.value.trim().toLowerCase(); const pos = inp.selectionStart; draw(); const n = bd.querySelector('#pq'); n.focus(); n.setSelectionRange(pos, pos); });
    };
    bd.addEventListener('click', e => {
      const c = e.target.closest('[data-sort]'); if (c) { S.prefs.sort = c.dataset.sort; save(); draw(); return; }
      const it = e.target.closest('[data-id]'); if (it) { close(); onPick(it.dataset.id); return; }
      if (e.target.closest('#newex')) editExercise(null, id => { close(); onPick(id); });
    });
    draw();
  } });
}

/* ---------- registrar treino ---------- */
function draftFor(date, ctx) {
  ctx = ctx || context(date);
  const entries = [];
  if (ctx.tpl) {
    for (const item of ctx.tpl.items) entries.push(newEntry(item.ex, ctx, item, null));
  } else {
    const prev = S.workouts.filter(w => w.date <= date).sort((a, b) => a.date < b.date ? 1 : -1)[0];
    if (prev) for (const en of prev.entries) entries.push(newEntry(en.ex, ctx, null, null, en.pair));
  }
  return { id: null, date, entries, split: ctx.letter || null };
}
function itemFor(ctx, exId) { return ctx.tpl ? ctx.tpl.items.find(i => i.ex === exId || (i.alts || []).includes(exId)) : null; }
function suggestSets(exId, ctx, item, excludeId) {
  const ex = exById(exId);
  item = item || itemFor(ctx, exId);
  const ss = sessions(exId, excludeId);
  const last = ss.length ? ss[ss.length - 1].en : null;
  const rr = item ? repsFor(ctx, item) : null;
  const setsR = item ? range(item.sets) : null;
  const n = last ? last.sets.length : setsR ? setsR[0] : 3;
  const pred = predict(exId, ctx, item, excludeId);
  const lastTop = last ? topSet(last) : null;
  const sets = [];
  for (let i = 0; i < Math.max(1, n); i++) {
    const ls = last && last.sets[i];
    sets.push({ load: ex.measure === 'load' ? (pred ? pred.load : ls ? ls.load : null) : null, reps: rr ? rr[1] : ls ? ls.reps : lastTop ? lastTop.reps : null });
  }
  return { sets, pred: pred ? { load: pred.load, raw: pred.raw ?? null, method: pred.method } : null };
}
function newEntry(exId, ctx, item, excludeId, pair) {
  item = item || itemFor(ctx, exId);
  return { ex: exId, sets: [], pred: null, pair: item ? !!item.pair : !!pair, rpe: null, open: false };
}
const isDone = w => w.entries.some(en => en.sets.length);
const setOk = (en, x) => ((exById(en.ex) || { measure: 'load' }).measure === 'load' ? x.load > 0 : x.reps > 0);
const hasVals = en => en.sets.some(x => setOk(en, x));
const counts = en => hasVals(en) && (en.saved || en.edited);
function openWorkout(existing) {
  const w = existing ? JSON.parse(JSON.stringify(existing)) : draftFor(today());
  const ctxFor = () => context(w.date, { letter: w.split, exclude: w.id });
  w.entries.forEach(en => { en.saved = hasVals(en); en.open = false; });
  let ctx = ctxFor();
  let touched = false, labelFn = null;
  const title = existing ? (isDone(existing) ? 'Editar treino' : 'Treino planejado') : 'Novo treino';
  const sh = openSheet({ title, sub: ctxLine(ctx), body(bd) { bd.addEventListener('input', onInput); bd.addEventListener('click', onClick); },
    foot(ft, close) {
      ft.innerHTML = `<button class="btn" id="addex" aria-label="Adicionar exercício" style="width:56px;padding:0;font-size:26px">+</button>${existing ? '<button class="btn g" id="delw" style="padding:0 14px">Excluir</button>' : ''}<button class="btn o sp" id="savew">Salvar</button>`;
      const sv = ft.querySelector('#savew');
      const label = () => { sv.textContent = w.entries.some(counts) ? 'Salvar treino' : 'Salvar como planejado'; };
      labelFn = label; label();
      ft.querySelector('#addex').onclick = () => openPicker({ title: 'Adicionar exercício', onPick: id => {
        w.entries.push(newEntry(id, ctx, null, w.id)); touched = true; draw(w.entries.length - 1);
        setTimeout(() => sh && sh.bd.scrollTo({ top: sh.bd.scrollHeight, behavior: 'smooth' }), 60);
      } });
      sv.onclick = () => { if (!w.entries.length) { shake(sv); toast('Adicione pelo menos um exercício'); return; } if (saveWorkout(w)) { close(); render(); } };
      const d = ft.querySelector('#delw'); if (d) d.onclick = () => { if (confirm('Excluir este treino?')) { S.workouts = S.workouts.filter(x => x.id !== w.id); save(); close(); render(); toast('Treino excluído'); } };
    } });
  function setsHtml(en, i) {
    const ex = exById(en.ex) || { measure: 'load' };
    const isLoad = ex.measure === 'load';
    const item = itemFor(ctx, en.ex);
    const p = isLoad ? predict(en.ex, ctx, item, w.id) : null;
    return `${isLoad ? `<div class="pred">${predText(p, ex)}</div>` : ''}
      <div class="sets"><div class="sethd"><span>#</span><span>${isLoad ? unitTxt(ex) : ''}</span><span>${ex.measure === 'time' ? 'segundos' : 'reps'}</span><span></span></div>
      ${en.sets.map((s, j) => `<div class="set"><span class="n">${j + 1}</span>${isLoad ? `<input inputmode="decimal" data-f="load" data-i="${i}" data-j="${j}" value="${s.load ?? ''}" aria-label="Carga da série ${j + 1}">` : '<span></span>'}<input inputmode="numeric" data-f="reps" data-i="${i}" data-j="${j}" value="${s.reps ?? ''}" aria-label="Repetições da série ${j + 1}"><button class="rm" data-rm="${i}.${j}" aria-label="Remover série">−</button></div>`).join('')}
      <button class="addset" data-add="${i}">+ série</button>
      <div class="row" style="margin-top:8px"><span class="muted sp lblinfo">Esforço (opcional)<button type="button" class="info" data-info="rpe" aria-label="O que é RPE?">i</button></span><select data-rpe="${i}" style="width:120px;min-height:38px" aria-label="Esforço">${['', '6', '7', '8', '9', '10'].map(v => `<option value="${v}" ${String(en.rpe ?? '') === v ? 'selected' : ''}>${v ? 'RPE ' + v : '—'}</option>`).join('')}</select></div>
      <div class="exact"><button class="btn g sm" data-clear="${i}">Limpar</button><button class="btn o sm sp" data-saveex="${i}">${en.saved || en.wasSaved ? 'Salvar alterações' : 'Salvar exercício'}</button></div></div>`;
  }
  function entryHtml(en, i) {
    const ex = exById(en.ex) || { name: '(exercício removido)' };
    const item = itemFor(ctx, en.ex);
    return `<div class="ex ${en.pair && i > 0 ? 'pair' : ''} ${en.open ? 'open' : ''} ${en.saved ? 'saved' : en.edited && hasVals(en) ? 'pending' : ''}" data-i="${i}">
      <div class="eh" data-hold="${i}" data-toggle="${i}" role="button" tabindex="0" aria-expanded="${en.open}"><span class="dot" aria-hidden="true"></span><div class="sp"><b>${en.pair && i > 0 ? '+ ' : ''}${esc(ex.name)}</b><div class="muted">${esc(en.saved ? savedTxt(en) : lastTxt(en.ex, w.id))}</div></div>${item ? `<span class="pill n">${item.pct ? item.pct + '% ' : ''}${rangeTxt(repsFor(ctx, item))}</span>` : ''}<span class="chev" aria-hidden="true">›</span></div>
      <div class="body"><div class="inner">${en.open ? setsHtml(en, i) : ''}</div></div></div>`;
  }
  function bindHold(el) {
    longPress(el, (x, y) => {
      const i = +el.dataset.hold, ex = exById(w.entries[i].ex);
      el.dataset.lp = '1'; setTimeout(() => { delete el.dataset.lp; }, 700);
      squish(el.closest('.ex'));
      openMenu(x, y, ex ? ex.name : '', [
        { label: 'Substituir', act: () => { const grp = ex ? S.exercises.filter(o => o.group === ex.group && o.id !== ex.id).map(o => o.id) : []; openPicker({ title: 'Substituir por', prefer: grp, onPick: id => { const old = w.entries[i]; w.entries[i] = newEntry(id, ctx, null, w.id, old.pair); touched = true; draw(i); } }); } },
        { label: 'Excluir', danger: true, act: () => { const card = sh.bd.querySelector(`.ex[data-i="${i}"]`); touched = true; if (card) { card.classList.add('gone'); setTimeout(() => { w.entries.splice(i, 1); draw(); }, 220); } else { w.entries.splice(i, 1); draw(); } } },
      ]);
    });
  }
  function draw(popIdx) {
    const bd = sh.bd;
    let html = `<label class="f" for="wdate" style="margin-top:0">Data do treino</label><input type="date" id="wdate" value="${w.date}">`;
    if (ctx.mode === 'split') html += `<div class="lchips" role="tablist" aria-label="Ficha">${ctx.letters.map(L => `<button type="button" class="lchip${L === ctx.letter ? ' on' : ''}" data-letter="${L}" role="tab" aria-selected="${L === ctx.letter}"><b>${L}</b><span>${esc((tplById(S.split.tpls[L]) || {}).name ? tplById(S.split.tpls[L]).name.replace(/^.*?:\s*/, '') : '')}</span></button>`).join('')}</div>`;
    if (ctx.mode === 'fullbody') html += `<p class="muted" style="margin:8px 4px 4px">Ficha ${esc(ctx.tpl ? ctx.tpl.name : '')} · ${ctx.weekDone} de ${ctx.perWeek} treinos nesta semana</p>`;
    if (ctx.program) html += `<p class="muted" style="margin:8px 4px 4px">Ficha ${esc(ctx.tpl ? ctx.tpl.name : '')}${ctx.phase.strategy === 'regress' ? ` · repetições desta semana: ${rangeTxt(repsFor(ctx, { ex: 'x', reps: ctx.phase.repsStart }))}` : ''}</p>`;
    html += `<p class="muted" style="margin:4px 4px 10px">Toque num exercício, preencha e toque em Salvar exercício. O círculo fica laranja quando ele está salvo. Sem nenhum exercício preenchido, o treino fica como planejado.</p>`;
    if (!w.entries.length) html += `<div class="empty">Nenhum exercício. Toque em + para adicionar.</div>`;
    html += w.entries.map(entryHtml).join('');
    html += `<p class="muted" style="text-align:center;margin:14px 0 4px">Toque e segure num exercício para excluir ou substituir.</p>`;
    bd.innerHTML = html;
    bd.querySelectorAll('[data-hold]').forEach(bindHold);
    if (popIdx != null) { const c = bd.querySelector(`.ex[data-i="${popIdx}"]`); if (c) { c.classList.add('pop'); setTimeout(() => c.classList.remove('pop'), 360); } }
    bd.querySelector('#wdate').addEventListener('change', e => {
      if (!e.target.value) return;
      w.date = e.target.value; ctx = ctxFor(); sh.sub(ctxLine(ctx));
      if (!existing && !touched) { const d = draftFor(w.date, ctx); w.entries = d.entries; }
      draw();
    });
    if (labelFn) labelFn();
  }
  function toggle(i) {
    const en = w.entries[i];
    const card = sh.bd.querySelector(`.ex[data-i="${i}"]`);
    squish(card);
    touched = true;
    if (!en.open) {
      if (!en.sets.length) { const sg = suggestSets(en.ex, ctx, null, w.id); en.sets = sg.sets; en.pred = sg.pred; }
      en.open = true;
      card.querySelector('.inner').innerHTML = setsHtml(en, i);
      requestAnimationFrame(() => { card.classList.add('open'); card.querySelector('.eh').setAttribute('aria-expanded', 'true'); });
    } else {
      en.open = false;
      card.classList.remove('open'); card.querySelector('.eh').setAttribute('aria-expanded', 'false');
      setTimeout(() => { if (!en.open) card.querySelector('.inner').innerHTML = ''; }, 300);
    }
    if (labelFn) labelFn();
  }
  function onInput(e) {
    const t = e.target;
    if (t.dataset.f) { touched = true; const en = w.entries[+t.dataset.i]; en.sets[+t.dataset.j][t.dataset.f] = num(t.value); en.edited = true; markDirty(+t.dataset.i); const cd = sh.bd.querySelector(`.ex[data-i="${t.dataset.i}"]`); if (cd) cd.classList.toggle('pending', hasVals(en)); }
    if (t.dataset.rpe != null) { w.entries[+t.dataset.rpe].rpe = num(t.value); markDirty(+t.dataset.rpe); }
    if (labelFn) labelFn();
  }
  function markDirty(i) {
    const en = w.entries[i]; if (!en.saved) return;
    en.saved = false; en.wasSaved = true;
    const card = sh.bd.querySelector(`.ex[data-i="${i}"]`); if (!card) return;
    card.classList.remove('saved'); const b = card.querySelector('[data-saveex]'); if (b) b.textContent = 'Salvar alterações';
  }
  function saveEntry(i, btn) {
    const en = w.entries[i];
    if (!hasVals(en)) { shake(btn); toast(((exById(en.ex) || {}).measure || 'load') === 'load' ? 'Preencha a carga' : 'Preencha as repetições'); return; }
    en.saved = true; en.wasSaved = false; touched = true;
    if (!saveWorkout(w, true)) return;
    render();
    const card = sh.bd.querySelector(`.ex[data-i="${i}"]`);
    card.querySelector('.muted').textContent = savedTxt(en);
    toggle(i);
    card.classList.remove('pending'); card.classList.add('saved');
    const dot = card.querySelector('.dot'); dot.classList.remove('pop'); void dot.offsetWidth; dot.classList.add('pop');
    toast(`${exById(en.ex)?.name || 'Exercício'} salvo`);
  }
  function savedTxt(en) {
    const ex = exById(en.ex) || { measure: 'load' };
    const v = en.sets.filter(x => setOk(en, x));
    return `${v.length} ${v.length === 1 ? 'série' : 'séries'}` + (ex.measure === 'load' ? ` · até ${Math.max(...v.map(x => x.load || 0))} kg` : '');
  }
  function redrawSets(i) { const card = sh.bd.querySelector(`.ex[data-i="${i}"]`); card.querySelector('.inner').innerHTML = setsHtml(w.entries[i], i); }
  function onClick(e) {
    const tg = e.target.closest('[data-toggle]');
    if (tg) { if (!tg.dataset.lp) toggle(+tg.dataset.toggle); delete tg.dataset.lp; return; }
    const a = e.target.closest('[data-add]');
    if (a) { const i = +a.dataset.add, en = w.entries[i]; const l = en.sets[en.sets.length - 1]; en.sets.push({ load: l ? l.load : null, reps: l ? l.reps : null }); touched = true; en.edited = true; markDirty(i); redrawSets(i); const rows = sh.bd.querySelectorAll(`.ex[data-i="${i}"] .set`); rows[rows.length - 1].classList.add('pop'); return; }
    const r = e.target.closest('[data-rm]');
    if (r) { const [i, j] = r.dataset.rm.split('.').map(Number); const row = r.closest('.set'); row.classList.add('gone'); touched = true; w.entries[i].edited = true; markDirty(i); setTimeout(() => { w.entries[i].sets.splice(j, 1); if (!w.entries[i].sets.length) { w.entries[i].open = false; draw(); } else redrawSets(i); }, 180); return; }
    const c = e.target.closest('[data-clear]');
    if (c) { const i = +c.dataset.clear; const en = w.entries[i]; const was = en.saved; en.sets = []; en.pred = null; en.saved = false; en.edited = false; sh.bd.querySelector(`.ex[data-i="${i}"]`).classList.remove('saved'); toggle(i); if (was) { saveWorkout(w, true); render(); } if (labelFn) labelFn(); return; }
    const lc = e.target.closest('[data-letter]');
    if (lc) {
      if (lc.dataset.letter === w.split) return;
      w.split = lc.dataset.letter; ctx = ctxFor(); sh.sub(ctxLine(ctx));
      const keep = w.entries.filter(counts);
      const fresh = draftFor(w.date, ctx).entries.filter(en => !keep.some(k => k.ex === en.ex));
      w.entries = keep.concat(fresh);
      const scroller = sh.bd; const y = scroller.scrollTop;
      draw(); scroller.scrollTop = y;
      sh.bd.querySelectorAll('.ex').forEach((c, k) => { c.style.animationDelay = (k * 30) + 'ms'; c.classList.add('pop'); setTimeout(() => { c.classList.remove('pop'); c.style.animationDelay = ''; }, 360 + k * 30); });
      return;
    }
    const se = e.target.closest('[data-saveex]');
    if (se) { saveEntry(+se.dataset.saveex, se); }
  }
  draw();
}
function shake(el) { if (!el) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); setTimeout(() => el.classList.remove('shake'), 450); }
function squish(el) { if (!el) return; el.classList.remove('squish'); void el.offsetWidth; el.classList.add('squish'); setTimeout(() => el.classList.remove('squish'), 340); }
function saveWorkout(w, quiet) {
  const wctx = context(w.date, { letter: w.split, exclude: w.id });
  const entries = w.entries.map(en => {
    const sets = counts(en) ? en.sets.filter(x => setOk(en, x)) : [];
    return { ex: en.ex, sets, pred: sets.length ? en.pred : null, pair: !!en.pair, rpe: sets.length ? en.rpe : null };
  });
  if (!entries.length) { toast('Adicione pelo menos um exercício'); return false; }
  const ctx = wctx;
  const done = entries.some(en => en.sets.length);
  if (!w.id) w.id = uid();
  const rec = { id: w.id, date: w.date, planned: !done, mode: ctx.mode, split: ctx.mode === 'split' ? ctx.letter : null, programId: ctx.program ? ctx.program.id : null, phaseIdx: ctx.program ? ctx.phaseIdx : null, week: ctx.program ? ctx.week : null, goal: ctx.goal || null, entries };
  const prs = [];
  for (const en of entries) {
    if (!en.sets.length) continue;
    const before = sessions(en.ex, rec.id).reduce((m, s) => Math.max(m, bestE1(s.en) || 0), 0);
    const now = bestE1(en) || 0;
    if (before && now > before + 0.01) prs.push(exById(en.ex)?.name);
  }
  const i = S.workouts.findIndex(x => x.id === rec.id);
  if (i >= 0) S.workouts[i] = rec; else S.workouts.push(rec);
  save();
  if (quiet) return true;
  toast(!done ? 'Treino planejado salvo' : prs.length > 2 ? `Recorde em ${prs.length} exercícios!` : prs.length ? `Recorde em ${prs.join(' e ')}!` : 'Treino salvo');
  return true;
}

/* ---------- telas ---------- */
let tab = 'treinar';
function render() {
  const ctx = context(today());
  $('#ctxline').textContent = ctxLine(ctx);
  $('#title').textContent = { treinar: 'Treinar', historico: 'Histórico', evolucao: 'Evolução' }[tab];
  document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  const m = $('#main');
  document.querySelectorAll('.cta').forEach(x => x.remove());
  if (tab === 'treinar') renderTreinar(m, ctx);
  if (tab === 'historico') renderHistorico(m);
  if (tab === 'evolucao') renderEvolucao(m);
}
const CHEV = '<svg class="mc-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
function splitCard(ctx) {
  const tiles = ctx.letters.map(L => { const d = lastOfLetter(L); return `<div class="mc-tile${L === ctx.letter ? ' next' : ''}"><b>${L}</b><span>${d ? fmtShort(d) : '—'}</span></div>`; }).join('');
  const t = tplById(S.split.tpls[ctx.letter]);
  return `<button class="card modecard" id="modecard" data-mode="split">
    <div class="mc-top"><span class="mc-eye">Fichas ${ctx.letters.join('')}</span>${CHEV}</div>
    <div class="mc-name">${esc(ctx.goal)}</div>
    <div class="mc-big num dark">Próximo: Treino ${ctx.letter}</div>
    <div class="mc-subd">${esc(t ? t.name.replace(/^.*?:\s*/, '') : '')}</div>
    <div class="mc-tiles">${tiles}</div>
    <div class="mc-cap">Data do último treino de cada ficha</div>
  </button>`;
}
function fullBodyCard(ctx) {
  const n = ctx.perWeek, d = Math.min(ctx.weekDone, n);
  const pips = Array.from({ length: n }, (_, i) => `<i class="${i < d ? 'on' : ''}"></i>`).join('');
  const extra = ctx.weekDone > n ? ` <small>(+${ctx.weekDone - n})</small>` : '';
  const t = ctx.tpl;
  const last = S.workouts.filter(isDoneW).map(w => w.date).sort().pop();
  return `<button class="card modecard" id="modecard" data-mode="fullbody">
    <div class="mc-top"><span class="mc-eye">Full Body · ${n}× por semana</span>${CHEV}</div>
    <div class="mc-name">${esc(ctx.goal)}</div>
    <div class="mc-big num dark">${ctx.weekDone} de ${n}<small class="g"> treinos na semana</small>${extra}</div>
    <div class="mc-pips">${pips}</div>
    <div class="mc-stats2"><span>Ficha <b>${esc(t ? t.name : '')}</b> · ${t ? t.items.length : 0} exercícios</span><span>${last ? 'Último: ' + fmtShort(last) : 'Nenhum treino ainda'}</span></div>
  </button>`;
}
function modeCard(ctx) {
  const t = today();
  const done = S.workouts.filter(w => !w.planned);
  const inDays = n => done.filter(w => w.date > addDays(t, -n) && w.date <= t).length;
  const last = done.map(w => w.date).sort().pop();
  const p = S.mode === 'program' ? (ctx.program || activeProgram()) : null;
  if (S.mode === 'split') return splitCard(ctx);
  if (S.mode === 'fullbody') return fullBodyCard(ctx);
  if (p) {
    const total = p.phases.reduce((a, f) => a + f.weeks, 0);
    const started = !!ctx.program;
    const idx = started ? ctx.phaseIdx : -1;
    const bars = p.phases.map((f, i) => `<div class="mc-ph${i < idx ? ' past' : i === idx ? ' now' : ''}" style="flex:${f.weeks}"><i>${i === idx ? `<b style="width:${Math.round(ctx.wip / f.weeks * 100)}%"></b>` : ''}</i><span>${esc(f.name)}</span></div>`).join('');
    const comp = p.competition ? Math.max(0, daysBetween(t, p.competition)) : null;
    const head = started
      ? `<div class="mc-big num">Semana ${ctx.week}<small> de ${total}</small></div><div class="mc-sub">${esc(ctx.phase.name)} · semana ${ctx.wip} de ${ctx.phase.weeks}${ctx.goal ? ` · <span class="mc-goal">${esc(ctx.goal)}</span>` : ''}</div>`
      : `<div class="mc-big num">Começa ${fmtShort(p.start)}</div><div class="mc-sub">${total} semanas · ${p.phases.length} fases</div>`;
    return `<button class="card navy modecard" id="modecard" data-mode="prog">
      <div class="mc-top"><span class="mc-eye">Programa de treino</span>${CHEV}</div>
      <div class="mc-name">${esc(p.name)}</div>
      ${head}
      <div class="mc-bars">${bars}</div>
      <div class="mc-foot"><span>${fmtShort(p.start)} a ${fmtShort(programEnd(p))}</span>${comp != null ? `<span>Competição ${comp === 0 ? 'hoje' : comp === 1 ? 'amanhã' : `em ${comp} dias`}</span>` : ''}</div>
    </button>`;
  }
  const goals = (S.freeGoal || '').split(/\s+e\s+|,\s*/).filter(Boolean).map(g => g.charAt(0).toUpperCase() + g.slice(1));
  return `<button class="card modecard" id="modecard" data-mode="free">
    <div class="mc-top"><span class="mc-eye">Treino livre</span>${CHEV}</div>
    <div class="mc-name">Treinos sem fases</div>
    <div class="mc-goals">${goals.length ? goals.map(g => `<span class="mc-chip">${esc(g)}</span>`).join('') : '<span class="mc-chip ghost">Definir objetivo</span>'}</div>
    <div class="mc-stl">Treinos realizados</div><div class="mc-stats">
      <div><b class="num">${inDays(7)}</b><span>em 7 dias</span></div>
      <div><b class="num">${inDays(30)}</b><span>em 30 dias</span></div>
      <div><b class="num">${last ? fmtShort(last) : '—'}</b><span>o último</span></div>
    </div>
  </button>`;
}
function renderTreinar(m, ctx) {
  let h = '';
  h += modeCard(ctx);
  const row = w => `<button class="it" data-w="${w.id}"><div class="sp"><div style="font-weight:600">${fmtDate(w.date)}</div><div class="muted">${w.entries.map(e => exById(e.ex)?.name).filter(Boolean).slice(0, 3).join(', ')}${w.entries.length > 3 ? '…' : ''}</div></div>${w.planned ? '<span class="pill">Planejado</span>' : `<span class="pill">${w.entries.filter(e => e.sets.length).length}</span>`}</button>`;
  const pl = S.workouts.filter(w => w.planned).sort((a, b) => a.date < b.date ? -1 : 1);
  if (pl.length) h += `<div class="lbl">Planejados</div><div class="card list" style="padding:4px 14px">${pl.map(row).join('')}</div>`;
  const ws = S.workouts.filter(w => !w.planned).sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 5);
  h += `<div class="lbl">Últimos treinos</div>`;
  h += ws.length ? `<div class="card list" style="padding:4px 14px">${ws.map(row).join('')}</div>` : `<div class="card empty">Seus treinos vão aparecer aqui. As comparações ficam melhores com o tempo.</div>`;
  h += `<p class="foot">Arraste da borda direita para abrir os ajustes · v${VERSION}</p>`;
  m.innerHTML = h;
  const b = document.createElement('button'); b.className = 'btn o cta'; b.textContent = 'Adicionar treino'; b.onclick = () => openWorkout(null); document.body.append(b);
  m.querySelectorAll('[data-w]').forEach(el => el.onclick = () => openWorkout(S.workouts.find(w => w.id === el.dataset.w)));
  const mc = m.querySelector('#modecard'); if (mc) mc.onclick = () => mc.dataset.mode === 'prog' ? openProgram() : openModes(S.mode, true);
}
function renderHistorico(m) {
  const ws = S.workouts.slice().sort((a, b) => a.date < b.date ? 1 : -1);
  if (!ws.length) { m.innerHTML = `<div class="card empty">Nenhum treino registrado ainda.</div>`; return; }
  let h = '', cur = '';
  for (const w of ws) {
    const d = parseISO(w.date), mk = `${MESES[d.getMonth()]} ${d.getFullYear()}`;
    if (mk !== cur) { if (cur) h += '</div>'; cur = mk; h += `<div class="lbl">${mk}</div><div class="card list" style="padding:4px 14px">`; }
    const p = S.programs.find(x => x.id === w.programId);
    const ph = p && p.phases[w.phaseIdx];
    h += `<button class="it" data-w="${w.id}"><div class="sp"><div style="font-weight:600">${fmtDate(w.date)}</div><div class="muted">${ph ? `${esc(ph.name)} · semana ${w.week} · ` : ''}${w.entries.map(e => exById(e.ex)?.name).filter(Boolean).join(', ')}</div></div>${w.split ? `<span class="pill lp">${w.split}</span>` : ''}${w.planned ? '<span class="pill">Planejado</span>' : ''}</button>`;
  }
  m.innerHTML = h + '</div>';
  m.querySelectorAll('[data-w]').forEach(el => el.onclick = () => openWorkout(S.workouts.find(w => w.id === el.dataset.w)));
}
function renderEvolucao(m) {
  const used = S.exercises.filter(x => sessions(x.id).length);
  if (!used.length) { m.innerHTML = `<div class="card empty">A evolução aparece depois dos primeiros treinos registrados.</div>`; return; }
  let h = '';
  for (const g of GROUPS) {
    const xs = used.filter(x => x.group === g); if (!xs.length) continue;
    h += `<div class="lbl">${g}</div><div class="card list" style="padding:4px 14px">`;
    for (const x of xs) {
      const ss = sessions(x.id), last = ss[ss.length - 1], prev = ss[ss.length - 2];
      let trend = '';
      if (x.measure === 'load' && prev) { const a = bestE1(prev.en), b = bestE1(last.en); if (a && b) { const d = (b - a) / a * 100; trend = d > 0.5 ? `<span class="up">▲ ${fmt(d, 0)}%</span>` : d < -0.5 ? `<span class="dn">▼ ${fmt(-d, 0)}%</span>` : '<span class="muted">=</span>'; } }
      const t = topSet(last.en);
      h += `<button class="it" data-ex="${x.id}"><div class="sp"><div style="font-weight:600">${esc(x.name)}</div><div class="muted">${x.measure === 'load' ? `${fmt(t.load)} ${unitTxt(x)} × ${t.reps}` : `${t.reps} reps`} · ${ss.length} ${ss.length === 1 ? 'sessão' : 'sessões'}</div></div>${trend}</button>`;
    }
    h += '</div>';
  }
  m.innerHTML = h;
  m.querySelectorAll('[data-ex]').forEach(el => el.onclick = () => openExerciseStats(el.dataset.ex));
}

/* ---------- evolução de um exercício ---------- */
const PHASE_COL = ['rgba(201,205,212,.55)', 'rgba(27,42,74,.10)', 'rgba(255,122,26,.16)', 'rgba(74,84,104,.12)'];
function chartSvg(ex, ss) {
  const pts = ss.map(s => { const t = topSet(s.en); return { d: s.date, y: ex.measure === 'load' ? t.load : t.reps, e: ex.measure === 'load' ? bestE1(s.en) : null }; }).filter(p => p.y != null);
  if (pts.length < 2) return `<p class="muted">O gráfico aparece a partir da segunda sessão.</p>`;
  const W = 340, H = 190, L = 36, Rr = 8, T = 12, B = 26;
  const x0 = parseISO(pts[0].d), x1 = parseISO(pts[pts.length - 1].d), span = Math.max(1, x1 - x0);
  const ys = pts.flatMap(p => [p.y, p.e].filter(v => v != null));
  let lo = Math.min(...ys), hi = Math.max(...ys); const padv = (hi - lo) * 0.12 || 2; lo = Math.max(0, lo - padv); hi += padv;
  const X = d => L + (parseISO(d) - x0) / span * (W - L - Rr), Y = v => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolução de ${esc(ex.name)}">`;
  for (const p of S.programs) p.phases.forEach((f, i) => {
    const a = addDays(p.start, p.phases.slice(0, i).reduce((acc, z) => acc + z.weeks, 0) * 7), b = addDays(a, f.weeks * 7 - 1);
    if (b < pts[0].d || a > pts[pts.length - 1].d) return;
    const xa = Math.max(L, X(a < pts[0].d ? pts[0].d : a)), xb = Math.min(W - Rr, X(b > pts[pts.length - 1].d ? pts[pts.length - 1].d : b));
    s += `<rect x="${xa}" y="${T}" width="${Math.max(1, xb - xa)}" height="${H - T - B}" fill="${PHASE_COL[i % 4]}"/><text x="${xa + 3}" y="${T + 11}" font-size="9" fill="#4A5468">${esc(f.name)}</text>`;
  });
  for (let k = 0; k <= 3; k++) { const v = lo + (hi - lo) * k / 3, y = Y(v); s += `<line x1="${L}" x2="${W - Rr}" y1="${y}" y2="${y}" stroke="#D3D7DE" stroke-width="1"/><text x="${L - 5}" y="${y + 3}" font-size="9" text-anchor="end" fill="#4A5468">${fmt(v, 0)}</text>`; }
  s += `<text x="${L}" y="${H - 8}" font-size="9" fill="#4A5468">${fmtShort(pts[0].d)}</text><text x="${W - Rr}" y="${H - 8}" font-size="9" text-anchor="end" fill="#4A5468">${fmtShort(pts[pts.length - 1].d)}</text>`;
  const line = (k, attrs) => `<polyline fill="none" ${attrs} points="${pts.filter(p => p[k] != null).map(p => `${X(p.d).toFixed(1)},${Y(p[k]).toFixed(1)}`).join(' ')}"/>`;
  if (ex.measure === 'load') s += line('e', 'stroke="#2C3E66" stroke-width="1.5" stroke-dasharray="4 3"');
  s += line('y', 'stroke="#1B2A4A" stroke-width="2.5" stroke-linejoin="round"');
  const best = pts.reduce((b, p) => p.y > b.y ? p : b, pts[0]);
  pts.forEach(p => { s += `<circle cx="${X(p.d)}" cy="${Y(p.y)}" r="${p === best ? 4.5 : 3}" fill="${p === best ? '#FF7A1A' : '#1B2A4A'}"/>`; });
  return s + '</svg>' + (ex.measure === 'load' ? `<div class="row muted" style="font-size:12px;gap:14px;margin-top:6px"><span>━ maior carga (${unitTxt(ex)})</span><span>┅ 1RM estimado</span><span style="color:#D65C10">● recorde</span></div>` : '');
}
function bestIn(ss, a, b, minReps = 0) {
  let best = null;
  for (const s of ss) {
    if (s.date < a || s.date > b) continue;
    for (const st of s.en.sets) {
      if (!(st.reps >= minReps) || !(st.reps > 0)) continue;
      const e = epley(st.load, st.reps) || 0;
      if (!best || (minReps ? (st.load ?? 0) > (best.load ?? 0) : e > best.e)) best = { load: st.load, reps: st.reps, e, date: s.date };
    }
  }
  return best;
}
const diffTxt = (a, b) => { if (!a || !b) return '—'; const d = b - a, p = d / a * 100; return `<span class="${d > 0 ? 'up' : d < 0 ? 'dn' : ''}">${d > 0 ? '+' : ''}${fmt(d)} (${p > 0 ? '+' : ''}${fmt(p, 0)}%)</span>`; };
function openExerciseStats(exId) {
  const ex = exById(exId), ss = sessions(exId);
  openSheet({ title: ex.name, sub: `${ex.group} · ${ss.length} ${ss.length === 1 ? 'sessão' : 'sessões'}`, body(bd) {
    let repsSel = 0, ra = { a: addDays(today(), -180), b: addDays(today(), -91) }, rb = { a: addDays(today(), -90), b: today() };
    const draw = () => {
      let h = `<div class="card">${chartSvg(ex, ss)}</div>`;
      if (ex.measure === 'load') {
        h += `<div class="lbl">Recordes por repetições</div><div class="card"><table class="t"><tr><th>Reps</th><th class="r">Melhor carga</th><th class="r">Data</th></tr>`;
        const RR = [1, 2, 3, 5, 6, 8, 10], BB = RR.map(r => bestIn(ss, '0000', '9999', r));
        RR.forEach((r, k) => { const b = BB[k], nx = BB.slice(k + 1).find(Boolean); if (b && !(nx && nx.load === b.load)) h += `<tr><td>${r}+</td><td class="r num"><b>${fmt(b.load)}</b> ${unitTxt(ex)}</td><td class="r muted">${fmtShort(b.date)}</td></tr>`; });
        h += `</table><p class="muted" style="margin:8px 0 0">1RM estimado atual: <b>${fmt(est1RM(exId))}</b> ${unitTxt(ex)}</p></div>`;
        const progs = S.programs.slice().sort((a, b) => a.start < b.start ? -1 : 1).filter(p => ss.some(s => s.date >= p.start && s.date <= programEnd(p)));
        h += `<div class="lbl">Programa contra programa</div><div class="card"><div class="chips" style="margin-bottom:10px">${[0, 1, 2, 3, 5, 6, 8].map(r => `<button class="chip ${repsSel === r ? 'on' : ''}" data-r="${r}">${r ? r + (r === 1 ? ' rep' : ' reps') : '1RM est.'}</button>`).join('')}</div>`;
        if (progs.length) {
          h += `<table class="t"><tr><th>Programa</th><th class="r">Fim</th><th class="r">Diferença</th></tr>`;
          let prev = null;
          for (const p of progs) {
            const end = programEnd(p), lastD = ss.filter(s => s.date >= p.start && s.date <= end).pop().date;
            const b = bestIn(ss, addDays(lastD, -13), lastD, repsSel);
            const v = b ? (repsSel ? b.load : b.e) : null;
            h += `<tr><td>${esc(p.name)}<div class="muted" style="font-size:12px">${fmtShort(p.start)} a ${fmtShort(end)}</div></td><td class="r num">${b ? (repsSel ? `${fmt(b.load)} × ${b.reps}` : fmt(b.e)) : '—'}</td><td class="r">${prev != null && v != null ? diffTxt(prev, v) : '—'}</td></tr>`;
            if (v != null) prev = v;
          }
          h += `</table><p class="muted" style="margin:8px 0 0">Melhor marca nas 2 últimas semanas de cada programa, em ${unitTxt(ex)}.</p>`;
        } else h += `<p class="muted" style="margin:0">Aparece quando houver treinos dentro de um programa.</p>`;
        h += '</div>';
        const phNames = [...new Set(progs.flatMap(p => p.phases.map(f => f.name)))];
        if (progs.length && phNames.length) {
          h += `<div class="lbl">Fase contra fase</div><div class="card"><table class="t"><tr><th>Fase</th>${progs.map(p => `<th class="r">${esc(p.name)}</th>`).join('')}</tr>`;
          for (const n of phNames) {
            h += `<tr><td>${esc(n)}</td>${progs.map(p => { const i = p.phases.findIndex(f => f.name === n); if (i < 0) return '<td class="r">—</td>'; const a = addDays(p.start, p.phases.slice(0, i).reduce((acc, z) => acc + z.weeks, 0) * 7), b = addDays(a, p.phases[i].weeks * 7 - 1); const bb = bestIn(ss, a, b, repsSel); return `<td class="r num">${bb ? (repsSel ? `${fmt(bb.load)}×${bb.reps}` : fmt(bb.e)) : '—'}</td>`; }).join('')}</tr>`;
          }
          h += `</table></div>`;
        }
        const A = bestIn(ss, ra.a, ra.b, repsSel), Bv = bestIn(ss, rb.a, rb.b, repsSel);
        const va = A ? (repsSel ? A.load : A.e) : null, vb = Bv ? (repsSel ? Bv.load : Bv.e) : null;
        h += `<div class="lbl">Comparar períodos</div><div class="card"><div class="grid2"><div><label class="f" style="margin-top:0">Período 1</label><input type="date" data-p="ra.a" value="${ra.a}"><input type="date" data-p="ra.b" value="${ra.b}" style="margin-top:6px"></div><div><label class="f" style="margin-top:0">Período 2</label><input type="date" data-p="rb.a" value="${rb.a}"><input type="date" data-p="rb.b" value="${rb.b}" style="margin-top:6px"></div></div>
          <table class="t" style="margin-top:10px"><tr><th></th><th class="r">Período 1</th><th class="r">Período 2</th></tr><tr><td>${repsSel ? `Melhor com ${repsSel}+ reps` : '1RM estimado'}</td><td class="r num">${va != null ? fmt(va) : '—'}</td><td class="r num">${vb != null ? fmt(vb) : '—'}</td></tr><tr><td>Diferença</td><td></td><td class="r">${va != null && vb != null ? diffTxt(va, vb) : '—'}</td></tr></table></div>`;
      }
      h += `<div class="lbl">Sessões</div><div class="card"><table class="t"><tr><th>Data</th><th>Séries</th></tr>${ss.slice().reverse().map(s => `<tr><td>${fmtShort(s.date)}</td><td>${s.en.sets.map(x => ex.measure === 'load' ? `${fmt(x.load)}×${x.reps}` : x.reps).join(', ')}</td></tr>`).join('')}</table></div>`;
      bd.innerHTML = h;
    };
    bd.addEventListener('click', e => { const c = e.target.closest('[data-r]'); if (c) { repsSel = +c.dataset.r; draw(); } });
    bd.addEventListener('change', e => { const p = e.target.dataset.p; if (!p || !e.target.value) return; const [o, k] = p.split('.'); (o === 'ra' ? ra : rb)[k] = e.target.value; draw(); });
    draw();
  } });
}

/* ---------- ajustes: gaveta lateral ---------- */
const drawer = $('#drawer');
let veilD = null;
function drawDrawer() {
  const p = activeProgram();
  drawer.innerHTML = `<h2>Ajustes</h2>
    <button class="m" data-a="modes">Programa <span>${esc(MODES[S.mode] || '')}</span></button>
    <button class="m" data-a="tpl">Fichas <span>${S.templates.length}</span></button>
    <button class="m" data-a="ex">Exercícios <span>${S.exercises.length}</span></button>
    <button class="m" data-a="bk">Backup <span>${S.workouts.length} treinos</span></button>
    <p class="foot">LevelUp v${VERSION} · dados só neste aparelho</p>`;
}
function openDrawer() {
  drawDrawer();
  if (!veilD) { veilD = document.createElement('div'); veilD.className = 'veil'; veilD.style.zIndex = 20; veilD.onclick = closeDrawer; document.body.append(veilD); }
  drawer.style.transform = ''; drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false');
}
function closeDrawer() {
  drawer.style.transform = ''; drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true');
  if (veilD) { const v = veilD; veilD = null; v.classList.add('out'); setTimeout(() => v.remove(), 200); }
}
drawer.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const a = b.dataset.a;
  if (a === 'modes') openModes();
  if (a === 'tpl') openTemplates();
  if (a === 'ex') openExercises();
  if (a === 'bk') openBackup();
});
(function edgeSwipe() {
  const edge = $('#edge'); let sx = null, w = 0;
  edge.addEventListener('pointerdown', e => { sx = e.clientX; w = drawer.offsetWidth; drawer.style.transition = 'none'; edge.setPointerCapture(e.pointerId); });
  edge.addEventListener('pointermove', e => { if (sx == null) return; const dx = Math.min(0, e.clientX - sx); drawer.style.transform = `translateX(${Math.max(0, w + dx)}px)`; });
  const end = e => { if (sx == null) return; const dx = e.clientX - sx; sx = null; drawer.style.transition = ''; if (dx < -70) openDrawer(); else drawer.style.transform = ''; };
  edge.addEventListener('pointerup', end); edge.addEventListener('pointercancel', end);
  let dsx = null;
  drawer.addEventListener('pointerdown', e => { if (e.target.closest('button,input,select')) return; dsx = e.clientX; });
  drawer.addEventListener('pointerup', e => { if (dsx != null && e.clientX - dsx > 70) closeDrawer(); dsx = null; });
})();
$('#gear').onclick = openDrawer;
const TABS = ['treinar', 'historico', 'evolucao'];
function slideIn(el, cls) { el.classList.remove('sl-r', 'sl-l'); void el.offsetWidth; el.classList.add(cls); el.addEventListener('animationend', () => el.classList.remove(cls), { once: true }); }
document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => {
  if (b.dataset.tab === tab) return;
  const cls = TABS.indexOf(b.dataset.tab) > TABS.indexOf(tab) ? 'sl-r' : 'sl-l';
  tab = b.dataset.tab; render(); $('#main').scrollTop = 0;
  slideIn($('#title'), cls); slideIn($('#main'), cls);
  const cta = document.querySelector('.cta'); if (cta) slideIn(cta, 'sl-up');
});

/* ---------- programa ---------- */
const DEFAULT_PHASES = { 8: [3, 3, 2], 12: [5, 4, 3] };
function makePhases(weeks, withComp) {
  const d = DEFAULT_PHASES[weeks] || DEFAULT_PHASES[8];
  const ph = [
    { name: 'Base', weeks: d[0], goal: 'Força', template: 'tpl-base', strategy: 'keep', repsStart: '8-10', repsEnd: '6-8', meta: '' },
    { name: 'Específico', weeks: d[1], goal: 'Potência', template: 'tpl-especifico', strategy: 'keep', repsStart: '6', repsEnd: '6', meta: '' },
  ];
  if (withComp) ph.push({ name: 'Competitivo', weeks: d[2], goal: 'Manutenção', template: 'tpl-competitivo', strategy: 'keep', repsStart: '4-6', repsEnd: '4-6', meta: '' });
  return ph;
}
function mondayOf(s) { const d = parseISO(s); const k = (d.getDay() + 6) % 7; d.setDate(d.getDate() - k); return iso(d); }
function openProgram() {
  const p = activeProgram();
  if (!p) return openNewProgram();
  openSheet({ title: 'Programa', sub: `${esc(p.name)} · ${fmtShort(p.start)} a ${fmtShort(programEnd(p))}`, body(bd, close) {
    const draw = () => {
      const total = p.phases.reduce((a, f) => a + f.weeks, 0);
      let h = `<div class="card"><label class="f" style="margin-top:0" for="pn">Nome</label><input id="pn" value="${esc(p.name)}">
        <div class="grid2"><div><label class="f" for="ps">Início</label><input type="date" id="ps" value="${p.start}"></div><div><label class="f" for="pc">Competição (opcional)</label><input type="date" id="pc" value="${p.competition || ''}"><div class="muted" style="font-size:12px;margin-top:4px">${p.competition ? '' : 'Toque para escolher'}</div></div></div>
        <p class="muted" style="margin:10px 0 0">${total} semanas no total. Com competição marcada, a última semana do programa é a semana da competição.</p></div>`;
      p.phases.forEach((f, i) => {
        h += `<div class="card"><div class="row"><b class="sp">${esc(f.name)}</b>${p.phases.length > 1 ? `<button class="btn g sm" data-delph="${i}">Remover fase</button>` : ''}</div>
          <div class="grid2"><div><label class="f">Semanas</label><input type="number" min="1" max="20" data-ph="${i}.weeks" value="${f.weeks}"></div><div><label class="f">Objetivo</label><select data-ph="${i}.goal">${GOALS.map(g => `<option ${g === f.goal ? 'selected' : ''}>${g}</option>`).join('')}</select></div></div>
          <label class="f">Ficha</label><select data-ph="${i}.template">${S.templates.map(t => `<option value="${t.id}" ${t.id === f.template ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select>
          <label class="f">Repetições ao longo da fase</label><div class="chips"><button class="chip ${f.strategy === 'keep' ? 'on' : ''}" data-st="${i}.keep">Manter</button><button class="chip ${f.strategy === 'regress' ? 'on' : ''}" data-st="${i}.regress">Regredir</button></div>
          ${f.strategy === 'regress' ? `<div class="grid2"><div><label class="f">1ª semana</label><input data-ph="${i}.repsStart" value="${esc(f.repsStart)}"></div><div><label class="f">Última semana</label><input data-ph="${i}.repsEnd" value="${esc(f.repsEnd)}"></div></div>` : `<p class="muted" style="margin:6px 0 0">Usa as repetições da ficha em todas as semanas.</p>`}
          <label class="f">Meta (opcional)</label><input data-ph="${i}.meta" value="${esc(f.meta)}" placeholder="Ex.: supino 42 kg por lado × 2"></div>`;
      });
      if (!p.phases.some(f => f.name === 'Competitivo')) h += `<button class="btn g full" id="addcomp" style="margin-bottom:10px">Adicionar fase competitiva</button>`;
      h += `<button class="btn g full" id="endp">Encerrar programa e voltar ao modo livre</button>`;
      bd.innerHTML = h;
    };
    const recalcStart = () => { if (p.competition) { const total = p.phases.reduce((a, f) => a + f.weeks, 0); p.start = addDays(mondayOf(p.competition), -(total - 1) * 7); } };
    bd.addEventListener('change', e => {
      const t = e.target;
      if (t.id === 'pn') p.name = t.value || p.name;
      if (t.id === 'ps' && t.value) p.start = t.value;
      if (t.id === 'pc') { p.competition = t.value || null; recalcStart(); }
      if (t.dataset.ph) { const [i, k] = t.dataset.ph.split('.'); p.phases[+i][k] = k === 'weeks' ? Math.max(1, parseInt(t.value, 10) || 1) : t.value; if (k === 'weeks') recalcStart(); }
      save(); render(); draw();
    });
    bd.addEventListener('click', e => {
      const st = e.target.closest('[data-st]'); if (st) { const [i, v] = st.dataset.st.split('.'); p.phases[+i].strategy = v; save(); render(); draw(); return; }
      const dp = e.target.closest('[data-delph]'); if (dp) { if (confirm('Remover esta fase? O programa fica mais curto.')) { p.phases.splice(+dp.dataset.delph, 1); recalcStart(); save(); render(); draw(); } return; }
      if (e.target.closest('#addcomp')) { const tot = p.phases.reduce((a, f) => a + f.weeks, 0); p.phases.push(makePhases(tot >= 10 ? 12 : 8, true)[2]); recalcStart(); save(); render(); draw(); return; }
      if (e.target.closest('#endp')) { if (confirm('Encerrar o programa? O histórico continua salvo.')) { p.active = false; S.mode = 'free'; save(); render(); close(); closeDrawer(); } }
    });
    draw();
  } });
}
function openNewProgram() {
  let weeks = 8, comp = true, start = mondayOf(today()), compDate = '';
  openSheet({ title: 'Novo programa', sub: 'As fases podem ser editadas depois', body(bd) {
    const draw = () => {
      const ph = makePhases(weeks, comp);
      bd.innerHTML = `<div class="card"><label class="f" style="margin-top:0">Duração</label><div class="chips"><button class="chip ${weeks === 8 ? 'on' : ''}" data-w="8">8 semanas</button><button class="chip ${weeks === 12 ? 'on' : ''}" data-w="12">12 semanas</button></div>
        <label class="f">Fase competitiva</label><div class="chips"><button class="chip ${comp ? 'on' : ''}" data-c="1">Incluir</button><button class="chip ${!comp ? 'on' : ''}" data-c="0">Sem competitivo</button></div>
        <div class="grid2"><div><label class="f" for="ns">Início</label><input type="date" id="ns" value="${start}"></div><div><label class="f" for="nc">Competição (opcional)</label><input type="date" id="nc" value="${compDate}"><div class="muted" style="font-size:12px;margin-top:4px">${compDate ? '' : 'Toque para escolher'}</div></div></div></div>
        <div class="card"><table class="t"><tr><th>Fase</th><th class="r">Semanas</th><th class="r">Objetivo</th></tr>${ph.map(f => `<tr><td>${f.name}</td><td class="r">${f.weeks}</td><td class="r">${f.goal}</td></tr>`).join('')}</table>
        <p class="muted" style="margin:8px 0 0">Total: ${ph.reduce((a, f) => a + f.weeks, 0)} semanas${compDate ? `, terminando na semana da competição (${fmtDate(compDate)})` : ''}.</p></div>
        <button class="btn o full" id="mk">Criar programa</button>`;
    };
    bd.addEventListener('click', e => {
      const w = e.target.closest('[data-w]'); if (w) { weeks = +w.dataset.w; draw(); return; }
      const c = e.target.closest('[data-c]'); if (c) { comp = c.dataset.c === '1'; draw(); return; }
      if (e.target.closest('#mk')) {
        const phases = makePhases(weeks, comp);
        const total = phases.reduce((a, f) => a + f.weeks, 0);
        const st = compDate ? addDays(mondayOf(compDate), -(total - 1) * 7) : start;
        S.programs.forEach(p => p.active = false); S.mode = 'program';
        const n = S.programs.length + 1;
        S.programs.push({ id: uid(), name: `Programa ${n}`, start: st, competition: compDate || null, active: true, phases });
        save(); render(); closeSheet(stack[stack.length - 1]); toast('Programa criado'); openProgram();
      }
    });
    bd.addEventListener('change', e => { if (e.target.id === 'ns' && e.target.value) start = e.target.value; if (e.target.id === 'nc') compDate = e.target.value; draw(); });
    draw();
  } });
}
function openFree() {
  openSheet({ title: 'Modo livre', sub: 'Objetivo geral quando não há programa', body(bd) {
    bd.innerHTML = `<div class="card"><label class="f" style="margin-top:0" for="fg">Objetivo geral</label><input id="fg" value="${esc(S.freeGoal)}"><div class="chips" style="margin-top:10px">${GOALS.map(g => `<button class="chip" data-g="${g}">${g}</button>`).join('')}</div></div>`;
    const inp = bd.querySelector('#fg');
    inp.addEventListener('input', () => { S.freeGoal = inp.value; save(); render(); });
    bd.addEventListener('click', e => { const c = e.target.closest('[data-g]'); if (!c) return; const parts = inp.value ? inp.value.split(/\s+e\s+|,\s*/).filter(Boolean) : []; if (!parts.includes(c.dataset.g)) parts.push(c.dataset.g); inp.value = parts.join(' e '); S.freeGoal = inp.value; save(); render(); });
  } });
}

/* ---------- modalidades: carrossel ---------- */
const MODE_INFO = [
  { id: 'program', title: 'Periodizado', icon: '<path d="M3 20h18M6 16v-4M10 16V8M14 16v-6M18 16V5"/>', line: 'Fases base, específico e competitivo em 8 ou 12 semanas.', who: 'Para performance esportiva' },
  { id: 'split', title: 'Fichas', icon: '<rect x="3" y="4" width="7" height="7" rx="1.5"/><rect x="14" y="4" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>', line: 'Divisão AB, ABC ou ABCD. O app sugere a próxima ficha da sequência.', who: 'Para hipertrofia' },
  { id: 'fullbody', title: 'Full Body', icon: '<circle cx="12" cy="5" r="2.2"/><path d="M12 8v7M7 10.5l5 2 5-2M9 21l3-6 3 6"/>', line: 'Corpo inteiro em cada treino, 2 ou 3 vezes por semana, sem dia marcado.', who: 'Para quem tem pouco tempo' },
  { id: 'free', title: 'Treino livre', icon: '<path d="M4 20l4-1 11-11-3-3L5 16l-1 4z"/><path d="M14 6l3 3"/>', line: 'Monte cada treino como quiser, sem programação.', who: 'Para registrar sem compromisso' },
];
function modeBack(id) {
  if (id === 'program') {
    const p = activeProgram();
    return p ? `<p class="mb-t">${esc(p.name)}</p><p class="mb-m">${fmtShort(p.start)} a ${fmtShort(programEnd(p))} · ${p.phases.map(f => esc(f.name)).join(', ')}</p>
      <button class="btn o full" data-do="prog-use">Usar este programa</button><button class="btn g full" data-do="prog-edit">Editar programa</button><button class="btn g full" data-do="prog-new">Novo programa</button>`
      : `<p class="mb-m">Nenhum programa ativo. Crie um de 8 ou 12 semanas; as fases podem ser editadas depois.</p><button class="btn o full" data-do="prog-new">Criar programa</button>`;
  }
  if (id === 'split') {
    const sch = S.split.letters;
    return `<label class="f">Divisão</label><div class="seg">${['AB', 'ABC', 'ABCD'].map(k => `<button type="button" class="chip${k === sch ? ' on' : ''}" data-scheme="${k}">${k}</button>`).join('')}</div>
      ${goalChips(S.split.goal || 'Hipertrofia')}
      <div class="mb-rows">${splitRows(sch)}</div>
      <button class="btn o full" data-do="split-ok">Usar Fichas</button>`;
  }
  if (id === 'fullbody') {
    ensureFullBodyTpl();
    return `<label class="f">Treinos por semana</label><div class="seg">${[2, 3].map(k => `<button type="button" class="chip${k === S.fullbody.perWeek ? ' on' : ''}" data-pw="${k}">${k}×</button>`).join('')}</div>
      ${goalChips(S.fullbody.goal || 'Hipertrofia')}
      <label class="f">Ficha</label>${tplSelect('fb-tpl', S.fullbody.tpl)}
      <p class="mb-m">Sem dia marcado: o app conta quantos treinos você fez na semana. Dá para trocar exercícios em cada treino.</p>
      <button class="btn o full" data-do="fb-ok">Usar Full Body</button>`;
  }
  return `<label class="f">Objetivo geral</label><input id="fr-goal" value="${esc(S.freeGoal)}"><div class="chips" style="margin-top:8px">${GOALS.map(g => `<button type="button" class="chip" data-goal="${g}">${g}</button>`).join('')}</div>
    <button class="btn o full" data-do="free-ok" style="margin-top:14px">Usar Treino livre</button>`;
}
function goalChips(cur) { return `<label class="f">Objetivo</label><div class="chips gch">${GOALS.map(g => `<button type="button" class="chip${g === cur ? ' on' : ''}" data-g1="${g}">${g}</button>`).join('')}</div>`; }
function tplSelect(id, val) { return `<select id="${id}">${S.templates.map(t => `<option value="${t.id}" ${t.id === val ? 'selected' : ''}>${esc(t.name.replace(/^AB?C?D? · [A-D]: /, ''))}</option>`).join('')}</select>`; }
function splitRows(sch) { ensureSplitTpls(sch); return sch.split('').map(L => `<div class="mb-row"><b>${L}</b>${tplSelect('sp-' + L, S.split.tpls[L])}</div>`).join(''); }
function openModes(start, flip) {
  const o = lastTap;
  const veil = document.createElement('div'); veil.className = 'veil'; veil.style.zIndex = 40;
  const box = document.createElement('div'); box.className = 'modes'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Modalidade de treino');
  const cur = S.mode;
  box.innerHTML = `<div class="mo-hd"><span>Modalidade de treino</span><button class="x" aria-label="Fechar">×</button></div>
    <div class="mtrack">${MODE_INFO.map(m => `<div class="mcard" data-m="${m.id}"><div class="mflip">
      <div class="mface front"><div class="mi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${m.icon}</svg></div>
        ${m.id === cur ? '<span class="mact">Ativa</span>' : ''}<h3>${m.title}</h3><p>${m.line}</p><p class="who">${m.who}</p>
        <button class="btn o full" data-do="flip">${m.id === cur ? 'Configurar' : 'Usar esta modalidade'}</button></div>
      <div class="mface back"><button class="mback" data-do="unflip">‹ ${m.title}</button><div class="mbody">${modeBack(m.id)}</div></div>
    </div></div>`).join('')}</div>
    <div class="mdots">${MODE_INFO.map(m => `<i data-d="${m.id}"></i>`).join('')}</div>`;
  document.body.append(veil, box);
  const br = box.getBoundingClientRect(); box.style.transformOrigin = `${o.x - br.left}px ${o.y - br.top}px`;
  const track = box.querySelector('.mtrack'), cards = [...box.querySelectorAll('.mcard')], dots = [...box.querySelectorAll('.mdots i')];
  const mark = () => {
    const c = track.scrollLeft + track.clientWidth / 2; let best = 0, bd = 1e9;
    cards.forEach((el, i) => { const d = Math.abs(el.offsetLeft + el.offsetWidth / 2 - c); if (d < bd) { bd = d; best = i; } });
    cards.forEach((el, i) => el.classList.toggle('center', i === best)); dots.forEach((d, i) => d.classList.toggle('on', i === best));
  };
  const idx = Math.max(0, MODE_INFO.findIndex(m => m.id === (start || cur)));
  requestAnimationFrame(() => { track.scrollLeft = cards[idx].offsetLeft - (track.clientWidth - cards[idx].offsetWidth) / 2; mark(); if (flip) cards[idx].classList.add('flipped'); });
  track.addEventListener('scroll', () => { mark(); cards.forEach(c => { if (!c.classList.contains('center')) c.classList.remove('flipped'); }); }, { passive: true });
  const close = () => { veil.classList.add('out'); box.style.animation = 'shrinkc .2s ease-in both'; setTimeout(() => { veil.remove(); box.remove(); }, 200); };
  const finish = (mode, msg) => { S.mode = mode; save(); render(); close(); closeDrawer(); toast(msg || `Modalidade: ${MODES[mode]}`); };
  veil.addEventListener('click', close); box.querySelector('.mo-hd .x').onclick = close;
  dots.forEach((d, i) => d.onclick = () => track.scrollTo({ left: cards[i].offsetLeft - (track.clientWidth - cards[i].offsetWidth) / 2, behavior: 'smooth' }));
  box.addEventListener('input', e => { if (e.target.id === 'fr-goal') S.freeGoal = e.target.value; });
  box.addEventListener('click', e => {
    const card = e.target.closest('.mcard');
    if (card && !card.classList.contains('center') && !e.target.closest('.back')) { const i = cards.indexOf(card); track.scrollTo({ left: card.offsetLeft - (track.clientWidth - card.offsetWidth) / 2, behavior: 'smooth' }); return; }
    const sc = e.target.closest('[data-scheme]');
    if (sc) { box.querySelectorAll('[data-scheme]').forEach(b => b.classList.toggle('on', b === sc)); const rows = card.querySelector('.mb-rows'); rows.innerHTML = splitRows(sc.dataset.scheme); rows.dataset.scheme = sc.dataset.scheme; squish(rows); return; }
    const pw = e.target.closest('[data-pw]');
    if (pw) { box.querySelectorAll('[data-pw]').forEach(b => b.classList.toggle('on', b === pw)); return; }
    const g1 = e.target.closest('[data-g1]');
    if (g1) { g1.parentElement.querySelectorAll('[data-g1]').forEach(b => b.classList.toggle('on', b === g1)); squish(g1); return; }
    const g = e.target.closest('[data-goal]');
    if (g) { const inp = box.querySelector('#fr-goal'); const parts = inp.value ? inp.value.split(/\s+e\s+|,\s*/).filter(Boolean) : []; if (!parts.includes(g.dataset.goal)) parts.push(g.dataset.goal); inp.value = parts.join(' e '); squish(g); return; }
    const b = e.target.closest('[data-do]'); if (!b) return;
    const act = b.dataset.do;
    if (act === 'flip') { card.classList.add('flipped'); return; }
    if (act === 'unflip') { card.classList.remove('flipped'); return; }
    if (act === 'prog-use') return finish('program');
    if (act === 'prog-edit') { finish('program', ' '); return openProgram(); }
    if (act === 'prog-new') { close(); closeDrawer(); return openNewProgram(); }
    if (act === 'split-ok') {
      const on = box.querySelector('[data-scheme].on'); const sch = on ? on.dataset.scheme : S.split.letters;
      const gs = card.querySelector('[data-g1].on'); if (gs) S.split.goal = gs.dataset.g1;
      S.split.letters = sch; sch.split('').forEach(L => { const sel = box.querySelector('#sp-' + L); if (sel) S.split.tpls[L] = sel.value; });
      return finish('split', `Modalidade: Fichas ${sch}`);
    }
    if (act === 'fb-ok') { const gf = card.querySelector('[data-g1].on'); if (gf) S.fullbody.goal = gf.dataset.g1; const on = box.querySelector('[data-pw].on'); S.fullbody.perWeek = on ? +on.dataset.pw : 3; S.fullbody.tpl = box.querySelector('#fb-tpl').value; return finish('fullbody'); }
    if (act === 'free-ok') { const inp = box.querySelector('#fr-goal'); S.freeGoal = inp.value; return finish('free'); }
  });
}

/* ---------- exercícios ---------- */
function openExercises() {
  openSheet({ title: 'Exercícios', sub: 'Toque para editar', body(bd) {
    const draw = () => {
      let h = '<button class="btn o full" id="nx" style="margin-bottom:12px">Novo exercício</button>';
      for (const g of GROUPS) { const xs = S.exercises.filter(x => x.group === g).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')); if (!xs.length) continue; h += `<div class="lbl">${g}</div><div class="card list" style="padding:4px 14px">${xs.map(x => `<button class="it" data-id="${x.id}"><div class="sp" style="font-weight:600">${esc(x.name)}</div><span class="muted">${x.measure === 'load' ? (x.perSide ? 'por lado' : 'carga') : x.measure === 'reps' ? 'reps' : 'tempo'}</span></button>`).join('')}</div>`; }
      bd.innerHTML = h;
    };
    bd.addEventListener('click', e => { if (e.target.closest('#nx')) return editExercise(null, draw); const it = e.target.closest('[data-id]'); if (it) editExercise(it.dataset.id, draw); });
    draw();
  } });
}
function editExercise(id, done) {
  const ex = id ? { ...exById(id) } : { id: null, name: '', group: 'Peito', measure: 'load', perSide: false, inc: 2.5 };
  openSheet({ title: id ? 'Editar exercício' : 'Novo exercício', body(bd, close) {
    bd.innerHTML = `<div class="card"><label class="f" style="margin-top:0" for="xn">Nome</label><input id="xn" value="${esc(ex.name)}" placeholder="Ex.: Supino inclinado">
      <label class="f" for="xg">Grupo muscular principal</label><select id="xg">${GROUPS.map(g => `<option ${g === ex.group ? 'selected' : ''}>${g}</option>`).join('')}</select>
      <label class="f" for="xm">Como registrar</label><select id="xm"><option value="load" ${ex.measure === 'load' ? 'selected' : ''}>Carga e repetições</option><option value="reps" ${ex.measure === 'reps' ? 'selected' : ''}>Só repetições</option><option value="time" ${ex.measure === 'time' ? 'selected' : ''}>Tempo (segundos)</option></select>
      <div class="grid2"><div><label class="f" for="xs">Carga anotada</label><select id="xs"><option value="0" ${!ex.perSide ? 'selected' : ''}>Total</option><option value="1" ${ex.perSide ? 'selected' : ''}>Por lado</option></select></div><div><label class="f" for="xi">Incremento (kg)</label><input id="xi" inputmode="decimal" value="${ex.inc}"></div></div>
      <p class="muted" style="margin:10px 0 0">Variantes (ex.: supino reto e supino máquina) são exercícios separados: cada um é comparado só com ele mesmo.</p></div>
      <button class="btn o full" id="xsave">Salvar</button>${id && !sessions(id).length ? '<button class="btn g full" id="xdel" style="margin-top:10px">Excluir exercício</button>' : ''}`;
    bd.querySelector('#xsave').onclick = () => {
      const name = bd.querySelector('#xn').value.trim(); if (!name) return toast('Dê um nome ao exercício');
      Object.assign(ex, { name, group: bd.querySelector('#xg').value, measure: bd.querySelector('#xm').value, perSide: bd.querySelector('#xs').value === '1', inc: num(bd.querySelector('#xi').value) || 2.5 });
      if (id) Object.assign(exById(id), ex); else { ex.id = uid(); S.exercises.push(ex); }
      save(); close(); done && done(ex.id); render();
    };
    const d = bd.querySelector('#xdel'); if (d) d.onclick = () => { S.exercises = S.exercises.filter(x => x.id !== id); S.templates.forEach(t => t.items = t.items.filter(i => i.ex !== id)); save(); close(); done && done(); };
  } });
}

/* ---------- fichas ---------- */
function openTemplates() {
  openSheet({ title: 'Fichas', sub: 'Referência de cada fase; o treino do dia pode mudar', body(bd) {
    const draw = () => { bd.innerHTML = `<div class="card list" style="padding:4px 14px">${S.templates.map(t => `<button class="it" data-id="${t.id}"><div class="sp"><div style="font-weight:600">${esc(t.name)}</div><div class="muted">${t.items.length} exercícios</div></div></button>`).join('')}</div><button class="btn g full" id="nt">Nova ficha</button>`; };
    bd.addEventListener('click', e => { if (e.target.closest('#nt')) { const t = { id: uid(), name: 'Nova ficha', items: [] }; S.templates.push(t); save(); draw(); return editTemplate(t.id, draw); } const it = e.target.closest('[data-id]'); if (it) editTemplate(it.dataset.id, draw); });
    draw();
  } });
}
function editTemplate(id, done) {
  const t = tplById(id);
  openSheet({ title: t.name, sub: 'Ficha', onClose: done, body(bd) {
    const draw = () => {
      let h = `<div class="card"><label class="f" style="margin-top:0" for="tn">Nome</label><input id="tn" value="${esc(t.name)}"></div>`;
      t.items.forEach((it, i) => {
        const ex = exById(it.ex);
        h += `<div class="card" style="padding:12px 14px"><div class="row"><b class="sp">${it.pair ? '+ ' : ''}${esc(ex ? ex.name : '?')}</b><button class="rm" data-del="${i}" style="width:36px;height:36px;border:0;border-radius:10px;background:var(--g0)" aria-label="Remover">×</button></div>
          <div class="grid3"><div><label class="f">Séries</label><input data-it="${i}.sets" value="${esc(it.sets)}"></div><div><label class="f">Reps</label><input data-it="${i}.reps" value="${esc(it.reps)}"></div><div><label class="f">% 1RM</label><input inputmode="numeric" data-it="${i}.pct" value="${it.pct ?? ''}"></div></div>
          ${i > 0 ? `<label class="row" style="margin-top:10px;font-size:14px"><input type="checkbox" data-pair="${i}" ${it.pair ? 'checked' : ''} style="width:22px;height:22px;min-height:0"> Feito junto com o anterior, sem intervalo</label>` : ''}</div>`;
      });
      h += `<button class="btn o full" id="ta">Adicionar exercício</button>${S.templates.length > 1 && !S.programs.some(p => p.phases.some(f => f.template === id)) ? '<button class="btn g full" id="td" style="margin-top:10px">Excluir ficha</button>' : ''}`;
      bd.innerHTML = h;
    };
    bd.addEventListener('change', e => {
      const x = e.target;
      if (x.id === 'tn') t.name = x.value || t.name;
      if (x.dataset.it) { const [i, k] = x.dataset.it.split('.'); t.items[+i][k] = k === 'pct' ? num(x.value) : x.value; }
      if (x.dataset.pair) t.items[+x.dataset.pair].pair = x.checked;
      save();
    });
    bd.addEventListener('click', e => {
      const d = e.target.closest('[data-del]'); if (d) { t.items.splice(+d.dataset.del, 1); save(); draw(); return; }
      if (e.target.closest('#ta')) openPicker({ title: 'Adicionar à ficha', onPick: exId => { t.items.push({ ex: exId, sets: '2-3', reps: '6-8', pct: exById(exId).measure === 'load' ? 80 : null }); save(); draw(); } });
      if (e.target.closest('#td')) { if (confirm('Excluir esta ficha?')) { S.templates = S.templates.filter(x => x.id !== id); save(); closeSheet(stack[stack.length - 1]); } }
    });
    draw();
  } });
}

/* ---------- backup manual ---------- */
function openBackup() {
  openSheet({ title: 'Backup', sub: 'Cópia manual pelo app Arquivos do iPhone', body(bd) {
    bd.innerHTML = `<div class="card"><b>Exportar cópia</b><p class="muted">Gera um arquivo .json com todos os dados. No iPhone, escolha "Salvar em Arquivos" (pode ser no iCloud Drive).</p><button class="btn o full" id="exp">Exportar cópia</button></div>
      <div class="card"><b>Restaurar cópia</b><p class="muted">Substitui os dados deste aparelho pelos do arquivo escolhido.</p><label class="btn g full" style="display:flex;align-items:center;justify-content:center">Escolher arquivo<input type="file" accept=".json,application/json" id="imp" style="display:none"></label></div>
      <p class="muted" style="text-align:center">${S.workouts.length} treinos · ${S.exercises.length} exercícios · ${S.programs.length} programas</p>`;
    bd.querySelector('#exp').onclick = async () => {
      const name = `levelup-${today()}.json`;
      const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' });
      const file = new File([blob], name, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if (e.name === 'AbortError') return; } }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    };
    bd.querySelector('#imp').onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      try {
        const d = JSON.parse(await f.text());
        if (!d || !Array.isArray(d.exercises) || !Array.isArray(d.workouts)) throw new Error('formato');
        if (!confirm(`Restaurar ${d.workouts.length} treinos? Os dados atuais serão substituídos.`)) return;
        S = d; S.prefs = S.prefs || { sort: 'recent' }; S.programs = S.programs || []; S.templates = S.templates || []; save(); render(); toast('Cópia restaurada');
      } catch (err) { toast('Arquivo inválido'); }
    };
  } });
}

/* ---------- início ---------- */
render();
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { r.update(); document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update(); }); }).catch(() => {});
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloaded || !navigator.serviceWorker.controller) return; reloaded = true; location.reload(); });
}
