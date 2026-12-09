// Aba "Acesso do cliente" (#/acessos), 02/12/2026 — cria o login e a senha de um cliente para a Área do Cliente
// (https://fceadvogados.com.br/cliente/), troca a senha e ativa/desativa o acesso.
// O servidor (fluxo "FCE v2 | Cliente | Acessos (app)") confere a sessão do app e guarda só o hash da senha (bcrypt).
// A senha aparece UMA vez, na tela de criação. Nada é enviado ao cliente por aqui: o app só prepara a mensagem
// e o Dr. Fábio copia ou abre no próprio WhatsApp.
(function () {
const ADMIN = 'https://emerim.app.n8n.cloud/webhook/fce-cliente-admin';
const SITE = 'https://fceadvogados.com.br/cliente/';

const css = document.createElement('style');
css.textContent = `
.ac-intro{margin:12px 2px 0;font-size:13.5px;color:var(--mut);max-width:760px;line-height:1.5}
.ac-intro a{color:var(--gold);font-weight:600}
.ac-linha .dir{flex-direction:row;align-items:center;flex-wrap:wrap;justify-content:flex-end}
@media (max-width:620px){.ac-linha{flex-wrap:wrap}.ac-linha .dir{flex-basis:100%;justify-content:flex-start}}
.ac-cred{border:1px solid var(--line-2);border-radius:12px;background:var(--surface-2);padding:12px 14px;margin:0 0 12px}
.ac-cred .l{font-size:12px;color:var(--mut)}
.ac-cred .v{font:600 17px/1.3 ui-monospace,Menlo,Consolas,monospace;word-break:break-all;user-select:all}
.ac-cred .v.sn{font-size:22px;letter-spacing:.04em;color:var(--gold)}
.ac-campo{display:block;margin:0 0 12px}
.ac-campo span{display:block;font-size:12.5px;font-weight:600;margin:0 0 5px}
.ac-campo small{display:block;color:var(--mut);font-size:12px;margin-top:4px}
.ac-msg{min-height:150px;font-size:13.5px}
.ac-info{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px 16px}.ac-info span{display:block;font-size:11.5px;color:var(--mut)}.ac-info b{font-size:13.5px;overflow-wrap:anywhere}.ac-info a{color:var(--gold)}
.pv-wrap{margin-top:14px;display:flex;justify-content:center;background:var(--surface-2);border:1px solid var(--line-2);border-radius:14px;padding:12px}.pv-f{border:0;background:#fff;border-radius:10px;height:78vh;min-height:520px}.pv-f.cel{width:390px;max-width:100%}.pv-f.pc{width:100%}
.ed-res{border:1px dashed var(--line-2);border-radius:10px;padding:10px 12px;margin:0 0 10px;background:var(--surface)}.ed-res .tp{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 8px}.ed-res .tp b{margin-right:auto;font-size:13px}
.ed-bloco{margin-top:16px}.ed-bloco>h3{margin:0 0 4px;font-size:16px}.ed-bloco>p.mut{margin:0 0 12px;font-size:13px}
.ed-grade{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 14px}.ed-grade .full{grid-column:1/-1}
@media (max-width:620px){.ed-grade{grid-template-columns:1fr}}
.ed-item{border:1px solid var(--line-2);border-radius:12px;padding:12px 14px;margin:0 0 12px;background:var(--surface-2)}
.ed-item .tp{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 10px}.ed-item .tp b{margin-right:auto;font-size:13px}
.ed-acoes{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 0}
.ed-barra{position:sticky;bottom:0;display:flex;gap:10px;justify-content:flex-end;padding:12px 0;background:var(--bg,transparent);margin-top:18px}
`;
document.head.appendChild(css);

async function admin(acao, dados) {
  const r = await fetch(ADMIN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ action: acao, token: S.token }, dados || {})) });
  let j = null; try { j = await r.json(); } catch (e) {}
  if (j && j.erro === 'sessao') { sair(true); throw new Error('Sua sessão expirou. Entre de novo.'); }
  if (!r.ok || !j || j.ok === false) throw new Error((j && j.erro) || 'Não foi possível falar com o servidor.');
  return j.dados;
}

const semAcento = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '');
function sugerirLogin(nome) {
  const p = semAcento(nome).toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(Boolean);
  const peq = ['da', 'de', 'do', 'das', 'dos', 'e'];
  const u = p.filter((x) => !peq.includes(x));
  if (!u.length) return '';
  return u.length === 1 ? u[0] : u[0] + '.' + u[u.length - 1];
}
function foneWa(t) {
  let d = String(t || '').replace(/\D/g, '');
  if (d.length < 10) return '';
  if (!d.startsWith('55')) d = '55' + d;
  return d;
}
function mensagem(nome, login, senha) {
  const pn = String(nome || '').trim().split(/\s+/)[0] || '';
  return 'Olá, ' + pn + '. Segue o seu acesso à Área do Cliente da FCE Advogados, onde você acompanha a proposta, os documentos e o andamento do seu caso.\n\n' +
    'Endereço: ' + SITE + '\nLogin: ' + login + '\nSenha: ' + senha + '\n\n' +
    'O acesso é pessoal; não compartilhe a senha. Se tiver qualquer dúvida, é só me chamar.\n\nDr. Fábio Emerim · OAB/RS 88.912 · FCE Advogados';
}
function copiar(txt, msg, campo) {
  const fallback = () => { if (campo) { campo.focus(); campo.select(); } toast('Selecione e copie o texto.', true); };
  try { navigator.clipboard.writeText(txt).then(() => toast(msg || 'Copiado.'), fallback); } catch (e) { fallback(); }
}

// Mostra login e senha (uma única vez) com a mensagem pronta para copiar ou abrir no WhatsApp.
async function mostrarCredenciais(d, fone, titulo) {
  const msg = mensagem(d.nome, d.login, d.senha);
  const wa = foneWa(fone);
  const v = modal({
    titulo: titulo || 'Acesso criado',
    corpo: '<div class="ac-cred"><div class="l">Login</div><div class="v">' + esc(d.login) + '</div></div>' +
      '<div class="ac-cred"><div class="l">Senha (aparece só desta vez)</div><div class="v sn">' + esc(d.senha) + '</div></div>' +
      '<label class="ac-campo"><span>Mensagem para o cliente</span><textarea class="inp ac-msg" id="acMsg">' + esc(msg) + '</textarea>' +
      '<small>Nada foi enviado. Você copia a mensagem ou abre no seu WhatsApp e envia por lá.</small></label>',
    botoes: [
      { t: 'Copiar mensagem', c: 'pri', v: () => { copiar($('#acMsg').value, 'Mensagem copiada.', $('#acMsg')); return false; } },
      wa ? { t: 'Abrir no WhatsApp', c: 'fant', v: () => { window.open('https://wa.me/' + wa + '?text=' + encodeURIComponent($('#acMsg').value), '_blank', 'noopener'); return false; } } : { t: 'Copiar só a senha', c: 'fant', v: () => { copiar(d.senha, 'Senha copiada.'); return false; } },
      { t: 'Concluir', c: 'fant', v: true }
    ]
  });
  return v;
}

async function novoAcesso(pre) {
  pre = pre || {};
  let tocouLogin = false;
  const corpo = '<label class="ac-campo"><span>Nome do cliente</span><input class="inp" id="acNome" autocomplete="off" placeholder="Ex.: Maria da Silva" value="' + esc(pre.nome || '') + '"></label>' +
    '<label class="ac-campo"><span>Login</span><input class="inp" id="acLogin" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="maria.silva" value="' + esc(pre.nome ? sugerirLogin(pre.nome) : '') + '"><small>De 3 a 40 caracteres: letras minúsculas, números, ponto, hífen ou sublinhado.</small></label>' +
    '<label class="ac-campo"><span>Senha (opcional)</span><input class="inp" id="acSenha" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Deixe em branco para gerar"><small>Se preencher, use pelo menos 10 caracteres. Em branco, o sistema gera uma senha forte.</small></label>' +
    '<label class="ac-campo"><span>WhatsApp do cliente (opcional)</span><input class="inp" id="acFone" inputmode="tel" autocomplete="off" placeholder="(51) 99999-9999" value="' + esc(pre.fone || '') + '"><small>Só para abrir a conversa no seu WhatsApp. Não fica guardado.</small></label>';
  let d = null, fone = '';
  const digitando = (e) => {
    if (e.target.id === 'acNome' && !tocouLogin) { const l = $('#acLogin'); if (l) l.value = sugerirLogin(e.target.value); }
    if (e.target.id === 'acLogin') tocouLogin = true;
  };
  document.addEventListener('input', digitando);
  const ok = await modal({
    titulo: 'Novo acesso', corpo,
    botoes: [{ t: 'Cancelar', c: 'fant', v: null }, {
      t: 'Criar acesso', c: 'pri', v: (m) => {
        const nome = $('#acNome', m).value.trim(), login = $('#acLogin', m).value.trim().toLowerCase(), senha = $('#acSenha', m).value;
        if (nome.length < 2) { $('#acNome', m).focus(); toast('Informe o nome do cliente.', true); return false; }
        if (!/^[a-z0-9][a-z0-9._-]{2,39}$/.test(login)) { $('#acLogin', m).focus(); toast('Login inválido: de 3 a 40 caracteres, letras minúsculas, números, ponto, hífen ou sublinhado.', true); return false; }
        if (senha && senha.length < 10) { $('#acSenha', m).focus(); toast('A senha precisa ter pelo menos 10 caracteres.', true); return false; }
        fone = $('#acFone', m).value;
        return { nome, login, senha };
      }
    }]
  });
  document.removeEventListener('input', digitando);
  if (!ok) return;
  d = await admin('criar', ok);
  return { d, fone };
}

function linha(a) {
  const dt = (v) => fmtD(v, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const entrou = a.ultimo_acesso ? 'Último acesso em ' + dt(a.ultimo_acesso) : 'Ainda não entrou';
  return '<div class="item ac-linha" data-id="' + esc(a.id) + '"><div class="ic-circ ' + (a.ativo ? 'ouro' : '') + '">' + ic('pessoa', 's') + '</div>' +
    '<div class="mid"><div class="t">' + esc(a.nome) + ' <span class="chip ' + (a.ativo ? 'ok' : 'bad') + '">' + (a.ativo ? 'Ativo' : 'Desativado') + '</span></div>' +
    '<div class="d">Login <b>' + esc(a.login) + '</b> · ' + esc(entrou) + ' · ' + (a.docs ? a.docs + (Number(a.docs) === 1 ? ' documento' : ' documentos') : 'sem documentos') + (a.criado_em ? ' · criado em ' + fmtD(a.criado_em, { day: '2-digit', month: '2-digit', year: 'numeric' }) : '') + '</div></div>' +
    '<div class="dir"><a class="btn sm pri" href="#/clienteve/' + esc(a.id) + '">Ver como o cliente</a><a class="btn sm" href="#/acessos/' + esc(a.id) + '">Editar página</a><button class="btn sm fant" data-senha>Nova senha</button><button class="btn sm fant" data-ativo="' + (a.ativo ? '0' : '1') + '">' + (a.ativo ? 'Desativar' : 'Reativar') + '</button></div></div>';
}

// ---------- Editor da página do cliente: fase atual, linha do tempo e processos ----------
const MODELOS = {
  imovel: ['Diagnóstico e documentos', 'Prova do valor e melhorias', 'Medidas extrajudiciais', 'Ação judicial e pedido de urgência', 'Decisão', 'Recursos e acompanhamento', 'Encerramento'],
  divida: ['Diagnóstico', 'Pedido de contratos e extratos', 'Análise técnica', 'Negociação com o banco', 'Acordo ou medida judicial', 'Quitação e baixa das restrições']
};
const hojeBR = () => new Date().toLocaleDateString('pt-BR');
const campo = (cls, rot, id, val, tipo, ph) => '<label class="ac-campo ' + cls + '"><span>' + esc(rot) + '</span>' +
  (tipo === 'area' ? '<textarea class="inp" data-f="' + id + '" rows="3" placeholder="' + esc(ph || '') + '">' + esc(val || '') + '</textarea>' : '<input class="inp" data-f="' + id + '" value="' + esc(val || '') + '" placeholder="' + esc(ph || '') + '" autocomplete="off">') + '</label>';

function itemLinha(e, i, n) {
  return '<div class="ed-item" data-l="' + i + '"><div class="tp"><b>Etapa ' + (i + 1) + '</b>' +
    '<select class="inp" data-f="status" style="width:auto"><option value="feita"' + (e.status === 'feita' ? ' selected' : '') + '>Concluída</option><option value="atual"' + (e.status === 'atual' ? ' selected' : '') + '>Estamos aqui</option><option value="futura"' + (e.status !== 'feita' && e.status !== 'atual' ? ' selected' : '') + '>Ainda não</option></select>' +
    '<button class="btn sm fant" data-mv="-1"' + (i === 0 ? ' disabled' : '') + ' aria-label="Subir">↑</button><button class="btn sm fant" data-mv="1"' + (i === n - 1 ? ' disabled' : '') + ' aria-label="Descer">↓</button><button class="btn sm fant" data-rm aria-label="Remover etapa">Remover</button></div>' +
    '<div class="ed-grade">' + campo('', 'Título', 'titulo', e.titulo, '', 'Ex.: Medidas extrajudiciais') + campo('', 'Data ou período (opcional)', 'data', e.data, '', 'Ex.: Dez/2026') + campo('full', 'O que acontece nessa etapa (opcional)', 'texto', e.texto, 'area', 'Em palavras simples') + '</div></div>';
}
function itemPag(g, i, docs) {
  const opts = '<option value="">Sem boleto</option>' + docs.filter((x) => x.origem !== 'cliente').map((x) => '<option value="' + esc(x.id) + '"' + (g.doc === x.id ? ' selected' : '') + '>' + esc(x.titulo) + '</option>').join('');
  const v = g.valor === undefined || g.valor === '' ? '' : (typeof g.valor === 'number' ? g.valor.toFixed(2).replace('.', ',') : g.valor);
  return '<div class="ed-item" data-g="' + i + '"><div class="tp"><b>Parcela ' + (i + 1) + '</b><button class="btn sm fant" data-rm aria-label="Remover parcela">Remover</button></div><div class="ed-grade">' +
    campo('full', 'Descrição', 'pdesc', g.desc, '', 'Ex.: Parcela 1/12 ou Êxito: liminar') +
    '<label class="ac-campo"><span>Vencimento</span><input class="inp" type="date" data-f="pvenc" value="' + esc(g.venc || '') + '"></label>' +
    '<label class="ac-campo"><span>Valor (R$)</span><input class="inp" inputmode="decimal" data-f="pvalor" value="' + esc(v) + '" placeholder="2500,00"></label>' +
    '<label class="ac-campo"><span>Situação</span><select class="inp" data-f="pstatus"><option value="aberto"' + (g.status !== 'pago' && !g.pago_em ? ' selected' : '') + '>Em aberto</option><option value="pago"' + (g.status === 'pago' || g.pago_em ? ' selected' : '') + '>Pago</option></select></label>' +
    '<label class="ac-campo"><span>Pago em</span><input class="inp" type="date" data-f="ppago" value="' + esc(g.pago_em || '') + '"></label>' +
    '<label class="ac-campo full"><span>Boleto</span><select class="inp" data-f="pdoc">' + opts + '</select></label></div></div>';
}
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const mesAtual = () => { const t = new Date(); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0'); };
const mesRot = (m) => { const p = /^(\d{4})-(\d{2})$/.exec(m || ''); return p ? MESES[+p[2] - 1] + ' de ' + p[1] : (m || ''); };
const novoId = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
// todo caso em andamento ganha o rascunho do resumo do mês corrente (o cliente só vê depois de liberado)
function garantirResumo(k) { if (k.status === 'encerrado') return; k.resumos = k.resumos || []; if (!k.resumos.some((r) => r.mes === mesAtual())) k.resumos.push({ mes: mesAtual(), texto: '', publicado: false }); }
function itemCaso(k, i) {
  const rs = (k.resumos || []).map((r, j) => '<div class="ed-res" data-r="' + j + '"><div class="tp"><b>Resumo de ' + esc(mesRot(r.mes)) + '</b><span class="chip ' + (r.publicado ? 'ok' : 'warn') + '">' + (r.publicado ? 'Visível ao cliente' : 'Rascunho') + '</span><button class="btn sm fant" data-rmr aria-label="Remover resumo">Remover</button></div>' +
    '<div class="ed-grade"><label class="ac-campo"><span>Mês</span><input class="inp" type="month" data-f="rmes" value="' + esc(r.mes || '') + '"></label>' +
    '<label class="ac-campo" style="align-self:end"><span style="display:flex;gap:8px;align-items:center;font-weight:600"><input type="checkbox" data-f="rpub"' + (r.publicado ? ' checked' : '') + '> Liberar para o cliente</span></label>' +
    campo('full', 'O que aconteceu no mês e o que vem a seguir (linguagem simples)', 'rtexto', r.texto, 'area', 'Ex.: Em dezembro protocolamos... Agora aguardamos...') + '</div></div>').join('');
  return '<div class="ed-item" data-c="' + i + '"><div class="tp"><b>Caso ' + (i + 1) + '</b><select class="inp" data-f="cstatus" style="width:auto"><option value="andamento"' + (k.status !== 'encerrado' ? ' selected' : '') + '>Em andamento</option><option value="encerrado"' + (k.status === 'encerrado' ? ' selected' : '') + '>Encerrado</option></select><button class="btn sm fant" data-rmc aria-label="Remover caso">Remover</button></div>' +
    '<div class="ed-grade">' + campo('full', 'Nome do caso', 'ctitulo', k.titulo, '', 'Ex.: Financiamento da Caixa — anulação da execução') + campo('', 'Tribunal / vara (se houver processo)', 'ctrib', k.tribunal, '', 'Ex.: Justiça Federal de Novo Hamburgo') + campo('', 'Número do processo', 'cnum', k.numero, '') +
    campo('full', 'Fase atual, em palavras simples', 'cfase', k.fase, '', 'Ex.: Aguardando o juiz decidir o pedido de urgência') + campo('', 'Próximo passo', 'cprox', k.proximo, '') + campo('', 'Prazo', 'cprazo', k.prazo, '', 'Ex.: 15 dias úteis') + '</div>' +
    '<p class="sub3" style="margin:6px 0 8px;font-weight:600;font-size:13px">Resumos mensais</p>' + rs + '<div class="ed-acoes"><button class="btn sm fant" data-addr>+ Resumo do mês</button></div></div>';
}
function itemProc(p, i) {
  return '<div class="ed-item" data-p="' + i + '"><div class="tp"><b>Ação ' + (i + 1) + '</b><button class="btn sm fant" data-rm aria-label="Remover ação">Remover</button></div><div class="ed-grade">' +
    campo('full', 'Nome da ação', 'titulo', p.titulo, '', 'Ex.: Ação contra a Caixa (anulação da execução)') + campo('', 'Tribunal / vara', 'tribunal', p.tribunal, '', 'Ex.: Justiça Federal de Novo Hamburgo') + campo('', 'Número do processo', 'numero', p.numero, '') +
    campo('full', 'Fase, em palavras simples', 'fase', p.fase, '', 'Ex.: Aguardando o juiz decidir o pedido de urgência') + campo('full', 'Última movimentação, explicada', 'ultima', p.ultima, 'area', 'O que aconteceu e o que significa') +
    campo('', 'Próximo passo', 'proximo', p.proximo, '') + campo('', 'Prazo', 'prazo', p.prazo, '', 'Ex.: 15 dias úteis') + campo('', 'Atualizado em', 'atualizado', p.atualizado, '', hojeBR()) + '</div></div>';
}

async function editarPagina(id) {
  titulo('Página do cliente', '<a class="btn sm pri" href="#/clienteve/' + esc(id) + '">Ver como o cliente</a> <a class="btn sm fant" href="#/acessos">Voltar</a>');
  carregando(3);
  const d = await admin('ler', { id });
  const caso = Object.assign({}, d.caso || {});
  let linha = Array.isArray(d.linha) ? d.linha.map((x) => Object.assign({}, x)) : [];
  let procs = Array.isArray(d.processos) ? d.processos.map((x) => Object.assign({}, x)) : [];
  let ob = d.objetivos && typeof d.objetivos === 'object' ? d.objetivos : {};
  let pags = Array.isArray(d.pagamentos) ? d.pagamentos.map((x) => Object.assign({}, x)) : [];
  let casos = Array.isArray((d.conteudo || {}).casos) ? d.conteudo.casos.map((x) => Object.assign({}, x, { resumos: (x.resumos || []).map((r) => Object.assign({}, r)) })) : [];
  if (!casos.length) {
    if (procs.length) casos = procs.map((p) => ({ id: novoId(), titulo: p.titulo || 'Processo', status: 'andamento', tribunal: p.tribunal, numero: p.numero, fase: p.fase, proximo: p.proximo, prazo: p.prazo, resumos: p.ultima ? [{ mes: mesAtual(), texto: p.ultima, publicado: false }] : [] }));
    else if (caso.fase || caso.proximo || caso.resumo) casos = [{ id: novoId(), titulo: 'Meu caso', status: 'andamento', fase: caso.fase, proximo: caso.proximo, prazo: caso.prazo, resumos: caso.resumo ? [{ mes: mesAtual(), texto: caso.resumo, publicado: true }] : [] }];
  }
  casos.forEach(garantirResumo);
  let docs = [];
  try { docs = await admin('docs', { id }); } catch (e) { docs = []; }
  const obTxt = (a) => (Array.isArray(a) ? a : []).map((x) => (x.h || '') + (x.t ? ' | ' + x.t : '')).join('\n');
  const obParse = (t) => String(t || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => { const i = l.indexOf('|'); return i < 0 ? { h: l } : { h: l.slice(0, i).trim(), t: l.slice(i + 1).trim() }; });
  const cont = $('#cont');
  const val = (root, f) => { const e = $('[data-f="' + f + '"]', root); return e ? e.value.trim() : ''; };
  const coletar = () => {
    casos = $$('[data-c]', cont).map((el, n) => {
      const k = Object.assign({}, casos[n] || {});
      k.titulo = val(el, 'ctitulo'); k.status = val(el, 'cstatus') || 'andamento'; k.tribunal = val(el, 'ctrib'); k.numero = val(el, 'cnum'); k.fase = val(el, 'cfase'); k.proximo = val(el, 'cprox'); k.prazo = val(el, 'cprazo');
      k.resumos = $$('[data-r]', el).map((re) => ({ mes: val(re, 'rmes'), texto: val(re, 'rtexto'), publicado: !!($('[data-f="rpub"]', re) || {}).checked }));
      return k;
    });
    pags = $$('[data-g]', cont).map((el) => ({ desc: val(el, 'pdesc'), venc: val(el, 'pvenc'), valor: val(el, 'pvalor'), status: val(el, 'pstatus'), pago_em: val(el, 'ppago'), doc: val(el, 'pdoc') }));
    linha = $$('[data-l]', cont).map((el) => ({ status: val(el, 'status'), titulo: val(el, 'titulo'), data: val(el, 'data'), texto: val(el, 'texto') }));
  };
  const desenhar = () => {
    cont.innerHTML = '<p class="ac-intro">Página de <b>' + esc(d.nome) + '</b> (login ' + esc(d.login) + '). O que você preencher aparece na Área do Cliente, em “Meu caso”, “Linha do tempo” e “Processos”. Escreva em linguagem simples, sem juridiquês. Só aparece para o cliente depois de salvar.</p>' +
      '<div class="card ed-bloco" style="padding:16px"><h3>Casos do cliente</h3><p class="mut">Cada caso que o escritório cria aqui entra na pasta do cliente e aparece na aba “Meus casos” assim que você salvar. O resumo de cada mês nasce como rascunho: o cliente só o vê quando você marcar “Liberar para o cliente”. Nada é enviado por mensagem.</p>' +
      casos.map((k, i) => itemCaso(k, i)).join('') +
      '<div class="ed-acoes"><button class="btn sm pri" id="edAddC">+ Caso</button></div></div>' +
      '<div class="card ed-bloco" style="padding:16px"><h3>Linha do tempo</h3><p class="mut">Marque uma etapa como “Estamos aqui”. As concluídas ficam em dourado e as demais, apagadas.</p>' +
      linha.map((e, i) => itemLinha(e, i, linha.length)).join('') +
      '<div class="ed-acoes"><button class="btn sm pri" id="edAddL">+ Etapa</button><button class="btn sm fant" id="edMod1">Modelo: imóvel em leilão</button><button class="btn sm fant" id="edMod2">Modelo: dívida bancária</button></div></div>' +
      '<div class="card ed-bloco" style="padding:16px"><h3>Pagamentos dos honorários</h3><p class="mut">Parcelas que o cliente vê na aba Pagamentos. Marque “Pago” e a data quando o pagamento cair; vincule o boleto enviado em Documentos.</p>' +
      pags.map((g, i) => itemPag(g, i, docs)).join('') +
      '<div class="ed-acoes"><button class="btn sm pri" id="edAddG">+ Parcela</button><button class="btn sm fant" id="edGerar">Gerar parcelas</button></div></div>' +
      '<div class="card ed-bloco" style="padding:16px"><h3>Documentos</h3><p class="mut">O cliente envia os dele pela área do cliente. Aqui você vê tudo e envia para ele o contrato, o Registrato, o relatório atualizado de cada caso ou processo, boletos e outros documentos. O cliente vê cada tipo em seu próprio grupo.</p>' +
      (docs.length ? docs.map((x) => '<div class="ed-item" data-d="' + esc(x.id) + '"><div class="tp"><b style="min-width:0;overflow-wrap:anywhere">' + esc(x.titulo) + '</b><button class="btn sm fant" data-dl>Baixar</button><button class="btn sm fant" data-dx>Apagar</button></div><div class="mut" style="font-size:12.5px">' + esc([x.categoria, x.nome, x.origem === 'cliente' ? 'enviado pelo cliente' : 'do escritório', x.tam ? Math.max(1, Math.round(x.tam / 1024)) + ' KB' : ''].filter(Boolean).join(' · ')) + '</div></div>').join('') : '<p class="mut">Nenhum documento ainda.</p>') +
      '<div class="ed-item"><div class="tp"><b>Enviar ao cliente</b></div><div class="ed-grade"><label class="ac-campo"><span>Tipo</span><select class="inp" id="edDCat"><option>Contrato</option><option>Registrato</option><option>Relatório do caso</option><option>Boleto</option><option>Do processo</option><option>Outros</option></select></label>' + campo('', 'Descrição', 'dtit', '', '', 'Ex.: Relatório atualizado, proc. 5001234-56.2026') + '<label class="ac-campo full"><span>Arquivo (até 9 MB)</span><input type="file" id="edDArq" class="inp"></label></div><div class="ed-acoes"><button class="btn sm pri" id="edDEnv">Enviar documento</button></div></div></div>' +
      '<div class="ed-barra"><a class="btn fant" href="#/acessos">Cancelar</a><button class="btn pri" id="edSalvar">Salvar</button></div>';
    $('#edAddL').onclick = () => { coletar(); linha.push({ status: linha.some((x) => x.status === 'atual') ? 'futura' : 'atual', titulo: '' }); desenhar(); };
    const modelo = (k) => async () => {
      coletar();
      if (linha.some((x) => x.titulo) && !(await confirmar('Trocar a linha do tempo?', 'As etapas atuais serão substituídas pelo modelo.', 'Usar o modelo', true))) return;
      linha = MODELOS[k].map((t, i) => ({ titulo: t, status: i === 0 ? 'atual' : 'futura' })); desenhar();
    };
    $('#edMod1').onclick = modelo('imovel'); $('#edMod2').onclick = modelo('divida');
    $$('[data-l]', cont).forEach((el) => {
      const i = Number(el.dataset.l);
      $('[data-rm]', el).onclick = () => { coletar(); linha.splice(i, 1); desenhar(); };
      $$('[data-mv]', el).forEach((b) => { b.onclick = () => { coletar(); const j = i + Number(b.dataset.mv); if (j < 0 || j >= linha.length) return; const t = linha[i]; linha[i] = linha[j]; linha[j] = t; desenhar(); }; });
      $('[data-f="status"]', el).onchange = (ev) => { if (ev.target.value === 'atual') $$('[data-l] [data-f="status"]', cont).forEach((o) => { if (o !== ev.target && o.value === 'atual') o.value = 'feita'; }); };
    });
    $('#edAddC').onclick = () => { coletar(); const k = { id: novoId(), titulo: '', status: 'andamento', resumos: [] }; garantirResumo(k); casos.push(k); desenhar(); };
    $$('[data-c]', cont).forEach((el) => {
      const i = Number(el.dataset.c);
      $('[data-rmc]', el).onclick = async () => { if (!(await confirmar('Remover o caso?', 'O caso e todos os resumos dele saem da pasta e o cliente deixa de vê-los depois de salvar.', 'Remover', true))) return; coletar(); casos.splice(i, 1); desenhar(); };
      $('[data-addr]', el).onclick = () => { coletar(); const k = casos[i]; const m = mesAtual(); const ja = (k.resumos || []).find((r) => r.mes === m); if (ja) { toast('Já existe o resumo de ' + mesRot(m) + '. Edite-o abaixo.', true); return; } (k.resumos = k.resumos || []).push({ mes: m, texto: '', publicado: false }); desenhar(); };
      $$('[data-r]', el).forEach((re) => { $('[data-rmr]', re).onclick = () => { coletar(); casos[i].resumos.splice(Number(re.dataset.r), 1); desenhar(); }; });
    });
    $('#edAddG').onclick = () => { coletar(); pags.push({ status: 'aberto' }); desenhar(); };
    $$('[data-g]', cont).forEach((el) => { $('[data-rm]', el).onclick = () => { coletar(); pags.splice(Number(el.dataset.g), 1); desenhar(); }; });
    $('#edGerar').onclick = async () => {
      coletar();
      const r = await modal({ titulo: 'Gerar parcelas', corpo: '<label class="ac-campo"><span>Quantidade de parcelas</span><input class="inp" id="gN" inputmode="numeric" value="12"></label><label class="ac-campo"><span>Valor de cada parcela (R$)</span><input class="inp" id="gV" inputmode="decimal" value="2500,00"></label><label class="ac-campo"><span>Vencimento da primeira</span><input class="inp" type="date" id="gD"></label><small class="mut">As demais vencem no mesmo dia dos meses seguintes. Substitui as parcelas “Parcela x/n” já criadas.</small>',
        botoes: [{ t: 'Cancelar', c: 'fant', v: null }, { t: 'Gerar', c: 'pri', v: (m) => { const n = parseInt($('#gN', m).value, 10), v = parseFloat(String($('#gV', m).value).replace(/\./g, '').replace(',', '.')), di = $('#gD', m).value; if (!(n >= 1 && n <= 40) || !(v > 0) || !di) { toast('Preencha quantidade (1 a 40), valor e a data da primeira.', true); return false; } return { n, v, di }; } }] });
      if (!r) return;
      const [y, mo, dia] = r.di.split('-').map(Number);
      const novas = Array.from({ length: r.n }, (_, i) => { const t = new Date(y, mo - 1 + i, 1), ult = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate(); const dd = Math.min(dia, ult); return { desc: 'Parcela ' + (i + 1) + '/' + r.n, venc: t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(dd).padStart(2, '0'), valor: r.v, status: 'aberto' }; });
      pags = pags.filter((g) => !/^Parcela \d+\/\d+$/.test(g.desc || '')).concat(novas); desenhar();
    };
    $$('[data-d]', cont).forEach((el) => {
      const x = docs.find((q) => String(q.id) === el.dataset.d); if (!x) return;
      $('[data-dl]', el).onclick = async (ev) => { try { await agir(ev.currentTarget, async () => { const f = await admin('doc_baixar', { doc: x.id }); const bin = atob(f.b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([u], { type: f.mime || 'application/octet-stream' })); a.download = f.nome || 'documento'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }); } catch (e) {} };
      $('[data-dx]', el).onclick = async () => {
        if (!(await confirmar('Apagar o documento?', '“' + x.titulo + '” será removido e o cliente deixa de vê-lo. Não dá para desfazer.', 'Apagar', true))) return;
        try { await admin('doc_apagar', { doc: x.id }); coletar(); docs = await admin('docs', { id }); desenhar(); toast('Documento apagado.'); } catch (e) { toast(e.message || 'Não foi possível apagar.', true); }
      };
    });
    $('#edDEnv').onclick = async (ev) => {
      const f = ($('#edDArq').files || [])[0]; if (!f) { toast('Escolha o arquivo.', true); return; }
      if (f.size > 9 * 1024 * 1024) { toast('O arquivo passa de 9 MB.', true); return; }
      const b64 = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => no(new Error('Não foi possível ler o arquivo.')); r.readAsDataURL(f); }).catch((e) => { toast(e.message, true); return null; });
      if (!b64) return;
      try {
        await agir(ev.currentTarget, () => admin('doc_enviar', { id, titulo: val(cont, 'dtit') || f.name, categoria: $('#edDCat').value, arquivo: f.name, mime: f.type || 'application/octet-stream', b64 }), 'Documento enviado.');
        coletar(); docs = await admin('docs', { id }); desenhar();
      } catch (e) {}
    };
    $('#edSalvar').onclick = async (ev) => {
      coletar();
      const l2 = linha.filter((x) => x.titulo), p2 = procs.filter((x) => x.titulo);
      if (linha.length !== l2.length) { toast('Preencha o título de cada etapa da linha do tempo, ou remova a etapa vazia.', true); return; }
      if (casos.some((k) => !k.titulo)) { toast('Dê um nome a cada caso, ou remova o caso vazio.', true); return; }
      if (casos.some((k) => (k.resumos || []).some((r) => r.publicado && !r.texto))) { toast('Um resumo marcado para liberar está sem texto.', true); return; }
      const casosOut = casos.map((k) => { const o = { id: k.id || novoId(), titulo: k.titulo, status: k.status === 'encerrado' ? 'encerrado' : 'andamento' }; ['tribunal', 'numero', 'fase', 'proximo', 'prazo'].forEach((c) => { if (k[c]) o[c] = k[c]; }); o.resumos = (k.resumos || []).filter((r) => r.texto && r.mes).map((r) => ({ mes: r.mes, texto: r.texto, publicado: !!r.publicado })).sort((x, y) => String(y.mes).localeCompare(String(x.mes))); return o; });
      const casoOut = Object.assign({}, caso); Object.keys(casoOut).forEach((k) => { const v = casoOut[k]; if (!v || (Array.isArray(v) && !v.length)) delete casoOut[k]; });
      const pagOut = pags.filter((g) => g.desc || g.venc || g.valor).map((g) => { const v = parseFloat(String(g.valor || '0').replace(/\./g, '').replace(',', '.')) ; const o = { desc: g.desc, venc: g.venc, valor: isNaN(v) ? 0 : v, status: g.pago_em || g.status === 'pago' ? 'pago' : 'aberto' }; if (g.pago_em) o.pago_em = g.pago_em; if (g.doc) o.doc = g.doc; return o; });
      if (pagOut.some((g) => !g.desc || !g.venc || !(g.valor > 0))) { toast('Cada parcela precisa de descrição, vencimento e valor.', true); return; }
      const obOut = { partida: ob.partida || [], meta: ob.meta || [] };
      const lim = (o) => { const r = {}; Object.keys(o).forEach((k) => { if (o[k]) r[k] = o[k]; }); return r; };
      try {
        await agir(ev.currentTarget, () => admin('salvar', { id, casos: casosOut.length ? casosOut : null, caso: Object.keys(casoOut).length ? casoOut : null, linha: l2.length ? l2.map(lim) : null, processos: p2.length ? p2.map(lim) : null, objetivos: (obOut.partida.length || obOut.meta.length) ? obOut : null, pagamentos: pagOut.length ? pagOut : null }), 'Página salva. Os casos já aparecem na pasta do cliente; só os resumos liberados ficam visíveis.');
        location.hash = '#/acessos';
      } catch (e) { /* agir já mostrou o aviso */ }
    };
  };
  desenhar();
}

window.fceAcessos = { admin, novoAcesso, mostrarCredenciais };
VIEWS.acessos = async (arg, forcar) => {
  if (arg) return editarPagina(arg);
  titulo('Acessos', '<button class="btn pri sm" id="acNovo" aria-label="Novo acesso" title="Novo acesso">' + '<b style="font-size:19px;line-height:1">+</b><span class="so-desk"> Novo acesso</span></button>');
  if (!S.cache.acessos) carregando(3);
  const lista = await admin('listar');
  S.cache.acessos = { d: lista, t: Date.now() };
  const intro = '<p class="ac-intro">Crie o login e a senha de um cliente para ele entrar na <a href="' + SITE + '" target="_blank" rel="noopener">Área do Cliente</a>. A senha aparece uma única vez, na criação; se o cliente perder, gere uma nova (a anterior deixa de valer). Desativar o acesso derruba as sessões abertas.</p>';
  $('#cont').innerHTML = intro + (lista.length
    ? '<div class="card lista" style="margin-top:14px">' + lista.map(linha).join('') + '</div>'
    : '<div class="card" style="margin-top:14px"><div class="vazio">' + ic('pessoa') + '<div>Nenhum acesso criado ainda.</div></div></div>');

  const recarregar = () => rota(true);
  const criar = async () => {
    try {
      const r = await novoAcesso(); if (!r) return;
      await recarregar();
      await mostrarCredenciais(r.d, r.fone, 'Acesso criado');
    } catch (e) { toast(e.message || 'Não foi possível criar o acesso.', true); }
  };
  const bn = $('#acNovo'); if (bn) bn.onclick = criar;

  $$('.ac-linha').forEach((el) => {
    const a = lista.find((x) => String(x.id) === el.dataset.id); if (!a) return;
    const bs = $('[data-senha]', el), ba = $('[data-ativo]', el);
    bs.onclick = async () => {
      const ok = await confirmar('Gerar nova senha?', 'A senha atual de ' + a.nome + ' deixa de valer e as sessões abertas dele são encerradas. A nova senha aparece só desta vez.', 'Gerar nova senha', true);
      if (!ok) return;
      bs.disabled = true;
      try { const d = await admin('nova_senha', { id: a.id }); await mostrarCredenciais(d, '', 'Nova senha'); rota(true); }
      catch (e) { toast(e.message || 'Não foi possível trocar a senha.', true); } finally { bs.disabled = false; }
    };
    ba.onclick = async () => {
      const ativar = ba.dataset.ativo === '1';
      if (!ativar && !(await confirmar('Desativar o acesso?', a.nome + ' não conseguirá mais entrar na Área do Cliente até você reativar.', 'Desativar', true))) return;
      ba.disabled = true;
      try { await admin('ativo', { id: a.id, ativo: ativar }); toast(ativar ? 'Acesso reativado.' : 'Acesso desativado.'); rota(true); }
      catch (e) { toast(e.message || 'Não foi possível alterar o acesso.', true); ba.disabled = false; }
    };
  });
};

// ---------- Pré-visualização: o que o cliente vê na Área do Cliente ----------
let prevOuvinte = null;
VIEWS.clienteve = async (id) => {
  titulo('Como o cliente vê', '<a class="btn sm fant" href="#/acessos">Voltar</a>');
  carregando(3);
  const [d, docs] = await Promise.all([admin('ler', { id }), admin('docs', { id }).catch(() => [])]);
  const cont0 = JSON.parse(JSON.stringify(d.conteudo || {})); if (Array.isArray(cont0.casos)) cont0.casos.forEach((k) => { k.resumos = (k.resumos || []).filter((r) => r.publicado === true); });
  const dados = { ok: true, nome: d.nome, conteudo: cont0, docs: (docs || []).filter((x) => x.publicado !== false).map((x) => ({ id: x.id, titulo: x.titulo, categoria: x.categoria, nome: x.nome, origem: x.origem, tam: x.tam, data: x.data })) };
  const dt = (v) => fmtD(v, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    $('#cont').innerHTML = '<div class="card" style="margin-top:12px;padding:14px 16px"><div class="ac-info">' +
    '<div><span>Cliente</span><b>' + esc(d.nome) + '</b></div><div><span>Login</span><b>' + esc(d.login) + '</b></div>' +
    '<div><span>Situação</span><b>' + (d.ativo === false ? 'Desativado' : 'Ativo') + '</b></div>' +
    '<div><span>Último acesso</span><b>' + (d.ultimo_acesso ? esc(dt(d.ultimo_acesso)) : 'Ainda não entrou') + '</b></div>' +
    '<div><span>Criado em</span><b>' + (d.criado_em ? esc(fmtD(d.criado_em, { day: '2-digit', month: '2-digit', year: 'numeric' })) : '—') + '</b></div>' +
    '<div><span>Endereço</span><b><a href="' + SITE + '" target="_blank" rel="noopener">' + esc(SITE.replace('https://', '')) + '</a></b></div>' +
    '<div><span>Documentos que ele vê</span><b>' + dados.docs.length + '</b></div></div>' +
    '<div class="ed-acoes" style="margin-top:12px"><a class="btn sm" href="#/acessos/' + esc(id) + '">Editar página</a><button class="btn sm fant" id="pvSenha">Nova senha</button><button class="btn sm fant" id="pvCopiar">Copiar endereço e login</button>' +
    '<span style="flex:1"></span><div class="fseg" style="margin:0"><button class="on" data-w="cel">Celular</button><button data-w="pc">Computador</button></div></div>' +
    '<p class="mut" style="font-size:12.5px;margin:10px 0 0">Esta é a página exatamente como <b>' + esc(d.nome.split(' ')[0]) + '</b> a enxerga, com o que está salvo agora. Nada é enviado ao cliente e nada é gravado por aqui.</p></div>' +
    '<div class="pv-wrap" id="pvWrap"><iframe id="prevF" class="pv-f cel" title="Área do cliente" src="' + location.origin + '/cliente/?previa=1"></iframe></div>';
  const fr = $('#prevF');
  if (prevOuvinte) window.removeEventListener('message', prevOuvinte);
  prevOuvinte = async (e) => {
    if (e.origin !== location.origin || !e.data || !document.getElementById('prevF')) return;
    if (e.data.fcePrev === 'pronto') fr.contentWindow.postMessage({ fcePrev: 'dados', d: dados }, location.origin);
    if (e.data.fcePrev === 'baixar') {
      try {
        const f = await admin('doc_baixar', { doc: e.data.doc }); const bin = atob(f.b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([u], { type: f.mime || 'application/octet-stream' })); a.download = f.nome || 'documento'; document.body.appendChild(a); a.click(); a.remove();
      } catch (er) { toast(er.message || 'Não foi possível baixar.', true); }
    }
  };
  window.addEventListener('message', prevOuvinte);
  $$('[data-w]').forEach((b) => { b.onclick = () => { $$('[data-w]').forEach((x) => x.classList.toggle('on', x === b)); fr.className = 'pv-f ' + b.dataset.w; }; });
  $('#pvCopiar').onclick = () => copiar('Área do Cliente da FCE Advogados\nEndereço: ' + SITE + '\nLogin: ' + d.login, 'Endereço e login copiados.');
  $('#pvSenha').onclick = async () => {
    if (!(await confirmar('Gerar nova senha?', 'A senha atual de ' + d.nome + ' deixa de valer e as sessões abertas dele são encerradas. A nova senha aparece só desta vez e nada é enviado a ele.', 'Gerar nova senha', true))) return;
    try { const r = await admin('nova_senha', { id }); await mostrarCredenciais(r, '', 'Nova senha'); } catch (er) { toast(er.message || 'Não foi possível trocar a senha.', true); }
  };
};
})();
