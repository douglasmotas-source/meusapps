/* Lê lançamentos de texto: notificações do banco, prints da fatura ou texto colado.
   Tudo roda no aparelho. Devolve [{data, v (centavos), desc, pag, final4, tipo}] */

const MES3 = { jan: 1, fev: 2, mar: 3, abr: 4, mai: 5, jun: 6, jul: 7, ago: 8, set: 9, out: 10, nov: 11, dez: 12 };
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/* valor em reais: "R$ 1.234,56", "1234,56", "R$45,90"; OCR às vezes troca vírgula por ponto */
const RE_VALOR = /(-|−)?\s*R\s?\$\s*(-|−)?\s*(\d{1,3}(?:[.\s]\d{3})*|\d+)[,.](\d{2})(?!\d)|(?<![\d/:.,])(-|−)?(\d{1,3}(?:\.\d{3})+|\d{1,5}),(\d{2})(?![\d/%])/g;

function valores(linha) {
  const out = [];
  for (const m of linha.matchAll(RE_VALOR)) {
    const comRS = m[3] != null;
    const inteiro = (comRS ? m[3] : m[6]).replace(/[.\s]/g, ''), cent = comRS ? m[4] : m[7];
    const neg = !!(m[1] || m[2] || m[5]);
    out.push({ v: +inteiro * 100 + +cent, neg, comRS, i: m.index, len: m[0].length });
  }
  return out;
}

/* data na linha: 15/12, 15/12/2026, 15 DEZ, 15 de dezembro, hoje, ontem, "há 5 min" */
function dataDe(linha, hoje) {
  const H = new Date(hoje + 'T12:00');
  const ano = (dia, mes, a) => {
    let y = a ? (+a < 100 ? 2000 + +a : +a) : H.getFullYear();
    let d = new Date(y, mes - 1, dia, 12);
    if (!a && d > new Date(H.getTime() + 2 * 864e5)) d = new Date(y - 1, mes - 1, dia, 12);   // dezembro visto em janeiro
    return d.getDate() === dia ? iso(d) : null;
  };
  let m = /(?<!\d)(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?![\d,])/.exec(linha);
  if (m && +m[2] >= 1 && +m[2] <= 12) { const r = ano(+m[1], +m[2], m[3]); if (r) return r; }
  m = /(?<!\d)(\d{1,2})\s*(?:de\s+)?(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)[a-zç]*\.?(?:\s*(?:de\s+)?(\d{4}))?/i.exec(linha);
  if (m) { const r = ano(+m[1], MES3[m[2].toLowerCase()], m[3]); if (r) return r; }
  if (/\bontem\b/i.test(linha)) { const d = new Date(H.getTime() - 864e5); return iso(d); }
  if (/\bhoje\b|\bagora\b|\bh[áa]\s+\d+\s*(min|h)/i.test(linha)) return hoje;
  return null;
}

const NAO_DESC = /\b(compra|aprovad[ao]|realizad[ao]|no valor de|valor|cart[ãa]o|cr[ée]dito|d[ée]bito|final\s*\d{4}|com final|pix|enviado|transfer[êe]ncia|r\$|em|para|de|no|na|do|da|seu|sua|foi|às|as|hoje|ontem|agora|h[áa]\s+\d+\s*(min|h)|\d{1,2}:\d{2}|nubank|sicoob|notifica[çc][ãa]o|parcela(s)?|\d+x|\d+\/\d+)\b/gi;

function descricao(txt) {
  if (ENTRADA.test(txt)) { const e = /\b(?:de|do|da)\s+((?!R\s?\$)[A-ZÀ-Ú][^\n.,;]+?)(?=[.,;]|\s+(?:foi|em|no|na)\b|$)/m.exec(txt); if (e) return limpar(e[1]); }
  let m = /\bem\s+([^\n]+?)(?=\s+(?:para o cart|no cart|com o cart|no seu cart|no d[ée]bito|no cr[ée]dito|foi\b|aprovad|realizad|em\s+\d|às\b|as\s+\d|no dia|dia\s+\d)|[.,;]|$)/im.exec(txt);
  if (m && /[a-z]{3}/i.test(m[1]) && !/^\d/.test(m[1])) return limpar(m[1]);
  m = /\b(?:para|pra)\s+([^\n]+?)(?=[.,;]|\s+(?:foi|com|no|na|em)\b|$)/im.exec(txt);
  if (m && !/\bo cart|seu cart/i.test(m[1]) && /[a-z]{3}/i.test(m[1])) return limpar(m[1]);
  return limpar(txt.replace(RE_VALOR, ' ').replace(/(?<!\d)\d{1,2}\/\d{1,2}(\/\d{2,4})?/g, ' ').replace(/(?<!\d)\d{1,2}\s*(?:de\s+)?(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)[a-zç]*\.?/gi, ' ').replace(NAO_DESC, ' '));
}
function limpar(s) {
  s = String(s).replace(/[|_*•·>"“”]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^[-–:,.\s]+|[-–:,.\s]+$/g, '');
  if (s.length > 2 && s === s.toUpperCase()) s = s.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase());
  return s.slice(0, 60);
}

function pagDe(txt) {
  const f = /final\s*(\d{4})|(?:cart[ãa]o|cr[ée]dito)\D{0,12}(\d{4})(?!\d)/i.exec(txt);
  if (/\bpix\b/i.test(txt)) return { pag: 'pix' };
  if (/d[ée]bito/i.test(txt) && !/cr[ée]dito/i.test(txt)) return { pag: 'debito', final4: f ? f[1] || f[2] : '' };
  if (f || /cart[ãa]o|cr[ée]dito|fatura/i.test(txt)) return { pag: 'card', final4: f ? f[1] || f[2] : '' };
  return { pag: '' };
}

const PULAR = /pagamento\s+(de\s+)?fatura|pagamento recebido|fatura (paga|fechou|fechada|dispon)|limite dispon|saldo dispon|\bsaldo\b(?! devedor)|total da fatura|valor (m[íi]nimo|total)|pagamento m[íi]nimo|\bjuros\b|\biof\b|anuidade/i;
const ENTRADA = /recebid[oa]|recebeu|dep[óo]sito|cr[ée]dito em conta|transfer[êe]ncia recebida|estorno|reembolso|cashback/i;

/* blocos: linhas seguidas, separadas por linha vazia ou por cabeçalho de app (nome do banco, horário sozinho) */
function blocos(texto) {
  const linhas = texto.replace(/\r/g, '').split('\n').map(l => l.trim());
  const out = []; let cur = [];
  const fecha = () => { if (cur.length) out.push(cur); cur = []; };
  for (const l of linhas) {
    if (!l) { fecha(); continue; }
    if (/^(nubank|sicoob|nu|banco|notifica[çc][õo]es?|agora|\d{1,2}:\d{2}|h[áa]\s+\d+\s*(min|h)|ontem)$/i.test(l)) { fecha(); cur.push(l); continue; }
    cur.push(l);
  }
  fecha();
  return out;
}

/* "PARC 2/5", "Parcela 2 de 5" ou um segundo "n/m" na linha (o primeiro é a data) */
function parcelaDe(p) {
  let m = /parc(?:ela)?\.?\s*(\d{1,2})\s*(?:\/|de)\s*(\d{1,2})/i.exec(p);
  if (!m) {
    const ts = [...p.matchAll(/(?<![\d/])(\d{1,2})\s?\/\s?(\d{1,2})(?![\d/])/g)];
    const temMesEscrito = /(?<!\d)\d{1,2}\s*(?:de\s+)?(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)/i.test(p);
    if (ts.length >= 2) m = ts[ts.length - 1];
    else if (ts.length === 1 && (temMesEscrito || ts[0].index > 0 && /[a-z]/i.test(p.slice(0, ts[0].index)))) m = ts[0];
  }
  return m && +m[1] >= 1 && +m[1] <= +m[2] && +m[2] > 1 && +m[2] <= 48 ? { n: `${+m[1]}/${+m[2]}`, tok: m[0] } : {};
}

export function lerTexto(texto, hoje) {
  const achados = [];
  let ultimaData = null;
  for (const b of blocos(texto)) {
    const comValor = b.filter(l => valores(l).length);
    if (!comValor.length) { const d = dataDe(b.join(' '), hoje); if (d) ultimaData = d; continue; }
    /* um valor no bloco: é uma notificação; vários: é uma lista (fatura/extrato), uma linha por lançamento */
    const umSo = comValor.length === 1 && valores(comValor[0]).length === 1;
    const partes = umSo ? [b.join(' ')] : b;
    for (const p of partes) {
      const vs = valores(p);
      if (!vs.length) { const d = dataDe(p, hoje); if (d) ultimaData = d; continue; }
      if (PULAR.test(p)) continue;
      const val = vs.find(x => x.comRS) || vs[vs.length - 1];
      if (!val.v) continue;
      const parc = parcelaDe(p);
      const semParc = parc.tok ? p.replace(parc.tok, ' ') : p;
      const data = dataDe(semParc, hoje) || ultimaData || hoje;
      if (dataDe(semParc, hoje)) ultimaData = data;
      const entrada = ENTRADA.test(p) || (val.neg && !umSo);
      const pg = pagDe(p);
      achados.push({ data, v: val.v, desc: descricao(p) || 'Sem descrição', pag: pg.pag, final4: pg.final4 || '', tipo: entrada ? 'receita' : 'gasto',
        parcela: parc.n || '', estorno: /estorno|reembolso/i.test(p) });
    }
  }
  return achados;
}
