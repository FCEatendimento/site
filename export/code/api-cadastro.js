// Listas por trás dos números dos Indicadores, follow-up dos leads antes do diagnóstico e cadastro do cliente (12/11/2026).
const b = $('Pedido do App').first().json.body || {};
const acao = String(b.acao || '');
const ACOES = ['ind_lista', 'followup', 'cadastro', 'cadastro_salvar', 'cadastros'];
const uuid = (v) => /^[0-9a-f-]{36}$/i.test(String(v || '')) ? String(v) : '';
const dia = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : '';
const TZ = `AT TIME ZONE 'America/Sao_Paulo'`;

// nome do caso: cliente, senão contato da conversa mais recente
const NOME = `COALESCE(NULLIF(cl.nome,''), (SELECT NULLIF(ct.nome,'') FROM public.conversas cv JOIN public.contatos ct ON ct.id = cv.contato_id WHERE cv.caso_id = ca.id ORDER BY cv.updated_at DESC LIMIT 1), 'Sem nome')`;
const BASE = `WITH per AS (SELECT $1::date AS de, $2::date AS ate, NULLIF($3, '') AS serv),
cs AS (
  SELECT ca.id, ca.perfil, ca.etapa, ca.created_at, COALESCE(NULLIF(ca.origem_canal, ''), 'DIRETO') AS origem,
    COALESCE(fc.dados_adicionais, '{}'::jsonb) AS da, (ca.created_at ${TZ})::date AS dia, ${NOME} AS nome
  FROM public.casos ca
  LEFT JOIN public.clientes cl ON cl.id = ca.cliente_id
  LEFT JOIN public.fatos_caso fc ON fc.caso_id = ca.id
  WHERE ca.deleted_at IS NULL
    AND ((SELECT serv FROM per) IS NULL OR ca.area = (SELECT serv FROM per)
      OR ((SELECT serv FROM per) = 'investidor' AND ca.perfil = 'ARREMATANTE')
      OR ((SELECT serv FROM per) = 'veiculo' AND (COALESCE(fc.dados_adicionais->'helena'->>'veiculo', '') <> '' OR COALESCE(fc.dados_adicionais->'helena'->>'tipo_operacao', '') ILIKE '%ve_culo%'))
      OR ((SELECT serv FROM per) = 'imovel' AND ca.perfil = 'DEVEDOR' AND COALESCE(fc.dados_adicionais->'helena'->>'veiculo', '') = '' AND COALESCE(fc.dados_adicionais->'helena'->>'tipo_operacao', '') NOT ILIKE '%ve_culo%'))
),
contr AS (
  SELECT p.caso_id, p.valor_total, p.valor_imovel,
    COALESCE((SELECT (h->>'em')::timestamptz FROM jsonb_array_elements(COALESCE(p.historico, '[]'::jsonb)) h WHERE h->>'evento' = 'assinado_por_todos' LIMIT 1), p.updated_at) AS em
  FROM public.propostas p WHERE p.status IN ('ASSINADO','COBRANCA_ENVIADA') AND p.caso_id IN (SELECT id FROM cs)
),
parc AS (
  SELECT co.caso_id, (e->>'valor')::numeric AS valor, (e->>'vencimento')::date AS venc
  FROM public.cobrancas co, jsonb_array_elements(COALESCE(co.payload_criacao->'pagamentos', '[]'::jsonb)) e
  WHERE co.tipo = 'HONORARIOS' AND co.status NOT IN ('CANCELADA','ESTORNADA')
    AND NOT (COALESCE(co.payload_criacao->'pagos', '[]'::jsonb) ? (e->>'id'))
),
hoje AS (SELECT (now() ${TZ})::date AS d),
coorte AS (SELECT * FROM cs WHERE cs.dia BETWEEN (SELECT de FROM per) AND (SELECT ate FROM per)),
pagou AS (SELECT DISTINCT co.caso_id FROM public.cobrancas co WHERE co.tipo = 'CONSULTA' AND co.status = 'PAGA'),
x(id, nome, info, quando, valor, tipo) AS (`;
// cada métrica: id do caso (ou do processo), nome, informação curta, data e valor
const NOVO_INFO = `concat_ws(' · ', CASE cs.perfil WHEN 'DEVEDOR' THEN 'Devedor' WHEN 'ARREMATANTE' THEN 'Investidor' WHEN 'VEICULO' THEN 'Veículo' WHEN 'FORA_DO_PERFIL' THEN 'Fora do perfil' END, initcap(replace(lower(cs.origem), '_', ' ')))`;
const ENTRE = (col) => `(${col} ${TZ})::date BETWEEN (SELECT de FROM per) AND (SELECT ate FROM per)`;
const M = {
  novos: `SELECT cs.id, cs.nome, ${NOVO_INFO} AS info, cs.created_at AS quando, NULL::numeric AS valor, 'caso' AS tipo FROM cs WHERE cs.dia BETWEEN (SELECT de FROM per) AND (SELECT ate FROM per)`,
  fora: `SELECT cs.id, cs.nome, COALESCE(NULLIF(cs.da->'helena'->>'area_fora_do_perfil', ''), 'Fora do perfil'), cs.created_at, NULL::numeric, 'caso' FROM cs WHERE cs.dia BETWEEN (SELECT de FROM per) AND (SELECT ate FROM per) AND (cs.perfil = 'FORA_DO_PERFIL' OR cs.etapa = 'FORA_DO_PERFIL')`,
  msgs: `SELECT cs.id, cs.nome, count(*)::text || ' mensagem(ns) recebida(s)', max(mm.created_at), count(*)::numeric, 'caso' FROM public.mensagens mm JOIN cs ON cs.id = mm.caso_id WHERE mm.direction = 'INBOUND' AND ${ENTRE('mm.created_at')} GROUP BY cs.id, cs.nome`,
  humano: `SELECT cs.id, cs.nome, COALESCE(NULLIF(a.titulo, ''), 'Pediu para falar com o advogado'), a.created_at, NULL::numeric, 'caso' FROM public.aprovacoes a JOIN cs ON cs.id = a.caso_id WHERE a.tipo = 'PEDIDO_HUMANO' AND ${ENTRE('a.created_at')}`,
  sumiram: `SELECT cs.id, cs.nome, 'Parou de responder', min(t.created_at), NULL::numeric, 'caso' FROM public.comercial_toques t JOIN cs ON cs.id = t.caso_id WHERE t.cadencia = 'SEMRESPOSTA' AND t.passo = 1 AND ${ENTRE('t.created_at')} GROUP BY cs.id, cs.nome`,
  consultas: `SELECT cs.id, cs.nome, 'Consulta paga', co.pago_em, co.valor, 'caso' FROM public.cobrancas co JOIN cs ON cs.id = co.caso_id WHERE co.tipo = 'CONSULTA' AND co.status = 'PAGA' AND ${ENTRE('co.pago_em')}`,
  realizadas: `SELECT cs.id, cs.nome, 'Consulta realizada', a.inicio, NULL::numeric, 'caso' FROM public.agendamentos a JOIN cs ON cs.id = a.caso_id WHERE a.status = 'REALIZADO' AND ${ENTRE('a.inicio')}`,
  faltas: `SELECT cs.id, cs.nome, 'Faltou à consulta', a.inicio, NULL::numeric, 'caso' FROM public.agendamentos a JOIN cs ON cs.id = a.caso_id WHERE a.status = 'FALTOU' AND ${ENTRE('a.inicio')}`,
  comparecimento: `SELECT cs.id, cs.nome, CASE a.status WHEN 'REALIZADO' THEN 'Compareceu' ELSE 'Faltou' END, a.inicio, NULL::numeric, 'caso' FROM public.agendamentos a JOIN cs ON cs.id = a.caso_id WHERE a.status IN ('REALIZADO','FALTOU') AND ${ENTRE('a.inicio')}`,
  lead_consulta: `SELECT c.id, c.nome, CASE WHEN c.id IN (SELECT caso_id FROM pagou) THEN 'Pagou a consulta' ELSE 'Ainda não pagou' END, c.created_at, NULL::numeric, 'caso' FROM coorte c`,
  consulta_contrato: `SELECT cs.id, cs.nome, CASE WHEN cs.id IN (SELECT caso_id FROM contr) THEN 'Assinou contrato' ELSE 'Sem contrato ainda' END, co.pago_em, NULL::numeric, 'caso' FROM public.cobrancas co JOIN cs ON cs.id = co.caso_id WHERE co.tipo = 'CONSULTA' AND co.status = 'PAGA' AND ${ENTRE('co.pago_em')}`,
  contratos: `SELECT cs.id, cs.nome, 'Contrato assinado', contr.em, contr.valor_total, 'caso' FROM contr JOIN cs ON cs.id = contr.caso_id WHERE ${ENTRE('contr.em')}`,
  dias_contratar: `SELECT cs.id, cs.nome, round(extract(epoch FROM contr.em - cs.created_at) / 86400)::text || ' dias do 1º contato à assinatura', contr.em, NULL::numeric, 'caso' FROM contr JOIN cs ON cs.id = contr.caso_id WHERE ${ENTRE('contr.em')}`,
  recebido: `SELECT cs.id, COALESCE(cs.nome, 'Pagamento sem caso vinculado'), CASE co.tipo WHEN 'CONSULTA' THEN 'Consulta' WHEN 'HONORARIOS' THEN 'Honorários' ELSE initcap(lower(COALESCE(co.tipo, 'Pagamento'))) END, y.created_at, y.v, 'caso'
    FROM (SELECT DISTINCT ON (e.payment_id) e.payment_id, e.payment_link_id, COALESCE(NULLIF(e.payload->'payment'->>'netValue','')::numeric, NULLIF(e.payload->'payment'->>'value','')::numeric, 0) AS v, e.created_at,
            e.payload->'payment'->>'paymentLink' AS plink
          FROM public.asaas_eventos e WHERE e.evento IN ('PAYMENT_RECEIVED','PAYMENT_CONFIRMED') AND e.payment_id IS NOT NULL ORDER BY e.payment_id, e.created_at) y
    LEFT JOIN LATERAL (SELECT co.* FROM public.cobrancas co WHERE co.asaas_payment_id = y.payment_id OR (COALESCE(y.payment_link_id, y.plink) IS NOT NULL AND co.asaas_payment_link_id = COALESCE(y.payment_link_id, y.plink)) LIMIT 1) co ON true
    LEFT JOIN cs ON cs.id = co.caso_id
    WHERE ${ENTRE('y.created_at')}`,
  a_receber_30: `SELECT cs.id, cs.nome, 'Parcela vence em ' || to_char(parc.venc, 'DD/MM'), parc.venc::timestamptz, parc.valor, 'caso' FROM parc JOIN cs ON cs.id = parc.caso_id WHERE parc.venc BETWEEN (SELECT d FROM hoje) AND (SELECT d FROM hoje) + 30`,
  atraso: `SELECT cs.id, cs.nome, 'Venceu em ' || to_char(parc.venc, 'DD/MM/YYYY'), parc.venc::timestamptz, parc.valor, 'caso' FROM parc JOIN cs ON cs.id = parc.caso_id WHERE parc.venc < (SELECT d FROM hoje)`,
  prazos_7d: `SELECT COALESCE(cs.id, pz.caso_id), COALESCE(cs.nome, 'Sem caso'), COALESCE(NULLIF(pz.descricao, ''), pz.tipo), pz.data_hora, NULL::numeric, 'caso' FROM public.prazos pz LEFT JOIN cs ON cs.id = pz.caso_id WHERE pz.status = 'ABERTO' AND pz.data_hora BETWEEN now() - interval '1 day' AND now() + interval '7 days'`,
  processos_ativos: `SELECT pr.id, COALESCE(NULLIF(pr.cliente, ''), 'Processo'), concat_ws(' · ', pr.numero, pr.tribunal, CASE WHEN pr.liminar = 'PEDIDA' THEN 'liminar pedida' END), pr.created_at, pr.valor_causa, 'processo' FROM public.processos pr WHERE pr.ativo AND COALESCE(pr.status, '') <> 'ENCERRADO'`,
  protocolados: `SELECT pr.id, COALESCE(NULLIF(pr.cliente, ''), 'Processo'), concat_ws(' · ', pr.numero, pr.tribunal), pr.data_ajuizamento::timestamptz, pr.valor_causa, 'processo' FROM public.processos pr WHERE pr.data_ajuizamento BETWEEN (SELECT de FROM per) AND (SELECT ate FROM per) AND (pr.caso_id IS NULL OR pr.caso_id IN (SELECT id FROM cs))`,
  patrimonio: `SELECT cs.id, cs.nome, 'Imóvel/bem defendido', contr.em, contr.valor_imovel, 'caso' FROM contr JOIN cs ON cs.id = contr.caso_id`,
  exito: `SELECT he.caso_id, COALESCE(cs.nome, 'Caso'), COALESCE(NULLIF(he.gatilho, ''), 'Êxito'), he.data_evento::timestamptz, he.valor_estimado, 'caso' FROM public.honorarios_exito he LEFT JOIN cs ON cs.id = he.caso_id WHERE he.status = 'PENDENTE'`,
  // funil, origem e motivos de perda (barras clicáveis)
  f_qualificados: `SELECT c.id, c.nome, ${NOVO_INFO.replace(/cs\./g, 'c.')}, c.created_at, NULL::numeric, 'caso' FROM coorte c WHERE COALESCE(c.perfil, '') NOT IN ('', 'FORA_DO_PERFIL') AND c.etapa <> 'FORA_DO_PERFIL'`,
  f_consulta: `SELECT c.id, c.nome, 'Pagou a consulta', c.created_at, NULL::numeric, 'caso' FROM coorte c WHERE c.id IN (SELECT caso_id FROM pagou)`,
  f_segunda: `SELECT c.id, c.nome, 'Segunda consulta ou proposta', c.created_at, NULL::numeric, 'caso' FROM coorte c WHERE (SELECT count(*) FROM public.agendamentos a WHERE a.caso_id = c.id AND a.status IN ('REALIZADO','CONFIRMADO')) >= 2 OR EXISTS (SELECT 1 FROM public.propostas p WHERE p.caso_id = c.id AND p.status NOT IN ('CANCELADA','FALHOU'))`,
  f_contrato: `SELECT c.id, c.nome, 'Contrato assinado', c.created_at, NULL::numeric, 'caso' FROM coorte c WHERE c.id IN (SELECT caso_id FROM contr)`,
  origem: `SELECT c.id, c.nome, ${NOVO_INFO.replace(/cs\./g, 'c.')}, c.created_at, NULL::numeric, 'caso' FROM coorte c WHERE c.origem = $4`,
  perda: `SELECT cs.id, cs.nome, COALESCE(NULLIF(cs.da->>'motivo_perda_obs', ''), replace(lower(cs.da->>'motivo_perda'), '_', ' ')), COALESCE(NULLIF(cs.da->>'motivo_perda_em', '')::timestamptz, cs.created_at), NULL::numeric, 'caso' FROM cs
    WHERE cs.da->>'motivo_perda' = $4 AND (COALESCE(NULLIF(cs.da->>'motivo_perda_em', '')::timestamptz, cs.created_at) ${TZ})::date BETWEEN (SELECT de FROM per) AND (SELECT ate FROM per)`
};
M.consultas_valor = M.consultas; M.contratos_valor = M.contratos; M.clientes = M.patrimonio; M.f_novos = M.novos;
M.liminares = M.processos_ativos.replace("AND COALESCE(pr.status, '') <> 'ENCERRADO'", "AND pr.liminar = 'PEDIDA'");
const FIM = `)
SELECT COALESCE(jsonb_agg(jsonb_build_object('id', x.id::text, 'nome', x.nome, 'info', x.info, 'quando', x.quando, 'valor', x.valor, 'tipo', x.tipo) ORDER BY x.quando DESC NULLS LAST), '[]'::jsonb) AS dados FROM (SELECT * FROM x LIMIT 300) x;`;

// Follow-up: leads que ainda não chegaram ao diagnóstico (não pagaram a consulta, sem proposta, não encerrados)
const FOLLOW_SQL = `WITH per AS (SELECT $1::date AS de, $2::date AS ate),
l AS (
  SELECT ca.id, ${NOME} AS nome, ca.perfil, ca.created_at, ca.etapa,
    (SELECT cv.status FROM public.conversas cv WHERE cv.caso_id = ca.id ORDER BY cv.updated_at DESC LIMIT 1) AS conv_status,
    (SELECT max(m.created_at) FROM public.mensagens m WHERE m.caso_id = ca.id AND m.direction = 'INBOUND') AS ult_in,
    (SELECT max(m.created_at) FROM public.mensagens m WHERE m.caso_id = ca.id AND m.direction = 'OUTBOUND') AS ult_out,
    (SELECT count(*) FROM public.comercial_toques t WHERE t.caso_id = ca.id AND t.status = 'ENVIADO') AS toques,
    (SELECT max(t.created_at) FROM public.comercial_toques t WHERE t.caso_id = ca.id AND t.status = 'ENVIADO') AS ult_toque,
    EXISTS (SELECT 1 FROM public.cobrancas co WHERE co.caso_id = ca.id AND co.tipo = 'CONSULTA' AND co.status IN ('CRIADA','ENVIADA')) AS link_pagamento
  FROM public.casos ca LEFT JOIN public.clientes cl ON cl.id = ca.cliente_id
  WHERE ca.deleted_at IS NULL AND ca.etapa NOT IN ('ENCERRADO','ENCERRADO_SEM_CONTRATO','FORA_DO_PERFIL','CONTRATADO','EM_EXECUCAO','ACOMPANHAMENTO','PROPOSTA_ENVIADA')
    AND COALESCE(ca.perfil, '') <> 'FORA_DO_PERFIL'
    AND NOT EXISTS (SELECT 1 FROM public.cobrancas co WHERE co.caso_id = ca.id AND co.tipo = 'CONSULTA' AND co.status = 'PAGA')
    AND NOT EXISTS (SELECT 1 FROM public.propostas p WHERE p.caso_id = ca.id AND p.status NOT IN ('CANCELADA','FALHOU'))
),
toq AS (
  SELECT t.caso_id, t.created_at,
    EXISTS (SELECT 1 FROM public.mensagens m WHERE m.caso_id = t.caso_id AND m.direction = 'INBOUND' AND m.created_at > t.created_at AND m.created_at < t.created_at + interval '72 hours') AS respondeu,
    EXISTS (SELECT 1 FROM public.cobrancas co WHERE co.caso_id = t.caso_id AND co.tipo = 'CONSULTA' AND co.status = 'PAGA' AND co.pago_em > t.created_at) AS pagou
  FROM public.comercial_toques t
  WHERE t.status = 'ENVIADO' AND t.cadencia IN ('SEMRESPOSTA','RETOMADA','REABRIR','REGUA') AND (t.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN (SELECT de FROM per) AND (SELECT ate FROM per)
)
SELECT jsonb_build_object(
  'leads', (SELECT COALESCE(jsonb_agg(jsonb_build_object('id', l.id::text, 'nome', l.nome, 'perfil', l.perfil, 'criado', l.created_at, 'ult_in', l.ult_in, 'ult_out', l.ult_out,
      'toques', l.toques, 'ult_toque', l.ult_toque, 'humano', l.conv_status = 'ENCAMINHADA_HUMANO', 'link', l.link_pagamento,
      'espera', CASE WHEN l.ult_in IS NOT NULL AND (l.ult_out IS NULL OR l.ult_in > l.ult_out) THEN 'nos' ELSE 'lead' END,
      'dias', floor(extract(epoch FROM now() - COALESCE(GREATEST(l.ult_in, l.ult_out), l.created_at)) / 86400)::int,
      'dias_lead', floor(extract(epoch FROM now() - COALESCE(l.ult_in, l.created_at)) / 86400)::int
    ) ORDER BY COALESCE(l.ult_in, l.created_at) DESC), '[]'::jsonb) FROM l),
  'enviados', (SELECT count(*) FROM toq),
  'leads_tocados', (SELECT count(DISTINCT caso_id) FROM toq),
  'responderam', (SELECT count(DISTINCT caso_id) FROM toq WHERE respondeu),
  'pagaram', (SELECT count(DISTINCT caso_id) FROM toq WHERE pagou),
  'lista_tocados', (SELECT COALESCE(jsonb_agg(DISTINCT jsonb_build_object('id', t.caso_id::text, 'respondeu', t.respondeu, 'pagou', t.pagou)), '[]'::jsonb) FROM (SELECT caso_id, bool_or(respondeu) AS respondeu, bool_or(pagou) AS pagou FROM toq GROUP BY caso_id) t)
) AS dados;`;

// Cadastro do cliente: dados guardados + sugestão (dados do contrato e da conversa) + documentos e processos do caso
const CAD_SQL = `WITH ca AS (SELECT * FROM public.casos WHERE id = $1::uuid AND deleted_at IS NULL),
cl AS (SELECT c.* FROM public.clientes c JOIN ca ON ca.cliente_id = c.id),
pr AS (SELECT p.dados_cliente FROM public.propostas p WHERE p.caso_id = $1::uuid AND jsonb_typeof(p.dados_cliente) = 'object' ORDER BY p.updated_at DESC LIMIT 1),
ct AS (SELECT ct.nome, ct.wa_phone, ct.email FROM public.conversas cv JOIN public.contatos ct ON ct.id = cv.contato_id WHERE cv.caso_id = $1::uuid ORDER BY cv.updated_at DESC LIMIT 1),
fc AS (SELECT COALESCE(dados_adicionais->'helena', '{}'::jsonb) AS h, numero_processo, comarca FROM public.fatos_caso WHERE caso_id = $1::uuid)
SELECT jsonb_build_object(
  'caso', (SELECT jsonb_build_object('id', ca.id::text, 'etapa', ca.etapa, 'perfil', ca.perfil) FROM ca),
  'cliente', (SELECT jsonb_build_object('id', cl.id::text, 'nome', cl.nome, 'cpf', cl.cpf, 'cnpj', cl.cnpj, 'tipo_pessoa', cl.tipo_pessoa, 'email', cl.email, 'telefone', cl.telefone, 'status', cl.status,
      'cadastro', cl.cadastro, 'cadastro_em', cl.cadastro_em, 'cadastro_por', cl.cadastro_por) FROM cl),
  'sugestao', jsonb_strip_nulls(jsonb_build_object(
      'nome', COALESCE((SELECT NULLIF(dados_cliente->>'nome', '') FROM pr), (SELECT NULLIF(nome, '') FROM ct), (SELECT NULLIF(h->>'nome', '') FROM fc)),
      'cpf', (SELECT NULLIF(regexp_replace(COALESCE(dados_cliente->>'cpf', ''), '\\D', '', 'g'), '') FROM pr),
      'email', COALESCE((SELECT NULLIF(dados_cliente->>'email', '') FROM pr), (SELECT NULLIF(email, '') FROM ct)),
      'telefone', COALESCE((SELECT NULLIF(dados_cliente->>'telefone', '') FROM pr), (SELECT NULLIF(wa_phone, '') FROM ct)),
      'estado_civil', (SELECT NULLIF(dados_cliente->>'estado_civil', '') FROM pr),
      'nacionalidade', (SELECT NULLIF(dados_cliente->>'nacionalidade', '') FROM pr),
      'profissao', (SELECT NULLIF(dados_cliente->>'profissao', '') FROM pr),
      'endereco', (SELECT CASE WHEN jsonb_typeof(dados_cliente->'endereco') = 'string' THEN dados_cliente->>'endereco' WHEN jsonb_typeof(dados_cliente->'endereco') = 'object' THEN concat_ws(', ', dados_cliente->'endereco'->>'logradouro', dados_cliente->'endereco'->>'numero', dados_cliente->'endereco'->>'complemento', dados_cliente->'endereco'->>'bairro', dados_cliente->'endereco'->>'cidade', dados_cliente->'endereco'->>'uf', dados_cliente->'endereco'->>'cep') END FROM pr),
      'cidade_uf', (SELECT NULLIF(h->>'cidade_uf', '') FROM fc),
      'credor', (SELECT NULLIF(h->>'credor', '') FROM fc)
  )),
  'documentos', (SELECT COALESCE(jsonb_agg(jsonb_build_object('id', d.id::text, 'tipo', d.tipo_documento, 'nome', COALESCE(NULLIF(d.nome_original, ''), d.nome_arquivo), 'em', COALESCE(d.recebido_em, d.created_at),
      'tem_arquivo', d.storage_path IS NOT NULL OR EXISTS (SELECT 1 FROM public.documentos_arquivos a WHERE a.documento_id = d.id)) ORDER BY COALESCE(d.recebido_em, d.created_at) DESC), '[]'::jsonb) FROM public.documentos d WHERE d.caso_id = $1::uuid),
  'pendencias', (SELECT COALESCE(jsonb_agg(jsonb_build_object('tipo', pd.tipo_documento, 'descricao', pd.descricao, 'status', pd.status, 'obrigatoria', pd.obrigatoria)), '[]'::jsonb) FROM public.pendencias_documentais pd WHERE pd.caso_id = $1::uuid AND pd.recebido_em IS NULL AND pd.dispensado_em IS NULL AND COALESCE(pd.status, 'PENDENTE') NOT IN ('RECEBIDO','DISPENSADO','CANCELADO')),
  'processos', (SELECT COALESCE(jsonb_agg(jsonb_build_object('id', p.id::text, 'numero', p.numero, 'tribunal', p.tribunal, 'status', p.status, 'classe', p.classe, 'orgao', p.orgao, 'link', p.link, 'ativo', p.ativo) ORDER BY p.created_at DESC), '[]'::jsonb) FROM public.processos p WHERE p.caso_id = $1::uuid),
  'processo_informado', (SELECT NULLIF(numero_processo, '') FROM fc)
) AS dados;`;

// Lista de cadastros: casos com proposta, consulta paga ou contrato
const CADS_SQL = `SELECT COALESCE(jsonb_agg(x ORDER BY x.cliente DESC, x.nome), '[]'::jsonb) AS dados FROM (
  SELECT ca.id::text AS id, ${NOME} AS nome, ca.etapa, ca.perfil,
    (ca.etapa IN ('CONTRATADO','EM_EXECUCAO','ACOMPANHAMENTO') OR EXISTS (SELECT 1 FROM public.propostas p WHERE p.caso_id = ca.id AND p.status IN ('ASSINADO','COBRANCA_ENVIADA'))) AS cliente,
    (cl.cpf IS NOT NULL OR cl.cnpj IS NOT NULL) AS tem_doc, NULLIF(cl.email, '') IS NOT NULL AS tem_email,
    (COALESCE(cl.cadastro->>'endereco', '') <> '') AS tem_end, (COALESCE(cl.cadastro->>'estado_civil', '') <> '') AS tem_civil, (COALESCE(cl.cadastro->>'profissao', '') <> '') AS tem_prof, (COALESCE(cl.cadastro->>'rg', '') <> '') AS tem_rg,
    cl.cadastro_em, cl.cpf, COALESCE(NULLIF(cl.telefone, ''), (SELECT NULLIF(ct.wa_phone, '') FROM public.conversas cv JOIN public.contatos ct ON ct.id = cv.contato_id WHERE cv.caso_id = ca.id ORDER BY cv.updated_at DESC LIMIT 1)) AS telefone,
    COALESCE(NULLIF(cl.cadastro->>'cidade', ''), split_part((SELECT COALESCE(fc.dados_adicionais->'helena'->>'cidade_uf', '') FROM public.fatos_caso fc WHERE fc.caso_id = ca.id), '/', 1)) AS cidade, NULLIF(cl.cadastro->>'uf', '') AS uf,
    (SELECT count(*) FROM public.documentos d WHERE d.caso_id = ca.id) AS docs,
    (SELECT count(*) FROM public.processos p WHERE p.caso_id = ca.id) AS processos
  FROM public.casos ca LEFT JOIN public.clientes cl ON cl.id = ca.cliente_id
  WHERE ca.deleted_at IS NULL AND ca.etapa NOT IN ('FORA_DO_PERFIL')
    AND (ca.etapa IN ('CONTRATADO','EM_EXECUCAO','ACOMPANHAMENTO','PROPOSTA_ENVIADA','ENCERRADO')
      OR EXISTS (SELECT 1 FROM public.propostas p WHERE p.caso_id = ca.id AND p.status NOT IN ('CANCELADA','FALHOU'))
      OR EXISTS (SELECT 1 FROM public.cobrancas co WHERE co.caso_id = ca.id AND co.tipo = 'CONSULTA' AND co.status = 'PAGA')
      OR cl.cadastro_em IS NOT NULL)
) x;`;

const CAMPOS = ['rg', 'orgao_rg', 'nascimento', 'nacionalidade', 'estado_civil', 'regime_bens', 'profissao', 'conjuge_nome', 'conjuge_cpf', 'cep', 'endereco', 'numero', 'complemento', 'bairro', 'cidade', 'uf', 'telefone2', 'gov_br', 'banco', 'obs'];

return $input.all().map((it) => {
  const j = Object.assign({}, it.json);
  if (!ACOES.includes(acao)) return { json: j };
  let email = '';
  try { email = String($('Conferir Sessão').first().json.email || ''); } catch (e) {}
  if (!email) return { json: { modo: 'NEGADO', status: 401, resposta: { ok: false, erro: 'sessao' } } };
  const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
  let de = dia(b.de) || (hoje.slice(0, 8) + '01'), ate = dia(b.ate) || hoje;
  if (de > ate) { const t = de; de = ate; ate = t; }
  const serv = ['imovel', 'veiculo', 'investidor', 'negociacao', 'revisao', 'empresas', 'rural', 'alienacao', 'leilao', 'execucoes', 'desbloqueio', 'superendividamento', 'veiculos', 'condominio', 'pronampe', 'fora', 'indefinido'].includes(String(b.servico || '')) ? String(b.servico) : '';
  const nega = (m) => ({ json: { modo: 'NEGADO', status: 400, resposta: { ok: false, erro: m } } });

  if (acao === 'ind_lista') {
    const met = String(b.metrica || '');
    if (!M[met]) return nega('Este número não tem lista.');
    const params = [de, ate, serv];
    if (met === 'origem' || met === 'perda') params.push(String(b.chave || '').slice(0, 80));
    return { json: { modo: 'SQL', params, sql: BASE + M[met] + FIM } };
  }
  if (acao === 'followup') return { json: { modo: 'SQL', params: [de, ate], sql: FOLLOW_SQL } };
  if (acao === 'cadastros') return { json: { modo: 'SQL', params: [], sql: CADS_SQL } };
  const id = uuid(b.caso_id);
  if (!id) return nega('Caso inválido.');
  if (acao === 'cadastro') return { json: { modo: 'SQL', params: [id], sql: CAD_SQL } };

  // cadastro_salvar
  const d = b.dados || {};
  const txt = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n || 200);
  const nome = txt(d.nome, 160);
  if (!nome) return nega('Informe o nome do cliente.');
  const so = (v) => String(v || '').replace(/\D/g, '');
  const cpf = so(d.cpf), cnpj = so(d.cnpj);
  if (cpf && cpf.length !== 11) return nega('O CPF precisa ter 11 números.');
  if (cnpj && cnpj.length !== 14) return nega('O CNPJ precisa ter 14 números.');
  const em = txt(d.email, 160);
  if (em && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return nega('E-mail inválido.');
  const cad = {};
  CAMPOS.forEach((k) => { const v = txt(d[k], k === 'obs' ? 1500 : 200); if (v) cad[k] = v; });
  if (cad.nascimento && !/^\d{4}-\d{2}-\d{2}$/.test(cad.nascimento)) return nega('Data de nascimento inválida.');
  const tp = cnpj && !cpf ? 'PJ' : 'PF';
  return { json: { modo: 'SQL', params: [id, nome, cpf, cnpj, em, txt(d.telefone, 40), tp, JSON.stringify(cad), email], sql: `WITH u AS (
  UPDATE public.clientes c SET nome = $2, cpf = NULLIF($3, ''), cnpj = NULLIF($4, ''), email = NULLIF($5, ''), telefone = COALESCE(NULLIF($6, ''), c.telefone), tipo_pessoa = $7,
    cadastro = $8::jsonb, cadastro_em = now(), cadastro_por = $9, updated_at = now()
  FROM public.casos ca WHERE ca.id = $1::uuid AND ca.cliente_id = c.id AND ca.deleted_at IS NULL RETURNING c.id
), a AS (
  INSERT INTO public.eventos_auditoria (tipo_evento, caso_id, ator_tipo, ator_id, metadata)
  SELECT 'ATUALIZACAO_FATOS', $1::uuid, 'HUMANO', 'Dr. Fábio (app) ' || $9, jsonb_build_object('acao', 'cadastro_cliente') FROM u RETURNING id
)
SELECT jsonb_build_object('ok', EXISTS (SELECT 1 FROM u)) AS dados;` } };
});
