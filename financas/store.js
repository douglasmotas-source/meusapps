/* Dados do app de finanças.
   Dois modos com a mesma interface:
   - nuvem: Firebase (login com e-mail e senha, Firestore com cópia no aparelho e fila sem internet)
   - local: só neste aparelho (localStorage), usado enquanto não há projeto do Firebase configurado.
   Estrutura no Firestore:
     users/{uid}                  { casa, nome }
     casas/{CASA}                 { nome, membros: [uid], nomes: {uid: nome}, criada, dono }
     casas/{CASA}/{col}/{id}      col = lanc | rec | marc | cartoes | cfg
   Cada item tem id, upd (quando mudou) e by (quem mudou). Excluir marca del: true e delAt,
   para ir à lixeira e poder voltar. */
const V = '13.5.1';
const CDN = `https://www.gstatic.com/firebasejs/${V}`;
export const COLS = ['lanc', 'rec', 'marc', 'cartoes', 'cfg'];

/* ---------------- modo local ---------------- */
const LKEY = 'financas-v1';
function localDb() {
  let d;
  try { d = JSON.parse(localStorage.getItem(LKEY)); } catch (e) { d = null; }
  d = d || {};
  for (const c of COLS) d[c] = d[c] || {};
  return d;
}
export function localStore() {
  let db = localDb(), cb = null;
  const emit = () => cb && cb(snapshot(), { pending: false, offline: false });
  const snapshot = () => Object.fromEntries(COLS.map(c => [c, Object.values(db[c])]));
  const save = () => { localStorage.setItem(LKEY, JSON.stringify(db)); emit(); };
  addEventListener('storage', e => { if (e.key === LKEY) { db = localDb(); emit(); } });
  return {
    mode: 'local',
    me: { uid: 'local', nome: 'Você' },
    casa: { id: 'LOCAL', nome: 'Neste aparelho', membros: ['local'], nomes: { local: 'Você' } },
    watch(fn) { cb = fn; emit(); return () => { cb = null; }; },
    put(col, obj) { db[col][obj.id] = clean({ ...obj, upd: Date.now(), by: 'local' }); save(); return Promise.resolve(); },
    bulk(items) { for (const [col, obj] of items) db[col][obj.id] = clean({ ...obj, upd: Date.now(), by: 'local' }); save(); return Promise.resolve(); },
    wipe() { db = localDb(); for (const c of COLS) db[c] = {}; save(); },
  };
}

/* ---------------- modo nuvem ---------------- */
let fb = null;
export async function startCloud(config, emulator) {
  if (fb) return fb;
  const [{ initializeApp }, auth, fs] = await Promise.all([
    import(`${CDN}/firebase-app.js`), import(`${CDN}/firebase-auth.js`), import(`${CDN}/firebase-firestore.js`),
  ]);
  const app = initializeApp(config);
  let db;
  try {
    db = fs.initializeFirestore(app, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) });
  } catch (e) { db = fs.getFirestore(app); }
  // Guarda o login no aparelho (IndexedDB e, se falhar, localStorage) para não pedir senha toda vez.
  let a;
  try {
    a = auth.initializeAuth(app, { persistence: [auth.indexedDBLocalPersistence, auth.browserLocalPersistence] });
  } catch (e) { a = auth.getAuth(app); }
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { /* opcional */ }
  if (emulator) {
    auth.connectAuthEmulator(a, `http://${emulator}:9099`, { disableWarnings: true });
    fs.connectFirestoreEmulator(db, emulator, 8080);
  }
  fb = { db, fs, auth, a };
  return fb;
}

/* espera saber se já há alguém logado; devolve o usuário ou null */
export function currentUser() {
  return new Promise(ok => { const off = fb.auth.onAuthStateChanged(fb.a, u => { off(); ok(u); }); });
}
export async function entrar(email, senha) {
  return (await fb.auth.signInWithEmailAndPassword(fb.a, email.trim(), senha)).user;
}
export async function criarConta(nome, email, senha) {
  const u = (await fb.auth.createUserWithEmailAndPassword(fb.a, email.trim(), senha)).user;
  try { await fb.auth.updateProfile(u, { displayName: nome }); } catch (e) { /* o nome também fica em users/ */ }
  await fb.fs.setDoc(fb.fs.doc(fb.db, 'users', u.uid), { nome, casa: '' });
  return u;
}
export function sair() { return fb.auth.signOut(fb.a); }
export function esqueciSenha(email) { return fb.auth.sendPasswordResetEmail(fb.a, email.trim()); }

export async function perfil(uid) {
  const ref = fb.fs.doc(fb.db, 'users', uid);
  let s;
  try { s = await fb.fs.getDocFromServer(ref); } catch (e) { s = await fb.fs.getDoc(ref); }
  return s.exists() ? s.data() : null;
}

const casaRef = id => fb.fs.doc(fb.db, 'casas', id);

export async function criarCasa(uid, nome, nomeCasa) {
  const id = codigo();
  const b = fb.fs.writeBatch(fb.db);
  b.set(casaRef(id), { nome: nomeCasa, membros: [uid], nomes: { [uid]: nome }, criada: Date.now(), dono: uid });
  b.set(fb.fs.doc(fb.db, 'users', uid), { nome, casa: id });
  await b.commit();
  return id;
}

/* entra numa casa já criada, com o código que o outro mostrou */
export async function entrarCasa(uid, nome, id) {
  id = id.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  const s = await fb.fs.getDocFromServer(casaRef(id)).catch(e => { if (e.code === 'permission-denied') return null; throw e; });
  if (!s || !s.exists()) return { ok: false, why: 'nao' };
  const d = s.data();
  if (!d.membros.includes(uid)) {
    if (d.membros.length >= 4) return { ok: false, why: 'cheia' };
    const b = fb.fs.writeBatch(fb.db);
    b.update(casaRef(id), { membros: [...d.membros, uid], [`nomes.${uid}`]: nome });
    b.set(fb.fs.doc(fb.db, 'users', uid), { nome, casa: id });
    await b.commit();
  }
  return { ok: true, id };
}

export function cloudStore(user, nome, casaId) {
  const { fs, db } = fb;
  const st = { casa: null, data: Object.fromEntries(COLS.map(c => [c, null])), pend: {}, off: {} };
  return {
    mode: 'cloud',
    me: { uid: user.uid, nome, email: user.email },
    get casa() { return st.casa; },
    watch(cb, onErr) {
      const opts = { includeMetadataChanges: true };
      const emit = () => {
        if (!st.casa || COLS.some(c => !st.data[c])) return;
        cb({ ...st.data }, { pending: Object.values(st.pend).some(Boolean), offline: COLS.every(c => st.off[c]) });
      };
      const offs = [fs.onSnapshot(casaRef(casaId), opts, s => { if (s.exists()) { st.casa = { id: casaId, ...s.data() }; emit(); } }, onErr)];
      for (const c of COLS) {
        offs.push(fs.onSnapshot(fs.collection(db, 'casas', casaId, c), opts, s => {
          st.data[c] = s.docs.map(d => d.data());
          st.pend[c] = s.metadata.hasPendingWrites; st.off[c] = s.metadata.fromCache;
          emit();
        }, onErr));
      }
      return () => offs.forEach(f => f());
    },
    /* grava sem esperar a internet: o Firestore guarda na fila e envia depois */
    put(col, obj) {
      return fs.setDoc(fs.doc(db, 'casas', casaId, col, obj.id), clean({ ...obj, upd: Date.now(), by: user.uid }));
    },
    async bulk(items) {
      for (let i = 0; i < items.length; i += 400) {
        const w = fs.writeBatch(db);
        for (const [col, obj] of items.slice(i, i + 400)) w.set(fs.doc(db, 'casas', casaId, col, obj.id), clean({ ...obj, upd: Date.now(), by: user.uid }));
        await w.commit();
      }
    },
    renomear(nomeCasa) { return fs.updateDoc(casaRef(casaId), { nome: nomeCasa }); },
  };
}

function codigo() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const r = crypto.getRandomValues(new Uint8Array(10));
  return Array.from(r, x => A[x % A.length]).join('');
}
function clean(o) { const r = {}; for (const k in o) if (o[k] !== undefined) r[k] = o[k]; return r; }
