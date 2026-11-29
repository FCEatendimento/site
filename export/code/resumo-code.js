
const r = $input.first().json.r || {};
const AREA = { negociacao: 'negociação', revisao: 'revisão', empresas: 'empresas', rural: 'crédito rural', alienacao: 'alienação fiduciária', leilao: 'leilão', execucoes: 'execuções', desbloqueio: 'desbloqueio', superendividamento: 'superendividamento', veiculos: 'veículos', condominio: 'condomínio', pronampe: 'Pronampe', investidor: 'investidor', indefinido: 'a definir' };
const brl = (n) => 'R$ ' + Math.round(Number(n || 0)).toLocaleString('pt-BR');
const d = (s) => String(s || '').split('-').reverse().slice(0, 2).join('/');
const meta = Number(r.meta_mes || 0), mes = Number(r.recebido_mes || 0);
const areas = String(r.areas || '').split(', ').filter(Boolean).map((x) => { const [a, n] = x.split(' '); return (AREA[a] || a) + ' ' + n; }).join(', ');
const partes = [
  'Leads: ' + r.novos + (areas ? ' (' + areas + ')' : '') + (Number(r.fora) ? '; ' + r.fora + ' fora do perfil' : '') + '.',
  'Consultas pagas: ' + r.consultas + '. Contratos: ' + r.contratos + (Number(r.contratos_valor) ? ' (' + brl(r.contratos_valor) + ')' : '') + '.',
  'Recebido na semana: ' + brl(r.recebido_sem) + '; no mês: ' + brl(mes) + (meta ? ' de ' + brl(meta) + ' (' + Math.round(100 * mes / meta) + '% da meta)' : '') + '.',
  'Anúncios: ' + brl(r.ads) + '.',
  'Próximos 7 dias: ' + r.prazos7 + ' prazo(s) e ' + r.compromissos7 + ' compromisso(s) de processo.',
  'Bancário: ' + (Number(r.malotes_vencidos) ? r.malotes_vencidos + ' malote(s) para reiterar (' + r.malotes_lista + ')' : 'nenhum malote vencido') + (r.estagio3 ? '; entram no estágio 3 esta semana: ' + r.estagio3 : '') + '.',
  Number(r.aprov) ? r.aprov + ' aprovação(ões) esperando você no app.' : ''
].filter(Boolean);
return [{ json: { tipo: 'RESUMO', titulo: 'semana de ' + d(r.de) + ' a ' + d(r.ate), resumo: partes.join(' ').slice(0, 690), caso_id: '', conversa_id: '', exige_decisao: false, payload: { origem: 'resumo_semanal' } } }];
