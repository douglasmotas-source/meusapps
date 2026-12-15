'use strict';
const VERSION = '1.0.6';
const KEY = 'cofrinho-v1';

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

/* ---------- dados (salvos na hora, só neste aparelho) ---------- */
let S;
function load() {
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
  if (!S || !Array.isArray(S.movs)) S = { v: 1, movs: [], metas: [] };
  S.metas = S.metas || [];
}
function save() { localStorage.setItem(KEY, JSON.stringify(S)); }
load();
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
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
function openSheet({ title, cls = '', body, origin }) {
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
      S.movs.push({ id: uid(), tipo, v, desc: bd.querySelector('#d').value.trim(), ts: Date.now() });
      save(); close();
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
        S.metas = S.metas.filter(m => m.id !== meta.id); save();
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
        S.metas.push(m);
      }
      save(); close(); render({ meta: m.id });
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
    m.marcos.push(...novos);
    const top = Math.max(...novos);
    if (top === 100) completas.push(m.nome); else marcos.push(`<b>${esc(m.nome)}</b>: ${MSG_MARCO[top]}`);
  }
  if (!completas.length && !marcos.length) return;
  save();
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
    S.movs = S.movs.filter(m => m.id !== mov.id); save();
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
function render(o = {}) {
  const s = saldo();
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
        <div class="tx"><div class="d">${esc(m.desc || (m.tipo === 'in' ? 'Dinheiro guardado' : 'Gasto'))}</div><div class="dt">${dataBR(m.ts)}</div></div>
        <div class="v ${m.tipo}">${m.tipo === 'in' ? '+' : '−'} ${brl(m.v)}</div>
      </div>`).join('') : '<div class="empty">Ainda não tem nada aqui. Que tal guardar o primeiro dinheiro?</div>'}</div>
    ${movs.length ? '<div class="tip">Errou? Segure o dedo em cima do item para apagar.</div>' : '<div style="height:8px"></div>'}</section>
    <div class="foot">Cofrinho ${VERSION}</div>`;
  document.getElementById('novaMeta').onclick = () => dialogoMeta();
  document.querySelectorAll('[data-meta]').forEach(b => b.onclick = () => dialogoMeta(S.metas.find(m => m.id === b.dataset.meta)));
  document.querySelectorAll('[data-mov]').forEach(el => gesto(el, () => apagar(S.movs.find(m => m.id === el.dataset.mov))));
}

/* ---------- backup ---------- */
async function exportar() {
  const d = new Date(), nome = `cofrinho-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
  const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' });
  const file = new File([blob], nome, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: nome }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
function importar() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
  inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (!d || !Array.isArray(d.movs) || !Array.isArray(d.metas)) throw new Error('formato');
      confirmar('Restaurar cópia?', `O arquivo tem ${d.movs.length} movimentos e ${d.metas.length} metas. Os dados de agora serão trocados por ele.`, 'Restaurar', () => { S = d; save(); render({ bump: true }); toast('Cópia restaurada'); });
    } catch (e) { toast('Arquivo inválido'); }
  };
  inp.click();
}

/* ---------- início ---------- */
document.getElementById('pig').innerHTML = `<img src="icone.svg" alt="Porquinho" width="56" height="56">`;
document.getElementById('btnGuardei').innerHTML = `${ICON.guardei}Guardei`;
document.getElementById('btnGastei').innerHTML = `${ICON.gastei}Gastei`;
document.getElementById('btnGuardei').onclick = () => dialogoMovimento('in');
document.getElementById('btnGastei').onclick = () => dialogoMovimento('out');
document.getElementById('menuBtn').onclick = e => {
  const r = e.currentTarget.getBoundingClientRect();
  openMenu(r.right, r.bottom, [
    { label: 'Exportar cópia', act: exportar },
    { label: 'Restaurar cópia', act: importar },
    { text: `Cofrinho ${VERSION} · dados só neste aparelho` },
  ]);
};
const pal = new URLSearchParams(location.search).get('paleta');
if (pal) document.documentElement.dataset.pal = pal;
render();
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { r.update(); document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update(); }); }).catch(() => {});
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloaded || !navigator.serviceWorker.controller) return; reloaded = true; location.reload(); });
}
