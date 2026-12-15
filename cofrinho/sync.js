/* Sincronização do Cofrinho com o Firebase (Firestore + login anônimo invisível).
   Carregado só quando há cofrinho sincronizado ou quando a pessoa liga a sincronização.
   Estrutura no Firestore:
     invites/{CONVITE}          { active, max, used, last }   (criados pelo Douglas no console)
     boxes/{CODIGO}             { name, invite, created }
     boxes/{CODIGO}/movs/{id}   { id, tipo, v, desc, ts, by, upd, del? }
     boxes/{CODIGO}/metas/{id}  { id, nome, valor, prazo, marcos, criada, upd, del? } */
const V = '13.5.1';
const CDN = `https://www.gstatic.com/firebasejs/${V}`;

let fb = null;   // { db, fs }
let ready = null;

export function start(config, emulator) {
  if (ready) return ready;
  ready = (async () => {
    const [{ initializeApp }, auth, fs] = await Promise.all([
      import(`${CDN}/firebase-app.js`), import(`${CDN}/firebase-auth.js`), import(`${CDN}/firebase-firestore.js`),
    ]);
    const app = initializeApp(config);
    let db;
    try {
      db = fs.initializeFirestore(app, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) });
    } catch (e) { db = fs.getFirestore(app); }
    const a = auth.getAuth(app);
    if (emulator) {
      auth.connectAuthEmulator(a, `http://${emulator}:9099`, { disableWarnings: true });
      fs.connectFirestoreEmulator(db, emulator, 8080);
    }
    const user = await new Promise((ok, fail) => {
      const off = auth.onAuthStateChanged(a, u => {
        if (u) { off(); ok(u); } else auth.signInAnonymously(a).catch(err => { off(); fail(err); });
      });
    });
    fb = { db, fs, user };
    return true;
  })();
  ready.catch(() => { ready = null; });
  return ready;
}

const box = id => fb.fs.doc(fb.db, 'boxes', id);
const item = (id, kind, iid) => fb.fs.doc(fb.db, 'boxes', id, kind, iid);

/* acompanha um cofrinho; cb({ name, movs, metas, pending, offline }) a cada mudança */
export function watch(id, cb, onErr) {
  const st = { name: null, movs: null, metas: null, pend: { movs: false, metas: false }, off: { movs: true, metas: true } };
  const emit = () => {
    if (!st.movs || !st.metas) return;
    cb({ name: st.name, movs: st.movs, metas: st.metas, pending: st.pend.movs || st.pend.metas, offline: st.off.movs && st.off.metas });
  };
  const opts = { includeMetadataChanges: true };
  const u1 = fb.fs.onSnapshot(box(id), opts, s => { if (s.exists()) { st.name = s.data().name; emit(); } }, onErr);
  const sub = kind => fb.fs.onSnapshot(fb.fs.collection(fb.db, 'boxes', id, kind), opts, s => {
    st[kind] = s.docs.map(d => d.data());
    st.pend[kind] = s.metadata.hasPendingWrites; st.off[kind] = s.metadata.fromCache;
    emit();
  }, onErr);
  const u2 = sub('movs'), u3 = sub('metas');
  return () => { u1(); u2(); u3(); };
}

/* grava um item (Guardei/Gastei ou meta); funciona sem internet e envia depois */
export function put(id, kind, obj) {
  return fb.fs.setDoc(item(id, kind, obj.id), clean({ ...obj, upd: Date.now() }));
}
/* apagar deixa uma marca, para o item não voltar do outro aparelho */
export function del(id, kind, iid) {
  return fb.fs.setDoc(item(id, kind, iid), { id: iid, del: true, upd: Date.now() }, { merge: true });
}
export function rename(id, name) {
  return fb.fs.updateDoc(box(id), { name });
}

/* confere se o código existe (precisa de internet) */
export async function exists(id) {
  const s = await fb.fs.getDocFromServer(box(id));
  return s.exists() ? s.data() : null;
}

/* confere o convite antes de criar (precisa de internet) */
export async function invite(code) {
  const s = await fb.fs.getDocFromServer(fb.fs.doc(fb.db, 'invites', code));
  if (!s.exists()) return { ok: false, why: 'nao' };
  const d = s.data();
  if (!d.active) return { ok: false, why: 'off' };
  if ((d.used || 0) >= (d.max || 0)) return { ok: false, why: 'cheio' };
  return { ok: true, left: d.max - d.used };
}

/* cria o cofrinho na nuvem, gasta uma vaga do convite e sobe os dados que já existem */
export async function create(id, inv, name, movs, metas) {
  const { fs, db } = fb;
  const b = fs.writeBatch(db);
  b.set(box(id), { name, invite: inv, created: Date.now() });
  b.update(fs.doc(db, 'invites', inv), { used: fs.increment(1), last: id });
  await b.commit();
  const all = [...movs.map(m => ['movs', m]), ...metas.map(m => ['metas', m])];
  for (let i = 0; i < all.length; i += 400) {
    const w = fs.writeBatch(db);
    for (const [k, o] of all.slice(i, i + 400)) w.set(item(id, k, o.id), clean({ ...o, upd: Date.now() }));
    await w.commit();
  }
}

/* ---------- administrador (só o aparelho cadastrado em admins/{número}) ---------- */
export const meuNumero = () => fb.user.uid;
export async function souAdmin() {
  try { return (await fb.fs.getDocFromServer(fb.fs.doc(fb.db, 'admins', fb.user.uid))).exists(); }
  catch (e) { if (e && e.code === 'permission-denied') return false; throw e; }
}
export async function convites() {
  const s = await fb.fs.getDocsFromServer(fb.fs.collection(fb.db, 'invites'));
  return s.docs.map(d => ({ code: d.id, ...d.data() })).sort((a, b) => (b.created || 0) - (a.created || 0));
}
export function novoConvite(code, name, max) {
  return fb.fs.setDoc(fb.fs.doc(fb.db, 'invites', code), { active: true, max, used: 0, last: '', name, created: Date.now(), by: fb.user.uid });
}
export function ligarConvite(code, active) {
  return fb.fs.updateDoc(fb.fs.doc(fb.db, 'invites', code), { active });
}

function clean(o) { const r = {}; for (const k in o) if (o[k] !== undefined) r[k] = o[k]; return r; }
