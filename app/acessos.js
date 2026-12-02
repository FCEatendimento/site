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

async function novoAcesso() {
  let tocouLogin = false;
  const corpo = '<label class="ac-campo"><span>Nome do cliente</span><input class="inp" id="acNome" autocomplete="off" placeholder="Ex.: Maria da Silva"></label>' +
    '<label class="ac-campo"><span>Login</span><input class="inp" id="acLogin" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="maria.silva"><small>De 3 a 40 caracteres: letras minúsculas, números, ponto, hífen ou sublinhado.</small></label>' +
    '<label class="ac-campo"><span>Senha (opcional)</span><input class="inp" id="acSenha" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Deixe em branco para gerar"><small>Se preencher, use pelo menos 10 caracteres. Em branco, o sistema gera uma senha forte.</small></label>' +
    '<label class="ac-campo"><span>WhatsApp do cliente (opcional)</span><input class="inp" id="acFone" inputmode="tel" autocomplete="off" placeholder="(51) 99999-9999"><small>Só para abrir a conversa no seu WhatsApp. Não fica guardado.</small></label>';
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
  const entrou = a.ultimo_acesso ? 'Último acesso em ' + fmtD(a.ultimo_acesso, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Ainda não entrou';
  return '<div class="item ac-linha" data-id="' + esc(a.id) + '"><div class="ic-circ ' + (a.ativo ? 'ouro' : '') + '">' + ic('pessoa', 's') + '</div>' +
    '<div class="mid"><div class="t">' + esc(a.nome) + ' <span class="chip ' + (a.ativo ? 'ok' : 'bad') + '">' + (a.ativo ? 'Ativo' : 'Desativado') + '</span></div>' +
    '<div class="d">Login <b>' + esc(a.login) + '</b> · ' + esc(entrou) + ' · ' + (a.docs ? a.docs + (Number(a.docs) === 1 ? ' documento' : ' documentos') : 'sem documentos') + '</div></div>' +
    '<div class="dir"><button class="btn sm" data-senha>Nova senha</button><button class="btn sm fant" data-ativo="' + (a.ativo ? '0' : '1') + '">' + (a.ativo ? 'Desativar' : 'Reativar') + '</button></div></div>';
}

VIEWS.acessos = async (_, forcar) => {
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
})();
