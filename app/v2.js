// Reorganização do app em 6 abas (04/12/2026): Início, Atendimento, Marketing, Gestão, Clientes e Trabalho.
// Este arquivo é carregado por último e define as telas novas:
//  - Início (#/inicio): notícias do dia + Radar bancário;
//  - Atendimento (#/atendimento): todas as conversas em linhas finas, coloridas pela fase;
//  - Gestão (#/gestao): planilha de receitas e despesas até dez/2027, calendário, metas e painel;
//  - Clientes (#/clientes): clientes contratados; a ficha (#/caso/ID) ganhou "Honorários" e "Área do cliente";
//  - Trabalho (#/trabalho): prazos, extrajudiciais, pendências de atendimento e tarefas avulsas.
// Servidor da Gestão e do Trabalho: fluxo "FCE v2 | App | Gestão e Trabalho" (webhook fce-gestao-app).
(function () {
const API_G = 'https://emerim.app.n8n.cloud/webhook/fce-gestao-app';
const API_F = 'https://emerim.app.n8n.cloud/webhook/fce-fluxo-app';
const FIM = '2027-12';

const css = document.createElement('style');
css.textContent = `
.caso-2c{display:grid;grid-template-columns:300px minmax(0,1fr);gap:20px;align-items:start}
.caso-2c>.cab-caso{position:sticky;top:calc(var(--top) + 12px);flex-direction:column;flex-wrap:nowrap;gap:12px;margin-top:16px!important;max-height:calc(100vh - var(--top) - 28px);overflow-y:auto}
.caso-2c>.cab-caso>div[style*="flex:1"]{flex:none!important;width:100%}
.caso-2c>.cab-caso h2{font-size:21px}
.caso-2c>.cab-caso .acoes{margin-left:0;flex-direction:column;flex-wrap:nowrap;width:100%;gap:6px;padding-top:12px;border-top:1px solid var(--line)}
.caso-2c>.cab-caso .acoes .btn{width:100%;justify-content:flex-start}
.caso-2c>.caso-dir{min-width:0}
@media (max-width:1100px){.caso-2c{display:block}.caso-2c>.cab-caso{position:static;max-height:none;flex-direction:row;flex-wrap:wrap}.caso-2c>.cab-caso>div[style*="flex:1"]{flex:1!important;width:auto}.caso-2c>.cab-caso .acoes{flex-direction:row;flex-wrap:wrap;margin-left:auto;width:auto;border-top:0;padding-top:0}.caso-2c>.cab-caso .acoes .btn{width:auto}}
@media (max-width:760px){.caso-2c>.cab-caso .acoes{margin-left:0;width:100%}.caso-2c>.cab-caso .acoes .btn{flex:1}}
.v2-leg{display:flex;gap:14px;flex-wrap:wrap;font-size:12.5px;color:var(--mut);margin:12px 2px 0}
.v2-leg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;vertical-align:-1px;background:var(--c)}
.v2-barra{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:12px 0 10px}
.v2-barra .busca{flex:1 1 220px;height:38px}
.v2-chips{display:flex;gap:6px;flex-wrap:wrap}
.v2-chips button{height:32px;padding:0 12px;border-radius:99px;border:1px solid var(--line-2);background:var(--surface);font:600 12.5px/1 inherit;color:var(--mut);cursor:pointer;display:inline-flex;align-items:center;gap:6px}
.v2-chips button i{width:9px;height:9px;border-radius:50%;background:var(--c,var(--mut-2))}
.v2-chips button.on{background:var(--navy);color:#fff;border-color:var(--navy)}
.v2-chips button b{font-weight:700;opacity:.8}
.v2-lista{border:1px solid var(--line);border-radius:12px;background:var(--surface);overflow:hidden}
.v2-lf{display:grid;grid-template-columns:4px minmax(0,1.3fr) minmax(0,1fr) minmax(0,2.2fr) auto;gap:10px;align-items:center;min-height:38px;padding:0 12px 0 0;border-top:1px solid var(--line);color:inherit;text-decoration:none;font-size:13px}
.v2-lf:first-child{border-top:0}
.v2-lf:hover{background:var(--surface-2)}
.v2-lf>.bar{align-self:stretch;background:var(--c)}
.v2-lf .nm{font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.v2-lf .nm .dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--bad);margin-left:6px;vertical-align:1px}
.v2-lf .sb{color:var(--mut);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.v2-lf .sb.al{color:var(--warn);font-weight:650}
.v2-lf .ms{color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.v2-lf .ms em{font-style:normal;color:var(--mut-2)}
.v2-lf .qd{font-size:12px;color:var(--mut);white-space:nowrap;text-align:right}
.v2-lf.nova .nm,.v2-lf.nova .ms{color:var(--txt);font-weight:700}
@media (max-width:760px){.v2-lf{grid-template-columns:4px minmax(0,1fr) auto;grid-template-areas:"b n q" "b s s" "b m m";row-gap:1px;padding:7px 12px 7px 0}
 .v2-lf>.bar{grid-area:b}.v2-lf .nm{grid-area:n}.v2-lf .sb{grid-area:s}.v2-lf .ms{grid-area:m;font-size:12.5px}.v2-lf .qd{grid-area:q}}
.v2-vazio{padding:26px 16px;text-align:center;color:var(--mut);font-size:13.5px}
.v2-sec{display:flex;align-items:center;gap:8px;margin:18px 2px 8px;font:700 11.5px/1 inherit;letter-spacing:.06em;text-transform:uppercase;color:var(--mut)}
.v2-sec b{color:var(--txt)}.v2-sec .dir{margin-left:auto;text-transform:none;letter-spacing:0;font-weight:600}
/* Início */
.v2-nt-grade{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px}
.v2-ini-ola{margin:14px 2px 4px;font-size:13.5px;color:var(--mut)}.v2-ini-ola b{color:var(--txt);font-size:17px;display:block;margin-bottom:2px}
/* Gestão */
.v2-seg{display:inline-flex;border:1px solid var(--line-2);border-radius:10px;overflow:hidden;background:var(--surface)}
.v2-seg button{height:34px;padding:0 14px;border:0;background:none;font:600 13px/1 inherit;color:var(--mut);cursor:pointer}
.v2-seg button.on{background:var(--navy);color:#fff}
.v2-graf{overflow-x:auto}
.v2-bars{display:flex;align-items:flex-end;gap:6px;height:200px;min-width:max-content;padding:18px 4px 0;position:relative}
.v2-bars .c{width:46px;flex:none;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;position:relative}
.v2-bars .par{display:flex;gap:3px;align-items:flex-end;height:150px}
.v2-bars .par i{width:15px;border-radius:4px 4px 0 0;display:block}
.v2-bars .par .r{background:var(--ok)}.v2-bars .par .d{background:var(--bad);opacity:.8}
.v2-bars .mt{position:absolute;left:4px;right:4px;border-top:2px dashed var(--gold);pointer-events:none}
.v2-bars .m{font-size:11px;color:var(--mut);margin-top:6px;white-space:nowrap}
.v2-bars .c.hoje .m{color:var(--gold);font-weight:700}
.v2-bars .pc{font-size:10.5px;font-weight:700;color:var(--mut);margin-bottom:2px}.v2-bars .pc.ok{color:var(--ok)}
.v2-cat{display:grid;grid-template-columns:minmax(0,170px) 1fr auto;gap:6px 10px;align-items:center;font-size:12.5px}
.v2-cat .b{height:9px;border-radius:99px;background:var(--surface-2);overflow:hidden}.v2-cat .b i{display:block;height:100%;background:var(--bad);opacity:.75}
.v2-pl-wrap{overflow:auto;max-height:70vh;border:1px solid var(--line);border-radius:12px;background:var(--surface)}
table.v2-pl{width:100%;border-collapse:collapse;font-size:12.5px;min-width:860px}
.v2-pl th{position:sticky;top:0;z-index:1;background:var(--surface-2);text-align:right;font-weight:700;font-size:11px;letter-spacing:.04em;text-transform:uppercase;color:var(--mut);padding:8px 10px;border-bottom:1px solid var(--line-2);white-space:nowrap}
.v2-pl th.l,.v2-pl td.l{text-align:left}
.v2-pl td{padding:5px 10px;border-top:1px solid var(--line);text-align:right;white-space:nowrap;height:30px}
.v2-pl td.ds{max-width:320px;overflow:hidden;text-overflow:ellipsis}
.v2-pl tr.lin{cursor:pointer}.v2-pl tr.lin:hover td{background:var(--surface-2)}
.v2-pl tr.mes td{background:var(--gold-soft);font-weight:700;color:var(--txt);text-align:left;font-size:12px;padding:7px 10px}
.v2-pl tr.mes td span{font-weight:600;color:var(--mut);margin-left:12px}
.v2-pl .rc{color:var(--ok);font-weight:650}.v2-pl .dp{color:var(--bad);font-weight:650}
.v2-pl .sd{font-weight:650}.v2-pl .sd.neg{color:var(--bad)}
.v2-pl tr.pv td{color:var(--mut)}.v2-pl tr.pv td.rc{color:var(--ok);font-weight:500}.v2-pl tr.pv td.dp{color:var(--bad);font-weight:500}
.v2-pl .st{display:inline-block;width:16px;height:16px;border-radius:5px;border:1.5px solid var(--line-2);vertical-align:-3px;cursor:pointer}
.v2-pl .st.ok{background:var(--ok);border-color:var(--ok)}
.v2-pl .tg{font-size:10.5px;font-weight:700;color:var(--mut);border:1px solid var(--line-2);border-radius:99px;padding:1px 6px;margin-left:6px}
.v2-cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}
.v2-cal .h{font-size:11px;font-weight:700;color:var(--mut);text-align:center;padding:4px 0;text-transform:uppercase}
.v2-cal .d{min-height:74px;border:1px solid var(--line);border-radius:9px;background:var(--surface);padding:5px 6px;font-size:11.5px;cursor:pointer;display:flex;flex-direction:column;gap:2px}
.v2-cal .d.fora{opacity:.35;cursor:default}.v2-cal .d.hoje{border-color:var(--gold);box-shadow:0 0 0 1px var(--gold)}
.v2-cal .d.sel{background:var(--gold-soft)}
.v2-cal .d .n{font-weight:700;color:var(--mut)}.v2-cal .d .r{color:var(--ok);font-weight:650}.v2-cal .d .x{color:var(--bad);font-weight:650}
@media (max-width:620px){.v2-cal .d{min-height:54px;font-size:10px;padding:4px}}
.v2-metas td input{width:112px;height:32px;text-align:right}
.v2-pj{font-size:13px}table.tb.v2-pj th{padding:6px 10px}table.tb.v2-pj td{padding:2px 10px;line-height:1.3}
table.tb.v2-pj td input.inp{width:118px;height:26px;padding:0 8px;text-align:right;font-size:13px;border-radius:6px;border-color:transparent;background:transparent}
table.tb.v2-pj td input.inp:hover{border-color:var(--line-2)}table.tb.v2-pj td input.inp:focus{border-color:var(--gold);background:var(--surface)}
table.tb.v2-pj td input.inp.ed{border-color:var(--gold);background:var(--gold-soft,#f7efe0);font-weight:650}
table.tb.v2-pj tr.hoje td{background:var(--surface-2)}table.tb.v2-pj tr.hoje td:first-child{font-weight:700;color:var(--gold)}table.tb.v2-pj tr.pass td{color:var(--mut)}
table.tb.v2-pj tfoot td{font-weight:700;border-top:2px solid var(--line);padding:6px 10px}.v2-pj .v2-prev{font-size:10.5px;color:var(--mut);margin:0 0 2px;text-align:right}
.v2-pj-det{margin-top:12px}.v2-pj-det summary{cursor:pointer;font-weight:600;font-size:13px;color:var(--gold);padding:6px 0}
.v2-metas .v2-prev{font-size:11px;color:var(--mut);margin-top:3px;white-space:nowrap}
.v2-alerta{border:1px solid var(--warn);background:var(--warn-soft);border-radius:12px;padding:10px 14px;font-size:13px;margin:12px 0 0}
.v2-alerta.bad{border-color:var(--bad);background:var(--bad-soft)}
/* Trabalho */
.v2-tr{display:grid;grid-template-columns:4px 26px minmax(0,2fr) minmax(0,1.2fr) auto;gap:10px;align-items:center;min-height:38px;padding:0 12px 0 0;border-top:1px solid var(--line);font-size:13px;color:inherit;text-decoration:none}
.v2-tr:first-child{border-top:0}.v2-tr:hover{background:var(--surface-2)}
.v2-tr>.bar{align-self:stretch;background:var(--c)}
.v2-tr .ck{width:18px;height:18px;border-radius:6px;border:1.5px solid var(--line-2);background:none;cursor:pointer;padding:0}
.v2-tr .ck.ok{background:var(--ok);border-color:var(--ok)}
.v2-tr .ti{font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.v2-tr.feita .ti{text-decoration:line-through;color:var(--mut)}
.v2-tr .ti small{font-weight:600;color:var(--mut);margin-left:6px}
.v2-tr .cl{color:var(--mut);font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.v2-tr .qd{font-size:12px;white-space:nowrap;text-align:right;color:var(--mut)}.v2-tr .qd.atr{color:var(--bad);font-weight:700}.v2-tr .qd.hj{color:var(--warn);font-weight:700}
@media (max-width:760px){.v2-tr{grid-template-columns:4px 26px minmax(0,1fr) auto;grid-template-areas:"b k t q" "b k c c";padding:6px 12px 6px 0;row-gap:1px}
 .v2-tr>.bar{grid-area:b}.v2-tr .ck,.v2-tr .ic0{grid-area:k}.v2-tr .ti{grid-area:t}.v2-tr .cl{grid-area:c}.v2-tr .qd{grid-area:q}}
/* Ficha: honorários e área do cliente */
.v2-ficha{margin-top:12px}
.v2-ficha .kv{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px 14px;margin:0 0 12px}
.v2-ficha .kv div{font-size:12px;color:var(--mut)}.v2-ficha .kv b{display:block;font-size:15px;color:var(--txt)}
`;
document.head.appendChild(css);

// ---------- utilidades ----------
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MESES_L = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const hoje = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const mesDe = (iso) => String(iso || '').slice(0, 7);
const rotMes = (m) => MESES[Number(m.slice(5, 7)) - 1] + '/' + m.slice(2, 4);
const rotMesL = (m) => MESES_L[Number(m.slice(5, 7)) - 1] + ' de ' + m.slice(0, 4);
const somaMes = (m, n) => { let y = Number(m.slice(0, 4)), mm = Number(m.slice(5, 7)) - 1 + n; y += Math.floor(mm / 12); mm = ((mm % 12) + 12) % 12; return y + '-' + String(mm + 1).padStart(2, '0'); };
const diasNoMes = (m) => new Date(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 0).getDate();
const dataBR = (iso) => /^\d{4}-\d{2}-\d{2}/.test(iso || '') ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : '—';
const dataCur = (iso) => /^\d{4}-\d{2}-\d{2}/.test(iso || '') ? iso.slice(8, 10) + '/' + iso.slice(5, 7) : '—';
const paraNum = (s) => { if (typeof s === 'number') return s; const t = String(s || '').trim().replace(/[^\d.,-]/g, ''); if (!t) return 0; const v = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t; const n = parseFloat(v); return isFinite(n) ? n : 0; };
const campoNum = (n) => Number(n || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const R = (n) => 'R$ ' + Number(n || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const Rk = (n) => { n = Number(n || 0); const a = Math.abs(n); return a >= 10000 ? (n < 0 ? '−' : '') + 'R$ ' + (a / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil' : R(n); };
const semAc = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const lerArquivo = (f) => new Promise((ok, falha) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result).replace(/^data:[^,]*,/, '')); fr.onerror = () => falha(new Error('Não consegui ler o arquivo.')); fr.readAsDataURL(f); });
const kpi = (rot, val, sub, i) => '<div class="card kpi"><div class="ico">' + ic(i, 's') + '</div><div class="rot">' + rot + '</div><div class="val">' + val + '</div><div class="sub">' + (sub || '&nbsp;') + '</div></div>';

async function chamar(url, acao, d) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ action: acao, token: S.token }, d || {})) });
  let j = null; try { j = await r.json(); } catch (e) {}
  if (j && j.erro === 'sessao') { sair(true); throw new Error('Sua sessão expirou. Entre de novo.'); }
  if (!r.ok || !j || j.ok === false) throw new Error((j && j.erro) || 'Não foi possível falar com o servidor.');
  return j.dados;
}
const apiG = (a, d) => chamar(API_G, a, d);
const apiF = (a, d) => chamar(API_F, a, d);
async function cacheG(chave, acao, forcar) {
  const c = S.cache[chave];
  if (c && !forcar && Date.now() - c.t < 60000) return c.d;
  const d = await apiG(acao); S.cache[chave] = { d, t: Date.now() }; return d;
}

// ---------- fases (as 3 cores do atendimento) ----------
const COR = { whatsapp: ['#3DBE7A', '1º atendimento'], analise: ['#C9A462', 'Diagnóstico, sem contrato'], clientes: ['#6E9BE0', 'Cliente'] };

// =====================================================================
// INÍCIO: notícias do dia + Radar bancário
// =====================================================================
VIEWS.inicio = async (a, forcar) => {
  if (!S.cache.radar) carregando(4);
  let l = [];
  try { l = (await dados('noticias', 'noticias', null, forcar)) || []; } catch (e) { l = []; }
  await VIEWS.radar(a, forcar);
  if (!/^(#\/?(inicio)?)?$/.test(location.hash.split('?')[0])) return;
  $('#tit').textContent = 'Início'; document.title = 'Início · FCE';
  const hr = new Date().getHours(), nome = ((S.eu && S.eu.nome) || 'Fábio').split(' ')[0];
  const dia = (() => { const t = fmtD(new Date(), { weekday: 'long', day: 'numeric', month: 'long' }); return t.charAt(0).toUpperCase() + t.slice(1); })();
  const ord = l.slice().sort((x, y) => (Number(y.relevancia) - Number(x.relevancia)) || (new Date(y.em) - new Date(x.em)));
  const rec = l.slice().sort((x, y) => new Date(y.em) - new Date(x.em));
  const sec = document.createElement('section');
  sec.innerHTML = '<div class="v2-ini-ola"><b>' + (hr < 12 ? 'Bom dia' : hr < 18 ? 'Boa tarde' : 'Boa noite') + ', Dr. ' + esc(nome) + '</b>' + esc(dia) + '</div>' +
    (typeof faixaVermelha === 'function' ? faixaVermelha(rec) : '') +
    '<div class="v2-sec">Notícias do dia<a class="dir" href="#/noticias" style="color:var(--gold)">Ver todas ' + ic('seta', 's') + '</a></div>' +
    (ord.length && typeof cardNt === 'function' ? '<div class="v2-nt-grade">' + ord.slice(0, 6).map((n) => cardNt(n)).join('') + '</div>' : '<div class="card"><div class="v2-vazio">As notícias do dia aparecem aqui às 6h.</div></div>') +
    '<div class="v2-sec">Radar bancário</div>';
  $('#cont').prepend(sec);
};

// =====================================================================
// ATENDIMENTO: todas as conversas em linhas finas, por cor
// =====================================================================
VIEWS.atendimento = async (_, forcar) => {
  titulo('Atendimento', '<a class="btn fant sm" href="#/casos">' + ic('lista', 's') + '<span class="so-desk"> Todos os casos</span></a>');
  if (!S.cache.fases) carregando(4);
  const fz = await dados('fases', 'fases', null, forcar);
  const casos = (fz.casos || []).slice();
  S.atF = S.atF || 'todos';
  const naoLidas = new Set((S.msgs || []).map((m) => m.caso_id));
  const ultimo = (c) => c.ult_in || c.criado || '';
  casos.sort((x, y) => (naoLidas.has(y.id) - naoLidas.has(x.id)) || String(ultimo(y)).localeCompare(String(ultimo(x))));
  const n = (f) => casos.filter((c) => c.fase === f).length;
  const nAcao = casos.filter((c) => (SUBCAT[c.sub] || [])[2]).length;
  let h = '<div class="v2-leg">' + Object.entries(COR).map(([k, v]) => '<span style="--c:' + v[0] + '"><i></i>' + v[1] + '</span>').join('') + '</div>' +
    '<div class="v2-barra"><label class="busca">' + ic('busca', 's') + '<input id="atBusca" placeholder="Buscar nome, cidade ou mensagem" value="' + esc(S.atQ || '') + '" style="border:0;outline:0;background:none;flex:1;min-width:0;font:inherit;color:inherit"></label>' +
    '<div class="v2-chips" id="atChips">' +
    [['todos', 'Todos', '', casos.length], ['whatsapp', COR.whatsapp[1], COR.whatsapp[0], n('whatsapp')], ['analise', 'Diagnóstico', COR.analise[0], n('analise')], ['clientes', 'Clientes', COR.clientes[0], n('clientes')], ['acao', 'Pede ação sua', 'var(--warn)', nAcao]]
      .map(([k, t, c, q]) => '<button data-f="' + k + '" class="' + (S.atF === k ? 'on' : '') + '"' + (c ? ' style="--c:' + c + '"' : '') + '>' + (c ? '<i></i>' : '') + esc(t) + ' <b>' + q + '</b></button>').join('') + '</div></div>' +
    '<div class="v2-lista" id="atLista"></div>';
  $('#cont').innerHTML = h;
  const linha = (c) => {
    const cor = (COR[c.fase] || ['#98A2B3'])[0], s = SUBCAT[c.sub] || ['', '', 0], u = c.ult || {};
    const msg = u.t ? '<em>' + (u.d === 'INBOUND' ? 'Cliente: ' : 'Escritório: ') + '</em>' + esc(String(u.t).replace(/^\[DOCUMENTO LIDO: ([^\]]+)\].*/, 'Documento: $1').replace(/\s*\([A-Z_]+\)$/, '').slice(0, 160)) : '<em>' + esc([c.cidade, c.area ? areaNome(c.area, true) : ''].filter(Boolean).join(' · ')) + '</em>';
    return '<a class="v2-lf' + (naoLidas.has(c.id) ? ' nova' : '') + '" style="--c:' + cor + '" href="#/caso/' + esc(c.id) + '?aba=conversa" title="' + esc(DICA_SUB[c.sub] || '') + '"><span class="bar"></span>' +
      '<span class="nm">' + esc(c.nome || 'Sem nome') + (naoLidas.has(c.id) ? '<span class="dot" title="Mensagem nova"></span>' : '') + '</span>' +
      '<span class="sb' + (s[2] ? ' al' : '') + '">' + esc(s[0] || COR[c.fase][1]) + '</span><span class="ms">' + msg + '</span><span class="qd">' + esc(quando(ultimo(c), true)) + '</span></a>';
  };
  const pintar = () => {
    const q = semAc(S.atQ || '');
    const l = casos.filter((c) => (S.atF === 'todos' || (S.atF === 'acao' ? (SUBCAT[c.sub] || [])[2] : c.fase === S.atF)) &&
      (!q || semAc([c.nome, c.cidade, (c.ult || {}).t].join(' ')).includes(q)));
    $('#atLista').innerHTML = l.length ? l.map(linha).join('') : '<div class="v2-vazio">Nenhuma conversa aqui.</div>';
  };
  pintar();
  $$('#atChips button').forEach((b) => b.onclick = () => { S.atF = b.dataset.f; $$('#atChips button').forEach((x) => x.classList.toggle('on', x === b)); pintar(); });
  $('#atBusca').oninput = (e) => { S.atQ = e.target.value; pintar(); };
  if (typeof badgeMsgs === 'function') badgeMsgs();
};

// =====================================================================
// CLIENTES: lista dos contratados (a ficha é a tela do caso)
// =====================================================================
VIEWS.clientes = async (_, forcar) => {
  titulo('Clientes', '<a class="btn sm" href="#/acessos">' + ic('link', 's') + '<span class="so-desk"> Acessos à Área do Cliente</span></a>');
  if (!S.cache.fases) carregando(4);
  const fz = await dados('fases', 'fases', null, forcar);
  const cl = (fz.casos || []).filter((c) => c.fase === 'clientes').sort((x, y) => String(x.nome || '').localeCompare(String(y.nome || ''), 'pt-BR'));
  const cor = COR.clientes[0];
  let h = '<div class="kpis" style="margin-top:12px">' + kpi('Clientes', num(cl.length), 'contrato assinado', 'pessoa') +
    kpi('Pedem ação sua', num(cl.filter((c) => (SUBCAT[c.sub] || [])[2]).length), 'documentos pendentes', 'alerta') +
    kpi('Com processo', num(cl.filter((c) => c.processo && c.processo.numero).length), 'ajuizados', 'martelo') + '</div>' +
    '<div class="v2-barra"><label class="busca">' + ic('busca', 's') + '<input id="clBusca" placeholder="Buscar cliente" style="border:0;outline:0;background:none;flex:1;min-width:0;font:inherit;color:inherit"></label></div>' +
    '<div class="v2-lista" id="clLista"></div><p class="pp mut" style="margin:10px 2px">Toque no cliente para abrir a ficha: cadastro, bancário, documentos, processos, honorários e Área do Cliente.</p>';
  $('#cont').innerHTML = h;
  const linha = (c) => {
    const s = SUBCAT[c.sub] || ['', '', 0];
    const info = [c.area ? areaNome(c.area, true) : '', c.processo && c.processo.numero ? 'Processo ' + c.processo.numero : '', c.cidade].filter(Boolean).join(' · ');
    return '<a class="v2-lf" style="--c:' + cor + '" href="#/caso/' + esc(c.id) + '?aba=resumo"><span class="bar"></span><span class="nm">' + esc(c.nome || 'Sem nome') + '</span>' +
      '<span class="sb' + (s[2] ? ' al' : '') + '">' + esc(s[0] || 'Cliente') + '</span><span class="ms">' + esc(info) + '</span><span class="qd">' + esc(quando(c.ult_in || c.criado, true)) + '</span></a>';
  };
  const pintar = (q) => { q = semAc(q || ''); const l = cl.filter((c) => !q || semAc(c.nome + ' ' + (c.cidade || '')).includes(q)); $('#clLista').innerHTML = l.length ? l.map(linha).join('') : '<div class="v2-vazio">Nenhum cliente contratado ainda.</div>'; };
  pintar(''); $('#clBusca').oninput = (e) => pintar(e.target.value);
};

// ---------- Ficha do cliente: abas "Honorários" e "Área do cliente" ----------
ABAS.honor = () => '<div id="abaHonor" class="v2-ficha"><div class="esq" style="height:160px"></div></div>';
ABAS.area = () => '<div id="abaArea" class="v2-ficha"><div class="esq" style="height:140px"></div></div>';
{
  const antes = ligarAba;
  ligarAba = function (k, c) { antes(k, c); if (k === 'honor') carregarHonorarios(c); if (k === 'area') carregarArea(c); };
}
async function carregarHonorarios(c, forcar) {
  const box = $('#abaHonor'); if (!box) return;
  let g; try { g = await cacheG('gestao', 'gestao', forcar); } catch (e) { box.innerHTML = '<div class="card"><div class="v2-vazio">' + esc(e.message) + '</div></div>'; return; }
  if (!$('#abaHonor')) return;
  const ct = (g.contratos || []).find((x) => x.caso_id === c.id) || (g.contratos || []).find((x) => semAc(x.cliente_nome) === semAc(c.nome));
  const ps = ct ? (ct.parcelas || []) : [], ex = ct ? (ct.exito || []) : [];
  const tot = ps.reduce((t, p) => t + Number(p.valor || 0), 0), rec = ps.filter((p) => p.status === 'recebido').reduce((t, p) => t + Number(p.valor || 0), 0);
  const atr = ps.filter((p) => p.status !== 'recebido' && p.venc < hoje()).reduce((t, p) => t + Number(p.valor || 0), 0);
  let h = '<div class="card"><div class="cab"><h2>' + ic('din', 's') + ' Honorários</h2>' + (ct ? '<a class="btn sm" style="margin-left:auto" href="#/fluxo/' + esc(ct.id) + '">Editar</a>' : '') + '</div><div class="corpo">';
  if (ct) {
    h += '<div class="kv"><div>Contratado<b>' + R(tot) + '</b></div><div>Recebido<b style="color:var(--ok)">' + R(rec) + '</b></div><div>A receber<b>' + R(tot - rec) + '</b></div><div>Em atraso<b style="color:' + (atr ? 'var(--bad)' : 'inherit') + '">' + R(atr) + '</b></div></div>' +
      (ct.descricao ? '<p class="pq mut" style="margin:0 0 10px">' + esc(ct.descricao) + '</p>' : '') +
      '<div class="v2-lista">' + ps.map((p) => '<div class="v2-tr" style="--c:' + (p.status === 'recebido' ? 'var(--ok)' : p.venc < hoje() ? 'var(--bad)' : 'var(--gold-2)') + '"><span class="bar"></span><span class="ic0"></span><span class="ti">' + esc(p.desc) + '</span><span class="cl">' + R(p.valor) + '</span><span class="qd' + (p.status !== 'recebido' && p.venc < hoje() ? ' atr' : '') + '">' + (p.status === 'recebido' ? 'recebido ' + dataCur(p.recebido_em || p.venc) : 'vence ' + dataBR(p.venc)) + '</span></div>').join('') + '</div>' +
      (ex.length ? '<div class="v2-sec">Êxito e sucumbência</div><div class="v2-lista">' + ex.map((e) => '<div class="v2-tr" style="--c:var(--info)"><span class="bar"></span><span class="ic0"></span><span class="ti">' + esc(e.tipo === 'sucumbencia' ? 'Sucumbência' : 'Êxito') + ' <small>' + esc(e.desc || '') + '</small></span><span class="cl">' + (Number(e.valor) ? R(e.valor) + ' (estimado)' : 'valor a estimar') + '</span><span class="qd">' + (e.forma === 'parcelado' && Number(e.n) > 1 ? e.n + '× a partir de ' : '') + (e.data ? dataBR(e.data) : e.previsao ? rotMes(e.previsao) : 'sem data') + '</span></div>').join('') + '</div>' : '');
  } else h += '<div class="v2-vazio" style="padding:10px 0 16px">Os honorários deste cliente ainda não estão nas receitas.</div>';
  h += '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><button class="btn pri" id="hnPdf">' + ic('doc', 's') + ' Anexar contrato assinado (PDF)</button><button class="btn" id="hnZap">' + ic('caneta', 's') + ' Ler o contrato assinado no ZapSign</button></div>' +
    '<p class="pp mut" style="margin:8px 0 0">A IA lê o contrato e lança os honorários fixos nas receitas da Gestão, nos dias de cada recebimento. Contratos assinados pelo ZapSign entram sozinhos.</p></div></div>';
  box.innerHTML = h;
  const lancar = async (btn, arquivo, nome) => {
    const orig = btn.innerHTML; btn.disabled = true; btn.innerHTML = ic('att', 's gira') + ' Lendo o contrato…';
    try {
      const d = await apiG('contrato_pdf', { caso_id: c.id, arquivo: arquivo || '', nome: nome || '' });
      toast('Lançado nas receitas: ' + d.resumo + '.');
      if ((d.pendencias || []).length) setTimeout(() => toast('Confira: ' + d.pendencias[0], true), 2500);
      delete S.cache.gestao; carregarHonorarios(c, true);
    } catch (e) { toast(e.message, true); btn.disabled = false; btn.innerHTML = orig; }
  };
  $('#hnPdf').onclick = (ev) => {
    const b = ev.currentTarget, inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/pdf,.pdf';
    inp.onchange = async () => { const f = inp.files && inp.files[0]; if (!f) return; if (f.size > 10 * 1048576) return toast('O PDF passa de 10 MB.', true); lancar(b, await lerArquivo(f), f.name); };
    inp.click();
  };
  $('#hnZap').onclick = (ev) => lancar(ev.currentTarget, '', '');
}
async function carregarArea(c) {
  const box = $('#abaArea'); if (!box) return;
  const A = window.fceAcessos;
  if (!A) { box.innerHTML = '<div class="card"><div class="v2-vazio">Abra a aba Acessos para gerenciar.</div></div>'; return; }
  let l = []; try { l = await A.admin('listar'); } catch (e) { box.innerHTML = '<div class="card"><div class="v2-vazio">' + esc(e.message) + '</div></div>'; return; }
  if (!$('#abaArea')) return;
  const n = semAc(c.nome), p2 = n.split(' ').slice(0, 2).join(' ');
  const a = l.find((x) => semAc(x.nome) === n) || l.find((x) => n.split(' ').length > 1 && semAc(x.nome).split(' ').slice(0, 2).join(' ') === p2);
  let h = '<div class="card"><div class="cab"><h2>' + ic('link', 's') + ' Área do Cliente</h2><a class="btn sm fant" style="margin-left:auto" href="https://fceadvogados.com.br/cliente/" target="_blank" rel="noopener">Abrir o site</a></div><div class="corpo">';
  if (a) {
    h += '<div class="kv"><div>Login<b style="font-family:ui-monospace,Menlo,monospace">' + esc(a.login) + '</b></div><div>Situação<b style="color:var(--' + (a.ativo ? 'ok' : 'bad') + ')">' + (a.ativo ? 'Ativo' : 'Desativado') + '</b></div><div>Último acesso<b>' + (a.ultimo_acesso ? esc(fmtD(a.ultimo_acesso, { day: '2-digit', month: '2-digit', year: 'numeric' })) : 'nunca entrou') + '</b></div><div>Documentos na página<b>' + num(a.docs || 0) + '</b></div></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn pri" href="#/acessos/' + esc(a.id) + '">' + ic('caneta', 's') + ' Editar a página do cliente</a><button class="btn" id="arSenha">Gerar nova senha</button></div>' +
      '<p class="pp mut" style="margin:10px 0 0">Na página ficam o contrato de honorários assinado, os boletos (aba Pagamentos), a fase do caso e os processos. O cliente pode trocar a senha depois de entrar.</p>';
  } else {
    h += '<div class="v2-vazio" style="padding:6px 0 14px">' + esc(c.nome) + ' ainda não tem login na Área do Cliente.</div><button class="btn pri" id="arCriar">' + ic('pessoa', 's') + ' Gerar login e senha</button>' +
      '<p class="pp mut" style="margin:10px 0 0">O login é sugerido pelo nome e a senha é gerada pelo sistema. Ela aparece uma única vez, com a mensagem pronta para você mandar ao cliente; ele pode trocá-la depois.</p>';
  }
  box.innerHTML = h + '</div></div>';
  const bc = $('#arCriar'); if (bc) bc.onclick = async () => { try { const r = await A.novoAcesso({ nome: c.nome, fone: c.telefone || '' }); if (!r) return; await A.mostrarCredenciais(r.d, r.fone, 'Acesso criado'); carregarArea(c); } catch (e) { toast(e.message, true); } };
  const bs = $('#arSenha'); if (bs) bs.onclick = async () => {
    if (!(await confirmar('Gerar nova senha?', 'A senha atual de ' + a.nome + ' deixa de valer. A nova aparece só desta vez.', 'Gerar nova senha', true))) return;
    try { const d = await A.admin('nova_senha', { id: a.id }); await A.mostrarCredenciais(d, c.telefone || '', 'Nova senha'); } catch (e) { toast(e.message, true); }
  };
}

// =====================================================================
// GESTÃO: planilha de receitas e despesas até dez/2027
// =====================================================================
const CAT_D = { FERRAMENTAS: 'Ferramentas e sistemas', MARKETING: 'Marketing e anúncios', IMPOSTOS: 'Impostos e taxas', PROFISSIONAIS: 'Profissionais', TELEFONIA: 'Telefonia e WhatsApp', SITE: 'Site e domínio', FINANCEIRO: 'Tarifas financeiras', ESCRITORIO: 'Escritório', PESSOAL: 'Pessoal', OUTROS: 'Outros' };
const CAT_R = { HONORARIOS: 'Honorários fixos', EXITO: 'Êxito', SUCUMBENCIA: 'Sucumbência', CONSULTAS: 'Consultas', OUTRAS: 'Outras receitas' };
const PERIODO = { MENSAL: 1, TRIMESTRAL: 3, SEMESTRAL: 6, ANUAL: 12 };

function montarLinhas(g, ini) {
  const L = [], fimData = FIM + '-31';
  const lancRef = {}; (g.lanc || []).forEach((l) => { if (l.ref) lancRef[l.ref] = l; });
  const asaas = {}; (g.asaas || []).forEach((a) => { if (a.proposta_id) asaas[a.proposta_id] = a; });
  // 1) honorários dos contratos
  (g.contratos || []).forEach((c) => {
    const as = c.proposta_id ? asaas[c.proposta_id] : null, pagos = new Set(((as && as.pagos) || []).map(String));
    (c.parcelas || []).forEach((p, i) => {
      let rec = p.status === 'recebido';
      const bi = Number((/^b(\d+)-0$/.exec(p.k || '') || [])[1]);
      if (!rec && as && Array.isArray(as.pagamentos) && isFinite(bi) && as.pagamentos[bi] && pagos.has(String(as.pagamentos[bi].id))) rec = true;
      L.push({ data: rec ? (p.recebido_em || p.venc) : p.venc, tipo: 'r', valor: Number(p.valor || 0), desc: c.cliente_nome + ' · ' + p.desc, cat: CAT_R.HONORARIOS, st: rec ? 'realizado' : 'previsto', fonte: 'parcela', c, p, asaas: rec && p.status !== 'recebido' });
    });
    (c.exito || []).forEach((e) => {
      const d = e.data || (e.previsao ? e.previsao + '-15' : '');
      // 07/12/2026: êxito/sucumbência parcelado vira uma receita por parcela (fluxo.js: fceExitoParcelas)
      const lista = window.fceExitoParcelas ? window.fceExitoParcelas(e) : (d && Number(e.valor) ? [{ data: e.status === 'recebido' ? (e.recebido_em || d) : d, valor: Number(e.valor), rec: e.status === 'recebido' }] : []);
      lista.forEach((q, qi) => {
      if (!q.data || !Number(q.valor)) return;
      L.push({ qi, qn: lista.length, data: q.data, tipo: 'r', valor: Number(q.valor), desc: c.cliente_nome + ' · ' + (e.desc || (e.tipo === 'sucumbencia' ? 'Sucumbência' : 'Êxito')) + (lista.length > 1 ? ' (' + (qi + 1) + '/' + lista.length + ')' : ''), cat: e.tipo === 'sucumbencia' ? CAT_R.SUCUMBENCIA : CAT_R.EXITO, st: q.rec ? 'realizado' : 'previsto', fonte: 'exito', c, e, estimado: true });
      });
    });
  });
  // 2) consultas pagas (Asaas)
  (g.consultas || []).forEach((k) => { if (k.pago_em) L.push({ data: k.pago_em, tipo: 'r', valor: Number(k.valor || 0), desc: 'Consulta · ' + (k.nome || 'cliente'), cat: CAT_R.CONSULTAS, st: 'realizado', fonte: 'consulta', caso_id: k.caso_id }); });
  // 3) despesas fixas (repetem até dez/2027)
  const semValor = [];
  (g.despesas || []).forEach((d) => {
    const per = PERIODO[d.periodicidade], dia = Math.max(1, Math.min(31, Number(d.dia) || 10));
    const ocorr = [];
    if (d.periodicidade === 'UNICA') ocorr.push(d.inicio);
    else if (per || d.periodicidade === 'VARIAVEL') {
      const p0 = mesDe(d.inicio || hoje()); const passo = per || 1;
      for (let m = p0; m <= FIM; m = somaMes(m, passo)) if (m >= ini) ocorr.push(m + '-' + String(Math.min(dia, diasNoMes(m))).padStart(2, '0'));
    }
    let algum = false;
    ocorr.forEach((data) => {
      const ref = 'desp:' + d.id + ':' + mesDe(data), o = lancRef[ref];
      if (o && o.status === 'cancelado') return;
      const valor = o ? Number(o.valor) : (d.valor == null ? null : Number(d.valor));
      if (valor == null || (!o && valor === 0)) return;
      algum = true;
      L.push({ data: o ? String(o.data).slice(0, 10) : data, tipo: 'd', valor, desc: d.nome, cat: CAT_D[d.categoria] || d.categoria || 'Outros', st: o ? o.status : 'previsto', fonte: 'despesa', ref, d, o });
    });
    if (!algum && d.valor == null && d.periodicidade !== 'VARIAVEL') semValor.push(d.nome);
  });
  // 4) lançamentos avulsos
  (g.lanc || []).forEach((l) => { if (!l.ref && l.status !== 'cancelado') L.push({ data: String(l.data).slice(0, 10), tipo: l.tipo === 'receita' ? 'r' : 'd', valor: Number(l.valor || 0), desc: l.descricao || (l.tipo === 'receita' ? 'Receita' : 'Despesa'), cat: l.categoria || (l.tipo === 'receita' ? CAT_R.OUTRAS : 'Outros'), st: l.status, fonte: 'avulso', l }); });
  const vis = L.filter((x) => x.data && x.data >= ini + '-01' && x.data <= fimData).sort((a, b) => a.data.localeCompare(b.data) || (a.tipo === b.tipo ? 0 : a.tipo === 'r' ? -1 : 1));
  // saldos: do dia (caixa acumulado), do mês e do ano (resultado acumulado no período)
  let caixa = Number((g.metas || {}).saldo_inicial || 0), mesA = '', anoA = '', sm = 0, sa = 0;
  vis.forEach((x, i) => {
    const m = mesDe(x.data), a = x.data.slice(0, 4), v = x.tipo === 'r' ? x.valor : -x.valor;
    if (m !== mesA) { mesA = m; sm = 0; } if (a !== anoA) { anoA = a; sa = 0; }
    caixa += v; sm += v; sa += v;
    x.caixa = caixa; x.sm = sm; x.sa = sa;
    x.fimDia = !vis[i + 1] || vis[i + 1].data !== x.data;
  });
  return { L: vis, todas: L, semValor };
}
// 06/12/2026: metas por tipo (honorários fixos, êxito, sucumbência) e despesas, gravadas como "AAAA-MM:fixos" etc.
// Sem metas por tipo, vale a meta antiga do mês (ou a padrão), tratada como honorários fixos.
const MCATS = [['fixos', 'Honorários fixos'], ['exito', 'Honorários de êxito'], ['sucumb', 'Honorários sucumbenciais']];
function metaMes(metas, k, padrao) {
  const M = metas || {}, num = (v) => (v === undefined || v === null || v === '' ? null : Number(v));
  const f = num(M[k + ':fixos']), e = num(M[k + ':exito']), s = num(M[k + ':sucumb']), d = num(M[k + ':desp']);
  const porTipo = f !== null || e !== null || s !== null;
  const antiga = Number(M[k] != null ? M[k] : padrao || 0);
  return { porTipo, fixos: porTipo ? (f || 0) : antiga, exito: e || 0, sucumb: s || 0, desp: d, total: porTipo ? (f || 0) + (e || 0) + (s || 0) : antiga };
}
function porMes(L, metas, padrao, ini) {
  const m = {};
  for (let k = ini; k <= FIM; k = somaMes(k, 1)) { const mt = metaMes(metas, k, padrao); m[k] = { r: 0, d: 0, rr: 0, dr: 0, rf: 0, re: 0, rs: 0, ro: 0, meta: mt.total, mt }; }
  L.forEach((x) => {
    const k = mesDe(x.data); if (!m[k]) return;
    if (x.tipo === 'r') {
      m[k].r += x.valor; if (x.st === 'realizado') m[k].rr += x.valor;
      if (x.cat === CAT_R.HONORARIOS) m[k].rf += x.valor; else if (x.cat === CAT_R.EXITO) m[k].re += x.valor; else if (x.cat === CAT_R.SUCUMBENCIA) m[k].rs += x.valor; else m[k].ro += x.valor;
    } else { m[k].d += x.valor; if (x.st === 'realizado') m[k].dr += x.valor; }
  });
  return m;
}

VIEWS.gestao = async (_, forcar) => {
  titulo('Gestão', '<button class="btn sm" id="gExp">' + ic('baixar', 's') + '<span class="so-desk"> Exportar</span></button><button class="btn pri sm" id="gNovo">+<span class="so-desk"> Lançamento</span></button>');
  if (!S.cache.gestao) carregando(5);
  const g = await cacheG('gestao', 'gestao', forcar);
  S.gVis = S.gVis || 'planilha'; S.gIni = S.gIni || mesDe(hoje()); S.gTipo = S.gTipo || 'todos';
  const ini = S.gIni, mHoje = mesDe(hoje()), padrao = Number(g.meta_padrao || 40000);
  const { L, semValor } = montarLinhas(g, ini);
  const PM = porMes(L, g.metas, padrao, ini);
  const x = PM[mHoje] || { r: 0, d: 0, rr: 0, meta: padrao };
  const fimSaldo = L.length ? L[L.length - 1].caixa : Number((g.metas || {}).saldo_inicial || 0);
  const minimo = L.filter((l) => l.data >= hoje()).reduce((a, l) => (!a || l.caixa < a.caixa ? l : a), null);
  const atrasado = L.filter((l) => l.tipo === 'r' && l.st === 'previsto' && l.fonte === 'parcela' && l.data < hoje()).reduce((t, l) => t + l.valor, 0);
  let h = '<div class="kpis" style="margin-top:12px">' +
    kpi('Meta do mês', Math.round(100 * x.r / Math.max(1, x.meta)) + '%', Rk(x.r) + ' previstos de ' + Rk(x.meta), 'grafico') +
    kpi('Receitas do mês', Rk(x.r), Rk(x.rr) + ' já recebidos', 'din') +
    kpi('Despesas do mês', Rk(x.d), 'fixas e avulsas', 'recibo') +
    kpi('Resultado do mês', '<span style="color:var(--' + (x.r - x.d >= 0 ? 'ok' : 'bad') + ')">' + Rk(x.r - x.d) + '</span>', 'receitas − despesas', 'balanca') +
    kpi('Saldo em dez/2027', '<span style="color:var(--' + (fimSaldo >= 0 ? 'ok' : 'bad') + ')">' + Rk(fimSaldo) + '</span>', 'projetado', 'relogio') +
    kpi('A receber em atraso', '<span style="color:var(--' + (atrasado ? 'bad' : 'ok') + ')">' + Rk(atrasado) + '</span>', atrasado ? 'cobrar' : 'nada em atraso', 'alerta') + '</div>';
  if (minimo && minimo.caixa < 0) h += '<div class="v2-alerta bad">' + ic('alerta', 's') + ' O caixa projetado fica negativo em <b>' + dataBR(minimo.data) + '</b> (' + R(minimo.caixa) + '). Antecipe recebimentos ou adie despesas.</div>';
  if (semValor.length) h += '<div class="v2-alerta">' + ic('alerta', 's') + ' ' + semValor.length + ' despesa(s) fixa(s) sem valor ficam fora da planilha: ' + esc(semValor.slice(0, 8).join(', ')) + (semValor.length > 8 ? '…' : '') + '. <a href="#/despesas" style="color:var(--gold);font-weight:650">Preencher em Despesas fixas</a></div>';
  // gráfico mês a mês
  const ms = Object.keys(PM), topo = Math.max(1, ...ms.map((k) => Math.max(PM[k].r, PM[k].d, PM[k].meta))) * 1.1;
  let gBaixo = '<div class="card" style="margin-top:14px"><div class="cab"><h2>Receitas × despesas até dez/2027</h2></div><div class="corpo"><div class="v2-graf"><div class="v2-bars">' +
    ms.map((k) => { const p = PM[k], pc = p.meta ? Math.round(100 * p.r / p.meta) : 0; return '<div class="c' + (k === mHoje ? ' hoje' : '') + '" title="' + rotMesL(k) + ': receitas ' + R(p.r) + ' · despesas ' + R(p.d) + ' · meta ' + R(p.meta) + '"><div class="pc' + (pc >= 100 ? ' ok' : '') + '">' + pc + '%</div><div class="par" style="position:relative"><i class="r" style="height:' + (p.r ? Math.max(3, Math.round(150 * p.r / topo)) : 0) + 'px"></i><i class="d" style="height:' + (p.d ? Math.max(3, Math.round(150 * p.d / topo)) : 0) + 'px"></i>' + (p.meta ? '<span class="mt" style="bottom:' + Math.round(150 * p.meta / topo) + 'px"></span>' : '') + '</div><div class="m">' + rotMes(k) + '</div></div>'; }).join('') +
    '</div></div><div class="legenda" style="margin-top:8px"><span><i style="background:var(--ok)"></i>Receitas</span><span><i style="background:var(--bad)"></i>Despesas</span><span><i style="background:var(--gold)"></i>Meta (% acima da barra)</span></div></div></div>';
  // despesas por categoria (próximos 12 meses)
  const lim = somaMes(mHoje, 12), cats = {};
  L.filter((l) => l.tipo === 'd' && mesDe(l.data) >= mHoje && mesDe(l.data) < lim).forEach((l) => { cats[l.cat] = (cats[l.cat] || 0) + l.valor; });
  const cl = Object.entries(cats).sort((a, b) => b[1] - a[1]), cmax = cl.length ? cl[0][1] : 1;
  if (cl.length) gBaixo += '<div class="card" style="margin-top:14px"><div class="cab"><h2>Despesas por categoria · próximos 12 meses</h2></div><div class="corpo"><div class="v2-cat">' + cl.map(([k, v]) => '<span>' + esc(k) + '</span><span class="b"><i style="width:' + Math.round(100 * v / cmax) + '%"></i></span><b>' + R(v) + '</b>').join('') + '</div></div></div>';
  // seletor de visão
  h += '<div class="v2-barra" style="margin-top:18px"><div class="v2-seg" id="gVis">' + [['planilha', 'Planilha'], ['calendario', 'Calendário'], ['metas', 'Metas']].map(([k, t]) => '<button data-v="' + k + '" class="' + (S.gVis === k ? 'on' : '') + '">' + t + '</button>').join('') + '</div>' +
    '<span style="margin-left:auto;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><label class="pp mut" for="gIni">Desde</label><select class="sel" id="gIni" style="width:auto;height:34px">' + [mHoje, somaMes(mHoje, -3), somaMes(mHoje, -6), '2026-01'].filter((v, i, a) => a.indexOf(v) === i).map((m) => '<option value="' + m + '"' + (m === ini ? ' selected' : '') + '>' + rotMesL(m) + '</option>').join('') + '</select>' +
    '<label class="pp mut" for="gSaldo">Saldo em caixa no início</label><input class="inp" id="gSaldo" inputmode="decimal" style="width:130px;height:34px" value="' + campoNum((g.metas || {}).saldo_inicial || 0) + '"></span></div><div id="gCorpo"></div>' +
    '<p class="pp mut" style="margin:10px 2px">Honorários dos contratos entram sozinhos quando o contrato é assinado (ou anexado na ficha do cliente); recebimentos do Asaas aparecem como realizados. Despesas fixas se repetem até dez/2027: toque na linha para informar o valor pago ou marcar como paga. ' +
    '<a href="#/despesas" style="color:var(--gold);font-weight:600">Despesas</a> · <a href="#/fluxo" style="color:var(--gold);font-weight:600">Contratos e sucumbência</a></p>';
  // gráfico e categorias ficam abaixo da planilha (08/12/2026)
  $('#cont').innerHTML = h + gBaixo;
  const corpo = () => { if (S.gVis === 'calendario') pintarCal(L); else if (S.gVis === 'metas') pintarMetas(PM, padrao); else pintarPlanilha(L, PM); };
  corpo();
  $$('#gVis button').forEach((b) => b.onclick = () => { S.gVis = b.dataset.v; $$('#gVis button').forEach((z) => z.classList.toggle('on', z === b)); corpo(); });
  $('#gIni').onchange = (e) => { S.gIni = e.target.value; VIEWS.gestao(); };
  $('#gSaldo').onchange = async (e) => { try { await apiG('meta_salvar', { mes: 'saldo_inicial', valor: paraNum(e.target.value).toFixed(2) }); delete S.cache.gestao; toast('Saldo inicial salvo.'); VIEWS.gestao(null, true); } catch (er) { toast(er.message, true); } };
  $('#gNovo').onclick = () => editarLanc({ tipo: 'despesa', data: hoje(), status: 'previsto' });
  $('#gExp').onclick = () => exportar(L);
};
const recarregarG = async () => { delete S.cache.gestao; await VIEWS.gestao(null, true); };

function pintarPlanilha(L, PM) {
  const tipo = S.gTipo;
  let h = '<div class="v2-barra" style="margin-top:0"><div class="v2-chips" id="gTipo">' + [['todos', 'Tudo'], ['r', 'Receitas'], ['d', 'Despesas'], ['prev', 'Só previstos']].map(([k, t]) => '<button data-t="' + k + '" class="' + (tipo === k ? 'on' : '') + '">' + t + '</button>').join('') + '</div></div>' +
    '<div class="v2-pl-wrap"><table class="v2-pl"><thead><tr><th class="l">Data</th><th class="l">Descrição</th><th class="l">Categoria</th><th>Pago</th><th>Receita</th><th>Despesa</th><th>Saldo do dia</th><th>Saldo do mês</th><th>Saldo do ano</th></tr></thead><tbody>';
  let mesA = '', n = 0;
  L.forEach((x, i) => {
    const m = mesDe(x.data);
    if (m !== mesA) { mesA = m; const p = PM[m] || { r: 0, d: 0, meta: 0 }; h += '<tr class="mes"><td colspan="9">' + rotMesL(m).replace(/^\w/, (c) => c.toUpperCase()) + '<span>Receitas ' + R(p.r) + '</span><span>Despesas ' + R(p.d) + '</span><span>Resultado ' + R(p.r - p.d) + '</span>' + (p.meta ? '<span>Meta ' + R(p.meta) + ' (' + Math.round(100 * p.r / p.meta) + '%)</span>' : '') + '</td></tr>'; }
    if ((tipo === 'r' || tipo === 'd') && x.tipo !== tipo) return;
    if (tipo === 'prev' && x.st === 'realizado') return;
    n++;
    const pode = x.fonte !== 'consulta';
    h += '<tr class="lin' + (x.st === 'previsto' ? ' pv' : '') + '" data-i="' + i + '"><td class="l">' + dataCur(x.data) + '</td><td class="l ds" title="' + esc(x.desc) + '">' + esc(x.desc) + (x.estimado ? '<span class="tg">estimado</span>' : '') + (x.asaas ? '<span class="tg">Asaas</span>' : '') + '</td><td class="l">' + esc(x.cat) + '</td>' +
      '<td>' + (pode ? '<span class="st' + (x.st === 'realizado' ? ' ok' : '') + '" data-st="' + i + '" title="' + (x.st === 'realizado' ? 'Pago/recebido' : 'Marcar como pago/recebido') + '"></span>' : ic('check', 's')) + '</td>' +
      '<td class="rc">' + (x.tipo === 'r' ? R(x.valor) : '') + '</td><td class="dp">' + (x.tipo === 'd' ? R(x.valor) : '') + '</td>' +
      '<td class="sd' + (x.caixa < 0 ? ' neg' : '') + '">' + (x.fimDia ? R(x.caixa) : '') + '</td><td class="sd' + (x.sm < 0 ? ' neg' : '') + '">' + (x.fimDia ? R(x.sm) : '') + '</td><td class="sd' + (x.sa < 0 ? ' neg' : '') + '">' + (x.fimDia ? R(x.sa) : '') + '</td></tr>';
  });
  if (!n) h += '<tr><td colspan="9" class="l" style="padding:20px;color:var(--mut)">Nenhum lançamento neste período.</td></tr>';
  $('#gCorpo').innerHTML = h + '</tbody></table></div>';
  $$('#gTipo button').forEach((b) => b.onclick = () => { S.gTipo = b.dataset.t; pintarPlanilha(L, PM); });
  $$('#gCorpo [data-st]').forEach((el) => el.onclick = (ev) => { ev.stopPropagation(); alternar(L[Number(el.dataset.st)]); });
  $$('#gCorpo tr.lin').forEach((tr) => tr.onclick = () => abrirLinha(L[Number(tr.dataset.i)]));
}
async function salvarContratoF(c) {
  await apiF('salvar', { id: c.id, cliente_id: c.cliente_id || '', cliente_nome: c.cliente_nome, descricao: c.descricao || '', acesso_id: c.acesso_id || '', plano: c.plano || [], parcelas: c.parcelas || [], exito: c.exito || [] });
}
async function alternar(x) {
  if (!x) return;
  const feito = x.st !== 'realizado';
  try {
    if (x.fonte === 'parcela') { const p = x.c.parcelas.find((z) => z.k === x.p.k); if (feito) { p.status = 'recebido'; p.recebido_em = p.recebido_em || (x.data <= hoje() ? x.data : hoje()); } else { p.status = 'pendente'; delete p.recebido_em; } await salvarContratoF(x.c); }
    else if (x.fonte === 'exito' && x.e.forma === 'parcelado' && x.qn > 1) {
      // parcelado: marca/desmarca a parcela e as anteriores (rec_n); todas recebidas = recebido
      const ate = feito ? x.qi + 1 : x.qi;
      x.e.rec_n = ate; if (ate >= x.qn) { x.e.status = 'recebido'; x.e.recebido_em = x.e.recebido_em || hoje(); } else { x.e.status = 'previsto'; delete x.e.recebido_em; }
      await salvarContratoF(x.c);
    }
    else if (x.fonte === 'exito') { x.e.status = feito ? 'recebido' : 'previsto'; if (feito) x.e.recebido_em = hoje(); else delete x.e.recebido_em; await salvarContratoF(x.c); }
    else if (x.fonte === 'despesa') await apiG('lanc_salvar', { ref: x.ref, tipo: 'despesa', data: x.data, valor: x.valor, descricao: x.desc, categoria: x.d.categoria, status: feito ? 'realizado' : 'previsto' });
    else if (x.fonte === 'avulso') await apiG('lanc_salvar', { id: x.l.id, tipo: x.l.tipo, data: x.data, valor: x.valor, descricao: x.l.descricao || '', categoria: x.l.categoria || '', status: feito ? 'realizado' : 'previsto', obs: x.l.obs || '' });
    else return;
    toast(feito ? (x.tipo === 'r' ? 'Marcado como recebido.' : 'Marcado como pago.') : 'Voltou para previsto.');
    recarregarG();
  } catch (e) { toast(e.message, true); }
}
function abrirLinha(x) {
  if (!x) return;
  if (x.fonte === 'parcela' || x.fonte === 'exito') { location.hash = '#/fluxo/' + x.c.id; return; }
  if (x.fonte === 'consulta') { if (x.caso_id) location.hash = '#/caso/' + x.caso_id; return; }
  if (x.fonte === 'despesa') return editarOcorrencia(x);
  if (x.fonte === 'avulso') return editarLanc(Object.assign({}, x.l, { data: x.data }));
}
async function editarOcorrencia(x) {
  const r = await modal({ titulo: x.desc + ' · ' + rotMesL(mesDe(x.data)), corpo:
    '<p class="pq mut" style="margin:0 0 12px">Despesa fixa (' + esc(x.cat) + '). Ajuste só este mês: o valor pago, a data ou marque que não houve.</p>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div><label class="pq mut">Valor (R$)</label><input class="inp" id="ocV" inputmode="decimal" style="margin-top:6px" value="' + campoNum(x.valor) + '"></div>' +
    '<div><label class="pq mut">Data</label><input class="inp" id="ocD" type="date" style="margin-top:6px" value="' + esc(x.data) + '"></div></div>' +
    '<label class="pq" style="display:flex;gap:8px;align-items:center;margin-top:12px"><input type="checkbox" id="ocP"' + (x.st === 'realizado' ? ' checked' : '') + '> Já foi paga</label>',
    botoes: [{ t: 'Não houve neste mês', c: 'fant', v: 'cancelar' }].concat(x.o ? [{ t: 'Voltar ao padrão', c: 'fant', v: 'padrao' }] : []).concat([{ t: 'Fechar', c: 'fant', v: null }, { t: 'Salvar', c: 'pri', v: (m) => ({ valor: paraNum($('#ocV', m).value), data: $('#ocD', m).value || x.data, pago: $('#ocP', m).checked }) }]) });
  if (!r) return;
  try {
    if (r === 'padrao') await apiG('lanc_excluir', { ref: x.ref });
    else if (r === 'cancelar') await apiG('lanc_salvar', { ref: x.ref, tipo: 'despesa', data: x.data, valor: x.valor, descricao: x.desc, categoria: x.d.categoria, status: 'cancelado' });
    else await apiG('lanc_salvar', { ref: x.ref, tipo: 'despesa', data: r.data, valor: r.valor, descricao: x.desc, categoria: x.d.categoria, status: r.pago ? 'realizado' : 'previsto' });
    toast('Despesa atualizada.'); recarregarG();
  } catch (e) { toast(e.message, true); }
}
async function editarLanc(l) {
  const ehR = l.tipo === 'receita';
  const opts = (sel) => Object.values(Object.assign({}, CAT_R, CAT_D)).map((v) => '<option' + (v === sel ? ' selected' : '') + '>' + esc(v) + '</option>').join('');
  const r = await modal({ titulo: l.id ? 'Editar lançamento' : 'Novo lançamento', corpo:
    '<div class="v2-seg" id="lnT" style="margin-bottom:12px"><button data-t="receita" class="' + (ehR ? 'on' : '') + '">Receita</button><button data-t="despesa" class="' + (!ehR ? 'on' : '') + '">Despesa</button></div>' +
    '<label class="pq mut">Descrição</label><input class="inp" id="lnDs" style="margin:6px 0 12px" value="' + esc(l.descricao || '') + '" placeholder="Ex.: Honorários de acordo, compra de computador">' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div><label class="pq mut">Valor (R$)</label><input class="inp" id="lnV" inputmode="decimal" style="margin-top:6px" value="' + (l.valor != null ? campoNum(l.valor) : '') + '"></div>' +
    '<div><label class="pq mut">Data</label><input class="inp" id="lnD" type="date" style="margin-top:6px" value="' + esc(String(l.data || hoje()).slice(0, 10)) + '"></div></div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px"><div><label class="pq mut">Categoria</label><select class="sel" id="lnC" style="margin-top:6px">' + opts(l.categoria || (ehR ? CAT_R.OUTRAS : CAT_D.OUTROS)) + '</select></div>' +
    '<div><label class="pq mut">Situação</label><select class="sel" id="lnS" style="margin-top:6px"><option value="previsto"' + (l.status !== 'realizado' ? ' selected' : '') + '>Previsto</option><option value="realizado"' + (l.status === 'realizado' ? ' selected' : '') + '>Pago / recebido</option></select></div></div>' +
    '<label class="pq mut" style="display:block;margin-top:12px">Repetir</label><select class="sel" id="lnR" style="margin-top:6px"' + (l.id ? ' disabled' : '') + '><option value="0">Não repetir</option><option value="1">Todo mês até dez/2027</option></select>',
    botoes: (l.id ? [{ t: 'Excluir', c: 'fant', v: 'excluir' }] : []).concat([{ t: 'Cancelar', c: 'fant', v: null }, { t: 'Salvar', c: 'pri', v: (m) => {
      const v = paraNum($('#lnV', m).value); if (v <= 0) { toast('Informe o valor.', true); return false; }
      return { tipo: $('#lnT .on', m).dataset.t, descricao: $('#lnDs', m).value.trim(), valor: v.toFixed(2), data: $('#lnD', m).value, categoria: $('#lnC', m).value, status: $('#lnS', m).value, repetir: $('#lnR', m).value === '1' };
    } }]) });
  if (!r) return;
  try {
    if (r === 'excluir') { if (!(await confirmar('Excluir o lançamento?', (l.descricao || 'Lançamento') + ' sai da planilha.', 'Excluir', true))) return; await apiG('lanc_excluir', { id: l.id }); }
    else if (r.repetir) {
      // repetição mensal: vira uma despesa/receita avulsa por mês até dez/2027
      for (let m = mesDe(r.data); m <= FIM; m = somaMes(m, 1)) await apiG('lanc_salvar', Object.assign({}, r, { data: m + '-' + String(Math.min(Number(r.data.slice(8, 10)), diasNoMes(m))).padStart(2, '0'), status: m === mesDe(r.data) ? r.status : 'previsto' }));
    } else await apiG('lanc_salvar', Object.assign({ id: l.id || '' }, r));
    toast('Lançamento salvo.'); recarregarG();
  } catch (e) { toast(e.message, true); }
}
document.addEventListener('click', (ev) => { const b = ev.target.closest('#lnT button'); if (!b) return; $$('#lnT button').forEach((x) => x.classList.toggle('on', x === b)); const c = $('#lnC'); if (!c) return; const r = b.dataset.t === 'receita'; if (r && c.value === CAT_D.OUTROS) c.value = CAT_R.OUTRAS; if (!r && c.value === CAT_R.OUTRAS) c.value = CAT_D.OUTROS; });

function pintarCal(L) {
  S.gCal = S.gCal || mesDe(hoje());
  const m = S.gCal, d0 = new Date(Number(m.slice(0, 4)), Number(m.slice(5, 7)) - 1, 1).getDay(), nd = diasNoMes(m);
  const dia = {}; L.forEach((x) => { if (mesDe(x.data) !== m) return; const k = x.data; (dia[k] = dia[k] || { r: 0, d: 0, l: [] }); dia[k][x.tipo] += x.valor; dia[k].l.push(x); });
  let h = '<div class="card"><div class="cab" style="gap:8px"><button class="btn sm fant" id="cAnt">‹</button><h2 style="flex:1;text-align:center">' + rotMesL(m).replace(/^\w/, (c) => c.toUpperCase()) + '</h2><button class="btn sm fant" id="cPro">›</button></div><div class="corpo"><div class="v2-cal">' +
    ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'].map((x) => '<div class="h">' + x + '</div>').join('');
  for (let i = 0; i < d0; i++) h += '<div class="d fora"></div>';
  for (let i = 1; i <= nd; i++) {
    const k = m + '-' + String(i).padStart(2, '0'), x = dia[k];
    h += '<div class="d' + (k === hoje() ? ' hoje' : '') + (k === S.gDia ? ' sel' : '') + '" data-d="' + k + '"><span class="n">' + i + '</span>' + (x && x.r ? '<span class="r">+' + Rk(x.r).replace('R$ ', '') + '</span>' : '') + (x && x.d ? '<span class="x">−' + Rk(x.d).replace('R$ ', '') + '</span>' : '') + '</div>';
  }
  h += '</div></div></div><div id="cDia"></div>';
  $('#gCorpo').innerHTML = h;
  const mostrarDia = (k) => {
    S.gDia = k; $$('.v2-cal .d').forEach((e) => e.classList.toggle('sel', e.dataset.d === k));
    const l = (dia[k] || { l: [] }).l;
    $('#cDia').innerHTML = '<div class="v2-sec">' + dataBR(k) + '</div><div class="v2-lista">' + (l.length ? l.map((x) => '<div class="v2-tr" style="--c:var(--' + (x.tipo === 'r' ? 'ok' : 'bad') + ');cursor:pointer" data-k="' + L.indexOf(x) + '"><span class="bar"></span><span class="ic0">' + (x.st === 'realizado' ? ic('check', 's') : '') + '</span><span class="ti">' + esc(x.desc) + '</span><span class="cl">' + esc(x.cat) + '</span><span class="qd" style="color:var(--' + (x.tipo === 'r' ? 'ok' : 'bad') + ');font-weight:700">' + (x.tipo === 'r' ? '+' : '−') + R(x.valor) + '</span></div>').join('') : '<div class="v2-vazio">Nada neste dia.</div>') + '</div>';
    $$('#cDia [data-k]').forEach((e) => e.onclick = () => abrirLinha(L[Number(e.dataset.k)]));
  };
  $$('.v2-cal .d[data-d]').forEach((e) => e.onclick = () => mostrarDia(e.dataset.d));
  $('#cAnt').onclick = () => { S.gCal = somaMes(m, -1); pintarCal(L); };
  $('#cPro').onclick = () => { S.gCal = somaMes(m, 1); pintarCal(L); };
  if (S.gDia && mesDe(S.gDia) === m) mostrarDia(S.gDia);
}
function pintarMetas(PM, padrao) {
  const cel = (k, campo, v, prev, ph) => '<td><input class="inp" data-mt="' + k + ':' + campo + '" inputmode="decimal" value="' + (v === null || v === undefined ? '' : campoNum(v)) + '"' + (ph ? ' placeholder="' + ph + '"' : '') + '><div class="v2-prev">previsto ' + R(prev) + '</div></td>';
  let h = '<div class="card tab-wrap"><table class="tb v2-metas"><thead><tr><th style="text-align:left">Mês</th>' + MCATS.map(([, t]) => '<th>' + t + '</th>').join('') + '<th>Despesas</th><th>Meta de faturamento</th><th>Resultado da meta</th><th>% da meta</th></tr></thead><tbody>' +
    Object.entries(PM).map(([k, p]) => {
      const mt = p.mt, desp = mt.desp === null ? p.d : mt.desp, res = mt.total - desp, prevTot = p.r;
      return '<tr><td style="text-align:left">' + rotMesL(k) + '</td>' +
        cel(k, 'fixos', mt.fixos, p.rf) + cel(k, 'exito', mt.porTipo ? mt.exito : null, p.re, '0,00') + cel(k, 'sucumb', mt.porTipo ? mt.sucumb : null, p.rs, '0,00') +
        cel(k, 'desp', mt.desp, p.d, campoNum(p.d)) +
        '<td><b>' + R(mt.total) + '</b><div class="v2-prev">previsto ' + R(prevTot) + '</div></td>' +
        '<td style="color:var(--' + (res >= 0 ? 'ok' : 'bad') + ')">' + R(res) + '</td>' +
        '<td><b style="color:var(--' + (mt.total && p.r >= mt.total ? 'ok' : 'mut') + ')">' + (mt.total ? Math.round(100 * p.r / mt.total) + '%' : '—') + '</b><div class="v2-prev">recebido ' + R(p.rr) + '</div></td></tr>';
    }).join('') +
    '</tbody></table></div><p class="pp mut" style="margin:8px 2px">Todos os campos são editáveis e salvam ao sair do campo. Embaixo de cada um aparece o que já está previsto na planilha para o mês. A meta de faturamento é a soma dos três tipos de honorários; o resultado da meta é essa soma menos as despesas. Despesas em branco usam o valor previsto na planilha. Meses sem metas por tipo mostram a meta antiga (padrão ' + R(padrao) + ') em honorários fixos.</p>';
  $('#gCorpo').innerHTML = h;
  $$('[data-mt]').forEach((i) => i.onchange = async () => {
    const v = String(i.value).trim(), [mes, campo] = i.dataset.mt.split(':');
    const nome = { fixos: 'Honorários fixos', exito: 'Honorários de êxito', sucumb: 'Honorários sucumbenciais', desp: 'Despesas' }[campo];
    try {
      // ao gravar o primeiro tipo do mês, grava também os fixos que estavam na tela (meta antiga), para não sumir
      const tr = i.closest('tr'), fx = $('[data-mt$=":fixos"]', tr);
      const g = S.cache.gestao && S.cache.gestao.d ? S.cache.gestao.d : null;
      const jaTem = g && g.metas && [':fixos', ':exito', ':sucumb'].some((s) => g.metas[mes + s] != null);
      if (campo !== 'desp' && campo !== 'fixos' && !jaTem && fx && String(fx.value).trim()) await apiG('meta_salvar', { mes: mes + ':fixos', valor: paraNum(fx.value).toFixed(2) });
      await apiG('meta_salvar', { mes: mes + ':' + campo, valor: v ? paraNum(v).toFixed(2) : '' });
      const prox = await new Promise((ok) => setTimeout(() => ok(document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.mt : ''), 0));
      toast(nome + ' de ' + rotMesL(mes) + ' salvo.'); delete S.cache.gestao; await VIEWS.gestao(null, true);
      const el = prox && $('[data-mt="' + prox + '"]'); if (el) { el.focus(); el.select(); }
    } catch (e) { toast(e.message, true); }
  });
}
function exportar(L) {
  const f = (n) => Number(n || 0).toFixed(2).replace('.', ',');
  const linhas = [['Data', 'Tipo', 'Descrição', 'Categoria', 'Situação', 'Receita', 'Despesa', 'Saldo do dia', 'Saldo do mês', 'Saldo do ano']].concat(L.map((x) => [dataBR(x.data), x.tipo === 'r' ? 'Receita' : 'Despesa', x.desc, x.cat, x.st === 'realizado' ? 'Realizado' : 'Previsto', x.tipo === 'r' ? f(x.valor) : '', x.tipo === 'd' ? f(x.valor) : '', f(x.caixa), f(x.sm), f(x.sa)]));
  const csv = '﻿' + linhas.map((l) => l.map((c) => /[;"\n]/.test(String(c)) ? '"' + String(c).replace(/"/g, '""') + '"' : c).join(';')).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = 'fce-receitas-despesas-' + hoje() + '.csv'; document.body.appendChild(a); a.click(); a.remove();
  toast('Planilha baixada (abre no Excel).');
}

// =====================================================================
// TRABALHO: lista única de tarefas
// =====================================================================
const TIPO_T = { processual: ['Prazos e processos', 'var(--bad)'], extrajudicial: ['Extrajudicial', 'var(--info)'], atendimento: ['Atendimento ao cliente', '#C9A462'], geral: ['Minhas tarefas', 'var(--navy)'] };
VIEWS.trabalho = async (_, forcar) => {
  const rotaIni = rotaAtual;
  titulo('Trabalho', '<button class="btn pri sm" id="tNova">+<span class="so-desk"> Nova tarefa</span></button>');
  if (!S.cache.trabalho) carregando(4);
  const [t, fz, ab] = await Promise.all([cacheG('trabalho', 'trabalho', forcar), dados('fases', 'fases', null, forcar).catch(() => ({})), dados('ablista', 'ab_lista', null, forcar).catch(() => ({ itens: [] }))]);
  if (rotaAtual !== rotaIni || !$('#tNova')) return;
  const H = hoje(), itens = [];
  (t.tarefas || []).forEach((x) => itens.push({ k: 'tf', tipo: x.tipo || 'geral', titulo: x.titulo, cl: x.nome || (x.obs || ''), data: x.prazo || '', hora: x.hora || '', feita: x.concluida, pri: x.prioridade, ref: x, href: x.caso_id ? '#/caso/' + x.caso_id : '' }));
  (t.prazos || []).forEach((p) => { const d = String(p.quando || ''); itens.push({ k: 'pz', tipo: 'processual', titulo: String(p.descricao || p.tipo || 'Prazo').replace(/\s+/g, ' ').slice(0, 140), cl: p.nome || '', data: d.slice(0, 10), hora: fmtD(d, { hour: '2-digit', minute: '2-digit' }).replace('00:00', ''), href: '#/caso/' + p.caso_id + '?aba=prazos', sub: (p.tipo || '').replace(/_/g, ' ').toLowerCase() }); });
  (t.compromissos || []).forEach((c) => itens.push({ k: 'cp', tipo: 'processual', titulo: c.titulo || c.tipo, cl: (c.cliente || '') + (c.numero ? ' · ' + c.numero : ''), data: c.data, hora: c.hora || '', href: '#/processo/' + c.processo_id }));
  (t.processos || []).forEach((p) => itens.push({ k: 'pr', tipo: 'processual', titulo: p.acao || 'Próxima providência', cl: (p.cliente || '') + (p.numero ? ' · ' + p.numero : ''), data: p.data, href: '#/processo/' + p.id }));
  const B = window.fceBancario;
  ((ab && ab.itens) || []).forEach((a) => { const dd = a.dados || {}; (dd.malotes || []).forEach((m) => { if (!B || !B.malStatus) return; const s = B.malStatus(m, dd); if (s.c !== 'urg') return; itens.push({ k: 'ml', tipo: 'extrajudicial', titulo: 'Reiterar malote ' + (m.tipo || '') + (m.banco ? ' · ' + m.banco : '') + (s.prox ? ' → ' + s.prox : ''), cl: a.nome || dd.nome || '', data: s.venc ? new Date(s.venc).toISOString().slice(0, 10) : '', href: '#/bancario/' + a.id }); }); });
  ((fz && fz.casos) || []).forEach((c) => { const s = SUBCAT[c.sub]; if (!s || !s[2]) return; itens.push({ k: 'at', tipo: 'atendimento', titulo: s[0], cl: c.nome || '', data: '', href: '#/caso/' + c.id + (c.sub === 'wa_humano' ? '?aba=conversa' : ''), sub: DICA_SUB[c.sub] || '' }); });
  S.tF = S.tF || 'todos';
  const conta = (k) => itens.filter((x) => !x.feita && x.tipo === k).length;
  let h = '<div class="v2-barra"><div class="v2-chips" id="tChips">' + [['todos', 'Tudo', '', itens.filter((x) => !x.feita).length]].concat(Object.entries(TIPO_T).map(([k, v]) => [k, v[0], v[1], conta(k)]))
    .map(([k, tt, c, q]) => '<button data-f="' + k + '" class="' + (S.tF === k ? 'on' : '') + '"' + (c ? ' style="--c:' + c + '"' : '') + '>' + (c ? '<i></i>' : '') + esc(tt) + ' <b>' + q + '</b></button>').join('') + '</div></div><div id="tCorpo"></div>';
  $('#cont').innerHTML = h;
  const linha = (x) => {
    const cor = (TIPO_T[x.tipo] || TIPO_T.geral)[1], atr = x.data && x.data < H && !x.feita, hj = x.data === H;
    const qd = x.data ? (hj ? 'hoje' : dataBR(x.data)) + (x.hora ? ' ' + x.hora : '') : '';
    return '<div class="v2-tr' + (x.feita ? ' feita' : '') + '" style="--c:' + cor + '"><span class="bar"></span>' +
      (x.k === 'tf' ? '<button class="ck' + (x.feita ? ' ok' : '') + '" data-ck="' + esc(x.ref.id) + '" title="' + (x.feita ? 'Reabrir' : 'Concluir') + '" aria-label="Concluir"></button>' : '<span class="ic0" style="color:var(--mut)">' + ic(x.k === 'ml' ? 'recibo' : x.k === 'at' ? 'chat' : 'martelo', 's') + '</span>') +
      '<a class="ti" ' + (x.k === 'tf' ? 'href="#" data-ed="' + esc(x.ref.id) + '"' : 'href="' + esc(x.href) + '"') + ' style="color:inherit;text-decoration:none" title="' + esc(x.sub || x.titulo) + '">' + (x.pri === 'alta' ? '<span style="color:var(--bad)">●</span> ' : '') + esc(x.titulo) + (x.sub && x.k === 'pz' ? '<small>' + esc(x.sub) + '</small>' : '') + '</a>' +
      '<span class="cl">' + (x.href && x.k === 'tf' ? '<a href="' + esc(x.href) + '" style="color:inherit">' + esc(x.cl) + '</a>' : esc(x.cl)) + '</span><span class="qd' + (atr ? ' atr' : hj ? ' hj' : '') + '">' + esc(qd) + '</span></div>';
  };
  const pintar = () => {
    const l = itens.filter((x) => S.tF === 'todos' || x.tipo === S.tF);
    const ab = l.filter((x) => !x.feita), feitas = l.filter((x) => x.feita);
    const em7 = (() => { const d = new Date(); d.setDate(d.getDate() + 7); return d.toISOString().slice(0, 10); })();
    const grupos = [['Atrasado', ab.filter((x) => x.data && x.data < H)], ['Hoje', ab.filter((x) => x.data === H)], ['Próximos 7 dias', ab.filter((x) => x.data > H && x.data <= em7)], ['Mais adiante', ab.filter((x) => x.data > em7)], ['Sem data', ab.filter((x) => !x.data)]];
    let o = '';
    grupos.forEach(([tt, g]) => { if (!g.length) return; g.sort((a, b) => (a.data + (a.hora || '')).localeCompare(b.data + (b.hora || ''))); o += '<div class="v2-sec"' + (tt === 'Atrasado' ? ' style="color:var(--bad)"' : '') + '>' + tt + ' <b>' + g.length + '</b></div><div class="v2-lista">' + g.map(linha).join('') + '</div>'; });
    if (!ab.length) o += '<div class="card" style="margin-top:12px"><div class="v2-vazio">' + ic('check') + '<div>Nada pendente aqui.</div></div></div>';
    if (feitas.length) o += '<div class="v2-sec">Concluídas nos últimos 7 dias <b>' + feitas.length + '</b></div><div class="v2-lista">' + feitas.map(linha).join('') + '</div>';
    $('#tCorpo').innerHTML = o;
    $$('#tCorpo [data-ck]').forEach((b) => b.onclick = async () => {
      const x = itens.find((z) => z.k === 'tf' && z.ref.id === b.dataset.ck); if (!x) return;
      b.disabled = true;
      try { await apiG('tarefa_concluir', { id: x.ref.id, concluida: !x.feita }); x.feita = !x.feita; x.ref.concluida = x.feita; delete S.cache.trabalho; pintar(); toast(x.feita ? 'Tarefa concluída.' : 'Tarefa reaberta.'); }
      catch (e) { toast(e.message, true); b.disabled = false; }
    });
    $$('#tCorpo [data-ed]').forEach((a) => a.onclick = (ev) => { ev.preventDefault(); const x = itens.find((z) => z.k === 'tf' && z.ref.id === a.dataset.ed); if (x) editarTarefa(x.ref, (fz && fz.casos) || []); });
  };
  pintar();
  $$('#tChips button').forEach((b) => b.onclick = () => { S.tF = b.dataset.f; $$('#tChips button').forEach((z) => z.classList.toggle('on', z === b)); pintar(); });
  $('#tNova').onclick = () => editarTarefa({ tipo: S.tF !== 'todos' ? S.tF : 'geral', prioridade: 'normal' }, (fz && fz.casos) || []);
};
async function editarTarefa(x, casos) {
  const optC = '<option value="">Nenhum</option>' + casos.slice().sort((a, b) => String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR')).map((c) => '<option value="' + esc(c.id) + '"' + (c.id === x.caso_id ? ' selected' : '') + '>' + esc(c.nome || 'Sem nome') + '</option>').join('');
  const r = await modal({ titulo: x.id ? 'Editar tarefa' : 'Nova tarefa', corpo:
    '<label class="pq mut">Tarefa</label><input class="inp" id="tfT" style="margin:6px 0 12px" value="' + esc(x.titulo || '') + '" placeholder="Ex.: Protocolar petição, ligar para o cliente">' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div><label class="pq mut">Tipo</label><select class="sel" id="tfTp" style="margin-top:6px">' + Object.entries(TIPO_T).map(([k, v]) => '<option value="' + k + '"' + (k === (x.tipo || 'geral') ? ' selected' : '') + '>' + v[0] + '</option>').join('') + '</select></div>' +
    '<div><label class="pq mut">Prioridade</label><select class="sel" id="tfP" style="margin-top:6px">' + [['alta', 'Alta'], ['normal', 'Normal'], ['baixa', 'Baixa']].map(([k, v]) => '<option value="' + k + '"' + (k === (x.prioridade || 'normal') ? ' selected' : '') + '>' + v + '</option>').join('') + '</select></div></div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px"><div><label class="pq mut">Prazo</label><input class="inp" id="tfD" type="date" style="margin-top:6px" value="' + esc(x.prazo || '') + '"></div><div><label class="pq mut">Hora</label><input class="inp" id="tfH" type="time" style="margin-top:6px" value="' + esc(x.hora || '') + '"></div></div>' +
    '<label class="pq mut" style="display:block;margin-top:12px">Cliente</label><select class="sel" id="tfC" style="margin-top:6px">' + optC + '</select>' +
    '<label class="pq mut" style="display:block;margin-top:12px">Observação</label><input class="inp" id="tfO" style="margin-top:6px" value="' + esc(x.obs || '') + '">',
    botoes: (x.id ? [{ t: 'Excluir', c: 'fant', v: 'excluir' }] : []).concat([{ t: 'Cancelar', c: 'fant', v: null }, { t: 'Salvar', c: 'pri', v: (m) => {
      const titulo = $('#tfT', m).value.trim(); if (titulo.length < 2) { toast('Escreva a tarefa.', true); return false; }
      return { id: x.id || '', titulo, tipo: $('#tfTp', m).value, prioridade: $('#tfP', m).value, prazo: $('#tfD', m).value, hora: $('#tfH', m).value, caso_id: $('#tfC', m).value, obs: $('#tfO', m).value.trim() };
    } }]) });
  if (!r) return;
  try {
    if (r === 'excluir') { if (!(await confirmar('Excluir a tarefa?', x.titulo, 'Excluir', true))) return; await apiG('tarefa_excluir', { id: x.id }); }
    else await apiG('tarefa_salvar', r);
    toast('Tarefa salva.'); delete S.cache.trabalho; VIEWS.trabalho(null, true);
  } catch (e) { toast(e.message, true); }
}

// ---------- Contratos (#/fluxo): tabela "Projeção de recebimentos, mês a mês" (07/12/2026) ----------
// Linhas finas, um mês por linha. Honorários fixos, de êxito e sucumbenciais são editáveis: o valor digitado
// substitui a projeção calculada dos contratos naquele mês (gravado como "AAAA-MM:pfixos", ":pexito", ":psucumb").
// Campo em branco volta ao valor calculado. A lista de parcelas continua abaixo, recolhida.
{
  const baseFluxo = VIEWS.fluxo;
  VIEWS.fluxo = async (arg, forcar) => {
    await baseFluxo(arg, forcar);
    if (arg || !/^#\/fluxo\/?$/.test(location.hash)) return;
    const tit = [...$$('#cont .sec-tit')].find((e) => /Projeção de recebimentos/.test(e.textContent));
    const card = tit && tit.nextElementSibling; if (!card) return;
    let F, G;
    try { [F, G] = await Promise.all([apiF('listar'), cacheG('gestao', 'gestao', forcar)]); } catch (e) { return; }
    if (!document.body.contains(card)) return;
    const ctr = (F && F.contratos) || [], meta = Number(F && F.meta) || 40000, M = (G && G.metas) || {};
    const mDe = (d) => String(d || '').slice(0, 7), mHoje = mesDe(hoje());
    const MN = { janeiro: 1, fevereiro: 2, 'março': 3, marco: 3, abril: 4, maio: 5, junho: 6, julho: 7, agosto: 8, setembro: 9, outubro: 10, novembro: 11, dezembro: 12 };
    const nM = (v) => { const t = String(v || '').trim().toLowerCase(); let m; if ((m = /^(\d{4})-(\d{2})/.exec(t))) return m[1] + '-' + m[2]; if ((m = /^([a-zç]+)[\s\/-]*(?:de\s+)?(\d{4})$/.exec(t)) && MN[m[1]]) return m[2] + '-' + String(MN[m[1]]).padStart(2, '0'); return ''; };
    const mesE = (e) => (e.status === 'recebido' ? mDe(e.recebido_em || e.data || nM(e.previsao)) : (e.data ? mDe(e.data) : nM(e.previsao)));
    const mapa = {}, z = (k) => (mapa[k] = mapa[k] || { f: 0, e: 0, s: 0, rec: 0 });
    ctr.forEach((c) => {
      (c.parcelas || []).forEach((p) => { const k = p.status === 'recebido' ? mDe(p.recebido_em || p.venc) : mDe(p.venc); if (!k) return; const v = Number(p.valor) || 0, x = z(k); x.f += v; if (p.status === 'recebido') x.rec += v; });
      (c.exito || []).forEach((e) => { const ps = window.fceExitoParcelas ? window.fceExitoParcelas(e) : [{ k: mesE(e), valor: Number(e.valor) || 0, rec: e.status === 'recebido' }]; ps.forEach((q) => { const k = q.k; if (!k) return; const v = Number(q.valor) || 0, x = z(k); if (e.tipo === 'sucumbencia') x.s += v; else x.e += v; if (q.rec) x.rec += v; }); });
    });
    Object.keys(M).forEach((k) => { const m = /^(\d{4}-\d{2}):p(fixos|exito|sucumb)$/.exec(k); if (m) z(m[1]); });
    // só meses válidos (AAAA-MM); datas mal digitadas num contrato não podem travar a tela
    const ks = Object.keys(mapa).filter((k) => /^\d{4}-(0[1-9]|1[0-2])$/.test(k)).sort();
    let ini = ks.length && ks[0] < mHoje ? ks[0] : mHoje; if (ini < somaMes(mHoje, -12)) ini = somaMes(mHoje, -12);
    let fim = ks.length && ks[ks.length - 1] > FIM ? ks[ks.length - 1] : FIM; if (fim > somaMes(mHoje, 72)) fim = somaMes(mHoje, 72);
    const num = (v) => (v === undefined || v === null || v === '' ? null : Number(v));
    let tF = 0, tE = 0, tS = 0, tR = 0, linhas = '';
    for (let k = ini, n = 0; k <= fim && n < 120; k = somaMes(k, 1), n++) {
      const x = mapa[k] || { f: 0, e: 0, s: 0, rec: 0 };
      const o = { fixos: num(M[k + ':pfixos']), exito: num(M[k + ':pexito']), sucumb: num(M[k + ':psucumb']) };
      const f = o.fixos ?? x.f, e = o.exito ?? x.e, s = o.sucumb ?? x.s, t = f + e + s, pc = Math.round((t / meta) * 100);
      tF += f; tE += e; tS += s; tR += x.rec;
      const cel = (campo, ef, calc) => '<td><input class="inp' + (o[campo] !== null ? ' ed' : '') + '" data-pj="' + k + ':p' + campo + '" inputmode="decimal" value="' + (ef || o[campo] !== null ? campoNum(ef) : '') + '" placeholder="0,00" title="' + (o[campo] !== null ? 'Valor ajustado à mão. Calculado dos contratos: ' + R(calc) + '. Apague para voltar ao calculado.' : 'Calculado dos contratos') + '">' + (o[campo] !== null ? '<div class="v2-prev">calculado ' + R(calc) + '</div>' : '') + '</td>';
      linhas += '<tr class="' + (k === mHoje ? 'hoje' : '') + (k < mHoje ? ' pass' : '') + '"><td style="text-align:left">' + rotMesL(k) + '</td>' + cel('fixos', f, x.f) + cel('exito', e, x.e) + cel('sucumb', s, x.s) +
        '<td><b>' + R(t) + '</b></td><td>' + R(x.rec) + '</td><td><b style="color:var(--' + (pc >= 100 ? 'ok' : 'mut') + ')">' + pc + '%</b></td></tr>';
    }
    const tab = document.createElement('div');
    tab.innerHTML = '<div class="tab-wrap"><table class="tb v2-pj"><thead><tr><th style="text-align:left">Mês</th><th>Honorários fixos</th><th>Honorários de êxito</th><th>Honorários sucumbenciais</th><th>Total previsto</th><th>Recebido</th><th>% da meta</th></tr></thead><tbody>' + linhas +
      '</tbody><tfoot><tr><td style="text-align:left">Total</td><td>' + R(tF) + '</td><td>' + R(tE) + '</td><td>' + R(tS) + '</td><td>' + R(tF + tE + tS) + '</td><td>' + R(tR) + '</td><td></td></tr></tfoot></table></div>' +
      '<p class="pp mut" style="margin:8px 2px 0">Os valores vêm dos contratos lançados. Para ajustar a projeção de um mês, digite outro valor: ele fica em destaque e o calculado aparece embaixo. Apague o campo para voltar ao calculado. Meta mensal: ' + R(meta) + '.</p>';
    const corpo = $('.corpo', card) || card;
    const det = document.createElement('details'); det.className = 'v2-pj-det';
    det.innerHTML = '<summary>Ver as parcelas de cada mês</summary>';
    while (corpo.firstChild) det.appendChild(corpo.firstChild);
    corpo.append(tab, det);
    $$('[data-pj]', tab).forEach((i) => i.onchange = async () => {
      const v = String(i.value).trim(), [mes, campo] = i.dataset.pj.split(':');
      const nome = { pfixos: 'Honorários fixos', pexito: 'Honorários de êxito', psucumb: 'Honorários sucumbenciais' }[campo];
      try {
        await apiG('meta_salvar', { mes: i.dataset.pj, valor: v ? paraNum(v).toFixed(2) : '' });
        const prox = await new Promise((ok) => setTimeout(() => ok(document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.pj : ''), 0));
        toast(nome + ' de ' + rotMesL(mes) + (v ? ' ajustado.' : ' voltou ao calculado.')); delete S.cache.gestao;
        const y = window.scrollY; await VIEWS.fluxo(null, false); window.scrollTo(0, y);
        const el = prox && $('[data-pj="' + prox + '"]'); if (el) { el.focus({ preventScroll: true }); el.select(); }
      } catch (e) { toast(e.message, true); }
    });
  };
}
// ---------- Caso: cabeçalho (dados e botões) vira coluna à esquerda das abas ----------
{
  const baseCaso = VIEWS.caso;
  VIEWS.caso = async (id, f) => {
    await baseCaso(id, f);
    const cab = $('#cont > .cab-caso'), abas = $('#cont > #abas'), aba = $('#cont > #aba');
    if (!cab || !abas || !aba || cab.parentElement.classList.contains('caso-2c')) return;
    const g = document.createElement('div'); g.className = 'caso-2c';
    const dir = document.createElement('div'); dir.className = 'caso-dir';
    cab.before(g); g.append(cab, dir); dir.append(abas, aba);
  };
}
// ---------- Caso: sua decisão (novo fluxo sem consulta paga, 11/12/2026) ----------
// Quando a Helena encaminha o resumo (etapas Em análise / Sua decisão), o caso mostra as decisões:
// Vou ligar (a Helena avisa a hora e o número do jurídico), Sem disponibilidade (a Helena diz que passa a um advogado assim que possível),
// Marcar consulta (a Helena manda os horários, sem custo) e Recusar (a Helena avisa com gentileza e o caso é encerrado).
{
  const st = document.createElement('style');
  st.textContent = '.dec-caso{margin:12px 0 4px;padding:12px 14px;border:1px solid var(--ouro,#C9A462);border-radius:12px;background:rgba(201,164,98,.08);font-size:13.5px}' +
    '.dec-caso b{display:flex;align-items:center;gap:6px;margin-bottom:4px}.dec-caso .dec-bts{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}.dec-caso .dec-bts .btn{justify-content:center}' +
    '.dec-caso .dec-bts .pri{grid-column:1/-1}.dec-form label{display:block;font-size:12.5px;margin:10px 0 4px}.dec-form select,.dec-form input,.dec-form textarea{width:100%}';
  document.head.appendChild(st);
  const baseCaso2 = VIEWS.caso;
  VIEWS.caso = async (id, f) => {
    await baseCaso2(id, f);
    const mem = S.cache['caso:' + id]; const c = mem && mem.d;
    const cab = $('#cont .cab-caso');
    if (!c || !cab || $('#decCaso') || !['EM_ANALISE', 'DECISAO_FABIO'].includes(c.etapa)) return;
    const a = c.analise || {};
    const nome1 = esc(String(c.nome || 'a pessoa').split(' ')[0]);
    const box = document.createElement('div'); box.id = 'decCaso'; box.className = 'dec-caso';
    box.innerHTML = '<b>' + ic('balanca', 's') + ' Sua decisão sobre este caso</b><div class="mut pq">' +
      (c.etapa === 'EM_ANALISE' ? 'A Helena encaminhou o resumo e a análise jurídica está sendo preparada.' : 'A Helena fez a triagem e a análise ficou pronta' + (a.nota_viabilidade != null && a.nota_viabilidade !== '' ? ' (viabilidade ' + esc(a.nota_viabilidade) + '/10)' : '') + '.') +
      ' O resumo, com a disponibilidade para ligação, está na aba Resumo.</div><div class="dec-bts"><button class="btn pri" id="bLigar">' + ic('zap', 's') + ' Vou ligar</button>' +
      '<button class="btn" id="bSemDisp">' + ic('relogio', 's') + ' Sem disponibilidade</button><button class="btn" id="bRecusar">' + ic('x', 's') + ' Recusar</button></div>';
    const acoes = $('.acoes', cab); if (acoes) acoes.before(box); else cab.appendChild(box);
    const recarregar = () => { S.abaCaso = 'conversa'; S.cache = {}; VIEWS.caso(id, true); };
    const enviar = async (btn, acao, texto, padrao) => {
      let d; try { d = await agir(btn, () => api(acao, { id: c.id, texto })); } catch (e) { return; }
      toast((d && d.mensagem) || padrao); recarregar();
    };
    $('#bLigar').onclick = async () => {
      const r = await modal({ titulo: 'Vou ligar para ' + nome1, corpo: '<div class="dec-form"><p class="mut pq" style="margin:0">A Helena avisa a pessoa agora que vai receber a ligação pelo número do jurídico, (51) 99368-5595.</p>' +
        '<label for="mQuem">Quem liga</label><select class="inp" id="mQuem"><option value="equipe">Um advogado da equipe jurídica</option><option value="fabio">O Dr. Fábio</option></select>' +
        '<label for="mQuando">Quando</label><select class="inp" id="mQuando"><option>em cerca de 5 minutos</option><option selected>em cerca de 10 minutos</option><option>em cerca de 15 minutos</option><option>em cerca de 30 minutos</option><option>em cerca de 1 hora</option><option value="pedido">no dia e horário que a pessoa pediu</option><option value="outro">outro horário…</option></select>' +
        '<input class="inp" id="mOutro" placeholder="Ex.: hoje às 18h30 ou amanhã às 9h" style="display:none;margin-top:6px"></div>',
        botoes: [{ t: 'Cancelar', c: 'fant', v: null }, { t: 'Avisar a pessoa', c: 'pri', v: (m) => {
          const q = $('#mQuando', m).value; let quando = q === 'pedido' ? 'no dia e horário que você pediu' : q;
          if (q === 'outro') { quando = $('#mOutro', m).value.trim(); if (quando.length < 3) { $('#mOutro', m).focus(); return false; } }
          return { quem: $('#mQuem', m).value, quando };
        } }] });
      if (!r) return;
      enviar($('#bLigar'), 'ligar', r.quem + '|' + r.quando, 'Pessoa avisada da ligação');
    };
    document.addEventListener('change', function f2(e) { if (e.target && e.target.id === 'mQuando') { const o = $('#mOutro'); if (o) o.style.display = e.target.value === 'outro' ? '' : 'none'; } });
    $('#bSemDisp').onclick = async () => {
      const r = await modal({ titulo: 'Sem disponibilidade agora', corpo: '<div class="dec-form"><p style="margin:0">A Helena diz a ' + nome1 + ' que os advogados estão em atendimento e que passa o caso a um advogado assim que houver disponibilidade. O caso continua aberto para você decidir depois.</p><label for="mSd">Orientação para a Helena (opcional; a pessoa não vê)</label><textarea class="inp" id="mSd" placeholder="Ex.: pedir o extrato da dívida"></textarea></div>',
        botoes: [{ t: 'Cancelar', c: 'fant', v: null }, { t: 'Avisar a pessoa', c: 'pri', v: (m) => ({ texto: $('#mSd', m).value.trim() }) }] });
      if (!r) return;
      enviar($('#bSemDisp'), 'sem_disp', r.texto, 'Pessoa avisada');
    };
    if ($('#bAceitar')) $('#bAceitar').onclick = async () => {
      const ok = await modal({ titulo: 'Marcar consulta', corpo: '<p style="margin:0 0 6px">A Helena manda agora a ' + nome1 + ' os horários livres da sua agenda para a consulta, sem custo. Quando a pessoa escolher, a consulta é confirmada e você recebe o aviso.</p>',
        botoes: [{ t: 'Cancelar', c: 'fant', v: false }, { t: 'Mandar horários', c: 'pri', v: true }] });
      if (!ok) return;
      enviar($('#bAceitar'), 'aceitar', '', 'Horários enviados');
    };
    $('#bRecusar').onclick = async () => {
      const r = await modal({ titulo: 'Recusar o caso', corpo: '<div class="dec-form"><p style="margin:0">A Helena avisa a pessoa, com gentileza, que o escritório não vai poder atuar no caso, sem explicar motivos jurídicos nem indicar outro advogado. O caso é encerrado.</p><label for="mRec">Orientação para a Helena (opcional; a pessoa não vê)</label><textarea class="inp" id="mRec" placeholder="Ex.: dizer que o caso é de outra área"></textarea></div>',
        botoes: [{ t: 'Cancelar', c: 'fant', v: null }, { t: 'Recusar e avisar a pessoa', c: 'esc', v: (m) => ({ texto: $('#mRec', m).value.trim() }) }] });
      if (!r) return;
      enviar($('#bRecusar'), 'recusar', r.texto, 'Caso recusado');
    };
  };
}
// (quadro anterior, de 11/12 tarde: fica inativo porque o quadro acima já aparece)
// ---------- Caso: sua decisão (novo fluxo sem consulta paga, 11/12/2026) ----------
// Quando a Helena encaminha o resumo (etapas Em análise / Sua decisão), o caso mostra Aceitar e Recusar.
// Aceitar: a Helena manda ao cliente os horários da consulta (sem custo). Recusar: a Helena avisa o cliente com gentileza e o caso é encerrado.
{
  const st = document.createElement('style');
  st.textContent = '.dec-caso{margin:12px 0 4px;padding:12px 14px;border:1px solid var(--ouro,#C9A462);border-radius:12px;background:rgba(201,164,98,.08);font-size:13.5px}' +
    '';
  document.head.appendChild(st);
  const baseCaso2 = VIEWS.caso;
  VIEWS.caso = async (id, f) => {
    await baseCaso2(id, f);
    const mem = S.cache['caso:' + id]; const c = mem && mem.d;
    const cab = $('#cont .cab-caso');
    if (!c || !cab || $('#decCaso') || !['EM_ANALISE', 'DECISAO_FABIO'].includes(c.etapa)) return;
    const a = c.analise || {};
    const box = document.createElement('div'); box.id = 'decCaso'; box.className = 'dec-caso';
    box.innerHTML = '<b>' + ic('balanca', 's') + ' Sua decisão sobre este caso</b><div class="mut pq">' +
      (c.etapa === 'EM_ANALISE' ? 'A Helena encaminhou o resumo e a análise jurídica está sendo preparada.' : 'A Helena colheu as informações e a análise ficou pronta' + (a.nota_viabilidade != null && a.nota_viabilidade !== '' ? ' (viabilidade ' + esc(a.nota_viabilidade) + '/10)' : '') + '.') +
      ' O resumo está na aba Resumo.</div><div class="dec-bts"><button class="btn pri" id="bAceitar">' + ic('check', 's') + ' Aceitar e oferecer horários</button><button class="btn" id="bRecusar">' + ic('x', 's') + ' Recusar</button></div>';
    const acoes = $('.acoes', cab); if (acoes) acoes.before(box); else cab.appendChild(box);
    const recarregar = () => { S.abaCaso = 'conversa'; S.cache = {}; VIEWS.caso(id, true); };
    $('#bAceitar').onclick = async () => {
      const ok = await modal({ titulo: 'Aceitar o caso', corpo: '<p style="margin:0 0 6px">A Helena manda agora a ' + esc(String(c.nome || 'cliente').split(' ')[0]) + ' os horários livres da sua agenda para a consulta, sem custo. Quando a pessoa escolher, a consulta é confirmada e você recebe o aviso.</p><p class="mut pq" style="margin:0">Se preferir falar você mesmo, use Assumir conversa na aba Conversa.</p>',
        botoes: [{ t: 'Cancelar', c: 'fant', v: false }, { t: 'Aceitar e mandar horários', c: 'pri', v: true }] });
      if (!ok) return;
      let d; try { d = await agir($('#bAceitar'), () => api('aceitar', { id: c.id, texto: '' })); } catch (e) { return; }
      toast((d && d.mensagem) || 'Caso aceito'); recarregar();
    };
    $('#bRecusar').onclick = async () => {
      const r = await modal({ titulo: 'Recusar o caso', corpo: '<p style="margin:0 0 10px">A Helena avisa a pessoa, com gentileza, que o escritório não vai poder atuar no caso, sem explicar motivos jurídicos nem indicar outro advogado. O caso sai do Atendimento.</p><label class="mut pq" for="mRec">Orientação para a Helena (opcional; a pessoa não vê)</label><textarea class="inp" id="mRec" placeholder="Ex.: dizer que o caso é de outra área"></textarea>',
        botoes: [{ t: 'Cancelar', c: 'fant', v: null }, { t: 'Recusar e avisar a pessoa', c: 'esc', v: (m) => ({ texto: $('#mRec', m).value.trim() }) }] });
      if (!r) return;
      let d; try { d = await agir($('#bRecusar'), () => api('recusar', { id: c.id, texto: r.texto })); } catch (e) { return; }
      toast((d && d.mensagem) || 'Caso recusado'); recarregar();
    };
  };
}
// ---------- Marketing: aba "Anúncios" só com números (Google Ads + Meta Ads + LinkedIn Ads) ----------
// 04/12/2026: posts, pautas e pendências saíram daqui e foram para a aba Conteúdo.
{
  const baseMk = VIEWS.marketing;
  VIEWS.marketing = async (a, f) => {
    await baseMk(a, f);
    if (!/^#\/marketing/.test(location.hash)) return;
    $('#tit').textContent = 'Anúncios'; document.title = 'Anúncios · FCE';
    [...$$('#cont .sec-tit')].filter((e) => /Beatriz · LinkedIn|Marina · Instagram|Pautas da semana/.test(e.textContent)).forEach((t) => {
      const n = t.nextElementSibling; if (n && n.classList.contains('card')) n.remove(); t.remove();
    });
    const sec = document.createElement('div');
    sec.innerHTML = '<div class="sec-tit">' + rede('linkedin', 'g') + 'LinkedIn Ads</div><div class="card"><div class="corpo" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><div class="ic-circ info">' + ic('linkedin', 's') + '</div>' +
      '<div style="flex:1 1 260px;font-size:13.5px"><b>Ainda não conectado.</b><div class="mut pq" style="margin-top:2px">Quando a credencial do LinkedIn Ads for criada no n8n, o investimento, os cliques e os leads das campanhas aparecem aqui ao lado do Google e da Meta.</div></div></div></div>';
    $('#cont').appendChild(sec);
  };
}
// ---------- Marketing: aba "Para aprovar" (#/redes) ----------
// A rota #/redes não tinha tela própria e caía no Início (Radar bancário). Agora abre as aprovações de marketing.
VIEWS.redes = async (a, f) => {
  await VIEWS.aprovacoes(a, f);
  if (!/^#\/redes/.test(location.hash)) return;
  $('#tit').textContent = 'Para aprovar'; document.title = 'Para aprovar · FCE';
};
// ---------- Marketing: aba "Conteúdo" recebe pendências e posts ----------
{
  const baseCont = VIEWS.conteudo;
  VIEWS.conteudo = async (a, f) => {
    await baseCont(a, f);
    if (!/^#\/conteudo/.test(location.hash)) return;
    let ap = {}, mk = {};
    try { [ap, mk] = await Promise.all([dados('aprov', 'aprovacoes', null, f).catch(() => ({})), dados('mk' + (S.diasMk || 30), 'marketing', { dias: S.diasMk || 30 }, f).catch(() => ({}))]); } catch (e) {}
    if (!/^#\/conteudo/.test(location.hash) || !$('#cont .cc-grade')) return;
    const an = (ap && ap.anuncios) || [], go = (ap && ap.google) || [], po = (ap && ap.posts) || [], ig = (ap && ap.insta) || [];
    S.nMkt = an.length + go.length + po.length + ig.length;
    const lp = [[an.length, 'anúncio(s) da Marina (Facebook e Instagram)', 'meta'], [go.length, 'sugestão(ões) do Gabriel (Google Ads)', 'google'], [po.length, 'post(s) da Beatriz (LinkedIn)', 'linkedin'], [ig.length, 'post(s) da Marina (Instagram e Facebook)', 'insta']].filter((x) => x[0]);
    const pend = document.createElement('div');
    pend.innerHTML = '<div class="sec-tit">' + ic('checks', 's') + 'Pendências' + (S.nMkt ? ' <span class="bdg">' + S.nMkt + '</span>' : '') + (S.nMkt ? '<a class="btn sm pri" href="#/redes" style="margin-left:auto">Abrir "Para aprovar"</a>' : '') + '</div><div class="card lista">' +
      (lp.length ? lp.map(([n, t, i]) => '<a class="item" href="#/redes"><div class="ic-circ warn">' + (i === 'linkedin' || i === 'insta' ? rede(i, 'g') : ic(i, 's')) + '</div><div class="mid"><div class="t">' + n + ' ' + t + '</div><div class="d">esperando a sua aprovação</div></div>' + ic('seta', 's') + '</a>').join('')
        : '<div class="vazio">Nenhum anúncio, post ou sugestão esperando por você.</div>') + '</div>';
    const cm = $('#cont .cc-meta'); if (cm) cm.before(pend); else $('#cont').prepend(pend);
    const bz = (mk && mk.beatriz) || [], ip = (mk && mk.insta) || [];
    const posts = document.createElement('div');
    posts.innerHTML = '<div class="grid g2" style="margin:6px 0 14px"><div><div class="sec-tit">' + rede('linkedin', 'g') + 'Beatriz · LinkedIn</div><div class="card lista">' + (bz.length ? bz.map((b) => '<div class="item"><div class="ic-circ rd">' + rede('linkedin', 'g') + '</div><div class="mid"><div class="t">' + esc(b.tema || 'Post') + '</div><div class="d">' + esc(b.data_publicacao ? dataCurta(b.data_publicacao + 'T12:00:00') : '') + '</div></div><div class="dir" style="flex-direction:row;gap:6px"><span class="chip ' + (b.status === 'PUBLICADO' ? 'ok' : b.status === 'AGUARDANDO' ? 'warn' : '') + '">' + esc(String(b.status).toLowerCase()) + '</span>' + (b.linkedin_url ? '<a class="btn sm fant" href="' + esc(b.linkedin_url) + '" target="_blank" rel="noopener">Ver</a>' : '') + '</div></div>').join('') : '<div class="vazio">Nenhum post ainda.</div>') + '</div></div>' +
      '<div><div class="sec-tit">' + rede('insta', 'g') + rede('facebook', 'g') + 'Marina · Instagram e Facebook</div><div class="card lista">' + (ip.length ? ip.map((b) => '<div class="item"><div class="ic-circ rd">' + rede('insta', 'g') + '</div><div class="mid"><div class="t">' + esc(b.tema || 'Post') + '</div><div class="d">' + esc(b.data_publicacao ? dataCurta(b.data_publicacao + 'T12:00:00') : '') + ' · ' + (b.formato === 'IMAGEM' ? 'imagem' : 'carrossel') + (b.erro ? ' · ' + esc(String(b.erro).slice(0, 80)) : '') + '</div></div><div class="dir" style="flex-direction:row;gap:6px"><span class="st ' + esc(b.status) + '">' + esc(STATUS_POST[b.status] || b.status) + '</span>' + (b.ig_url ? '<a class="btn sm fant" href="' + esc(b.ig_url) + '" target="_blank" rel="noopener">Ver</a>' : '') + '</div></div>').join('') : '<div class="vazio">Nenhum post ainda.</div>') + '</div></div></div>';
    pend.after(posts);
    const sub = $('.fseg.secao a[href="#/redes"]'); if (sub && S.nMkt && !$('.bdg', sub)) sub.insertAdjacentHTML('beforeend', ' <span class="bdg">' + S.nMkt + '</span>');
  };
}
// a primeira tela pode ter aberto antes deste arquivo carregar: redesenha as telas que mudaram
{
  const h = (location.hash.replace(/^#\/?/, '') || 'inicio').split('?')[0].split('/')[0];
  if (S.token && ['inicio', 'clientes', 'marketing', 'caso', 'redes', 'conteudo'].includes(h)) rota();
}
})();
