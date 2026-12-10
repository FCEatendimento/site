// Aba "Fluxo de caixa" (#/fluxo), 02/12/2026 — contratos fechados, forma de pagamento, honorários de êxito e
// sucumbenciais, gráfico instantâneo do percentual da meta mensal e projeção mês a mês de recebimentos
// (recebido / pendente / atrasado). Servidor: fluxo "FCE v2 | Financeiro | Fluxo de caixa (app)".
// Nada é enviado a cliente por aqui; "Publicar na área do cliente" só atualiza a aba Pagamentos da página dele.
// 03/12/2026: "Ler contrato (PDF)" — a IA lê o contrato de honorários e preenche plano, êxito e sucumbência (o Dr. Fábio confere e salva);
// painel "Honorários sucumbenciais" com base × percentual, valor estimado e data prevista de pagamento.
(function () {
const API = 'https://emerim.app.n8n.cloud/webhook/fce-fluxo-app';

const css = document.createElement('style');
css.textContent = `
.fx-wrap{margin-top:12px}
.fx-mnav{display:flex;align-items:center;justify-content:center;gap:14px;margin:4px 0 10px}.fx-fchs{margin-top:8px;display:flex;flex-direction:column;gap:6px;text-align:left}.fx-fch{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:13px;padding:7px 0;border-top:1px solid var(--line,#e5e0d4);color:inherit;text-decoration:none}.fx-fch>b{flex:1 1 160px}.fx-fch span b{font-weight:650}
.fx-meta{display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap}
.fx-meta label{font-size:12.5px;font-weight:600;display:block;margin:0 0 5px}
.fx-meta .inp{width:150px}
.fx-graf{overflow-x:auto;padding-bottom:4px}
.fx-bars{display:flex;align-items:flex-end;gap:8px;height:230px;position:relative;min-width:max-content;padding:22px 4px 0}
.fx-col{width:54px;flex:none;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;position:relative}
.fx-col .pc{font-size:11.5px;font-weight:700;margin-bottom:3px;white-space:nowrap}
.fx-col .pc.ok{color:var(--ok)}.fx-col .pc.no{color:var(--mut)}
.fx-pilha{width:34px;display:flex;flex-direction:column-reverse;border-radius:6px 6px 0 0;overflow:hidden;background:var(--surface-2)}
.fx-pilha i{display:block;width:100%}
.fx-pilha .r{background:var(--ok)}.fx-pilha .p{background:var(--gold-2)}.fx-pilha .a{background:var(--bad)}
.fx-pilha .e{background:repeating-linear-gradient(45deg,var(--info),var(--info) 4px,transparent 4px,transparent 8px);opacity:.75}
.fx-col .mes{font-size:11.5px;color:var(--mut);margin-top:6px;white-space:nowrap}
.fx-col.hoje .mes{color:var(--gold);font-weight:700}
.fx-linha{position:absolute;left:0;right:0;border-top:2px dashed var(--navy);pointer-events:none;opacity:.55}
.fx-linha span{position:absolute;right:2px;top:-18px;font-size:11px;font-weight:700;background:var(--surface);padding:0 4px;border-radius:4px}
.fx-leg{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:var(--mut);margin-top:10px}
.fx-leg i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:5px;vertical-align:-1px}
.fx-mes{margin-top:14px}
.fx-mes h4{margin:0 0 6px;font-size:14px;display:flex;gap:10px;align-items:baseline;flex-wrap:wrap}
.fx-mes h4 small{font-weight:500;color:var(--mut);font-size:12.5px}
.fx-par{display:flex;gap:10px;align-items:center;padding:9px 0;border-top:1px solid var(--line-2);flex-wrap:wrap}
.fx-par .n{flex:1 1 220px;min-width:0;font-size:13.5px}.fx-par .n small{display:block;color:var(--mut);font-size:12px}
.fx-par .v{font-weight:700;font-size:13.5px;min-width:96px;text-align:right}
.fx-ct{display:flex;gap:12px;align-items:center;padding:12px 0;border-top:1px solid var(--line-2);flex-wrap:wrap;text-decoration:none;color:inherit}
.fx-ct .n{flex:1 1 220px;min-width:0}.fx-ct .n b{display:block}.fx-ct .n small{color:var(--mut);font-size:12.5px}
.fx-ct .nums{display:flex;gap:14px;font-size:12.5px;color:var(--mut);flex-wrap:wrap}.fx-ct .nums b{display:block;color:var(--txt);font-size:13.5px}
.fx-bloco{border:1px solid var(--line-2);border-radius:12px;background:var(--surface-2);padding:12px 14px;margin:0 0 12px}
.fx-bloco .lin{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px 12px;align-items:end}
.fx-bloco label{font-size:12px;font-weight:600;display:block;margin:0 0 4px}
.fx-bloco .topo{display:flex;gap:8px;align-items:center;margin:0 0 10px}.fx-bloco .topo b{margin-right:auto;font-size:13px}
.fx-tot{display:flex;gap:18px;flex-wrap:wrap;margin:6px 0 0;font-size:13px;color:var(--mut)}.fx-tot b{color:var(--txt)}
.fx-edit .campo{display:block;margin:0 0 12px}.fx-edit .campo span{display:block;font-size:12.5px;font-weight:600;margin:0 0 5px}
.fx-edit .campo small{display:block;color:var(--mut);font-size:12px;margin-top:4px}
.fx-grade{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 14px}.fx-grade .full{grid-column:1/-1}
@media (max-width:620px){.fx-grade{grid-template-columns:1fr}.fx-par .v{text-align:left}}
.fx-pdf{border:1.5px dashed var(--gold-2);border-radius:14px;padding:14px 16px;display:flex;gap:14px;align-items:center;flex-wrap:wrap;background:var(--surface-2)}
.fx-pdf .t{flex:1 1 240px;min-width:0;font-size:13.5px}.fx-pdf .t b{display:block;font-size:14.5px;margin-bottom:2px}
.fx-lido{border-left:3px solid var(--gold);padding:2px 0 2px 12px;margin:12px 0 0;font-size:13px}
.fx-lido ul{margin:6px 0 0;padding-left:18px}.fx-lido li{margin:3px 0}.fx-lido .tr{color:var(--mut);font-style:italic}
.fx-lido .pend li{color:var(--bad)}
.fx-suc{display:flex;gap:12px;align-items:center;padding:11px 0;border-top:1px solid var(--line-2);flex-wrap:wrap}
.fx-suc .n{flex:1 1 220px;min-width:0;font-size:13.5px}.fx-suc .n small{display:block;color:var(--mut);font-size:12px}
.fx-suc .v{font-weight:700;font-size:13.5px;min-width:110px;text-align:right}.fx-suc .d{font-size:12.5px;min-width:96px}
@media (max-width:620px){.fx-suc .v{text-align:left}}
.fx-barra{position:sticky;bottom:0;display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;padding:12px 0;background:var(--bg,transparent);margin-top:18px}
`;
document.head.appendChild(css);

async function api(acao, dados) {
  const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ action: acao, token: S.token }, dados || {})) });
  let j = null; try { j = await r.json(); } catch (e) {}
  if (j && j.erro === 'sessao') { sair(true); throw new Error('Sua sessão expirou. Entre de novo.'); }
  if (!r.ok || !j || j.ok === false) throw new Error((j && j.erro) || 'Não foi possível falar com o servidor.');
  return j.dados;
}

// ---------- utilidades ----------
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const hojeISO = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const mesDe = (iso) => String(iso || '').slice(0, 7);
const rotMes = (m) => MESES[Number(m.slice(5, 7)) - 1] + '/' + m.slice(2, 4);
const rotMesLongo = (m) => ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'][Number(m.slice(5, 7)) - 1] + ' de ' + m.slice(0, 4);
const somaMes = (m, n) => { let y = Number(m.slice(0, 4)), mm = Number(m.slice(5, 7)) - 1 + n; y += Math.floor(mm / 12); mm = ((mm % 12) + 12) % 12; return y + '-' + String(mm + 1).padStart(2, '0'); };
const addMeses = (iso, n) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return '';
  const m = somaMes(iso.slice(0, 7), n), dias = new Date(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 0).getDate();
  return m + '-' + String(Math.min(Number(iso.slice(8, 10)), dias)).padStart(2, '0');
};
const dataBR = (iso) => /^\d{4}-\d{2}-\d{2}/.test(iso || '') ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : '—';
const paraNum = (s) => { if (typeof s === 'number') return s; const t = String(s || '').trim().replace(/[^\d.,-]/g, ''); if (!t) return 0; const v = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t; const n = parseFloat(v); return isFinite(n) ? n : 0; };
const campoNum = (n) => Number(n || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const reais = (n) => 'R$ ' + Number(n || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const reaisK = (n) => { n = Number(n || 0); return n >= 1000 ? 'R$ ' + (n / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil' : reais(n); };
const semAc = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const FORMAS = [['boleto', 'Boleto'], ['pix', 'Pix'], ['cartao', 'Cartão'], ['transferencia', 'Transferência'], ['outra', 'Outra']];
const nomeForma = (f) => (FORMAS.find((x) => x[0] === f) || [0, f || ''])[1];

// mês em que a parcela "conta": recebida → mês do recebimento; pendente → mês do vencimento
const mesParc = (p) => (p.status === 'recebido' ? mesDe(p.recebido_em || p.venc) : mesDe(p.venc));
// 07/12/2026: no Safari o campo "mês" vira texto livre ("fevereiro/2027"); converte para AAAA-MM e ignora o que não for mês
const MES_N = { janeiro: 1, fevereiro: 2, 'março': 3, marco: 3, abril: 4, maio: 5, junho: 6, julho: 7, agosto: 8, setembro: 9, outubro: 10, novembro: 11, dezembro: 12, jan: 1, fev: 2, mar: 3, abr: 4, mai: 5, jun: 6, jul: 7, ago: 8, set: 9, out: 10, nov: 11, dez: 12 };
const normMes = (v) => {
  const t = String(v || '').trim().toLowerCase(); let m;
  if ((m = /^(\d{4})-(\d{1,2})/.exec(t)) && +m[2] >= 1 && +m[2] <= 12) return m[1] + '-' + m[2].padStart(2, '0');
  if ((m = /^(\d{1,2})[\/.-](\d{4})$/.exec(t)) && +m[1] >= 1 && +m[1] <= 12) return m[2] + '-' + m[1].padStart(2, '0');
  if ((m = /^([a-zç]+)\.?[\s\/-]*(?:de\s+)?(\d{4})$/.exec(t)) && MES_N[m[1]]) return m[2] + '-' + String(MES_N[m[1]]).padStart(2, '0');
  return '';
};
const mesExito = (e) => (e.status === 'recebido' ? mesDe(e.recebido_em || e.data || normMes(e.previsao)) : (e.data ? mesDe(e.data) : normMes(e.previsao)));
// 07/12/2026: forma de recebimento do êxito e da sucumbência: à vista (um lançamento) ou parcelado em n meses, a partir da data (ou mês) previsto.
// Devolve [{ k: 'AAAA-MM', data: 'AAAA-MM-DD', valor, rec }]. A tabela, o gráfico e as receitas somam por esta lista, então qualquer mudança no contrato já reflete lá.
const exitoParcelas = (e) => {
  const v = Number(e.valor) || 0, rec = e.status === 'recebido', pm = normMes(e.previsao), d0 = String(e.data || (pm ? pm + '-15' : '')).slice(0, 10);
  const n = e.forma === 'parcelado' ? Math.max(2, Math.min(60, Math.round(Number(e.n) || 2))) : 1;
  if (n < 2) { const k = mesExito(e); return k ? [{ k, data: rec ? (e.recebido_em || d0) : d0, valor: v, rec }] : []; }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d0)) return [];
  const cents = Math.round(v * 100), base = Math.floor(cents / n), jaRec = rec ? n : Math.max(0, Math.min(n, Math.round(Number(e.rec_n) || 0)));
  const r = [];
  for (let i = 0; i < n; i++) { const dt = addMeses(d0, i); r.push({ k: mesDe(dt), data: dt, valor: (i === n - 1 ? cents - base * (n - 1) : base) / 100, rec: i < jaRec }); }
  return r;
};
window.fceExitoParcelas = exitoParcelas;
const resumoForma = (e) => {
  if (e.forma !== 'parcelado') return '';
  const ps = exitoParcelas(e); if (!ps.length) return 'Informe a data da 1ª parcela para distribuir o valor nos meses.';
  const rc = ps.filter((q) => q.rec).length;
  return ps.length + ' × ' + reais(ps[0].valor) + ' · de ' + rotMes(ps[0].k) + ' a ' + rotMes(ps[ps.length - 1].k) + (rc ? ' · ' + rc + ' já recebida(s)' : '');
};
const NPARC = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 15, 18, 20, 24, 30, 36, 48, 60];
const campoForma = (e) => {
  const par = e.forma === 'parcelado', n = Math.max(2, Number(e.n) || 2);
  return '<div><label>Forma de recebimento</label><select class="sel" data-g="forma"><option value="avista"' + (par ? '' : ' selected') + '>À vista</option><option value="parcelado"' + (par ? ' selected' : '') + '>Parcelado</option></select></div>' +
    (par ? '<div><label>Nº de parcelas</label><select class="sel" data-g="n">' + (NPARC.includes(n) ? NPARC : NPARC.concat([n]).sort((a, b) => a - b)).map((x) => '<option value="' + x + '"' + (x === n ? ' selected' : '') + '>' + x + ' parcelas</option>').join('') + '</select></div>' +
      '<div><label>Parcelas já recebidas</label><input class="inp" data-g="rec_n" inputmode="numeric" value="' + (e.status === 'recebido' ? n : (Number(e.rec_n) || 0)) + '"></div>' +
      '<div style="grid-column:1/-1"><small class="mut" data-resumo>' + esc(resumoForma(e)) + '</small></div>' : '');
};
const lerArquivo = (f) => new Promise((ok, falha) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result).replace(/^data:[^,]*,/, '')); fr.onerror = () => falha(new Error('Não consegui ler o arquivo.')); fr.readAsDataURL(f); });

// monta os totais por mês a partir de uma lista de contratos
function porMes(contratos) {
  const hoje = hojeISO(), mapa = {};
  const m = (k) => (mapa[k] = mapa[k] || { rec: 0, pen: 0, atr: 0, exi: 0, parc: [] });
  contratos.forEach((c) => {
    (c.parcelas || []).forEach((p) => {
      const k = mesParc(p); if (!k) return;
      const v = Number(p.valor) || 0, x = m(k);
      if (p.status === 'recebido') x.rec += v;
      else if (p.venc < hoje) x.atr += v;
      else x.pen += v;
      x.parc.push({ c, p });
    });
    (c.exito || []).forEach((e) => {
      exitoParcelas(e).forEach((q) => { if (!q.k) return; m(q.k).exi += q.valor; });
    });
  });
  return mapa;
}
function faixaMeses(mapa) {
  const hoje = mesDe(hojeISO()), ks = Object.keys(mapa).sort();
  let ini = hoje, fim = somaMes(hoje, 5);
  if (ks.length) { if (ks[0] < ini) ini = ks[0]; if (ks[ks.length - 1] > fim) fim = ks[ks.length - 1]; }
  if (ini < somaMes(hoje, -5)) ini = somaMes(hoje, -5);
  if (fim > somaMes(ini, 17)) fim = somaMes(ini, 17);
  const r = []; for (let k = ini; k <= fim; k = somaMes(k, 1)) r.push(k);
  return r;
}
function totais(c) {
  const hoje = hojeISO(); let tot = 0, rec = 0, pen = 0, atr = 0, exi = 0;
  (c.parcelas || []).forEach((p) => { const v = Number(p.valor) || 0; tot += v; if (p.status === 'recebido') rec += v; else if (p.venc < hoje) { atr += v; pen += v; } else pen += v; });
  (c.exito || []).forEach((e) => { const ps = e.forma === 'parcelado' ? exitoParcelas(e) : []; if (ps.length) exi += ps.filter((q) => !q.rec).reduce((t, q) => t + q.valor, 0); else if (e.status !== 'recebido') exi += Number(e.valor) || 0; });
  return { tot, rec, pen, atr, exi };
}

// ---------- gráfico ----------
function grafico(contratos, meta) {
  const mapa = porMes(contratos), ms = faixaMeses(mapa), hoje = mesDe(hojeISO());
  const tot = (k) => { const x = mapa[k] || { rec: 0, pen: 0, atr: 0, exi: 0 }; return x.rec + x.pen + x.atr + x.exi; };
  const topo = Math.max(meta * 1.18, ...ms.map(tot), 1), H = 190;
  const px = (v) => Math.round((v / topo) * H);
  const cols = ms.map((k) => {
    const x = mapa[k] || { rec: 0, pen: 0, atr: 0, exi: 0 }, t = tot(k), pc = Math.round((t / meta) * 100);
    const seg = (cl, v) => (v > 0 ? '<i class="' + cl + '" style="height:' + Math.max(2, px(v)) + 'px" title="' + reais(v) + '"></i>' : '');
    return '<div class="fx-col' + (k === hoje ? ' hoje' : '') + '" title="' + rotMesLongo(k) + ': ' + reais(t) + ' (' + pc + '% da meta)">' +
      '<div class="pc ' + (pc >= 100 ? 'ok' : 'no') + '">' + (t ? pc + '%' : '0%') + '</div>' +
      '<div class="fx-pilha" style="height:' + Math.max(t ? 2 : 0, px(t)) + 'px">' + seg('r', x.rec) + seg('p', x.pen) + seg('a', x.atr) + seg('e', x.exi) + '</div>' +
      '<div class="mes">' + rotMes(k) + '</div></div>';
  }).join('');
  const linhaY = 22 + (H - px(meta)) + 0; // distância do topo da área de barras
  return '<div class="fx-graf"><div class="fx-bars" style="height:' + (H + 22 + 24) + 'px">' + cols +
    '<div class="fx-linha" style="top:' + (22 + (H - px(meta))) + 'px"><span>Meta ' + reaisK(meta) + '</span></div></div></div>' +
    '<div class="fx-leg"><span><i style="background:var(--ok)"></i>Recebido</span><span><i style="background:var(--gold-2)"></i>A receber (no prazo)</span><span><i style="background:var(--bad)"></i>Atrasado</span><span><i style="background:var(--info);opacity:.75"></i>Êxito / sucumbência previstos</span></div>';
}

// ---------- estado ----------
let D = null;
let PRE = null; // contrato preenchido pela leitura do PDF, aguardando conferência no editor
const carregar = async () => { D = await api('listar'); return D; };

// ---------- visão geral ----------
VIEWS.fluxo = async (arg, forcar) => {
  if (arg) return editor(arg);
  titulo('Fluxo de caixa', '<a class="btn sm" href="#/financeiro">Financeiro</a> <button class="btn sm" id="fxPdf">' + ic('doc', 's') + '<span class="so-desk"> Ler contrato (PDF)</span></button> <button class="btn pri sm" id="fxNovo">+<span class="so-desk"> Novo contrato</span></button>');
  if (!D || forcar) { if (!D) carregando(4); await carregar(); }
  const hoje = hojeISO(), ctr = D.contratos, meta = Number(D.meta) || 40000;
  const mapa = porMes(ctr), mHoje = mesDe(hoje), x = mapa[mHoje] || { rec: 0, pen: 0, atr: 0, exi: 0 };
  let sTot = 0, sRec = 0, sPen = 0, sAtr = 0, sExi = 0;
  ctr.forEach((c) => { const t = totais(c); sTot += t.tot; sRec += t.rec; sPen += t.pen - t.atr; sAtr += t.atr; sExi += t.exi; });
  const kpi = (rot, val, sub, i) => '<div class="card kpi"><div class="ico">' + ic(i, 's') + '</div><div class="rot">' + rot + '</div><div class="val">' + val + '</div><div class="sub">' + sub + '</div></div>';
  const pcMes = Math.round(((x.rec + x.pen + x.atr + x.exi) / meta) * 100);
  // destaques (08/12/2026): contratos fechados no mês (com nome e valores) e valor recebido no mês
  const mSel = (S.fxMes && /^\d{4}-\d{2}$/.test(S.fxMes)) ? S.fxMes : mHoje, xs = mapa[mSel] || { rec: 0 };
  const mFech = (c) => { let k = String(c.criado_em || '').slice(0, 7); if (!/^\d{4}-\d{2}$/.test(k)) k = (c.parcelas || []).map((p) => String(p.venc || '').slice(0, 7)).filter(Boolean).sort()[0] || ''; return k; };
  const fech = ctr.filter((c) => mFech(c) === mSel);
  const somaE = (c, t) => (c.exito || []).filter((e) => e.tipo === t).reduce((q, e) => q + (Number(e.valor) || 0), 0);
  const linhaC = (c) => { const t = totais(c), ex = somaE(c, 'exito'), su = somaE(c, 'sucumbencia'); return '<a class="fx-fch" href="#/fluxo/' + c.id + '"><b>' + esc(c.cliente_nome) + '</b><span>Fixos <b>' + reais(t.tot) + '</b></span><span>Êxito <b>' + reais(ex) + '</b></span><span>Sucumb. <b>' + reais(su) + '</b></span></a>'; };
  let h = '<div class="fx-wrap"><div class="fx-mnav"><button class="btn sm" id="fxMAnt" aria-label="Mês anterior">‹</button><b>' + rotMesLongo(mSel) + '</b><button class="btn sm" id="fxMProx" aria-label="Próximo mês">›</button></div><div class="kpis">' +
    '<div class="card kpi" style="grid-column:span 2"><div class="ico">' + ic('caneta', 's') + '</div><div class="rot">Contratos fechados no mês</div><div class="val">' + fech.length + '</div><div class="sub">' + (fech.length ? '' : 'nenhum contrato neste mês') + '</div>' + (fech.length ? '<div class="fx-fchs">' + fech.map(linhaC).join('') + '</div>' : '') + '</div>' +
    kpi('Recebido no mês', reaisK(xs.rec), 'parcelas e êxito recebidos em ' + rotMesLongo(mSel), 'din') + '</div>';

  const cardMeta = '<div class="card" style="margin-top:16px"><div class="cab"><h2>Percentual da meta por mês</h2></div><div class="corpo"><div class="fx-meta"><div><label for="fxMeta">Meta mensal (R$)</label><input class="inp" id="fxMeta" inputmode="decimal" value="' + campoNum(meta) + '"></div><button class="btn sm" id="fxMetaSalvar">Salvar meta</button></div><div id="fxGraf" style="margin-top:6px">' + grafico(ctr, meta) + '</div></div></div>';

  // projeção mês a mês
  const ms = Object.keys(mapa).sort();
  h += '<div class="sec-tit">Projeção de recebimentos, mês a mês</div><div class="card"><div class="corpo">';
  if (!ms.length) h += '<div class="vazio">' + ic('din') + '<div>Nenhum contrato lançado ainda. Use “Novo contrato”.</div></div>';
  ms.forEach((k) => {
    const y = mapa[k];
    h += '<div class="fx-mes"><h4>' + rotMesLongo(k) + ' <small>' + reais(y.rec) + ' recebido · ' + reais(y.pen + y.atr) + ' a receber' + (y.exi ? ' · ' + reais(y.exi) + ' de êxito previsto' : '') + ' · ' + Math.round(((y.rec + y.pen + y.atr + y.exi) / meta) * 100) + '% da meta</small></h4>';
    y.parc.sort((a, b) => a.p.venc.localeCompare(b.p.venc)).forEach(({ c, p }) => {
      const st = p.status === 'recebido' ? '<span class="chip ok">Recebido ' + dataBR(p.recebido_em || p.venc) + '</span>' : (p.venc < hoje ? '<span class="chip bad">Atrasado</span>' : '<span class="chip warn">Pendente</span>');
      h += '<div class="fx-par"><div class="n"><a href="#/fluxo/' + c.id + '"><b>' + esc(c.cliente_nome) + '</b></a> · ' + esc(p.desc) + '<small>Vence ' + dataBR(p.venc) + (p.forma ? ' · ' + esc(nomeForma(p.forma)) : '') + '</small></div><div class="v">' + reais(p.valor) + '</div>' + st +
        '<button class="btn sm' + (p.status === 'recebido' ? ' fant' : '') + '" data-tg="' + c.id + '|' + esc(p.k) + '">' + (p.status === 'recebido' ? 'Desfazer' : 'Marcar recebido') + '</button></div>';
    });
    h += '</div>';
  });
  h += '</div></div>';
  h += cardMeta; // percentual da meta por mês fica abaixo da projeção (08/12/2026)

  // honorários sucumbenciais (03/12/2026)
  const sucs = [];
  ctr.forEach((c) => (c.exito || []).forEach((e, i) => { if (e.tipo === 'sucumbencia') sucs.push({ c, e, i }); }));
  sucs.sort((a, b) => ((a.e.status === 'recebido') - (b.e.status === 'recebido')) || String(a.e.data || a.e.previsao || '9999').localeCompare(String(b.e.data || b.e.previsao || '9999')));
  const sPrev = sucs.filter((x) => x.e.status !== 'recebido'), sRecS = sucs.filter((x) => x.e.status === 'recebido');
  const partes = (e) => (e.forma === 'parcelado' ? exitoParcelas(e) : []);
  const tPrev = sucs.reduce((t, x) => t + (partes(x.e).length ? partes(x.e).filter((q) => !q.rec).reduce((s, q) => s + q.valor, 0) : (x.e.status !== 'recebido' ? Number(x.e.valor) || 0 : 0)), 0);
  const tAno = sucs.reduce((t, x) => t + (partes(x.e).length ? partes(x.e).filter((q) => !q.rec && q.k <= somaMes(mHoje, 12)).reduce((s, q) => s + q.valor, 0) : (x.e.status !== 'recebido' && (x.e.data || x.e.previsao) && mesExito(x.e) <= somaMes(mHoje, 12) ? Number(x.e.valor) || 0 : 0)), 0);
  const tRecS = sucs.reduce((t, x) => t + (partes(x.e).length ? partes(x.e).filter((q) => q.rec).reduce((s, q) => s + q.valor, 0) : (x.e.status === 'recebido' ? Number(x.e.valor) || 0 : 0)), 0);
  h += '<div class="sec-tit">Honorários sucumbenciais</div><div class="card"><div class="corpo"><div class="fx-tot" style="margin:0 0 6px"><span>Previsto: <b>' + reais(tPrev) + '</b></span><span>Nos próximos 12 meses: <b>' + reais(tAno) + '</b></span><span>Já recebido: <b>' + reais(tRecS) + '</b></span><button class="btn sm" id="fxSuc" style="margin-left:auto">+ Lançar sucumbência</button></div>';
  if (!sucs.length) h += '<div class="vazio">' + ic('balanca') + '<div>Nenhuma sucumbência lançada. Use “Lançar sucumbência” ou lance dentro do contrato.</div></div>';
  sucs.forEach(({ c, e, i }) => {
    const rec = e.status === 'recebido', dt = e.data || (e.previsao ? e.previsao + '-01' : '');
    const st = rec ? '<span class="chip ok">Recebido ' + dataBR(e.recebido_em || dt) + '</span>' : (!dt ? '<span class="chip">Sem data</span>' : (dt < hoje ? '<span class="chip bad">Data passou</span>' : '<span class="chip warn">Previsto</span>'));
    h += '<div class="fx-suc"><div class="n"><a href="#/fluxo/' + c.id + '"><b>' + esc(c.cliente_nome) + '</b></a> · ' + esc(e.desc || 'Sucumbência') + '<small>' + (Number(e.base) > 0 ? 'Base ' + reais(e.base) + (Number(e.pct) > 0 ? ' × ' + String(e.pct).replace('.', ',') + '%' : '') : 'Valor estimado direto') + '</small></div>' +
      '<div class="d">' + (e.forma === 'parcelado' ? esc(resumoForma(e) || 'Parcelado: informe a data da 1ª parcela') : e.data ? 'Pagamento ' + dataBR(e.data) : e.previsao ? 'Previsto ' + rotMesLongo(e.previsao) : '<span class="mut">Informe a data</span>') + '</div><div class="v">' + reais(e.valor) + '</div>' + st +
      '<button class="btn sm' + (rec ? ' fant' : '') + '" data-sg="' + c.id + '|' + i + '">' + (rec ? 'Desfazer' : 'Marcar recebido') + '</button></div>';
  });
  h += '</div></div>';

  // contratos
  h += '<div class="sec-tit">Contratos fechados</div><div class="card"><div class="corpo">';
  if (!ctr.length) h += '<div class="vazio">' + ic('caneta') + '<div>Nenhum contrato ainda.</div></div>';
  ctr.forEach((c) => {
    const t = totais(c);
    h += '<a class="fx-ct" href="#/fluxo/' + c.id + '"><div class="n"><b>' + esc(c.cliente_nome) + '</b><small>' + esc(c.descricao || 'Sem descrição') + '</small></div><div class="nums"><span>Total<b>' + reais(t.tot) + '</b></span><span>Recebido<b>' + reais(t.rec) + '</b></span><span>A receber<b>' + reais(t.pen) + '</b></span><span>Êxito<b>' + reais(t.exi) + '</b></span></div>' + ic('seta', 's') + '</a>';
  });
  h += '</div></div>';
  h += '<p class="mut" style="font-size:12.5px;margin:12px 2px">Recebido conta no mês do recebimento; pendente, no mês do vencimento. O êxito e a sucumbência só entram no gráfico quando você informa o mês previsto. Os recebimentos pelo Asaas continuam no <a href="#/financeiro" style="color:var(--gold);font-weight:600">Financeiro</a>.</p></div>';
  $('#cont').innerHTML = h;

  { const _b = $('#fxMAnt'); if (_b) _b.onclick = () => { S.fxMes = somaMes(mSel, -1); VIEWS.fluxo(null, false); }; }
  { const _b = $('#fxMProx'); if (_b) _b.onclick = () => { S.fxMes = somaMes(mSel, 1); VIEWS.fluxo(null, false); }; }
  { const _b = $('#fxNovo'); if (_b) _b.onclick = () => { PRE = null; location.hash = '#/fluxo/novo'; }; }
  { const _b = $('#fxPdf'); if (_b) _b.onclick = () => escolherPdf(null); }
  { const _b = $('#fxSuc'); if (_b) _b.onclick = () => lancarSucumbencia(); }
  $$('[data-sg]').forEach((b) => {
    b.onclick = async () => {
      const [id, i] = b.dataset.sg.split('|'); const c = D.contratos.find((z) => z.id === id); if (!c) return;
      const e = c.exito[Number(i)]; if (!e) return;
      if (e.status === 'recebido') { e.status = 'previsto'; delete e.recebido_em; } else { e.status = 'recebido'; e.recebido_em = hojeISO(); }
      b.disabled = true;
      try { await salvarContrato(c); toast(e.status === 'recebido' ? 'Sucumbência marcada como recebida.' : 'Voltou para prevista.'); VIEWS.fluxo(); }
      catch (err) { toast(err.message, true); await carregar(); VIEWS.fluxo(); }
    };
  });
  $('#fxMetaSalvar').onclick = async () => {
    const v = paraNum($('#fxMeta').value);
    if (v <= 0) { toast('Informe uma meta maior que zero.', true); return; }
    try { const d = await api('meta', { valor: v.toFixed(2) }); D.meta = d.meta; toast('Meta salva.'); VIEWS.fluxo(); } catch (e) { toast(e.message, true); }
  };
  $('#fxMeta').oninput = () => { const v = paraNum($('#fxMeta').value); if (v > 0) $('#fxGraf').innerHTML = grafico(ctr, v); };
  $$('[data-tg]').forEach((b) => {
    b.onclick = async () => {
      const [id, k] = b.dataset.tg.split('|'); const c = D.contratos.find((z) => z.id === id); if (!c) return;
      const p = c.parcelas.find((z) => z.k === k); if (!p) return;
      if (p.status === 'recebido') { p.status = 'pendente'; delete p.recebido_em; } else { p.status = 'recebido'; p.recebido_em = hojeISO(); }
      b.disabled = true;
      try { await salvarContrato(c); toast(p.status === 'recebido' ? 'Marcado como recebido.' : 'Voltou para pendente.'); VIEWS.fluxo(); }
      catch (e) { toast(e.message, true); await carregar(); VIEWS.fluxo(); }
    };
  });
};

async function salvarContrato(c) {
  const d = await api('salvar', { id: c.id || '', cliente_id: c.cliente_id || '', cliente_nome: c.cliente_nome, descricao: c.descricao || '', acesso_id: c.acesso_id || '', plano: c.plano || [], parcelas: c.parcelas || [], exito: c.exito || [] });
  if (!c.id) c.id = d.id;
  // 07/12/2026: a planilha de Gestão guarda os contratos em cache por 60 s; descarta para refletir o que acabou de ser salvo
  try { ['gestao', 'trabalho'].forEach((k) => { delete S.cache[k]; }); } catch (e) {}
  return d;
}

// ---------- leitura do contrato em PDF (03/12/2026) ----------
// Abre o seletor de arquivo; a IA lê o contrato e o editor abre preenchido para conferência (nada é salvo sem o "Salvar contrato").
function escolherPdf(base, botao) {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/pdf,.pdf';
  inp.onchange = async () => {
    const f = inp.files && inp.files[0]; if (!f) return;
    if (!/pdf$/i.test(f.type || '') && !/\.pdf$/i.test(f.name || '')) return toast('Escolha o contrato em PDF.', true);
    if (f.size > 10 * 1048576) return toast('O PDF passa de 10 MB. Comprima o arquivo e tente de novo.', true);
    if (base && base.id && !(await confirmar('Ler o contrato e substituir o plano?', 'A forma de pagamento e os honorários de êxito deste contrato serão trocados pelo que a IA ler no PDF. As parcelas já marcadas como recebidas continuam marcadas quando caem no mesmo lugar do plano. Nada é salvo até você tocar em “Salvar contrato”.', 'Ler o PDF'))) return;
    const aviso = document.createElement('div'); aviso.className = 'toast'; aviso.innerHTML = ic('att', 's gira') + '<span>Lendo o contrato… leva de 15 a 60 segundos.</span>'; document.body.appendChild(aviso);
    const orig = botao ? botao.innerHTML : ''; if (botao) { botao.disabled = true; botao.innerHTML = ic('att', 's gira') + ' Lendo o contrato…'; }
    try {
      if (!D) await carregar();
      const d = await api('ler_pdf', { arquivo: await lerArquivo(f), nome: f.name });
      PRE = { c: aplicarLeitura(base ? JSON.parse(JSON.stringify(base)) : null, d), leitura: Object.assign({ arquivo: f.name }, d) };
      const alvo = '#/fluxo/' + (PRE.c.id || 'novo');
      if (location.hash === alvo) editor(PRE.c.id || 'novo'); else location.hash = alvo;
      toast('Contrato lido. Confira os campos e toque em “Salvar contrato”.');
    } catch (e) { toast(e.message, true); }
    finally { aviso.remove(); if (botao && document.body.contains(botao)) { botao.disabled = false; botao.innerHTML = orig; } }
  };
  inp.click();
}
function aplicarLeitura(c, d) {
  const hoje = hojeISO();
  c = c || { id: '', cliente_id: '', cliente_nome: '', descricao: '', acesso_id: '', plano: [], parcelas: [], exito: [] };
  const nome = String(d.cliente_nome || '').trim();
  if (nome && (!c.cliente_nome || !c.id)) {
    const n = semAc(nome), x = D.clientes.find((z) => semAc(z.nome) === n) || D.clientes.find((z) => semAc(z.nome).split(' ').slice(0, 2).join(' ') === n.split(' ').slice(0, 2).join(' ') && n.split(' ').length > 1);
    if (x) { c.cliente_id = x.id; c.cliente_nome = x.nome; } else { c.cliente_id = ''; c.cliente_nome = nome.replace(/\S+/g, (w) => w.length > 2 ? w.charAt(0) + w.slice(1).toLowerCase() : w.toLowerCase()); }
    if (!c.acesso_id) { const a = D.acessos.find((z) => semAc(z.nome) === semAc(c.cliente_nome) || semAc(z.nome).startsWith(semAc(c.cliente_nome) + ' ')); if (a) c.acesso_id = a.id; }
  }
  if (d.descricao) c.descricao = d.descricao;
  if ((d.plano || []).length) {
    c.plano = d.plano.map((b) => ({ tipo: b.tipo, desc: b.desc, valor: Number(b.valor) || 0, n: b.tipo === 'parcelado' ? b.n : undefined, inicio: b.inicio || d.data_assinatura || hoje, forma: b.forma || 'boleto' }));
    c.parcelas = derivar(c.plano, c.parcelas);
  }
  if ((d.exito || []).length) {
    c.exito = (c.exito || []).filter((e) => e.tipo !== 'exito').concat(d.exito.map((e) => ({ tipo: 'exito', desc: (e.desc || 'Êxito').slice(0, 110) + (e.percentual ? ' (' + String(e.percentual).replace('.', ',') + '%)' : ''), valor: Number(e.valor_estimado) || 0, previsao: '', status: 'previsto', pct: e.percentual || null, base: Number(e.base_valor) || 0 })));
  }
  const su = d.sucumbencia || {};
  if (su.do_advogado !== false && !(c.exito || []).some((e) => e.tipo === 'sucumbencia')) {
    const base = Number(su.base_valor) || 0;
    c.exito.push({ tipo: 'sucumbencia', desc: 'Sucumbência em caso de vitória', base, pct: 10, valor: base ? Math.round(base * 10) / 100 : 0, data: '', previsao: '', status: 'previsto' });
  }
  return c;
}
async function lancarSucumbencia() {
  if (!D) await carregar();
  const opts = D.contratos.map((c) => '<option value="' + esc(c.id) + '">' + esc(c.cliente_nome) + (c.descricao ? ' · ' + esc(String(c.descricao).slice(0, 50)) : '') + '</option>').join('');
  const r = await modal({ titulo: 'Lançar honorários sucumbenciais', corpo: '<div class="fx-edit">' +
    '<label class="campo"><span>Contrato / cliente</span><select class="sel" id="sCt">' + opts + '<option value="__novo">Outro cliente (sem contrato lançado)</option></select></label>' +
    '<label class="campo" id="sNomeW"' + (D.contratos.length ? ' hidden' : '') + '><span>Nome do cliente</span><input class="inp" id="sNome"></label>' +
    '<label class="campo"><span>Processo / situação</span><input class="inp" id="sDesc" placeholder="Ex.: Anulatória do leilão, sentença favorável"></label>' +
    '<div class="fx-grade"><label class="campo"><span>Base de cálculo (R$)</span><input class="inp" id="sBase" inputmode="decimal" placeholder="valor da causa ou condenação"></label>' +
    '<label class="campo"><span>Percentual (%)</span><input class="inp" id="sPct" inputmode="decimal" value="10"><small>CPC art. 85, § 2º: de 10% a 20%.</small></label>' +
    '<label class="campo"><span>Valor estimado (R$)</span><input class="inp" id="sValor" inputmode="decimal"></label>' +
    '<label class="campo"><span>Data prevista de pagamento</span><input class="inp" type="date" id="sData"></label></div></div>',
    botoes: [{ t: 'Cancelar', c: 'fant', v: null }, { t: 'Lançar', c: 'pri', v: (m) => {
      const ct = $('#sCt', m).value, nome = ($('#sNome', m).value || '').trim(), base = paraNum($('#sBase', m).value), pct = paraNum($('#sPct', m).value), valor = paraNum($('#sValor', m).value);
      if (ct === '__novo' && nome.length < 2) { toast('Digite o nome do cliente.', true); return false; }
      if (valor <= 0) { toast('Informe a base e o percentual, ou o valor estimado.', true); return false; }
      return { ct, nome, desc: $('#sDesc', m).value.trim() || 'Sucumbência', base, pct, valor, data: $('#sData', m).value };
    } }] });
  if (!r) return;
  // liga base × % ao valor (o modal já fechou; o cálculo ao vivo fica no oninput abaixo)
  const e = { tipo: 'sucumbencia', desc: r.desc, base: r.base, pct: r.pct, valor: r.valor, data: r.data, previsao: r.data ? r.data.slice(0, 7) : '', status: 'previsto' };
  try {
    if (r.ct === '__novo') await salvarContrato({ id: '', cliente_id: '', cliente_nome: r.nome, descricao: 'Honorários sucumbenciais', acesso_id: '', plano: [], parcelas: [], exito: [e] });
    else { const c = D.contratos.find((z) => z.id === r.ct); c.exito = (c.exito || []).concat([e]); await salvarContrato(c); }
    toast('Sucumbência lançada.'); await carregar(); VIEWS.fluxo();
  } catch (err) { toast(err.message, true); await carregar(); VIEWS.fluxo(); }
}
document.addEventListener('input', (ev) => {
  // cálculo ao vivo no modal "Lançar sucumbência": valor = base × percentual
  if (!['sBase', 'sPct'].includes(ev.target.id)) return;
  const m = ev.target.closest('.modal'); if (!m) return;
  const v = paraNum($('#sBase', m).value) * paraNum($('#sPct', m).value) / 100;
  if (v > 0) $('#sValor', m).value = campoNum(Math.round(v * 100) / 100);
});
document.addEventListener('change', (ev) => {
  if (ev.target.id !== 'sCt') return;
  const m = ev.target.closest('.modal'); if (m) $('#sNomeW', m).hidden = ev.target.value !== '__novo';
});

// ---------- editor ----------
function derivar(plano, antigas) {
  const old = {}; (antigas || []).forEach((p) => { old[p.k] = p; });
  const out = [];
  plano.forEach((b, i) => {
    const n = b.tipo === 'parcelado' ? Math.max(1, Math.min(60, Math.round(Number(b.n) || 1))) : 1;
    for (let j = 0; j < n; j++) {
      const k = 'b' + i + '-' + j, o = old[k] || {};
      const base = b.desc || (b.tipo === 'parcelado' ? 'Parcela' : 'Entrada');
      const p = { k, desc: n > 1 ? base + ' ' + (j + 1) + '/' + n : base, venc: addMeses(b.inicio, j) || b.inicio || '', valor: Number(b.valor) || 0, forma: b.forma || 'boleto', status: o.status === 'recebido' ? 'recebido' : 'pendente' };
      if (p.status === 'recebido') p.recebido_em = o.recebido_em || p.venc;
      out.push(p);
    }
  });
  return out;
}

async function editor(arg) {
  titulo(arg === 'novo' ? 'Novo contrato' : 'Contrato', '<a class="btn sm" href="#/fluxo">Fluxo de caixa</a> <a class="btn sm" href="#/financeiro">Financeiro</a>');
  if (!D) { carregando(3); await carregar(); }
  let c;
  let leitura = null;
  if (PRE && (PRE.c.id || 'novo') === arg) { c = PRE.c; leitura = PRE.leitura; PRE = null; }
  else if (arg === 'novo') c = { id: '', cliente_id: '', cliente_nome: '', descricao: '', acesso_id: '', plano: [{ tipo: 'unica', desc: 'Entrada', valor: 0, inicio: hojeISO(), forma: 'boleto' }], parcelas: [], exito: [] };
  else { const f = D.contratos.find((z) => z.id === arg); if (!f) { $('#cont').innerHTML = '<div class="card" style="margin-top:14px"><div class="vazio">' + ic('alerta') + '<div>Contrato não encontrado.</div></div></div>'; return; } c = JSON.parse(JSON.stringify(f)); }
  if (!c.parcelas.length) c.parcelas = derivar(c.plano, []);
  const outro = !c.cliente_id && !!c.cliente_nome;

  const optsCli = '<option value="">Selecione o cliente…</option>' + D.clientes.map((x) => '<option value="' + esc(x.id) + '"' + (x.id === c.cliente_id ? ' selected' : '') + '>' + esc(x.nome) + '</option>').join('') + '<option value="__outro"' + (outro ? ' selected' : '') + '>Outro (digitar o nome)</option>';
  const optsAc = '<option value="">Não vincular</option>' + D.acessos.map((x) => '<option value="' + esc(x.id) + '"' + (x.id === c.acesso_id ? ' selected' : '') + '>' + esc(x.nome) + '</option>').join('');
  const li = (t) => '<li>' + t + '</li>';
  const lido = !leitura ? '' : '<div class="fx-lido"><b>Lido de “' + esc(leitura.arquivo) + '”. Confira os campos abaixo antes de salvar.</b><ul>' +
    (leitura.plano || []).map((b) => li((b.tipo === 'parcelado' ? b.n + ' × ' + reais(b.valor) + ' a partir de ' + dataBR(b.inicio) : reais(b.valor) + ' em ' + dataBR(b.inicio)) + ' (' + esc(nomeForma(b.forma)) + ')' + (b.trecho ? ' <span class="tr">“' + esc(b.trecho) + '”</span>' : ''))).join('') +
    (leitura.exito || []).map((e) => li('Êxito: ' + (e.percentual ? String(e.percentual).replace('.', ',') + '% sobre ' : '') + esc(e.base || e.desc) + (e.valor_estimado ? ' ≈ ' + reais(e.valor_estimado) : ' (valor a estimar)') + (e.conta ? ' · ' + esc(e.conta) : ''))).join('') +
    (leitura.sucumbencia && leitura.sucumbencia.do_advogado !== null ? li('Sucumbência: ' + (leitura.sucumbencia.do_advogado ? 'pertence ao escritório' : 'não pertence ao escritório') + (leitura.sucumbencia.base_valor ? ' · base de referência ' + reais(leitura.sucumbencia.base_valor) : '') + (leitura.sucumbencia.trecho ? ' <span class="tr">“' + esc(leitura.sucumbencia.trecho) + '”</span>' : '')) : '') +
    '</ul>' + ((leitura.pendencias || []).length || leitura.cortado ? '<ul class="pend">' + (leitura.pendencias || []).map((x) => li(esc(x))).join('') + (leitura.cortado ? li('A leitura veio incompleta: confira tudo com o contrato.') : '') + '</ul>' : '') + '</div>';
  $('#cont').innerHTML = '<div class="fx-wrap fx-edit">' +
    '<div class="card" style="margin-bottom:14px"><div class="corpo"><div class="fx-pdf"><div class="t"><b>' + ic('doc', 's') + ' Preencher pelo contrato em PDF</b>A IA lê o contrato de honorários e preenche o cliente, a forma de pagamento, o êxito e a sucumbência. Você confere e salva.</div><button class="btn pri" id="fLerPdf">' + ic('doc', 's') + ' ' + (leitura ? 'Ler outro PDF' : 'Escolher o PDF do contrato') + '</button></div>' + lido + '</div></div>' +
    '<div class="card"><div class="cab"><h2>Cliente e contrato</h2></div><div class="corpo"><div class="fx-grade">' +
    '<label class="campo"><span>Cliente que contratou</span><select class="sel" id="fCli">' + optsCli + '</select></label>' +
    '<label class="campo" id="fOutroW"' + (outro ? '' : ' hidden') + '><span>Nome do cliente</span><input class="inp" id="fOutro" value="' + esc(outro ? c.cliente_nome : '') + '"></label>' +
    '<label class="campo full"><span>Descrição do contrato</span><input class="inp" id="fDesc" value="' + esc(c.descricao) + '" placeholder="Ex.: Defesa na busca e apreensão e renegociação do financiamento"></label>' +
    '<label class="campo full"><span>Página do cliente na Área do Cliente (opcional)</span><select class="sel" id="fAc">' + optsAc + '</select><small>Ao vincular, o botão “Publicar na área do cliente” copia estas parcelas para a aba Pagamentos dele.</small></label>' +
    '</div></div></div>' +
    '<div class="card" style="margin-top:14px"><div class="cab"><h2>Forma de pagamento dos honorários</h2></div><div class="corpo"><p class="mut" style="margin:0 0 10px;font-size:13px">Monte o plano em blocos. Ex.: um pagamento único de R$ 5.000,00 em janeiro e um bloco parcelado de 10 × R$ 2.500,00 a partir de fevereiro.</p><div id="fPlano"></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" data-add="unica">+ Pagamento único</button><button class="btn sm" data-add="parcelado">+ Parcelado</button></div><div class="fx-tot" id="fTotPlano"></div></div></div>' +
    '<div class="card" style="margin-top:14px"><div class="cab"><h2>Parcelas e recebimento</h2></div><div class="corpo" id="fParc"></div></div>' +
    '<div class="card" style="margin-top:14px"><div class="cab"><h2>Honorários de êxito e sucumbenciais</h2></div><div class="corpo"><p class="mut" style="margin:0 0 10px;font-size:13px">O que o escritório receberá se o caso der certo (contratual de êxito) e a verba sucumbencial em caso de vitória. No êxito, informe o mês previsto; na sucumbência, a base, o percentual e a data prevista de pagamento, para o valor aparecer no gráfico e no painel de sucumbência.</p><div id="fExito"></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" data-addx="exito">+ Honorário de êxito</button><button class="btn sm" data-addx="sucumbencia">+ Sucumbência</button></div></div></div>' +
    '<div class="card" style="margin-top:14px"><div class="cab"><h2>Efeito na meta (ao vivo)</h2></div><div class="corpo" id="fGraf"></div></div>' +
    '<div class="fx-barra">' + (c.id ? '<button class="btn" id="fApagar" style="margin-right:auto;color:var(--bad)">Apagar contrato</button><button class="btn" id="fPub">Publicar na área do cliente</button>' : '') + '<button class="btn pri" id="fSalvar">Salvar contrato</button></div></div>';

  const meta = Number(D.meta) || 40000;
  const lerCliente = () => { const v = $('#fCli').value; if (v === '__outro') { c.cliente_id = ''; c.cliente_nome = $('#fOutro').value.trim(); } else { c.cliente_id = v; const x = D.clientes.find((z) => z.id === v); c.cliente_nome = x ? x.nome : ''; } };
  const desenharGraf = () => {
    const outros = D.contratos.filter((z) => z.id !== c.id);
    $('#fGraf').innerHTML = grafico(outros.concat([Object.assign({}, c, { cliente_nome: c.cliente_nome || 'Este contrato' })]), meta);
    const t = totais(c);
    $('#fTotPlano').innerHTML = '<span>Total do plano: <b>' + reais(t.tot) + '</b></span><span>Recebido: <b>' + reais(t.rec) + '</b></span><span>A receber: <b>' + reais(t.pen) + '</b></span>';
  };
  const desenharPlano = () => {
    $('#fPlano').innerHTML = c.plano.map((b, i) => '<div class="fx-bloco" data-i="' + i + '"><div class="topo"><b>' + (b.tipo === 'parcelado' ? 'Parcelado' : 'Pagamento único') + '</b><button class="btn sm fant" data-rm="' + i + '">Remover</button></div><div class="lin">' +
      '<div><label>Descrição</label><input class="inp" data-f="desc" value="' + esc(b.desc) + '"></div>' +
      (b.tipo === 'parcelado' ? '<div><label>Nº de parcelas</label><input class="inp" data-f="n" inputmode="numeric" value="' + (b.n || 10) + '"></div>' : '') +
      '<div><label>' + (b.tipo === 'parcelado' ? 'Valor de cada parcela (R$)' : 'Valor (R$)') + '</label><input class="inp" data-f="valor" inputmode="decimal" value="' + campoNum(b.valor) + '"></div>' +
      '<div><label>' + (b.tipo === 'parcelado' ? 'Vencimento da 1ª' : 'Vencimento') + '</label><input class="inp" type="date" data-f="inicio" value="' + esc(b.inicio || '') + '"></div>' +
      '<div><label>Forma</label><select class="sel" data-f="forma">' + FORMAS.map((f) => '<option value="' + f[0] + '"' + (b.forma === f[0] ? ' selected' : '') + '>' + f[1] + '</option>').join('') + '</select></div>' +
      '</div></div>').join('') || '<p class="mut" style="font-size:13px">Nenhum bloco. Adicione um pagamento único ou parcelado.</p>';
  };
  const desenharParc = () => {
    $('#fParc').innerHTML = c.parcelas.length ? c.parcelas.map((p, i) => '<div class="fx-par" data-p="' + i + '"><div class="n"><b>' + esc(p.desc) + '</b><small>Vence ' + dataBR(p.venc) + ' · ' + esc(nomeForma(p.forma)) + '</small></div><div class="v">' + reais(p.valor) + '</div>' +
      '<label style="display:flex;gap:6px;align-items:center;font-size:13px"><input type="checkbox" data-rec' + (p.status === 'recebido' ? ' checked' : '') + '> Recebido</label>' +
      '<input class="inp" type="date" data-recdt style="width:150px"' + (p.status === 'recebido' ? '' : ' hidden') + ' value="' + esc(p.recebido_em || '') + '" title="Data do recebimento"></div>').join('') : '<p class="mut" style="font-size:13px;margin:0">Preencha o plano acima para gerar as parcelas.</p>';
  };
  const desenharExito = () => {
    $('#fExito').innerHTML = c.exito.map((e, i) => e.tipo === 'sucumbencia' ? '<div class="fx-bloco" data-x="' + i + '"><div class="topo"><b>Honorários sucumbenciais</b><button class="btn sm fant" data-rmx="' + i + '">Remover</button></div><div class="lin">' +
      '<div><label>Processo / situação</label><input class="inp" data-g="desc" value="' + esc(e.desc) + '" placeholder="Ex.: anulatória, sentença favorável"></div>' +
      '<div><label>Base de cálculo (R$)</label><input class="inp" data-g="base" inputmode="decimal" value="' + campoNum(e.base) + '" title="Valor da causa ou da condenação"></div>' +
      '<div><label>Percentual (%)</label><input class="inp" data-g="pct" inputmode="decimal" value="' + (e.pct != null && e.pct !== '' ? String(e.pct).replace('.', ',') : '10') + '" title="CPC art. 85, § 2º: de 10% a 20%"></div>' +
      '<div><label>Valor estimado (R$)</label><input class="inp" data-g="valor" inputmode="decimal" value="' + campoNum(e.valor) + '"></div>' +
      '<div><label>' + (e.forma === 'parcelado' ? 'Data da 1ª parcela' : 'Data prevista de pagamento') + '</label><input class="inp" type="date" data-g="data" value="' + esc(e.data || (e.previsao ? e.previsao + '-15' : '')) + '"></div>' +
      campoForma(e) +
      '<div><label>Situação</label><select class="sel" data-g="status"><option value="previsto"' + (e.status !== 'recebido' ? ' selected' : '') + '>Previsto</option><option value="recebido"' + (e.status === 'recebido' ? ' selected' : '') + '>Recebido</option></select></div>' +
      '</div></div>' : '<div class="fx-bloco" data-x="' + i + '"><div class="topo"><b>Honorários de êxito (contratuais)</b><button class="btn sm fant" data-rmx="' + i + '">Remover</button></div><div class="lin">' +
      '<div><label>Em que situação</label><input class="inp" data-g="desc" value="' + esc(e.desc) + '" placeholder="Ex.: sentença favorável / acordo"></div>' +
      '<div><label>Valor (R$)</label><input class="inp" data-g="valor" inputmode="decimal" value="' + campoNum(e.valor) + '"></div>' +
      '<div><label>' + (e.forma === 'parcelado' ? 'Mês da 1ª parcela' : 'Mês previsto') + '</label><input class="inp" type="month" data-g="previsao" placeholder="ex.: 2027-02 ou fevereiro/2027" value="' + esc(e.previsao || '') + '"></div>' +
      campoForma(e) +
      '<div><label>Situação</label><select class="sel" data-g="status"><option value="previsto"' + (e.status !== 'recebido' ? ' selected' : '') + '>Previsto</option><option value="recebido"' + (e.status === 'recebido' ? ' selected' : '') + '>Recebido</option></select></div>' +
      '</div></div>').join('') || '<p class="mut" style="font-size:13px">Nenhum honorário de êxito ou sucumbência lançado.</p>';
  };
  const refazParcelas = () => { c.parcelas = derivar(c.plano, c.parcelas); desenharParc(); desenharGraf(); };

  desenharPlano(); desenharParc(); desenharExito(); desenharGraf();

  $('#fCli').onchange = () => {
    const v = $('#fCli').value; $('#fOutroW').hidden = v !== '__outro'; lerCliente();
    if (v && v !== '__outro' && !c.acesso_id) { const a = D.acessos.find((z) => semAc(z.nome) === semAc(c.cliente_nome) || semAc(z.nome).startsWith(semAc(c.cliente_nome) + ' ')); if (a) { c.acesso_id = a.id; $('#fAc').value = a.id; } }
    desenharGraf();
  };
  $('#fOutro').oninput = () => { lerCliente(); desenharGraf(); };
  $('#fDesc').oninput = () => { c.descricao = $('#fDesc').value; };
  $('#fAc').onchange = () => { c.acesso_id = $('#fAc').value; };

  $('#fPlano').addEventListener('input', (ev) => {
    const el = ev.target, w = el.closest('[data-i]'); if (!w || !el.dataset.f) return;
    const b = c.plano[Number(w.dataset.i)], f = el.dataset.f;
    b[f] = f === 'valor' ? paraNum(el.value) : f === 'n' ? Math.max(1, Math.min(60, parseInt(el.value, 10) || 1)) : el.value;
    refazParcelas();
  });
  $('#fPlano').addEventListener('click', (ev) => {
    const r = ev.target.closest('[data-rm]'); if (!r) return;
    c.plano.splice(Number(r.dataset.rm), 1); desenharPlano(); refazParcelas();
  });
  $('#cont').querySelectorAll('[data-add]').forEach((b) => {
    b.onclick = () => {
      const t = b.dataset.add, ult = c.plano[c.plano.length - 1];
      const ini = ult && ult.inicio ? addMeses(ult.inicio, ult.tipo === 'parcelado' ? Math.max(1, Number(ult.n) || 1) : 1) : hojeISO();
      c.plano.push(t === 'parcelado' ? { tipo: 'parcelado', desc: 'Parcela', n: 10, valor: 0, inicio: ini, forma: 'boleto' } : { tipo: 'unica', desc: 'Entrada', valor: 0, inicio: ini, forma: 'boleto' });
      desenharPlano(); refazParcelas();
    };
  });
  $('#fParc').addEventListener('change', (ev) => {
    const w = ev.target.closest('[data-p]'); if (!w) return;
    const p = c.parcelas[Number(w.dataset.p)];
    if (ev.target.hasAttribute('data-rec')) { p.status = ev.target.checked ? 'recebido' : 'pendente'; if (p.status === 'recebido') p.recebido_em = p.recebido_em || hojeISO(); else delete p.recebido_em; desenharParc(); }
    else if (ev.target.hasAttribute('data-recdt')) { p.recebido_em = ev.target.value || p.venc; }
    desenharGraf();
  });
  $('#fExito').addEventListener('input', (ev) => {
    const el = ev.target, w = el.closest('[data-x]'); if (!w || !el.dataset.g) return;
    const e = c.exito[Number(w.dataset.x)], g = el.dataset.g;
    e[g] = ['valor', 'base', 'pct', 'n', 'rec_n'].includes(g) ? paraNum(el.value) : el.value;
    if (g === 'forma' && e.forma === 'parcelado' && !(Number(e.n) >= 2)) e.n = 6;
    if (g === 'rec_n') e.rec_n = Math.max(0, Math.min(Number(e.n) || 2, Math.round(e.rec_n || 0)));
    if ((g === 'base' || g === 'pct') && e.tipo === 'sucumbencia') {
      const pct = e.pct === undefined || e.pct === '' ? 10 : Number(e.pct);
      if (Number(e.base) > 0 && pct > 0) { e.valor = Math.round(Number(e.base) * pct) / 100; const vi = w.querySelector('[data-g="valor"]'); if (vi) vi.value = campoNum(e.valor); }
    }
    if (g === 'data') e.previsao = e.data ? e.data.slice(0, 7) : '';
    if (g === 'previsao' && normMes(el.value)) e.previsao = normMes(el.value);
    if (g === 'status') { if (e.status === 'recebido') e.recebido_em = e.recebido_em || hojeISO(); else delete e.recebido_em; }
    if (g === 'forma' || (g === 'status' && e.forma === 'parcelado')) { desenharExito(); } else { const rs = w.querySelector('[data-resumo]'); if (rs) rs.textContent = resumoForma(e); }
    desenharGraf();
  });
  $('#fExito').addEventListener('click', (ev) => { const r = ev.target.closest('[data-rmx]'); if (!r) return; c.exito.splice(Number(r.dataset.rmx), 1); desenharExito(); desenharGraf(); });
  $('#cont').querySelectorAll('[data-addx]').forEach((b) => {
    b.onclick = () => { c.exito.push(b.dataset.addx === 'sucumbencia' ? { tipo: 'sucumbencia', desc: 'Sucumbência em caso de vitória', base: 0, pct: 10, valor: 0, data: '', previsao: '', status: 'previsto' } : { tipo: 'exito', desc: 'Êxito', valor: 0, previsao: '', status: 'previsto' }); desenharExito(); desenharGraf(); };
  });
  $('#fLerPdf').onclick = (ev) => { lerCliente(); c.descricao = $('#fDesc').value; escolherPdf(c.id ? c : (c.cliente_nome || c.plano.some((b) => b.valor) ? c : null), ev.currentTarget); };
  $('#cont').querySelectorAll('[data-nada]').forEach(() => {
  });

  const gravar = async () => {
    lerCliente(); c.descricao = $('#fDesc').value.trim(); c.acesso_id = $('#fAc').value;
    if (c.cliente_nome.length < 2) { toast('Escolha o cliente (ou digite o nome).', true); return false; }
    c.parcelas = derivar(c.plano, c.parcelas);
    await salvarContrato(c); await carregar(); return true;
  };
  $('#fSalvar').onclick = async (ev) => {
    const b = ev.currentTarget; b.disabled = true;
    try { if (await gravar()) { toast('Contrato salvo.'); location.hash = '#/fluxo'; } } catch (e) { toast(e.message, true); } finally { b.disabled = false; }
  };
  const pub = $('#fPub');
  if (pub) pub.onclick = async () => {
    if (!c.acesso_id) { toast('Vincule a página do cliente (Área do Cliente) e salve antes de publicar.', true); return; }
    if (!(await confirmar('Publicar na área do cliente?', 'As parcelas e a situação (pago ou aberto) passam a aparecer na aba Pagamentos da página dele. Nenhuma mensagem é enviada.', 'Publicar'))) return;
    pub.disabled = true;
    try { if (await gravar()) { const d = await api('publicar', { id: c.id }); toast('Publicado: ' + d.parcelas + ' parcela(s) na área do cliente.'); } } catch (e) { toast(e.message, true); } finally { pub.disabled = false; }
  };
  const ap = $('#fApagar');
  if (ap) ap.onclick = async () => {
    if (!(await confirmar('Apagar o contrato?', 'O lançamento de ' + c.cliente_nome + ' sai do fluxo de caixa. Não apaga nada na Área do Cliente nem no Financeiro.', 'Apagar', true))) return;
    try { await api('apagar', { id: c.id }); await carregar(); toast('Contrato apagado.'); location.hash = '#/fluxo'; } catch (e) { toast(e.message, true); }
  };
}
})();
