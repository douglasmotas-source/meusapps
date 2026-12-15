'use strict';
const VERSION = '1.2.1';
const KEY = 'cofrinho-v1';      /* formato antigo (um cofrinho só), mantido como estava */
const KEY2 = 'cofrinho-v2';     /* vários cofrinhos, alguns sincronizados */

/* ---------- desenhos (sem emoji) ---------- */
const ICON = {
  guardei: `<svg viewBox="0 0 48 48"><circle cx="24" cy="30" r="13" fill="#FFC83D" stroke="#E0A000" stroke-width="2.5"/><path d="M27.5 25.5c-.6-1.4-1.9-2-3.4-2-1.9 0-3.4 1.1-3.4 2.6 0 3.6 7 2 7 5.8 0 1.7-1.5 2.9-3.6 2.9-1.7 0-3-.8-3.6-2.3M24 21.5v17" fill="none" stroke="#B87A00" stroke-width="2.2" stroke-linecap="round"/><path d="M24 2v10m-5-5 5 5 5-5" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  gastei: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"><path d="M9 16h30l-2.5 26h-25z" fill="rgba(255,255,255,.25)"/><path d="M17 20v-6a7 7 0 0 1 14 0v6"/></svg>`,
  metas: `<svg viewBox="0 0 32 32"><path d="M16 3l3.9 8 8.8 1.2-6.4 6.1 1.6 8.7L16 22.8 8.1 27l1.6-8.7-6.4-6.1 8.8-1.2z" fill="var(--gold)" stroke="#E0A000" stroke-width="2" stroke-linejoin="round"/></svg>`,
  hist: `<svg viewBox="0 0 32 32" fill="none" stroke="var(--m)" stroke-width="2.8" stroke-linecap="round"><rect x="5" y="4" width="22" height="25" rx="5" fill="var(--ml)"/><path d="M11 12h10M11 17h10M11 22h6"/></svg>`,
  plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`,
  x: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>`,
  in: `<svg viewBox="0 0 40 40"><circle cx="18" cy="22" r="13" fill="#FFC83D" stroke="#E0A000" stroke-width="2"/><path d="M20.6 19.4c-.4-1-1.4-1.5-2.6-1.5-1.4 0-2.5.8-2.5 1.9 0 2.7 5.2 1.5 5.2 4.3 0 1.3-1.1 2.2-2.7 2.2-1.3 0-2.3-.6-2.7-1.7M18 16v12" fill="none" stroke="#B87A00" stroke-width="1.7" stroke-linecap="round"/><circle cx="31" cy="10" r="8" fill="var(--m)"/><path d="M31 6v8M27 10h8" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>`,
  out: `<svg viewBox="0 0 40 40"><circle cx="18" cy="22" r="13" fill="#FFC83D" stroke="#E0A000" stroke-width="2"/><path d="M20.6 19.4c-.4-1-1.4-1.5-2.6-1.5-1.4 0-2.5.8-2.5 1.9 0 2.7 5.2 1.5 5.2 4.3 0 1.3-1.1 2.2-2.7 2.2-1.3 0-2.3-.6-2.7-1.7M18 16v12" fill="none" stroke="#B87A00" stroke-width="1.7" stroke-linecap="round"/><circle cx="31" cy="10" r="8" fill="var(--p2)"/><path d="M27 10h8" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>`,
  star: `<svg viewBox="0 0 32 32"><path d="M16 3l3.9 8 8.8 1.2-6.4 6.1 1.6 8.7L16 22.8 8.1 27l1.6-8.7-6.4-6.1 8.8-1.2z" fill="var(--gold)" stroke="#E0A000" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12.6" cy="15.5" r="1.3" fill="#7a5200"/><circle cx="19.4" cy="15.5" r="1.3" fill="#7a5200"/><path d="M13 19c1.6 1.6 4.4 1.6 6 0" fill="none" stroke="#7a5200" stroke-width="1.4" stroke-linecap="round"/></svg>`,
};

/* ---------- textos (os mesmos do app Android) ---------- */
const MARCOS = [25, 50, 75, 80, 90];
const MSG_MARCO = {
  25: 'você já juntou 25%! Que começo incrível!',
  50: 'metade do caminho! Continue assim!',
  75: 'já são 75%! Falta pouco!',
  80: '80%! Você está mandando muito bem!',
  90: '90%! Quase lá, só mais um pouquinho!',
};
const TITULOS = ['Eba!', 'Oba!', 'Muito bem!'];
const PRAZOS = {
  curto: { nome: 'Curto prazo', sub: 'logo, logo!', ordem: 0 },
  medio: { nome: 'Médio prazo', sub: 'daqui a uns meses', ordem: 1 },
  longo: { nome: 'Longo prazo', sub: 'vai demorar bastante', ordem: 2 },
};

/* ---------- dados (salvos na hora no aparelho; os sincronizados também vão para a nuvem) ---------- */
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
let DB, S;   /* DB: todos os cofrinhos deste aparelho; S: o cofrinho aberto */
function load() {
  try { DB = JSON.parse(localStorage.getItem(KEY2)); } catch (e) { DB = null; }
  if (!DB || !DB.boxes) {
    DB = { v: 2, boxes: {}, cur: null, dev: { nome: '', kid: false, convite: '' } };
    let old = null; try { old = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    if (old && Array.isArray(old.movs) && (old.movs.length || (old.metas || []).length)) {
      const id = 'L' + uid();
      DB.boxes[id] = { id, name: '', sync: false, movs: old.movs, metas: old.metas || [] };
      DB.cur = id;
    }
  }
  DB.dev = DB.dev || { nome: '', kid: false, convite: '' };
  if (!DB.boxes[DB.cur]) DB.cur = Object.keys(DB.boxes)[0] || null;
  S = DB.boxes[DB.cur] || null;
}
function save() { localStorage.setItem(KEY2, JSON.stringify(DB)); }
function abrir(id) { DB.cur = id; S = DB.boxes[id]; save(); acompanhar(); render({ bump: true }); }
/* toda gravação passa por aqui: salva no aparelho e, se o cofrinho for sincronizado, manda para a nuvem */
function quem() { return DB.dev.kid ? (S.name || 'Tablet') : (DB.dev.nome || ''); }
function addMov(m) { const b = S; if (b.sync) m.by = quem(); b.movs.push(m); save(); nuvem(b, sy => sy.put(b.id, 'movs', m)); }
function delMov(id) { const b = S; b.movs = b.movs.filter(m => m.id !== id); save(); nuvem(b, sy => sy.del(b.id, 'movs', id)); }
function putMeta(m) { const b = S; if (!b.metas.includes(m)) b.metas.push(m); save(); nuvem(b, sy => sy.put(b.id, 'metas', m)); }
function delMeta(id) { const b = S; b.metas = b.metas.filter(m => m.id !== id); save(); nuvem(b, sy => sy.del(b.id, 'metas', id)); }
const saldoDe = b => b.movs.reduce((a, m) => a + (m.tipo === 'in' ? m.v : -m.v), 0);
const saldo = () => S.movs.reduce((a, m) => a + (m.tipo === 'in' ? m.v : -m.v), 0);
const brl = c => (c < 0 ? '-' : '') + 'R$ ' + (Math.abs(c) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dataBR = ts => new Date(ts).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
const pct = m => Math.min(100, Math.floor(Math.max(0, saldo()) * 100 / m.valor));

/* iOS 26: no app da Tela de Início o 100dvh pode ficar curto; usa a altura real da janela */
function fitHeight() {
  const h = Math.max(innerHeight, document.documentElement.clientHeight);
  document.documentElement.style.setProperty('--apph', h + 'px');
  /* se o iOS já deixou a faixa do indicador de início fora da janela, não soma o recuo de novo (como no LevelUp) */
  const sa = window.navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const gap = Math.max(screen.width, screen.height) - h;
  document.documentElement.style.setProperty('--sabx', sa && innerHeight >= innerWidth && gap >= 20 ? '0px' : 'env(safe-area-inset-bottom)');
}
fitHeight(); addEventListener('resize', fitHeight); addEventListener('orientationchange', () => setTimeout(fitHeight, 300));

/* ---------- pop-ups que crescem do toque ---------- */
let lastTap = { x: innerWidth / 2, y: innerHeight / 2 };
document.addEventListener('pointerdown', e => { lastTap = { x: e.clientX, y: e.clientY }; }, true);
function openSheet({ title, cls = '', body, origin, onClose }) {
  const o = origin || lastTap;
  const veil = document.createElement('div'); veil.className = 'veil';
  const sh = document.createElement('section'); sh.className = 'sheet ' + cls; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-label', title);
  sh.innerHTML = `<div class="hd"><h2>${esc(title)}</h2><button class="x" aria-label="Fechar">${ICON.x}</button></div><div class="bd"></div>`;
  document.body.append(veil, sh);
  const r = sh.getBoundingClientRect();
  sh.style.transformOrigin = `${o.x - r.left}px ${o.y - r.top}px`;
  let done = false;
  const close = () => {
    if (done) return; done = true;
    if (onClose) onClose();
    veil.classList.add('out'); sh.classList.add('out');
    setTimeout(() => { veil.remove(); sh.remove(); }, 200);
  };
  veil.addEventListener('click', close);
  sh.querySelector('.x').addEventListener('click', close);
  body(sh.querySelector('.bd'), close);
  return close;
}
function openMenu(x, y, items) {
  const veil = document.createElement('div'); veil.className = 'veil'; veil.style.zIndex = 30; veil.style.background = 'rgba(20,40,35,.12)';
  const m = document.createElement('div'); m.className = 'menu';
  m.innerHTML = items.map((it, i) => it.label ? `<button data-i="${i}">${esc(it.label)}</button>` : `<div class="v">${esc(it.text)}</div>`).join('');
  document.body.append(veil, m);
  const w = m.offsetWidth, h = m.offsetHeight;
  const left = Math.min(Math.max(x - w + 24, 10), innerWidth - w - 10), top = Math.min(Math.max(y - 10, 10), innerHeight - h - 10);
  m.style.left = left + 'px'; m.style.top = top + 'px'; m.style.transformOrigin = `${x - left}px ${y - top}px`;
  const close = () => { veil.classList.add('out'); m.style.animation = 'shrink .18s ease-in both'; setTimeout(() => { veil.remove(); m.remove(); }, 180); };
  veil.addEventListener('click', close);
  m.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; close(); items[+b.dataset.i].act(); });
}
function toast(msg) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.append(t);
  setTimeout(() => { t.style.animation = 'fadeo .3s both'; setTimeout(() => t.remove(), 300); }, 2200);
}
function aviso(title, texto, cls = '') {
  openSheet({ title, cls, body(bd, close) {
    bd.innerHTML = `<div class="msg"><p>${texto}</p></div><div class="btns"><button class="btn ok">Entendi</button></div>`;
    bd.querySelector('.btn').onclick = close;
  } });
}
function confirmar(title, texto, sim, onSim) {
  openSheet({ title, cls: 's', body(bd, close) {
    bd.innerHTML = `<div class="msg"><p>${texto}</p></div><div class="btns"><button class="btn lt">Não</button><button class="btn ok">${esc(sim)}</button></div>`;
    bd.querySelector('.lt').onclick = close;
    bd.querySelector('.ok').onclick = () => { close(); onSim(); };
  } });
}

/* ---------- campo de dinheiro: digita só números, vira R$ 0,00 ---------- */
function moneyInput(inp, inicial = 0) {
  let c = inicial;
  const show = () => { inp.value = brl(c); };
  inp.setAttribute('inputmode', 'numeric'); inp.setAttribute('autocomplete', 'off');
  inp.addEventListener('input', () => {
    const d = inp.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 9);
    c = d ? parseInt(d, 10) : 0; show(); inp.classList.remove('err');
  });
  inp.addEventListener('focus', () => setTimeout(() => inp.setSelectionRange(inp.value.length, inp.value.length), 0));
  show();
  return () => c;
}
function erro(inp, el, msg) {
  inp.classList.remove('err'); void inp.offsetWidth; inp.classList.add('err');
  el.textContent = msg; inp.focus();
}

/* ---------- Guardei / Gastei ---------- */
function dialogoMovimento(tipo) {
  const g = tipo === 'in';
  openSheet({ title: g ? 'Guardei' : 'Gastei', cls: g ? '' : 's', body(bd, close) {
    bd.innerHTML = `<label class="f" for="v">Quanto?</label><input class="t money" id="v"><div class="errm" id="ev"></div>
      <label class="f" for="d">${g ? 'De onde veio?' : 'Com o que você gastou?'}</label>
      <input class="t" id="d" maxlength="40" placeholder="${g ? 'Ex: mesada, presente da vovó' : 'Ex: figurinhas, sorvete'}" autocomplete="off">
      <div class="btns" style="margin-top:18px"><button class="btn ok">Salvar</button></div>`;
    const inp = bd.querySelector('#v'), ev = bd.querySelector('#ev');
    const val = moneyInput(inp);
    setTimeout(() => inp.focus(), 320);
    bd.querySelector('.ok').onclick = () => {
      const v = val();
      if (!v) return erro(inp, ev, 'Digite quanto foi');
      if (!g && v > saldo()) return erro(inp, ev, `Ops! Seu cofrinho só tem ${brl(saldo())}`);
      const antes = saldo();
      addMov({ id: uid(), tipo, v, desc: bd.querySelector('#d').value.trim(), ts: Date.now() });
      close();
      render({ bump: true, novo: S.movs[S.movs.length - 1].id });
      if (saldo() > antes) setTimeout(comemorar, 380);
    };
  } });
}

/* ---------- metas ---------- */
function dialogoMeta(meta) {
  const ed = !!meta;
  openSheet({ title: ed ? 'Mudar meta' : 'Nova meta', body(bd, close) {
    let prazo = ed ? meta.prazo : 'curto';
    bd.innerHTML = `<label class="f" for="n">O que você quer comprar?</label><input class="t" id="n" maxlength="30" placeholder="Ex: Videogame" autocomplete="off"><div class="errm" id="en"></div>
      <label class="f" for="v">Quanto custa?</label><input class="t money" id="v"><div class="errm" id="ev"></div>
      <label class="f">Quando você quer comprar?</label>
      <div class="prazos">${Object.entries(PRAZOS).map(([k, p]) => `<button class="prazo" data-k="${k}"><i class="o"></i><div><b>${p.nome}</b><span>${p.sub}</span></div></button>`).join('')}</div>
      <div class="btns">${ed ? '<button class="btn del">Excluir</button>' : ''}<button class="btn ok">Salvar</button></div>`;
    const n = bd.querySelector('#n'), inp = bd.querySelector('#v');
    if (ed) n.value = meta.nome;
    const val = moneyInput(inp, ed ? meta.valor : 0);
    const marca = () => bd.querySelectorAll('.prazo').forEach(b => b.classList.toggle('on', b.dataset.k === prazo));
    bd.querySelectorAll('.prazo').forEach(b => b.onclick = () => { prazo = b.dataset.k; marca(); });
    marca();
    if (!ed) setTimeout(() => n.focus(), 320);
    if (ed) bd.querySelector('.del').onclick = () => {
      close();
      confirmar('Excluir meta?', `Tem certeza que quer excluir <b>${esc(meta.nome)}</b>?`, 'Excluir', () => {
        const el = document.querySelector(`[data-meta="${meta.id}"]`);
        delMeta(meta.id);
        if (el) { el.classList.add('gone'); setTimeout(render, 240); } else render();
      });
    };
    bd.querySelector('.ok').onclick = () => {
      const nome = n.value.trim(), v = val();
      if (!nome) return erro(n, bd.querySelector('#en'), 'Escreva o que você quer comprar');
      if (!v) return erro(inp, bd.querySelector('#ev'), 'Digite quanto custa');
      let m = meta;
      if (ed) {
        const mudouValor = v !== meta.valor;
        Object.assign(meta, { nome, valor: v, prazo });
        if (mudouValor) meta.marcos = MARCOS.concat(100).filter(x => pct(meta) >= x);
      } else {
        m = { id: uid(), nome, valor: v, prazo, marcos: [], criada: Date.now() };
        m.marcos = MARCOS.concat(100).filter(x => pct(m) >= x);
      }
      putMeta(m); close(); render({ meta: m.id });
      if (!ed) setTimeout(() => {
        const falta = Math.max(0, m.valor - saldo());
        if (falta > 0) aviso('Vamos lá!', `Agora é só ir guardando um pouquinho de cada vez para conseguir: <b>${esc(m.nome)}</b>. Faltam <b>${brl(falta)}</b>. Você consegue!`);
        else celebrar([m.nome], []);
      }, 380);
    };
  } });
}

/* comemora os marcos novos (cada marco só uma vez por meta) */
function comemorar() {
  const completas = [], marcos = [];
  for (const m of S.metas) {
    const p = pct(m), novos = MARCOS.concat(100).filter(x => p >= x && !m.marcos.includes(x));
    if (!novos.length) continue;
    m.marcos.push(...novos); putMeta(m);
    const top = Math.max(...novos);
    if (top === 100) completas.push(m.nome); else marcos.push(`<b>${esc(m.nome)}</b>: ${MSG_MARCO[top]}`);
  }
  if (!completas.length && !marcos.length) return;
  celebrar(completas, marcos);
}
function celebrar(completas, marcos) {
  const titulo = TITULOS[Math.floor(Math.random() * TITULOS.length)];
  if (completas.length) confete();
  openSheet({ title: titulo, cls: 'cele', origin: { x: innerWidth / 2, y: innerHeight / 2 }, body(bd, close) {
    bd.innerHTML = `<div class="msg"><div class="star pop">${ICON.star}</div>
      ${completas.length ? `<p>Você juntou dinheiro suficiente para:</p>${completas.map(n => `<p class="g">${esc(n)}</p>`).join('')}` : ''}
      ${marcos.map(t => `<p>${t}</p>`).join('')}</div>
      <div class="btns"><button class="btn ok">Muito bem!</button></div>`;
    bd.querySelector('.btn').onclick = close;
  } });
  document.querySelectorAll('.meta').forEach(el => { el.classList.remove('wiggle'); void el.offsetWidth; el.classList.add('wiggle'); });
}
function confete() {
  const box = document.createElement('div'); box.className = 'party';
  const cores = ['var(--p)', 'var(--m)', 'var(--gold)', '#7FC8F8', 'var(--p2)'];
  for (let i = 0; i < 70; i++) {
    const c = document.createElement('i');
    c.style.left = Math.random() * 100 + '%';
    c.style.background = cores[i % cores.length];
    c.style.animationDuration = 1.8 + Math.random() * 1.6 + 's';
    c.style.animationDelay = Math.random() * .5 + 's';
    c.style.transform = `rotate(${Math.random() * 360}deg)`;
    box.append(c);
  }
  document.body.append(box); setTimeout(() => box.remove(), 4200);
}

/* ---------- apagar do histórico ---------- */
function podeApagar(mov) {
  if (mov.tipo !== 'in') return true;
  let s = 0;
  for (const m of S.movs) { if (m.id === mov.id) continue; s += m.tipo === 'in' ? m.v : -m.v; if (s < 0) return false; }
  return true;
}
function apagar(mov) {
  if (!podeApagar(mov)) return aviso('Não dá para apagar', 'Esse dinheiro já foi usado em um gasto. Apague o gasto primeiro.', 's');
  confirmar('Apagar?', `${mov.tipo === 'in' ? 'Guardei' : 'Gastei'} <b>${brl(mov.v)}</b>${mov.desc ? ` (${esc(mov.desc)})` : ''}`, 'Apagar', () => {
    const el = document.querySelector(`[data-mov="${mov.id}"]`);
    delMov(mov.id);
    if (el) { el.classList.add('gone'); setTimeout(() => render({ bump: true }), 240); } else render({ bump: true });
  });
}
/* segurar o dedo ou deslizar para a esquerda */
function gesto(el, cb) {
  let t = null, sx = 0, sy = 0, dx = 0, drag = false;
  const cancel = () => { clearTimeout(t); t = null; };
  el.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; dx = 0; drag = false; cancel(); t = setTimeout(() => { t = null; if (navigator.vibrate) navigator.vibrate(15); cb(); }, 500); });
  el.addEventListener('pointermove', e => {
    const mx = e.clientX - sx, my = e.clientY - sy;
    if (t && Math.hypot(mx, my) > 10) cancel();
    if (!drag && mx < -12 && Math.abs(mx) > Math.abs(my) * 1.5) drag = true;
    if (drag) { dx = Math.min(0, mx); el.style.transition = 'none'; el.style.transform = `translateX(${dx}px)`; }
  });
  const fim = () => { cancel(); if (drag) { el.style.transition = ''; el.style.transform = ''; if (dx < -90) cb(); drag = false; } };
  el.addEventListener('pointerup', fim); el.addEventListener('pointercancel', fim);
  el.addEventListener('contextmenu', e => e.preventDefault());
}

/* ---------- tela ---------- */
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
function renderResumo(bump) {
  const d = new Date(), ini = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
  let g = 0, s = 0;
  for (const m of S.movs) if (m.ts >= ini) { if (m.tipo === 'in') g += m.v; else s += m.v; }
  const mes = MESES[d.getMonth()];
  document.getElementById('resumo').innerHTML = `<div class="t">Em ${mes}</div><div class="r"><div><span class="k">Guardou</span><b${bump ? ' class="bump"' : ''}>+ ${brl(g)}</b></div><div class="sep"></div><div><span class="k">Gastou</span><b class="o${bump ? ' bump' : ''}">− ${brl(s)}</b></div></div>`;
}
let ultimoSaldo = null;
function render(o = {}) {
  if (!S) { document.getElementById('conteudo').innerHTML = ''; return; }
  const s = saldo();
  if (ultimoSaldo !== null && ultimoSaldo !== s) o.bump = true;
  ultimoSaldo = s;
  renderTopo();
  renderResumo(o.bump);
  const sv = document.getElementById('saldo');
  sv.textContent = brl(s);
  if (o.bump) { sv.classList.remove('bump'); void sv.offsetWidth; sv.classList.add('bump'); }
  const metas = [...S.metas].sort((a, b) => PRAZOS[a.prazo].ordem - PRAZOS[b.prazo].ordem || a.criada - b.criada);
  const movs = [...S.movs].reverse();
  document.getElementById('conteudo').innerHTML = `
    <section class="panel"><div class="sec">${ICON.metas}<h2>Minhas metas</h2></div>
    ${metas.length ? '' : '<div class="empty">Você ainda não tem metas. Toque em Nova meta e escolha algo que você quer comprar!</div>'}
    ${metas.map(m => {
      const p = pct(m), falta = Math.max(0, m.valor - Math.max(0, s));
      return `<button class="card meta${p >= 100 ? ' ok' : ''}${o.meta === m.id ? ' pop' : ''}" data-meta="${m.id}">
        <div class="r1"><span class="nm">${esc(m.nome)}</span><span class="chip ${m.prazo}">${PRAZOS[m.prazo].nome}</span></div>
        <div class="barl"><div class="bar"><i style="width:${p}%"></i></div><b>${p}%</b></div>
        <div class="r2"><span><b>${brl(Math.min(Math.max(0, s), m.valor))}</b> de ${brl(m.valor)}</span><span class="f">${falta ? `Faltam <b>${brl(falta)}</b>` : 'Já dá para comprar!'}</span></div>
      </button>`;
    }).join('')}
    <button class="add" id="novaMeta">${ICON.plus} Nova meta</button>
    ${metas.length ? '<div class="tip">Toque em uma meta para mudar ou excluir.</div>' : '<div style="height:12px"></div>'}</section>
    <section class="panel"><div class="sec">${ICON.hist}<h2>Histórico<small class="muted">tudo o que aconteceu até aqui</small></h2></div>
    <div class="card hist">${movs.length ? movs.map(m => `
      <div class="it${o.novo === m.id ? ' pop' : ''}" data-mov="${m.id}">
        <div class="ic ${m.tipo}">${ICON[m.tipo]}</div>
        <div class="tx"><div class="d">${esc(m.desc || (m.tipo === 'in' ? 'Dinheiro guardado' : 'Gasto'))}</div><div class="dt">${dataBR(m.ts)}${S.sync && m.by ? ` · ${esc(m.by)}` : ''}</div></div>
        <div class="v ${m.tipo}">${m.tipo === 'in' ? '+' : '−'} ${brl(m.v)}</div>
      </div>`).join('') : '<div class="empty">Ainda não tem nada aqui. Que tal guardar o primeiro dinheiro?</div>'}</div>
    ${movs.length ? '<div class="tip">Errou? Segure o dedo em cima do item para apagar.</div>' : '<div style="height:8px"></div>'}</section>
    `;
  document.getElementById('novaMeta').onclick = () => dialogoMeta();
  document.querySelectorAll('[data-meta]').forEach(b => b.onclick = () => dialogoMeta(S.metas.find(m => m.id === b.dataset.meta)));
  document.querySelectorAll('[data-mov]').forEach(el => gesto(el, () => apagar(S.movs.find(m => m.id === el.dataset.mov))));
}

/* ---------- topo: nome do cofrinho e situação da sincronização ---------- */
let estadoNuvem = '';   /* ok | pend | off | err */
function renderTopo() {
  const el = document.getElementById('quem');
  if (!S) { el.textContent = 'Meu Cofrinho'; document.title = 'Cofrinho'; return; }
  const nome = S.name ? `Cofrinho de ${S.name}` : 'Meu Cofrinho';
  document.title = nome;
  const dica = { ok: 'Sincronizado', pend: 'Enviando…', off: 'Sem internet: envia depois', err: 'Sincronização pausada' }[estadoNuvem] || '';
  el.innerHTML = `${S.sync ? `<i class="dot ${estadoNuvem || 'off'}" title="${dica}"></i>` : ''}<span>${esc(nome)}</span>${DB.dev.kid ? '' : '<svg viewBox="0 0 12 12"><path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'}`;
  el.setAttribute('aria-label', `${nome}${dica ? ', ' + dica : ''}`);
}

/* ---------- Firebase: carregado só quando há cofrinho sincronizado ---------- */
const params = new URLSearchParams(location.search);
const EMU = params.get('emu');   /* testes: ?emu=127.0.0.1 usa os emuladores do Firebase */
let CFG;
async function config() {
  if (CFG !== undefined) return CFG;
  if (EMU) return (CFG = { apiKey: 'demo', authDomain: 'demo-cofrinho.firebaseapp.com', projectId: 'demo-cofrinho', appId: 'demo' });
  try { CFG = (await import('./firebase-config.js')).default || null; } catch (e) { CFG = null; }
  return CFG;
}
let SY = null;
async function syncMod() {
  const cfg = await config();
  if (!cfg) throw new Error('sem-config');
  if (!SY) SY = await import('./sync.js');
  await SY.start(cfg, EMU);
  return SY;
}
function nuvem(b, fn) {
  if (!b.sync) return;
  syncMod().then(fn).catch(() => { estadoNuvem = 'off'; renderTopo(); });
}
let parar = null;
function acompanhar() {
  if (parar) { parar(); parar = null; }
  estadoNuvem = '';
  if (!S || !S.sync) { renderTopo(); return; }
  const id = S.id;
  estadoNuvem = 'off'; renderTopo();
  syncMod().then(sy => {
    if (!S || S.id !== id) return;
    parar = sy.watch(id, d => {
      const b = DB.boxes[id]; if (!b) return;
      b.movs = d.movs.filter(x => !x.del).sort((x, y) => x.ts - y.ts);
      b.metas = d.metas.filter(x => !x.del);
      if (d.name) b.name = d.name;
      save();
      estadoNuvem = d.offline ? 'off' : d.pending ? 'pend' : 'ok';
      if (b === S) render();
    }, () => { estadoNuvem = 'err'; renderTopo(); });
  }).catch(() => { estadoNuvem = 'off'; renderTopo(); });
}
addEventListener('online', () => { if (S && S.sync && estadoNuvem !== 'ok') acompanhar(); });

/* ---------- códigos ---------- */
const ALF = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function novoCodigo() {
  const r = new Uint32Array(12); crypto.getRandomValues(r);
  return Array.from(r, x => ALF[x % ALF.length]).join('');
}
const mostraCodigo = c => c.replace(/(.{4})(?=.)/g, '$1-');
const limpaCodigo = t => {
  let s = String(t || '').trim();
  const m = s.match(/[?&#]c=([A-Za-z0-9-]+)/); if (m) s = m[1];
  return s.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/O/g, '0').replace(/I|L/g, '1');
};
const limpaConvite = t => String(t || '').trim().toUpperCase().replace(/\s+/g, '');
function carregaScript(src, nome) {
  if (window[nome]) return Promise.resolve(window[nome]);
  return new Promise((ok, fail) => { const s = document.createElement('script'); s.src = src; s.onload = () => ok(window[nome]); s.onerror = fail; document.head.append(s); });
}
async function qrSvg(texto) {
  const qrcode = await carregaScript('lib/qrcode.js', 'qrcode');
  const q = qrcode(0, 'M'); q.addData(texto); q.make();
  return q.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
}
function msgErroNuvem(e) {
  const t = String(e && (e.code || e.message) || '');
  if (t === 'sem-config') return 'A sincronização ainda não foi configurada neste app.';
  if (/unavailable|offline|network|failed to get document because the client is offline/i.test(t) || !navigator.onLine) return 'Sem internet agora. Tente de novo quando estiver conectado.';
  if (/permission/i.test(t)) return 'O servidor recusou. Confira o convite ou o código.';
  return 'Não deu certo agora. Tente de novo daqui a pouco.';
}
const espera = (btn, txt) => { btn.disabled = true; btn.dataset.t = btn.textContent; btn.textContent = txt; return () => { btn.disabled = false; btn.textContent = btn.dataset.t; }; };

/* ---------- menu do porquinho ---------- */
const ICON_DL = `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3v9m-4-4 4 4 4-4M4 15.5h12"/></svg>`;
function menuPorquinho() {
  const pig = document.getElementById('pig');
  if (DB.dev.kid) { pig.classList.remove('wiggle'); void pig.offsetWidth; pig.classList.add('wiggle'); moedinha(pig); return; }
  const r = pig.getBoundingClientRect();
  const veil = document.createElement('div'); veil.className = 'veil'; veil.style.zIndex = 30;
  const m = document.createElement('div'); m.className = 'bmenu'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', 'Cofrinhos');
  const lista = Object.values(DB.boxes);
  m.innerHTML = `<div class="bm-t">Cofrinhos</div>
    ${lista.map(b => `<button class="bm-it${b === S ? ' on' : ''}" data-box="${b.id}"><span class="nm">${esc(b.name || 'Meu cofrinho')}${b.sync ? '<i class="sy" title="Sincronizado"></i>' : ''}</span><span class="sv">${brl(saldoDe(b))}</span></button>`).join('')}
    <div class="bm-acts">
      <button data-a="novo">${ICON.plus}<span>Novo cofrinho</span></button>
      <button data-a="entrar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2h-2zM18 18h2v2h-2zM14 18h.01M18 14h2"/></svg><span>Entrar com um código</span></button>
      ${S ? (S.sync ? `<button data-a="codigo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4H5a1 1 0 0 0-1 1v3M16 4h3a1 1 0 0 1 1 1v3M8 20H5a1 1 0 0 1-1-1v-3M16 20h3a1 1 0 0 0 1-1v-3M9 9h2v2H9zM13 13h2v2h-2z"/></svg><span>Mostrar código deste cofrinho</span></button>` : `<button data-a="ligar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="11" height="14" rx="2"/><rect x="15" y="8" width="6" height="11" rx="1.5"/></svg><span>Usar em outros aparelhos</span></button>`) : ''}
      ${DB.dev.admin ? `<button data-a="convites"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 8l9 6 9-6"/></svg><span>Convites para amigos</span></button>` : ''}
      ${S ? `<button data-a="nome"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4l10-10-4-4L4 16z"/></svg><span>Mudar o nome</span></button>` : ''}
    </div>
    <div class="bm-foot"><button data-a="baixar">${ICON_DL}<span>Baixar cópia dos dados</span></button><span class="ver">v${VERSION}</span></div>`;
  document.body.append(veil, m);
  const w = m.offsetWidth, h = m.offsetHeight;
  const left = Math.min(Math.max(r.left, 10), innerWidth - w - 10), top = Math.min(r.bottom + 8, innerHeight - h - 10);
  m.style.left = left + 'px'; m.style.top = Math.max(10, top) + 'px';
  m.style.transformOrigin = `${r.left + r.width / 2 - left}px ${r.top + r.height / 2 - Math.max(10, top)}px`;
  const close = () => { veil.classList.add('out'); m.style.animation = 'shrink .18s ease-in both'; setTimeout(() => { veil.remove(); m.remove(); }, 180); };
  veil.addEventListener('click', close);
  m.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    close();
    if (b.dataset.box) { if (b.dataset.box !== DB.cur) abrir(b.dataset.box); return; }
    ({ novo: () => dialogoCofrinho(), entrar: () => dialogoEntrar(), codigo: () => dialogoCodigo(S), ligar: () => dialogoCofrinho(S), nome: dialogoNome, baixar: exportar, convites: dialogoConvites })[b.dataset.a]();
  });
  /* segurar a versão por 2 segundos mostra o número deste aparelho (para cadastrar o administrador) */
  const ver = m.querySelector('.ver'); let tv = null;
  ver.addEventListener('pointerdown', () => { tv = setTimeout(() => { close(); dialogoAparelho(); }, 2000); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => ver.addEventListener(ev, () => clearTimeout(tv)));
}
function moedinha(pig) {
  const r = pig.getBoundingClientRect();
  const c = document.createElement('div'); c.className = 'coin-drop';
  c.innerHTML = `<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="8.5" fill="#FFC83D" stroke="#E0A000" stroke-width="1.5"/><path d="M11.8 7.8c-.3-.7-1-1-1.8-1-1 0-1.7.5-1.7 1.3 0 1.9 3.6 1 3.6 3 0 .9-.8 1.5-1.9 1.5-.9 0-1.6-.4-1.9-1.2M10 5.5v9" fill="none" stroke="#B87A00" stroke-width="1.3" stroke-linecap="round"/></svg>`;
  c.style.left = r.left + r.width / 2 - 12 + 'px'; c.style.top = r.top - 30 + 'px';
  document.body.append(c); setTimeout(() => c.remove(), 900);
}

/* ---------- criar cofrinho (ou ligar a sincronização de um que já existe) ---------- */
async function dialogoCofrinho(existente, primeiro) {
  const cfg = await config();
  const ligar = !!existente;
  const semCofrinho = () => setTimeout(() => { if (!S) { const id = 'L' + uid(); DB.boxes[id] = { id, name: '', sync: false, movs: [], metas: [] }; abrir(id); } }, 0);
  openSheet({ title: ligar ? 'Usar em outros aparelhos' : primeiro ? 'Vamos criar o cofrinho!' : 'Novo cofrinho', onClose: primeiro ? semCofrinho : undefined, body(bd, close) {
    bd.innerHTML = `${primeiro ? '<div class="msg"><p class="lead">Aqui a criança guarda o dinheiro dela, cria metas e vê tudo o que juntou.</p></div>' : ''}
      ${ligar ? '<p class="note">O cofrinho vai para a nuvem com tudo o que já tem. Depois é só mostrar o código no outro aparelho.</p>' : ''}
      <label class="f" for="n">Qual o nome da criança?</label><input class="t" id="n" maxlength="20" placeholder="Ex: Pedro" autocomplete="off"><div class="errm" id="en"></div>
      ${cfg ? `${ligar ? '' : `<button class="tog${DB.dev.convite ? ' on' : ''}" id="tog" type="button"><i></i><span><b>Usar em mais de um aparelho</b><small>Celular dos pais e tablet da criança, sempre iguais</small></span></button>`}
        <div id="cv" ${ligar || DB.dev.convite ? '' : 'hidden'}><label class="f" for="c">Convite</label><input class="t" id="c" maxlength="30" placeholder="Ex: CONVITE-DA-FAMILIA" autocomplete="off" autocapitalize="characters"><div class="errm" id="ec"></div></div>` : ''}
      <div class="btns" style="margin-top:8px"><button class="btn ok">${ligar ? 'Ligar' : 'Criar cofrinho'}</button></div>
      ${primeiro ? '<button class="lnk" id="tenho">Já tenho um código</button>' : ligar ? '' : '<button class="lnk" id="arq">Criar a partir de uma cópia</button>'}`;
    const n = bd.querySelector('#n'), c = bd.querySelector('#c'), tog = bd.querySelector('#tog'), cv = bd.querySelector('#cv');
    if (existente) n.value = existente.name || '';
    if (c) c.value = DB.dev.convite || '';
    if (tog) tog.onclick = () => { tog.classList.toggle('on'); cv.hidden = !tog.classList.contains('on'); if (!cv.hidden) c.focus(); };
    const tenho = bd.querySelector('#tenho'); if (tenho) tenho.onclick = () => { close(); dialogoEntrar(); };
    const arq = bd.querySelector('#arq'); if (arq) arq.onclick = () => { close(); importar(); };
    if (!existente) setTimeout(() => n.focus(), 320);
    const ok = bd.querySelector('.ok');
    ok.onclick = async () => {
      const nome = n.value.trim();
      if (!nome) return erro(n, bd.querySelector('#en'), 'Escreva o nome da criança');
      const nuvemOn = !!cfg && (ligar || (tog && tog.classList.contains('on')));
      if (!nuvemOn) {
        const id = 'L' + uid();
        DB.boxes[id] = { id, name: nome, sync: false, movs: [], metas: [] };
        close(); abrir(id); toast(`Cofrinho ${nome} criado`);
        return;
      }
      const inv = limpaConvite(c.value);
      if (!inv) return erro(c, bd.querySelector('#ec'), 'Digite o convite');
      const pronto = espera(ok, 'Um momento…');
      try {
        const sy = await syncMod();
        const v = await sy.invite(inv);
        if (!v.ok) { pronto(); return erro(c, bd.querySelector('#ec'), v.why === 'nao' ? 'Convite não encontrado' : v.why === 'off' ? 'Este convite foi desativado' : 'Este convite já foi todo usado'); }
        const code = novoCodigo();
        const base = existente || { movs: [], metas: [] };
        const movs = base.movs.map(m => ({ ...m, by: m.by || quem() || undefined }));
        await sy.create(code, inv, nome, movs, base.metas);
        DB.dev.convite = inv;
        const b = { id: code, name: nome, sync: true, movs, metas: base.metas };
        if (existente) delete DB.boxes[existente.id];
        DB.boxes[code] = b;
        close(); abrir(code);
        setTimeout(() => dialogoCodigo(b, true), 350);
      } catch (e) { pronto(); toast(msgErroNuvem(e)); }
    };
  } });
}

/* ---------- mostrar o código / QR ---------- */
async function dialogoCodigo(b, novo) {
  const svg = await qrSvg(b.id).catch(() => '');
  openSheet({ title: novo ? 'Cofrinho na nuvem!' : `Código de ${b.name || 'este cofrinho'}`, origin: novo ? { x: innerWidth / 2, y: innerHeight / 2 } : undefined, body(bd, close) {
    bd.innerHTML = `<div class="qr">${svg}</div><div class="code">${mostraCodigo(b.id)}</div>
      <p class="note c">No outro aparelho, abra o Cofrinho e toque em <b>Já tenho um código</b> (ou no porquinho, em <b>Entrar com um código</b>) e aponte a câmera para este QR.</p>
      <div class="btns"><button class="btn lt" id="cp">Enviar código</button><button class="btn ok">Pronto</button></div>`;
    bd.querySelector('.ok').onclick = close;
    bd.querySelector('#cp').onclick = async () => {
      enviarTexto(mensagemConvite(b), 'Mensagem copiada. Cole no WhatsApp');
    };
  } });
}

/* ---------- entrar num cofrinho com código ou QR ---------- */
async function dialogoEntrar(pre) {
  const cfg = await config();
  if (!cfg) return aviso('Ainda não dá', 'A sincronização ainda não foi configurada neste app.');
  openSheet({ title: 'Entrar com um código', body(bd, close) {
    let papel = DB.dev.kid ? 'kid' : 'adulto';
    bd.innerHTML = `<button class="btn ok cam" id="cam" type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>Ler o QR code</button>
      <label class="f" for="c">ou digite o código</label><input class="t code-in" id="c" maxlength="16" placeholder="XXXX-XXXX-XXXX" autocomplete="off" autocapitalize="characters"><div class="errm" id="ec"></div>
      <label class="f">Quem vai usar este aparelho?</label>
      <div class="papel"><button data-p="adulto" type="button"><b>Um adulto</b><span>pode criar e trocar de cofrinho</span></button><button data-p="kid" type="button"><b>A criança</b><span>vê só o cofrinho dela</span></button></div>
      <div id="ad"><label class="f" for="nm">Seu nome <small>(aparece no histórico)</small></label><input class="t" id="nm" maxlength="20" placeholder="Ex: Papai, Mamãe" autocomplete="off"></div>
      <div class="btns" style="margin-top:14px"><button class="btn ok" id="ir">Entrar</button></div>`;
    const c = bd.querySelector('#c'), nm = bd.querySelector('#nm'), ad = bd.querySelector('#ad');
    nm.value = DB.dev.nome || '';
    if (pre) c.value = mostraCodigo(limpaCodigo(pre));
    const marca = () => { bd.querySelectorAll('[data-p]').forEach(b => b.classList.toggle('on', b.dataset.p === papel)); ad.hidden = papel === 'kid'; };
    bd.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { papel = b.dataset.p; marca(); });
    marca();
    c.addEventListener('input', () => { const p = c.selectionStart === c.value.length; c.value = mostraCodigo(limpaCodigo(c.value).slice(0, 12)); if (p) c.setSelectionRange(c.value.length, c.value.length); c.classList.remove('err'); });
    bd.querySelector('#cam').onclick = () => lerQR(t => { c.value = mostraCodigo(limpaCodigo(t).slice(0, 12)); bd.querySelector('#ir').click(); });
    const ir = bd.querySelector('#ir');
    ir.onclick = async () => {
      const code = limpaCodigo(c.value);
      if (code.length !== 12) return erro(c, bd.querySelector('#ec'), 'O código tem 12 letras e números');
      const pronto = espera(ir, 'Procurando…');
      try {
        const sy = await syncMod();
        const d = await sy.exists(code);
        if (!d) { pronto(); return erro(c, bd.querySelector('#ec'), 'Não achei um cofrinho com esse código'); }
        DB.dev.kid = papel === 'kid';
        if (!DB.dev.kid) DB.dev.nome = nm.value.trim();
        if (DB.dev.kid) for (const k of Object.keys(DB.boxes)) if (k !== code && !DB.boxes[k].sync && !DB.boxes[k].movs.length && !DB.boxes[k].metas.length) delete DB.boxes[k];
        DB.boxes[code] = DB.boxes[code] || { id: code, name: d.name, sync: true, movs: [], metas: [] };
        try { localStorage.removeItem(PEND); } catch (e) {}
        close(); abrir(code); toast(`Conectado ao cofrinho ${d.name}`);
      } catch (e) { pronto(); toast(msgErroNuvem(e)); }
    };
  } });
}
async function lerQR(onTexto) {
  let jsQR;
  try { jsQR = await carregaScript('lib/jsQR.js', 'jsQR'); } catch (e) { return toast('Não deu para abrir o leitor. Digite o código.'); }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return toast('Este aparelho não deixa usar a câmera aqui. Digite o código.');
  let stream, vivo = true;
  const fechar = openSheet({ title: 'Aponte para o QR', body(bd) {
    bd.innerHTML = `<div class="scan"><video playsinline muted></video><i></i></div><p class="note c">Mostre o QR que aparece no outro aparelho.</p>`;
  } });
  const sheet = document.querySelector('.sheet:last-of-type');
  const video = sheet.querySelector('video');
  const fim = () => { vivo = false; if (stream) stream.getTracks().forEach(t => t.stop()); };
  sheet.querySelector('.x').addEventListener('click', fim);
  document.querySelector('.veil:last-of-type').addEventListener('click', fim);
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }); }
  catch (e) { fim(); fechar(); return toast('Sem permissão para a câmera. Digite o código.'); }
  video.srcObject = stream; await video.play().catch(() => {});
  const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
  const tick = () => {
    if (!vivo) return;
    if (video.readyState >= 2 && video.videoWidth) {
      const w = 480, h = Math.round(video.videoHeight * w / video.videoWidth);
      cv.width = w; cv.height = h; cx.drawImage(video, 0, 0, w, h);
      const r = jsQR(cx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' });
      if (r && limpaCodigo(r.data).length >= 12) { if (navigator.vibrate) navigator.vibrate(30); fim(); fechar(); onTexto(r.data); return; }
    }
    setTimeout(tick, 220);
  };
  tick();
}

/* ---------- mudar o nome ---------- */
function dialogoNome() {
  openSheet({ title: 'Mudar o nome', body(bd, close) {
    bd.innerHTML = `<label class="f" for="n">Nome da criança</label><input class="t" id="n" maxlength="20" autocomplete="off"><div class="errm" id="en"></div><div class="btns"><button class="btn ok">Salvar</button></div>`;
    const n = bd.querySelector('#n'); n.value = S.name || '';
    bd.querySelector('.ok').onclick = () => {
      const nome = n.value.trim(); if (!nome) return erro(n, bd.querySelector('#en'), 'Escreva o nome');
      const b = S; b.name = nome; save(); render(); close();
      nuvem(b, sy => sy.rename(b.id, nome));
    };
  } });
}

/* ---------- modo criança: segurar o porquinho por 4 segundos para sair ---------- */
function segurarPorquinho(el) {
  let t = null;
  el.addEventListener('pointerdown', () => { if (!DB.dev.kid) return; t = setTimeout(() => { t = null; confirmar('Modo adulto?', 'Este aparelho vai poder criar e trocar de cofrinho e ver o código.', 'Mudar', () => { DB.dev.kid = false; save(); render(); }); }, 4000); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => el.addEventListener(ev, () => { clearTimeout(t); t = null; }));
  el.addEventListener('contextmenu', e => e.preventDefault());
}

/* ---------- cópia dos dados ---------- */
async function exportar() {
  if (!S) return;
  const d = new Date(), nome = `cofrinho-${(S.name || 'meu').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '')}-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
  const blob = new Blob([JSON.stringify({ app: 'cofrinho', v: 2, name: S.name, movs: S.movs, metas: S.metas }, null, 1)], { type: 'application/json' });
  const file = new File([blob], nome, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: nome }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
/* restaurar sempre cria um cofrinho novo, sem mexer no que já existe */
function importar() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
  inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (!d || !Array.isArray(d.movs)) throw new Error('formato');
      const id = 'L' + uid();
      DB.boxes[id] = { id, name: d.name || 'Cópia', sync: false, movs: d.movs.filter(m => m && m.id && !m.del), metas: (d.metas || []).filter(m => m && m.id && !m.del) };
      abrir(id); toast(`Cofrinho criado com ${DB.boxes[id].movs.length} movimentos`);
    } catch (e) { toast('Arquivo inválido'); }
  };
  inp.click();
}

/* ---------- administrador: convites para amigos ---------- */
async function conferirAdmin() {
  try {
    const sy = await syncMod();
    const a = await sy.souAdmin();
    if (a !== !!DB.dev.admin) { DB.dev.admin = a; save(); }
  } catch (e) {}
}
async function dialogoAparelho() {
  let num = '';
  try { num = (await syncMod()).meuNumero(); } catch (e) { return toast(msgErroNuvem(e)); }
  await conferirAdmin();
  openSheet({ title: 'Número deste aparelho', body(bd, close) {
    bd.innerHTML = `<p class="note">${DB.dev.admin ? 'Este aparelho é o administrador do Cofrinho. A opção <b>Convites para amigos</b> aparece no menu do porquinho.' : 'Use este número para cadastrar este aparelho como administrador.'}</p>
      <div class="num">${esc(num)}</div>
      <div class="btns"><button class="btn lt" id="cp">Copiar</button><button class="btn ok">Pronto</button></div>`;
    bd.querySelector('.ok').onclick = close;
    bd.querySelector('#cp').onclick = async () => { try { await navigator.clipboard.writeText(num); toast('Número copiado'); } catch (e) { toast('Não deu para copiar'); } };
  } });
}
function codigoConvite(nome) {
  const base = nome.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 10) || 'FAMILIA';
  let r = ''; const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const v = crypto.getRandomValues(new Uint32Array(4));
  for (let i = 0; i < 4; i++) r += a[v[i] % a.length];
  return `${base}-${r}`;
}
function mensagemNovoConvite(nome, code) {
  return `Oi${nome ? ', ' + nome : ''}! Estou te convidando para usar o Cofrinho, um app para a criança guardar o dinheiro dela, criar metas e ver tudo o que juntou.

1. Abra este link:
${linkApp()}?convite=${code}

2. Coloque o app na tela inicial do celular:
- iPhone: abra o link no Safari, toque no botão Compartilhar (o quadradinho com a seta para cima) e depois em "Adicionar à Tela de Início".
- Android: abra o link no Chrome, toque nos três pontinhos lá em cima e depois em "Adicionar à tela inicial" (ou "Instalar app").

3. Abra o Cofrinho pelo ícone do porquinho, escreva o nome da criança, ligue "Usar em mais de um aparelho" e digite o convite:
${code}

Depois é só tocar no porquinho e em "Mostrar código" para colocar o cofrinho no celular de quem mais for acompanhar.`;
}
async function enviarTexto(txt, okMsg) {
  if (navigator.share) { try { await navigator.share({ text: txt }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(txt); toast(okMsg); } catch (e) { toast('Não deu para copiar'); }
}
async function dialogoConvites() {
  let lista;
  try { lista = await (await syncMod()).convites(); }
  catch (e) { if (e && e.code === 'permission-denied') { DB.dev.admin = false; save(); return toast('Este aparelho não é mais o administrador'); } return toast(msgErroNuvem(e)); }
  openSheet({ title: 'Convites para amigos', body(bd, close) {
    const linha = c => `<div class="cv-it${c.active ? '' : ' off'}" data-c="${esc(c.code)}">
        <div class="cv-tx"><b>${esc(c.name || c.code)}</b><span>${esc(c.code)} · ${c.used || 0} de ${c.max} ${c.max === 1 ? 'cofrinho' : 'cofrinhos'}${c.active ? '' : ' · desligado'}</span></div>
        <button class="cv-b" data-a="enviar" ${c.active ? '' : 'hidden'}>Enviar</button>
        <button class="cv-b lt" data-a="ligar">${c.active ? 'Desligar' : 'Ligar'}</button></div>`;
    bd.innerHTML = `<button class="btn ok" id="novo" style="width:100%;margin-bottom:14px">Novo convite</button>
      <div class="cv-list">${lista.length ? lista.map(linha).join('') : '<p class="note c">Nenhum convite ainda.</p>'}</div>
      <p class="note">Cada convite deixa a família criar alguns cofrinhos. Para entrar num cofrinho que já existe, ninguém precisa de convite, só do código do cofrinho.</p>`;
    bd.querySelector('#novo').onclick = () => { close(); setTimeout(dialogoNovoConvite, 300); };
    bd.querySelector('.cv-list').onclick = async e => {
      const b = e.target.closest('button'); if (!b) return;
      const it = b.closest('[data-c]'); const c = lista.find(x => x.code === it.dataset.c);
      if (b.dataset.a === 'enviar') return enviarTexto(mensagemNovoConvite(c.name, c.code), 'Mensagem copiada. Cole no WhatsApp');
      const pronto = espera(b, '…');
      try {
        await (await syncMod()).ligarConvite(c.code, !c.active);
        c.active = !c.active; it.outerHTML = linha(c);
        toast(c.active ? 'Convite ligado' : 'Convite desligado. Os cofrinhos dessa família param de aceitar lançamentos');
      } catch (er) { pronto(); toast(msgErroNuvem(er)); }
    };
  } });
}
function dialogoNovoConvite() {
  openSheet({ title: 'Novo convite', body(bd, close) {
    let max = 3;
    bd.innerHTML = `<label class="f" for="n">Para quem é o convite?</label><input class="t" id="n" maxlength="20" placeholder="Ex: Fábio" autocomplete="off"><div class="errm" id="en"></div>
      <label class="f">Quantos cofrinhos essa família pode criar?</label>
      <div class="qtd">${[1, 2, 3, 4, 5].map(q => `<button type="button" data-q="${q}">${q}</button>`).join('')}</div>
      <div class="btns" style="margin-top:14px"><button class="btn ok">Criar convite</button></div>`;
    const n = bd.querySelector('#n');
    const marca = () => bd.querySelectorAll('[data-q]').forEach(b => b.classList.toggle('on', +b.dataset.q === max));
    bd.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { max = +b.dataset.q; marca(); });
    marca(); setTimeout(() => n.focus(), 320);
    const ok = bd.querySelector('.ok');
    ok.onclick = async () => {
      const nome = n.value.trim();
      if (!nome) return erro(n, bd.querySelector('#en'), 'Escreva o nome de quem vai receber');
      const pronto = espera(ok, 'Criando…');
      try {
        const sy = await syncMod();
        let code = codigoConvite(nome);
        try { await sy.novoConvite(code, nome, max); }
        catch (e) { if (e && e.code === 'permission-denied' && DB.dev.admin) { code = codigoConvite(nome); await sy.novoConvite(code, nome, max); } else throw e; }
        close();
        setTimeout(() => conviteCriado(nome, code), 320);
      } catch (e) { pronto(); toast(e && e.code === 'permission-denied' ? 'Só o aparelho administrador cria convites' : msgErroNuvem(e)); }
    };
  } });
}
function conviteCriado(nome, code) {
  openSheet({ title: 'Convite criado!', origin: { x: innerWidth / 2, y: innerHeight / 2 }, body(bd, close) {
    bd.innerHTML = `<p class="note c">Convite para <b>${esc(nome)}</b></p><div class="code">${esc(code)}</div>
      <p class="note c">Toque em <b>Enviar convite</b> para mandar pelo WhatsApp uma mensagem com o link, o passo a passo e o convite.</p>
      <div class="btns"><button class="btn lt">Fechar</button><button class="btn ok">Enviar convite</button></div>`;
    bd.querySelector('.lt').onclick = close;
    bd.querySelector('.ok').onclick = () => enviarTexto(mensagemNovoConvite(nome, code), 'Mensagem copiada. Cole no WhatsApp');
  } });
}

/* ---------- convite por mensagem e instalação ---------- */
const PEND = 'cofrinho-codigo-pendente';
const instalado = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ehIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const linkApp = () => location.origin + location.pathname.replace(/index\.html$/, '');
function mensagemConvite(b) {
  const nome = b.name ? `de ${b.name}` : 'da família';
  return `Oi! Este é o Cofrinho ${nome}. Vamos acompanhar juntos?

1. Abra este link:
${linkApp()}?c=${b.id}

2. Coloque o app na tela inicial do celular:
- iPhone: abra o link no Safari, toque no botão Compartilhar (o quadradinho com a seta para cima) e depois em "Adicionar à Tela de Início".
- Android: abra o link no Chrome, toque nos três pontinhos lá em cima e depois em "Adicionar à tela inicial" (ou "Instalar app").

3. Abra o Cofrinho pelo ícone do porquinho, toque em "Já tenho um código" e digite:
${mostraCodigo(b.id)}

Pronto! O que um lançar aparece no celular do outro.`;
}
function dialogoInstalar(code, convite) {
  const ios = ehIOS();
  const passos = ios
    ? '<li>Toque no botão <b>Compartilhar</b> do Safari (o quadradinho com a seta para cima).</li><li>Toque em <b>Adicionar à Tela de Início</b> e depois em <b>Adicionar</b>.</li>'
    : '<li>Toque nos <b>três pontinhos</b> do Chrome, lá em cima.</li><li>Toque em <b>Adicionar à tela inicial</b> (ou <b>Instalar app</b>).</li>';
  openSheet({ title: 'Coloque o Cofrinho na tela inicial', body(bd, close) {
    bd.innerHTML = `<p class="note">Assim ele abre como um app, com o ícone do porquinho.</p>
      <ol class="passos">${passos}<li>${convite ? 'Abra o Cofrinho pelo ícone, escreva o nome da criança, ligue <b>Usar em mais de um aparelho</b> e digite o convite:' : 'Abra o Cofrinho pelo ícone, toque em <b>Já tenho um código</b> e digite:'}</li></ol>
      <div class="code">${convite ? esc(code) : mostraCodigo(code)}</div>
      ${ios ? '<p class="note c">Se não estiver no Safari, abra este link no Safari primeiro.</p>' : ''}
      <div class="btns"><button class="btn ok">Entendi</button></div>
      <button class="lnk" id="aqui">Prefiro usar aqui no navegador</button>`;
    bd.querySelector('.ok').onclick = close;
    bd.querySelector('#aqui').onclick = () => { close(); setTimeout(() => (convite ? dialogoCofrinho(null, !S) : dialogoEntrar(code)), 300); };
  } });
}

/* ---------- início ---------- */
load();
document.getElementById('pig').innerHTML = `<img src="icone.svg" alt="" width="56" height="56">`;
document.getElementById('btnGuardei').innerHTML = `${ICON.guardei}Guardei`;
document.getElementById('btnGastei').innerHTML = `${ICON.gastei}Gastei`;
document.getElementById('btnGuardei').onclick = () => S && dialogoMovimento('in');
document.getElementById('btnGastei').onclick = () => S && dialogoMovimento('out');
document.getElementById('pig').onclick = menuPorquinho;
document.getElementById('quem').onclick = () => { if (!DB.dev.kid) menuPorquinho(); };
segurarPorquinho(document.getElementById('pig'));
const pal = params.get('paleta');
if (pal) document.documentElement.dataset.pal = pal;
render();
acompanhar();
if (DB.dev.admin || Object.values(DB.boxes).some(b => b.sync)) config().then(c => c && setTimeout(conferirAdmin, 1500));
{
  let cod = limpaCodigo(params.get('c') || '');
  if (cod.length === 12) {
    try { localStorage.setItem(PEND, cod); } catch (e) {}
    history.replaceState(null, '', location.pathname);
  } else { try { cod = localStorage.getItem(PEND) || ''; } catch (e) { cod = ''; } }
  if (cod && DB.boxes[cod]) { try { localStorage.removeItem(PEND); } catch (e) {} cod = ''; }
  const conv = limpaConvite(params.get('convite') || '');
  if (conv) { DB.dev.convite = conv; save(); history.replaceState(null, '', location.pathname); }
  setTimeout(() => {
    if (conv && !cod) { if (!instalado()) dialogoInstalar(conv, true); else dialogoCofrinho(null, !S); }
    else if (cod && !instalado() && params.get('c')) dialogoInstalar(cod);
    else if (cod) { try { localStorage.removeItem(PEND); } catch (e) {} dialogoEntrar(cod); }
    else if (!S) dialogoCofrinho(null, true);
  }, 300);
}
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { r.update(); document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update(); }); }).catch(() => {});
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloaded || !navigator.serviceWorker.controller) return; reloaded = true; location.reload(); });
}
