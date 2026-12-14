// Aba "Projeção" (#/projecao, grupo Gestão), 14/12/2026 — mesma conta da planilha Projecao_FCE_2027-2030_completa.xlsx:
// contratos novos por mês, 24 parcelas de honorário fixo, êxito e sucumbência com probabilidade, inadimplência, Simples/Lucro Presumido,
// equipe que cresce com os processos ativos, sala, retirada desejada e caixa acumulado. As premissas ficam salvas neste aparelho (localStorage).
(function () {
const css = document.createElement('style');
css.textContent = `
.pj{margin-top:12px;display:grid;gap:12px}
/* dentro dos cartões volta às cores do tema (o texto solto fica claro sobre a foto) */
.pj-c,.pj-seg button{--txt:var(--tc);--mut:var(--mc);--mut-2:var(--m2c);color:var(--tc)}
.pj-seg button.on{color:#fff}
.pj-tabs{padding:10px 12px}
.pj-c{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:16px 18px;box-shadow:var(--sh);min-width:0}
.pj-c h3{margin:0 0 4px;font-family:var(--serif);font-size:18px}.pj-c .sub{margin:0 0 12px;color:var(--mut);font-size:13px}
.pj-kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px}
.pj-kpi div{background:color-mix(in srgb,var(--txt) 3%,transparent);border:1px solid var(--line);border-radius:12px;padding:10px 12px;font-size:12px;color:var(--mut)}
.pj-kpi b{display:block;font-size:20px;color:var(--txt);font-family:var(--serif);font-variant-numeric:tabular-nums;margin:2px 0}
.pj-kpi div.ok b{color:var(--ok)}.pj-kpi div.bad b{color:var(--bad)}
.pj-seg{display:flex;gap:6px;flex-wrap:wrap}
.pj-seg button{border:1px solid var(--line);background:var(--surface);color:var(--txt);border-radius:999px;padding:7px 14px;font:inherit;font-size:13px;font-weight:600;cursor:pointer}
.pj-seg button.on{background:var(--navy);border-color:var(--navy);color:#fff}
.pj-tw{overflow-x:auto;-webkit-overflow-scrolling:touch}
.pj-t{width:100%;border-collapse:collapse;font-size:13px}
.pj-t th{text-align:right;font-size:11px;letter-spacing:.04em;color:var(--mut);padding:6px 8px;border-bottom:1px solid var(--line);white-space:nowrap;position:sticky;top:0;background:var(--surface)}
.pj-t th:first-child,.pj-t td:first-child{text-align:left;position:sticky;left:0;background:var(--surface);z-index:1}
.pj-t td{padding:6px 8px;border-bottom:1px dashed var(--line);text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.pj-t tr.tot td{font-weight:700;border-top:1px solid var(--line);border-bottom:0}
.pj-t tr.ano td{background:color-mix(in srgb,var(--navy) 7%,var(--surface));font-weight:700;color:var(--navy)}
.pj-t td.neg{color:var(--bad)}.pj-t td.pos{color:var(--ok)}
.pj-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px 14px}
.pj-f{display:flex;flex-direction:column;gap:4px;font-size:12.5px}.pj-f>span{color:var(--mut);font-weight:600}
.pj-sec{grid-column:1/-1;font-size:11.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--mut);font-weight:700;margin-top:8px;border-bottom:1px solid var(--line);padding-bottom:4px}
.pj-av{font-size:12.5px;color:var(--mut);margin:10px 2px 0;line-height:1.5}
.pj-leg{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:var(--mut);margin-top:6px}
.pj-leg i{display:inline-block;width:12px;height:3px;border-radius:2px;margin-right:6px;vertical-align:middle}
.pj-graf svg{width:100%;height:auto;display:block}
`;
document.head.appendChild(css);

const LS = 'fce_projecao_v1';
const CEN = {
  Plano: { contratos: 4, inad: 0.10, pex: 0.75, psu: 0.75 },
  Realista: { contratos: 3, inad: 0.20, pex: 0.60, psu: 0.75 },
  Pessimista: { contratos: 2, inad: 0.30, pex: 0.50, psu: 0.50 }
};
// [chave, rótulo, padrão, tipo: r=R$, p=%, n=número, seção]
const CAMPOS = [
  ['sec', 'Honorários'],
  ['np', 'Parcelas por contrato', 24, 'n'], ['pf', 'Honorário fixo por parcela', 1500, 'r'], ['ex', 'Êxito potencial por contrato', 24000, 'r'],
  ['ex1', 'Êxito recebido do mês nº', 12, 'n'], ['ex2', 'Êxito recebido até o mês nº', 24, 'n'],
  ['su', 'Sucumbência média por contrato', 50000, 'r'], ['s1', 'Sucumbência do mês nº', 18, 'n'], ['s2', 'Sucumbência até o mês nº', 24, 'n'], ['dur', 'Duração média do caso (meses)', 24, 'n'],
  ['sec', 'Equipe'],
  ['carga', 'Processos ativos por advogado', 25, 'n'], ['cadv', 'Custo por advogado associado', 6000, 'r'], ['cps', 'Clientes por secretária', 60, 'n'],
  ['csec', 'Custo da secretária', 4500, 'r'], ['prov', '13º e férias (secretária)', 0.111, 'p'], ['ape', 'Advogados por estagiário', 2, 'n'], ['cest', 'Custo por estagiário', 1900, 'r'],
  ['sec', 'Sala e custos fixos'],
  ['abr', 'Mês de abertura da sala (1 = jan/27)', 7, 'n'], ['sala', 'Sala (aluguel, condomínio, IPTU…)', 12000, 'r'], ['inv', 'Investimento para equipar', 76000, 'r'],
  ['cau', 'Garantia do aluguel (caução)', 20700, 'r'], ['serv', 'Contador, softwares, IA e OAB', 5000, 'r'], ['mkp', 'Marketing: % do recebido', 0.15, 'p'],
  ['mkmin', 'Marketing: mínimo', 3000, 'r'], ['mkmax', 'Marketing: teto', 15000, 'r'], ['reaj', 'Reajuste anual de custos', 0.05, 'p'],
  ['sec', 'Impostos, retirada e caixa'],
  ['tax', 'Taxas de cobrança', 0.025, 'p'], ['hist', 'Faturamento médio mensal em 2026', 3000, 'r'], ['teto', 'Teto anual do Simples', 4800000, 'r'],
  ['lpr', 'Lucro Presumido: alíquota total', 0.1633, 'p'], ['pl', 'Pró-labore', 5000, 'r'], ['cpp', 'INSS patronal sobre o pró-labore', 0.2, 'p'],
  ['isen', 'Lucros isentos de IR por mês', 50000, 'r'], ['alvo', 'Retirada mensal desejada', 50000, 'r'], ['cxmin', 'Caixa mínimo a manter', 15000, 'r'], ['cx0', 'Caixa inicial', 0, 'r']
];
const PADRAO = () => { const o = { cen: 'Plano', meses: 48, douglas: true }; CAMPOS.forEach((c) => { if (c[0] !== 'sec') o[c[0]] = c[2]; }); Object.assign(o, JSON.parse(JSON.stringify(CEN))); return o; };
let P = null;
function carregarP() {
  P = PADRAO();
  try { const s = JSON.parse(localStorage.getItem(LS) || 'null'); if (s) Object.assign(P, s); } catch (e) {}
}
function salvarP() { try { localStorage.setItem(LS, JSON.stringify(P)); } catch (e) {} }
const SIMPLES = [[0, 0.045, 0], [180000.01, 0.09, 8100], [360000.01, 0.102, 12420], [720000.01, 0.14, 39780], [1800000.01, 0.22, 183780], [3600000.01, 0.33, 828000]];
function aliqSimples(rbt) {
  if (rbt <= 180000) return 0.045;
  let f = SIMPLES[0]; for (const x of SIMPLES) if (rbt >= x[0]) f = x;
  return (rbt * f[1] - f[2]) / rbt;
}
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const DOUGLAS = [0, 5000, 3500, 3500, 3500, 3500, 3500, 3500, 3500, 3500, 3500, 3500];

function calcular() {
  const c = P[P.cen] || CEN.Plano, n = P.meses, L = [];
  let cx = P.cx0;
  const porAno = {};
  for (let m = 1; m <= n; m++) {
    const ano = 2027 + Math.floor((m - 1) / 12);
    let pag = 0, ativos = 0, exC = 0, suC = 0;
    for (let k = 1; k <= m; k++) { const id = m - k + 1; if (id <= P.np) pag += c.contratos; if (id <= P.dur) ativos += c.contratos; if (id >= P.ex1 && id <= P.ex2) exC += c.contratos; if (id >= P.s1 && id <= P.s2) suC += c.contratos; }
    const fixo = pag * P.pf * (1 - c.inad);
    const exito = exC * P.ex * c.pex * (1 - c.inad) / Math.max(1, P.ex2 - P.ex1 + 1);
    const suc = suC * P.su * c.psu / Math.max(1, P.s2 - P.s1 + 1);
    const doug = P.douglas && m <= 12 ? DOUGLAS[m - 1] : 0;
    const rec = fixo + exito + suc + doug;
    let rbt = 0; for (let k = m - 12; k < m; k++) rbt += k >= 1 ? L[k - 1].rec : P.hist;
    const anoAnt = ano === 2027 ? P.hist * 12 : (porAno[ano - 1] || 0);
    const presumido = anoAnt > P.teto;
    const imp = presumido ? rec * P.lpr + Math.max(0, rec * 0.32 - 20000) * 0.1 : rec * aliqSimples(rbt);
    const taxas = (fixo + exito + doug) * P.tax;
    const rj = Math.pow(1 + P.reaj, ano - 2027), sala = m >= P.abr;
    const adv = Math.max(0, Math.ceil(ativos / P.carga) - 1);
    const sec = sala ? Math.max(1, Math.ceil(ativos / P.cps)) : 0;
    const est = sala ? Math.ceil((adv + 1) / P.ape) : 0;
    const desp = adv * P.cadv * rj + sec * P.csec * (1 + P.prov) * rj + est * P.cest * rj + (sala ? P.sala * rj : 0) + P.serv * rj +
      Math.max(P.mkmin, Math.min(rec * P.mkp, P.mkmax)) + P.pl * P.cpp;
    const res = rec - imp - taxas - desp;
    const invest = m === P.abr ? P.inv + P.cau : 0;
    const ret = Math.max(0, Math.min(P.alvo, cx + res - invest - P.cxmin));
    const ir = Math.max(0, ret - P.pl - P.isen) * 0.1;
    cx = cx + res - invest - ret - ir;
    porAno[ano] = (porAno[ano] || 0) + rec;
    L.push({ m, ano, mes: MES[(m - 1) % 12] + '/' + String(ano).slice(2), novos: c.contratos, pag, ativos, fixo, exito, suc, doug, rec, regime: presumido ? 'Presumido' : 'Simples', imp, taxas, adv, sec, est, desp, res, invest, ret, ir, cx });
  }
  return L;
}

const br = (v) => Math.round(v).toLocaleString('pt-BR');
const R = (v) => (v < -0.5 ? '−R$ ' + br(-v) : 'R$ ' + br(v));
const Rk = (v) => { const a = Math.abs(v), s = v < -0.5 ? '−' : ''; return a >= 1e6 ? s + 'R$ ' + (a / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + ' mi' : a >= 1000 ? s + 'R$ ' + br(a / 1000) + ' mil' : s + 'R$ ' + br(a); };

function grafico(L) {
  const W = 760, H = 230, pl = 56, pr = 10, pt = 12, pb = 26;
  const saidas = L.map((x) => x.imp + x.taxas + x.desp + x.invest + x.ret + x.ir);
  const max = Math.max(1, ...L.map((x) => x.rec), ...saidas);
  const X = (i) => pl + (W - pl - pr) * (L.length < 2 ? 0 : i / (L.length - 1)), Y = (v) => pt + (H - pt - pb) * (1 - v / max);
  const linha = (vs, cor) => '<polyline fill="none" stroke="' + cor + '" stroke-width="2" stroke-linejoin="round" points="' + vs.map((v, i) => X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join(' ') + '"/>';
  let g = '';
  for (let k = 0; k <= 4; k++) { const v = max * k / 4; g += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="var(--line)" stroke-width="1"/><text x="' + (pl - 6) + '" y="' + (Y(v) + 4) + '" text-anchor="end" font-size="11" fill="var(--mut)">' + Rk(v).replace('R$ ', '') + '</text>'; }
  L.forEach((x, i) => { if ((x.m - 1) % 12 === 0) g += '<text x="' + X(i) + '" y="' + (H - 8) + '" font-size="11" fill="var(--mut)">' + x.ano + '</text>'; });
  const pts = L.map((x, i) => '<rect x="' + (X(i) - 6) + '" y="' + pt + '" width="12" height="' + (H - pt - pb) + '" fill="transparent"><title>' + x.mes + ' — recebido ' + R(x.rec) + ' · saídas ' + R(saidas[i]) + ' · caixa ' + R(x.cx) + '</title></rect>').join('');
  return '<div class="pj-graf"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Recebido e saídas por mês">' + g + linha(L.map((x) => x.rec), 'var(--ok)') + linha(saidas, 'var(--bad)') + pts + '</svg></div>' +
    '<div class="pj-leg"><span><i style="background:var(--ok)"></i>Recebido no mês</span><span><i style="background:var(--bad)"></i>Saídas (impostos, despesas, investimento e retirada)</span></div>';
}

function resumoAnual(L) {
  const anos = [...new Set(L.map((x) => x.ano))];
  const soma = (a, k) => L.filter((x) => x.ano === a).reduce((s, x) => s + x[k], 0);
  const lin = [['Contratos novos', (a) => br(soma(a, 'novos'))], ['Honorário fixo', (a) => R(soma(a, 'fixo'))], ['Êxito', (a) => R(soma(a, 'exito'))], ['Sucumbência', (a) => R(soma(a, 'suc'))],
    ['Contrato Douglas', (a) => R(soma(a, 'doug'))], ['Total recebido', (a) => R(soma(a, 'rec')), 1], ['Impostos', (a) => R(soma(a, 'imp'))], ['Taxas de cobrança', (a) => R(soma(a, 'taxas'))],
    ['Despesas', (a) => R(soma(a, 'desp'))], ['Resultado antes da retirada', (a) => R(soma(a, 'res')), 1], ['Investimento + caução', (a) => R(soma(a, 'invest'))],
    ['Sua retirada no ano', (a) => R(soma(a, 'ret')), 1], ['Retirada média por mês', (a) => R(soma(a, 'ret') / L.filter((x) => x.ano === a).length)],
    ['Meses abaixo da retirada desejada', (a) => br(L.filter((x) => x.ano === a && x.ret < P.alvo - 0.5).length)],
    ['Menor caixa do ano', (a) => { const v = Math.min(...L.filter((x) => x.ano === a).map((x) => x.cx)); return { v, t: R(v) }; }],
    ['Caixa no fim do ano', (a) => { const v = L.filter((x) => x.ano === a).slice(-1)[0].cx; return { v, t: R(v) }; }],
    ['Regime tributário', (a) => L.find((x) => x.ano === a).regime],
    ['Equipe em dezembro (assoc. / secret. / estag.)', (a) => { const x = L.filter((y) => y.ano === a).slice(-1)[0]; return x.adv + ' / ' + x.sec + ' / ' + x.est; }]];
  return '<div class="pj-tw"><table class="pj-t"><thead><tr><th>Item</th>' + anos.map((a) => '<th>' + a + '</th>').join('') + '</tr></thead><tbody>' +
    lin.map(([t, f, b]) => '<tr' + (b ? ' style="font-weight:700"' : '') + '><td>' + t + '</td>' + anos.map((a) => { const v = f(a); return typeof v === 'object' ? '<td class="' + (v.v < 0 ? 'neg' : '') + '">' + v.t + '</td>' : '<td>' + v + '</td>'; }).join('') + '</tr>').join('') + '</tbody></table></div>';
}

function tabelaMensal(L) {
  const C = [['Mês', (x) => x.mes], ['Clientes pagando', (x) => br(x.pag)], ['Processos ativos', (x) => br(x.ativos)], ['Honorário fixo', (x) => R(x.fixo)], ['Êxito', (x) => R(x.exito)],
    ['Sucumbência', (x) => R(x.suc)], ['Douglas', (x) => R(x.doug)], ['Total recebido', (x) => '<b>' + R(x.rec) + '</b>'], ['Regime', (x) => x.regime], ['Impostos', (x) => R(x.imp)], ['Taxas', (x) => R(x.taxas)],
    ['Associados', (x) => x.adv], ['Secretárias', (x) => x.sec], ['Estagiários', (x) => x.est], ['Despesas', (x) => R(x.desp)], ['Resultado', (x) => R(x.res)],
    ['Investimento', (x) => R(x.invest)], ['Retirada', (x) => '<b>' + R(x.ret) + '</b>'], ['IR lucros', (x) => R(x.ir)], ['Caixa no fim do mês', (x) => R(x.cx)]];
  let h = '<div class="pj-tw" style="max-height:70vh"><table class="pj-t"><thead><tr>' + C.map((c) => '<th>' + c[0] + '</th>').join('') + '</tr></thead><tbody>';
  L.forEach((x) => { h += '<tr>' + C.map((c, i) => '<td' + (i === C.length - 1 ? ' class="' + (x.cx < 0 ? 'neg' : 'pos') + '"' : '') + '>' + c[1](x) + '</td>').join('') + '</tr>'; });
  return h + '</tbody></table></div>';
}

function premissas() {
  const c = P[P.cen];
  const fmt = (v, t) => t === 'p' ? String(+(v * 100).toFixed(2)).replace('.', ',') : String(v).replace('.', ',');
  const rot = (t) => t === 'p' ? ' (%)' : t === 'r' ? ' (R$)' : '';
  let h = '<div class="pj-g"><div class="pj-sec">Cenário ' + esc(P.cen) + '</div>' +
    [['contratos', 'Contratos novos por mês', 'n'], ['inad', 'Inadimplência', 'p'], ['pex', 'Probabilidade de êxito', 'p'], ['psu', 'Probabilidade de sucumbência', 'p']]
      .map(([k, t, ty]) => '<label class="pj-f"><span>' + t + rot(ty) + '</span><input class="inp" data-pc="' + k + '" data-t="' + ty + '" inputmode="decimal" value="' + fmt(c[k], ty) + '"></label>').join('');
  CAMPOS.forEach((x) => {
    if (x[0] === 'sec') { h += '<div class="pj-sec">' + esc(x[1]) + '</div>'; return; }
    h += '<label class="pj-f"><span>' + esc(x[1]) + rot(x[3]) + '</span><input class="inp" data-pk="' + x[0] + '" data-t="' + x[3] + '" inputmode="decimal" value="' + fmt(P[x[0]], x[3]) + '"></label>';
  });
  h += '<div class="pj-sec">Outros</div><label class="pj-f"><span>Horizonte</span><select class="sel" id="pjMeses">' + [24, 36, 48, 60].map((n) => '<option value="' + n + '"' + (P.meses === n ? ' selected' : '') + '>' + n + ' meses</option>').join('') + '</select></label>' +
    '<label class="pj-f"><span>Contrato do Douglas</span><select class="sel" id="pjDoug"><option value="1"' + (P.douglas ? ' selected' : '') + '>Incluir parcelas fixas de 2027</option><option value="0"' + (!P.douglas ? ' selected' : '') + '>Não incluir</option></select></label></div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><button class="btn" id="pjPadrao">Voltar aos valores padrão</button></div>' +
    '<p class="pj-av">As premissas ficam salvas neste aparelho. Os valores padrão são os da planilha: 24 parcelas de R$ 2.500 divididas em R$ 1.500 de fixo e R$ 1.000 de êxito (60/40), sucumbência de R$ 50 mil com 75% de probabilidade entre o 18º e o 24º mês.</p>';
  return h;
}

function desenhar() {
  const L = calcular();
  const ult = L[L.length - 1], minCx = Math.min(...L.map((x) => x.cx)), mMin = L.find((x) => x.cx === minCx);
  const m50 = L.find((x, i) => x.ret >= P.alvo - 0.5 && L.slice(i).every((y) => y.ret >= P.alvo - 0.5));
  const tot = (k) => L.reduce((s, x) => s + x[k], 0);
  const aba = S.pjAba || 'resumo';
  let corpo = '';
  if (aba === 'resumo') corpo = '<div class="pj-c"><h3>Recebido × saídas por mês</h3><p class="sub">Passe o dedo ou o mouse sobre o gráfico para ver os valores do mês.</p>' + grafico(L) + '</div><div class="pj-c"><h3>Resumo por ano</h3>' + resumoAnual(L) + '</div>';
  else if (aba === 'mensal') corpo = '<div class="pj-c"><h3>Mês a mês</h3><p class="sub">Role para o lado para ver todas as colunas.</p>' + tabelaMensal(L) + '</div>';
  else corpo = '<div class="pj-c"><h3>Premissas</h3><p class="sub">Altere qualquer valor: a projeção recalcula na hora.</p>' + premissas() + '</div>';
  $('#cont').innerHTML = '<div class="pj">' +
    '<div class="pj-c"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><div class="pj-seg" role="tablist">' + Object.keys(CEN).map((k) => '<button data-cen="' + k + '" class="' + (P.cen === k ? 'on' : '') + '">' + k + ' · ' + P[k].contratos + '/mês</button>').join('') + '</div>' +
    '<a class="btn" href="projecao.xlsx" download="Projecao_FCE_2027-2030.xlsx">' + ic('baixar', 's') + ' Baixar planilha</a></div>' +
    '<div class="pj-kpi" style="margin-top:12px">' +
    '<div>Recebido em ' + L.length + ' meses<b>' + Rk(tot('rec')) + '</b>' + Rk(tot('suc')) + ' de sucumbência</div>' +
    '<div class="' + (m50 ? 'ok' : 'bad') + '">Retirada de ' + Rk(P.alvo) + ' fixa a partir de<b>' + (m50 ? m50.mes : 'não chega') + '</b>' + Rk(tot('ret')) + ' retirados no período</div>' +
    '<div class="' + (minCx < 0 ? 'bad' : 'ok') + '">Menor caixa<b>' + Rk(minCx) + '</b>' + (minCx < 0 ? 'em ' + mMin.mes + ': falta dinheiro' : 'em ' + mMin.mes) + '</div>' +
    '<div>Caixa no fim<b>' + Rk(ult.cx) + '</b>' + ult.mes + '</div>' +
    '<div>Equipe no fim<b>' + (ult.adv + 1) + ' adv. · ' + ult.sec + ' sec. · ' + ult.est + ' est.</b>' + br(ult.ativos) + ' processos ativos</div></div></div>' +
    '<div class="pj-c pj-tabs"><div class="pj-seg" role="tablist">' + [['resumo', 'Resumo'], ['mensal', 'Mês a mês'], ['premissas', 'Premissas']].map(([k, t]) => '<button type="button" data-pja="' + k + '" class="' + (aba === k ? 'on' : '') + '">' + t + '</button>').join('') + '</div></div>' +
    corpo + '<p class="pj-av">Estimativa sem garantia de resultado. Êxito e sucumbência entram multiplicados pela probabilidade do cenário; parcelas e êxito já descontam a inadimplência. Impostos: Simples pela faixa do Anexo IV; acima de R$ 4,8 milhões no ano anterior, Lucro Presumido (aproximado). Confirme com o contador.</p></div>';
  $$('[data-cen]').forEach((b) => b.onclick = () => { P.cen = b.dataset.cen; salvarP(); desenhar(); });
  $$('[data-pja]').forEach((b) => b.onclick = () => { S.pjAba = b.dataset.pja; desenhar(); });
  const ler = (i) => { const v = parseFloat(String(i.value).replace(/\./g, '').replace(',', '.')); return isFinite(v) ? (i.dataset.t === 'p' ? v / 100 : v) : null; };
  let tm = null;
  const depois = () => { clearTimeout(tm); tm = setTimeout(() => { salvarP(); const y = scrollY; const foco = document.activeElement && (document.activeElement.dataset.pk || document.activeElement.dataset.pc); desenhar(); window.scrollTo(0, y); if (foco) { const e = $('[data-pk="' + foco + '"],[data-pc="' + foco + '"]'); if (e) { e.focus(); const n = e.value.length; try { e.setSelectionRange(n, n); } catch (x) {} } } }, 700); };
  $$('[data-pk]').forEach((i) => i.oninput = () => { const v = ler(i); if (v != null) { P[i.dataset.pk] = v; depois(); } });
  $$('[data-pc]').forEach((i) => i.oninput = () => { const v = ler(i); if (v != null) { P[P.cen][i.dataset.pc] = v; depois(); } });
  const sm = $('#pjMeses'); if (sm) sm.onchange = () => { P.meses = +sm.value; salvarP(); desenhar(); };
  const sd = $('#pjDoug'); if (sd) sd.onchange = () => { P.douglas = sd.value === '1'; salvarP(); desenhar(); };
  const bp = $('#pjPadrao'); if (bp) bp.onclick = () => { P = PADRAO(); salvarP(); desenhar(); toast('Premissas voltaram ao padrão.'); };
}

VIEWS.projecao = async () => {
  titulo('Projeção 2027–2030');
  if (!P) carregarP();
  desenhar();
};
FUNDOS.projecao = 'saguao';
})();
