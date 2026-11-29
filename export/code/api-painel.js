// Painel do dia (fases WhatsApp / Em análise / Clientes com subcategorias), indicadores do escritório, metas e situação manual do caso (12/11/2026).
const b = $('Pedido do App').first().json.body || {};
const acao = String(b.acao || '');
const ACOES = ['fases', 'indicadores', 'metas_salvar', 'situacao', 'area_salvar'];
const AREAS = ['negociacao','revisao','empresas','rural','alienacao','leilao','execucoes','desbloqueio','superendividamento','veiculos','condominio','pronampe','investidor','fora','indefinido']; // áreas de atuação (29/11/2026)
const SUBS = ['wa_helena','wa_humano','wa_pagamento','wa_documentos','wa_sem_resposta','an_agendado','an_documentos','an_segunda','an_proposta','an_assinatura','an_preparo','cl_documentos','cl_execucao','cl_protocolado','cl_liminar'];
const uuid = (v) => /^[0-9a-f-]{36}$/i.test(String(v || '')) ? String(v) : '';
const dia = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : '';
const FASES_SQL = `WITH base AS (
  SELECT ca.id, ca.etapa, ca.perfil, ca.area, ca.urgencia, ca.origem_canal, ca.created_at, ca.situacao_manual, ca.proxima_data_critica,
    COALESCE(NULLIF(cl.nome,''), NULLIF(ct.nome,''), 'Sem nome') AS nome,
    cv.id AS conversa_id, cv.status AS conv_status,
    COALESCE(fc.dados_adicionais->'helena'->>'cidade_uf', '') AS cidade,
    COALESCE(NULLIF(fc.dados_adicionais->'helena'->>'veiculo', ''), '') AS veiculo,
    (SELECT max(m.created_at) FROM public.mensagens m WHERE m.conversa_id = cv.id AND m.direction = 'INBOUND') AS ult_in,
    (SELECT max(m.created_at) FROM public.mensagens m WHERE m.conversa_id = cv.id AND m.direction = 'OUTBOUND') AS ult_out,
    (SELECT jsonb_build_object('t', left(COALESCE(NULLIF(m.texto_ia,''), m.texto), 160), 'd', m.direction, 'em', m.created_at)
       FROM public.mensagens m WHERE m.conversa_id = cv.id AND COALESCE(NULLIF(m.texto_ia,''), m.texto, '') <> '' ORDER BY m.created_at DESC LIMIT 1) AS ult_msg,
    EXISTS (SELECT 1 FROM public.cobrancas co WHERE co.caso_id = ca.id AND co.tipo = 'CONSULTA' AND co.status = 'PAGA') AS paga,
    EXISTS (SELECT 1 FROM public.cobrancas co WHERE co.caso_id = ca.id AND co.tipo = 'CONSULTA' AND co.status IN ('CRIADA','ENVIADA')) AS cobranca_aberta,
    EXISTS (SELECT 1 FROM public.agendamentos a WHERE a.caso_id = ca.id AND a.status = 'RESERVADO' AND a.inicio > now()) AS reservado,
    (SELECT min(a.inicio) FROM public.agendamentos a WHERE a.caso_id = ca.id AND a.status IN ('CONFIRMADO','RESERVADO') AND a.inicio > now()) AS prox_consulta,
    EXISTS (SELECT 1 FROM public.agendamentos a WHERE a.caso_id = ca.id AND a.status = 'REALIZADO') AS realizada,
    (SELECT p.status FROM public.propostas p WHERE p.caso_id = ca.id AND p.status NOT IN ('CANCELADA','FALHOU') ORDER BY p.created_at DESC LIMIT 1) AS prop_status,
    EXISTS (SELECT 1 FROM public.pendencias_documentais pd WHERE pd.caso_id = ca.id AND pd.recebido_em IS NULL AND pd.dispensado_em IS NULL AND COALESCE(pd.status,'PENDENTE') NOT IN ('RECEBIDO','DISPENSADO','CANCELADO')) AS pend_docs,
    EXISTS (SELECT 1 FROM public.documentos_assinatura d WHERE d.caso_id = ca.id AND d.status NOT IN ('ASSINADO','CANCELADO')) AS docs_ass,
    (SELECT jsonb_build_object('status', pr.status, 'liminar', pr.liminar, 'numero', pr.numero) FROM public.processos pr WHERE pr.caso_id = ca.id AND pr.ativo ORDER BY pr.created_at DESC LIMIT 1) AS proc
  FROM public.casos ca
  LEFT JOIN public.clientes cl ON cl.id = ca.cliente_id
  LEFT JOIN LATERAL (SELECT c2.* FROM public.conversas c2 WHERE c2.caso_id = ca.id ORDER BY c2.updated_at DESC LIMIT 1) cv ON true
  LEFT JOIN public.contatos ct ON ct.id = cv.contato_id
  LEFT JOIN public.fatos_caso fc ON fc.caso_id = ca.id
  WHERE ca.deleted_at IS NULL AND ca.etapa NOT IN ('ENCERRADO','ENCERRADO_SEM_CONTRATO','FORA_DO_PERFIL')
), f AS (
  SELECT b.*, CASE
    WHEN b.etapa IN ('CONTRATADO','EM_EXECUCAO','ACOMPANHAMENTO') OR b.prop_status IN ('ASSINADO','COBRANCA_ENVIADA') THEN 'clientes'
    WHEN b.paga OR b.prop_status IS NOT NULL OR b.etapa = 'PROPOSTA_ENVIADA' THEN 'analise'
    ELSE 'whatsapp' END AS fase
  FROM base b
), g AS (
  SELECT f.*, CASE f.fase
    WHEN 'whatsapp' THEN CASE
      WHEN f.conv_status = 'ENCAMINHADA_HUMANO' THEN 'wa_humano'
      WHEN f.cobranca_aberta OR f.reservado THEN 'wa_pagamento'
      WHEN f.pend_docs THEN 'wa_documentos'
      WHEN f.ult_in IS NOT NULL AND f.ult_out > f.ult_in AND f.ult_in < now() - interval '24 hours' THEN 'wa_sem_resposta'
      ELSE 'wa_helena' END
    WHEN 'analise' THEN CASE
      WHEN f.prop_status IN ('DADOS_RECEBIDOS','CONTRATO_ENVIADO','ASSINADO_CLIENTE') THEN 'an_assinatura'
      WHEN f.prop_status = 'AGUARDANDO_DADOS' THEN 'an_proposta'
      WHEN f.pend_docs THEN 'an_documentos'
      WHEN f.prox_consulta IS NOT NULL AND f.realizada THEN 'an_segunda'
      WHEN f.prox_consulta IS NOT NULL THEN 'an_agendado'
      ELSE 'an_preparo' END
    ELSE CASE
      WHEN f.docs_ass OR f.pend_docs THEN 'cl_documentos'
      WHEN f.proc->>'liminar' = 'PEDIDA' THEN 'cl_liminar'
      WHEN f.proc->>'status' IN ('AJUIZADO','EM_ANDAMENTO','SUSPENSO','SENTENCIADO','EM_RECURSO') THEN 'cl_protocolado'
      ELSE 'cl_execucao' END
  END AS auto_sub
  FROM f
), h AS (SELECT date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo')::date AS m)
SELECT jsonb_build_object(
  'agora', to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD"T"HH24:MI'),
  'casos', (SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'id', g.id::text, 'nome', g.nome, 'perfil', g.perfil, 'area', g.area, 'etapa', g.etapa, 'urgencia', g.urgencia, 'cidade', g.cidade, 'veiculo', g.veiculo <> '',
      'fase', g.fase, 'auto', g.auto_sub, 'manual', CASE WHEN g.situacao_manual LIKE (left(g.auto_sub, 3) || '%') THEN g.situacao_manual END,
      'sub', CASE WHEN g.situacao_manual LIKE (left(g.auto_sub, 3) || '%') THEN g.situacao_manual ELSE g.auto_sub END,
      'ult', g.ult_msg, 'ult_in', g.ult_in, 'prox_consulta', g.prox_consulta, 'proposta', g.prop_status, 'processo', g.proc,
      'critica', g.proxima_data_critica, 'origem', g.origem_canal, 'criado', g.created_at
    ) ORDER BY COALESCE(g.ult_in, g.created_at) DESC), '[]'::jsonb) FROM g),
  'agenda', (SELECT COALESCE(jsonb_agg(x ORDER BY x.inicio), '[]'::jsonb) FROM (
      SELECT a.inicio, a.status, COALESCE(a.modalidade, 'ONLINE') AS modalidade, a.caso_id::text AS caso_id,
        COALESCE(NULLIF(cl.nome,''), NULLIF(ct.nome,''), 'Sem nome') AS nome,
        (SELECT count(*) FROM public.agendamentos a2 WHERE a2.caso_id = a.caso_id AND a2.status = 'REALIZADO' AND a2.inicio < a.inicio) + 1 AS numero
      FROM public.agendamentos a
      JOIN public.casos ca ON ca.id = a.caso_id AND ca.deleted_at IS NULL
      LEFT JOIN public.clientes cl ON cl.id = ca.cliente_id
      LEFT JOIN LATERAL (SELECT c2.* FROM public.conversas c2 WHERE c2.caso_id = ca.id ORDER BY c2.updated_at DESC LIMIT 1) cv ON true
      LEFT JOIN public.contatos ct ON ct.id = cv.contato_id
      WHERE a.status IN ('CONFIRMADO','RESERVADO') AND a.inicio > now() - interval '1 hour'
        AND (a.inicio AT TIME ZONE 'America/Sao_Paulo')::date <= (now() AT TIME ZONE 'America/Sao_Paulo')::date + 7
      ORDER BY a.inicio LIMIT 8) x),
  'mes', jsonb_build_object(
    'novos', (SELECT count(*) FROM public.casos ca WHERE ca.deleted_at IS NULL AND (ca.created_at AT TIME ZONE 'America/Sao_Paulo')::date >= (SELECT m FROM h)),
    'consultas', (SELECT count(*) FROM public.cobrancas co WHERE co.tipo = 'CONSULTA' AND co.status = 'PAGA' AND (co.pago_em AT TIME ZONE 'America/Sao_Paulo')::date >= (SELECT m FROM h)),
    'contratos', (SELECT count(*) FROM public.propostas p WHERE p.status IN ('ASSINADO','COBRANCA_ENVIADA') AND (p.updated_at AT TIME ZONE 'America/Sao_Paulo')::date >= (SELECT m FROM h)),
    'recebido', (SELECT COALESCE(sum(v), 0) FROM (
        SELECT DISTINCT ON (e.payment_id) COALESCE(NULLIF(e.payload->'payment'->>'netValue','')::numeric, NULLIF(e.payload->'payment'->>'value','')::numeric, 0) AS v, e.created_at
        FROM public.asaas_eventos e WHERE e.evento IN ('PAYMENT_RECEIVED','PAYMENT_CONFIRMED') AND e.payment_id IS NOT NULL
        ORDER BY e.payment_id, e.created_at) y WHERE (y.created_at AT TIME ZONE 'America/Sao_Paulo')::date >= (SELECT m FROM h))
  ),
  'metas', (SELECT COALESCE(jsonb_object_agg(chave, valor), '{}'::jsonb) FROM public.app_metas)
) AS dados;
`;
const IND_SQL = `WITH per AS (SELECT $1::date AS de, $2::date AS ate, NULLIF($3, '') AS serv),
pp AS (
  SELECT 'atual' AS k, de, ate FROM per
  UNION ALL SELECT 'anterior', de - (ate - de + 1), de - 1 FROM per
),
cs AS (
  SELECT ca.id, ca.perfil, ca.area, ca.etapa, ca.created_at, COALESCE(NULLIF(ca.origem_canal, ''), 'DIRETO') AS origem,
    COALESCE(fc.dados_adicionais, '{}'::jsonb) AS da,
    (ca.created_at AT TIME ZONE 'America/Sao_Paulo')::date AS dia
  FROM public.casos ca
  LEFT JOIN public.fatos_caso fc ON fc.caso_id = ca.id
  WHERE ca.deleted_at IS NULL
    AND ((SELECT serv FROM per) IS NULL OR ca.area = (SELECT serv FROM per)
      OR ((SELECT serv FROM per) = 'investidor' AND ca.perfil = 'ARREMATANTE')
      OR ((SELECT serv FROM per) = 'veiculo' AND (ca.perfil = 'VEICULO' OR COALESCE(fc.dados_adicionais->'helena'->>'veiculo', '') <> '' OR COALESCE(fc.dados_adicionais->'helena'->>'tipo_operacao', '') ILIKE '%ve_culo%'))
      OR ((SELECT serv FROM per) = 'imovel' AND ca.perfil = 'DEVEDOR' AND COALESCE(fc.dados_adicionais->'helena'->>'veiculo', '') = '' AND COALESCE(fc.dados_adicionais->'helena'->>'tipo_operacao', '') NOT ILIKE '%ve_culo%'))
),
resp AS (
  SELECT (mi.created_at AT TIME ZONE 'America/Sao_Paulo')::date AS dia, nx.autor, extract(epoch FROM nx.created_at - mi.created_at) AS seg
  FROM public.mensagens mi
  JOIN LATERAL (SELECT mo.created_at, COALESCE(mo.payload->>'autor', 'helena') AS autor FROM public.mensagens mo
    WHERE mo.conversa_id = mi.conversa_id AND mo.direction = 'OUTBOUND' AND mo.created_at > mi.created_at ORDER BY mo.created_at LIMIT 1) nx ON true
  WHERE mi.direction = 'INBOUND' AND mi.caso_id IN (SELECT id FROM cs)
    AND (mi.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN (SELECT de FROM pp WHERE k = 'anterior') AND (SELECT ate FROM per)
    AND NOT EXISTS (SELECT 1 FROM public.mensagens m2 WHERE m2.conversa_id = mi.conversa_id AND m2.direction = 'INBOUND' AND m2.created_at > mi.created_at AND m2.created_at < nx.created_at)
),
receb AS (
  SELECT y.v, (y.created_at AT TIME ZONE 'America/Sao_Paulo')::date AS dia FROM (
    SELECT DISTINCT ON (e.payment_id) COALESCE(NULLIF(e.payload->'payment'->>'netValue','')::numeric, NULLIF(e.payload->'payment'->>'value','')::numeric, 0) AS v, e.created_at
    FROM public.asaas_eventos e WHERE e.evento IN ('PAYMENT_RECEIVED','PAYMENT_CONFIRMED') AND e.payment_id IS NOT NULL
    ORDER BY e.payment_id, e.created_at) y
),
ads AS (
  SELECT data AS dia, 'google' AS canal, COALESCE(custo, 0) AS custo FROM public.gabriel_metricas
  UNION ALL SELECT data, 'meta', COALESCE(custo, 0) FROM public.marina_metricas
),
contr AS (
  SELECT p.caso_id, p.valor_total, p.valor_imovel,
    COALESCE((SELECT (h->>'em')::timestamptz FROM jsonb_array_elements(COALESCE(p.historico, '[]'::jsonb)) h WHERE h->>'evento' = 'assinado_por_todos' LIMIT 1), p.updated_at) AS em
  FROM public.propostas p WHERE p.status IN ('ASSINADO','COBRANCA_ENVIADA') AND p.caso_id IN (SELECT id FROM cs)
),
parc AS (
  SELECT (e->>'valor')::numeric AS valor, (e->>'vencimento')::date AS venc
  FROM public.cobrancas co, jsonb_array_elements(COALESCE(co.payload_criacao->'pagamentos', '[]'::jsonb)) e
  WHERE co.tipo = 'HONORARIOS' AND co.status NOT IN ('CANCELADA','ESTORNADA')
    AND NOT (COALESCE(co.payload_criacao->'pagos', '[]'::jsonb) ? (e->>'id'))
),
desp_mes AS (
  SELECT COALESCE(sum(CASE upper(periodicidade) WHEN 'MENSAL' THEN valor WHEN 'ANUAL' THEN valor / 12 WHEN 'SEMESTRAL' THEN valor / 6 WHEN 'TRIMESTRAL' THEN valor / 3 WHEN 'VARIAVEL' THEN valor ELSE 0 END), 0) AS v
  FROM public.app_despesas WHERE ativo
),
m AS (
  SELECT pp.k,
    (SELECT count(*) FROM cs WHERE cs.dia BETWEEN pp.de AND pp.ate) AS novos,
    (SELECT count(*) FROM cs WHERE cs.dia BETWEEN pp.de AND pp.ate AND (cs.perfil = 'FORA_DO_PERFIL' OR cs.etapa = 'FORA_DO_PERFIL')) AS fora,
    (SELECT count(*) FROM public.mensagens mm WHERE mm.direction = 'INBOUND' AND mm.caso_id IN (SELECT id FROM cs) AND (mm.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN pp.de AND pp.ate) AS msgs,
    (SELECT round(avg(seg)) FROM resp WHERE resp.dia BETWEEN pp.de AND pp.ate AND autor <> 'fabio' AND seg < 7200) AS resp_helena,
    (SELECT round(avg(seg)) FROM resp WHERE resp.dia BETWEEN pp.de AND pp.ate AND autor = 'fabio' AND seg < 172800) AS resp_fabio,
    (SELECT count(*) FROM public.aprovacoes a WHERE a.tipo = 'PEDIDO_HUMANO' AND a.caso_id IN (SELECT id FROM cs) AND (a.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN pp.de AND pp.ate) AS humano,
    (SELECT count(DISTINCT t.caso_id) FROM public.comercial_toques t WHERE t.cadencia = 'SEMRESPOSTA' AND t.passo = 1 AND t.caso_id IN (SELECT id FROM cs) AND (t.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN pp.de AND pp.ate) AS sumiram,
    (SELECT count(*) FROM public.cobrancas co WHERE co.tipo = 'CONSULTA' AND co.status = 'PAGA' AND co.caso_id IN (SELECT id FROM cs) AND (co.pago_em AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN pp.de AND pp.ate) AS consultas,
    (SELECT COALESCE(sum(co.valor), 0) FROM public.cobrancas co WHERE co.tipo = 'CONSULTA' AND co.status = 'PAGA' AND co.caso_id IN (SELECT id FROM cs) AND (co.pago_em AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN pp.de AND pp.ate) AS consultas_valor,
    (SELECT count(*) FROM public.agendamentos a WHERE a.status = 'REALIZADO' AND a.caso_id IN (SELECT id FROM cs) AND (a.inicio AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN pp.de AND pp.ate) AS realizadas,
    (SELECT count(*) FROM public.agendamentos a WHERE a.status = 'FALTOU' AND a.caso_id IN (SELECT id FROM cs) AND (a.inicio AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN pp.de AND pp.ate) AS faltas,
    (SELECT count(*) FROM contr WHERE (contr.em AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN pp.de AND pp.ate) AS contratos,
    (SELECT COALESCE(sum(contr.valor_total), 0) FROM contr WHERE (contr.em AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN pp.de AND pp.ate) AS contratos_valor,
    (SELECT round(avg(extract(epoch FROM contr.em - ca.created_at) / 86400)) FROM contr JOIN public.casos ca ON ca.id = contr.caso_id WHERE (contr.em AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN pp.de AND pp.ate) AS dias_contratar,
    (SELECT COALESCE(sum(v), 0) FROM receb WHERE receb.dia BETWEEN pp.de AND pp.ate) AS recebido,
    (SELECT COALESCE(sum(custo), 0) FROM ads WHERE ads.dia BETWEEN pp.de AND pp.ate AND canal = 'google') AS ads_google,
    (SELECT COALESCE(sum(custo), 0) FROM ads WHERE ads.dia BETWEEN pp.de AND pp.ate AND canal = 'meta') AS ads_meta,
    round((SELECT v FROM desp_mes) * (pp.ate - pp.de + 1) / 30.4, 2) AS despesas_fixas,
    (SELECT count(*) FROM public.processos pr WHERE pr.data_ajuizamento BETWEEN pp.de AND pp.ate AND (pr.caso_id IS NULL OR pr.caso_id IN (SELECT id FROM cs))) AS protocolados
  FROM pp
),
coorte AS (SELECT * FROM cs WHERE cs.dia BETWEEN (SELECT de FROM per) AND (SELECT ate FROM per))
SELECT jsonb_build_object(
  'de', (SELECT de FROM per), 'ate', (SELECT ate FROM per),
  'atual', (SELECT to_jsonb(m) FROM m WHERE k = 'atual'),
  'anterior', (SELECT to_jsonb(m) FROM m WHERE k = 'anterior'),
  'agora', jsonb_build_object(
    'a_receber_30', (SELECT COALESCE(sum(valor), 0) FROM parc WHERE venc BETWEEN (now() AT TIME ZONE 'America/Sao_Paulo')::date AND (now() AT TIME ZONE 'America/Sao_Paulo')::date + 30),
    'a_receber_parcelas', (SELECT count(*) FROM parc WHERE venc BETWEEN (now() AT TIME ZONE 'America/Sao_Paulo')::date AND (now() AT TIME ZONE 'America/Sao_Paulo')::date + 30),
    'atraso', (SELECT COALESCE(sum(valor), 0) FROM parc WHERE venc < (now() AT TIME ZONE 'America/Sao_Paulo')::date),
    'atraso_parcelas', (SELECT count(*) FROM parc WHERE venc < (now() AT TIME ZONE 'America/Sao_Paulo')::date),
    'exito_previsto', (SELECT COALESCE(sum(valor_estimado), 0) FROM public.honorarios_exito WHERE status = 'PENDENTE'),
    'processos_ativos', (SELECT count(*) FROM public.processos WHERE ativo AND COALESCE(status, '') <> 'ENCERRADO'),
    'liminares_pedidas', (SELECT count(*) FROM public.processos WHERE ativo AND liminar = 'PEDIDA'),
    'prazos_7d', (SELECT count(*) FROM public.prazos WHERE status = 'ABERTO' AND data_hora BETWEEN now() - interval '1 day' AND now() + interval '7 days'),
    'prazos_3d', (SELECT count(*) FROM public.prazos WHERE status = 'ABERTO' AND data_hora BETWEEN now() - interval '1 day' AND now() + interval '3 days'),
    'patrimonio', (SELECT COALESCE(sum(valor_imovel), 0) FROM contr),
    'clientes', (SELECT count(DISTINCT caso_id) FROM contr),
    'despesas_mes', (SELECT v FROM desp_mes)
  ),
  'funil', jsonb_build_object(
    'novos', (SELECT count(*) FROM coorte),
    'qualificados', (SELECT count(*) FROM coorte WHERE COALESCE(perfil, '') NOT IN ('', 'FORA_DO_PERFIL') AND etapa <> 'FORA_DO_PERFIL'),
    'consulta', (SELECT count(*) FROM coorte WHERE EXISTS (SELECT 1 FROM public.cobrancas co WHERE co.caso_id = coorte.id AND co.tipo = 'CONSULTA' AND co.status = 'PAGA')),
    'segunda', (SELECT count(*) FROM coorte WHERE (SELECT count(*) FROM public.agendamentos a WHERE a.caso_id = coorte.id AND a.status IN ('REALIZADO','CONFIRMADO')) >= 2 OR EXISTS (SELECT 1 FROM public.propostas p WHERE p.caso_id = coorte.id AND p.status NOT IN ('CANCELADA','FALHOU'))),
    'contrato', (SELECT count(*) FROM coorte WHERE coorte.id IN (SELECT caso_id FROM contr))
  ),
  'origens', (SELECT COALESCE(jsonb_agg(jsonb_build_object('origem', origem, 'n', n) ORDER BY n DESC), '[]'::jsonb) FROM (SELECT origem, count(*) AS n FROM coorte GROUP BY 1) o),
  'areas', (SELECT COALESCE(jsonb_agg(jsonb_build_object('area', a, 'novos', novos, 'consultas', consultas, 'contratos', contratos, 'valor', valor) ORDER BY novos DESC, a), '[]'::jsonb) FROM (
      SELECT COALESCE(coorte.area, 'indefinido') AS a, count(*) AS novos,
        count(*) FILTER (WHERE EXISTS (SELECT 1 FROM public.cobrancas co WHERE co.caso_id = coorte.id AND co.tipo = 'CONSULTA' AND co.status = 'PAGA')) AS consultas,
        count(*) FILTER (WHERE coorte.id IN (SELECT caso_id FROM contr)) AS contratos,
        COALESCE(sum((SELECT sum(contr.valor_total) FROM contr WHERE contr.caso_id = coorte.id)), 0) AS valor
      FROM coorte GROUP BY 1) ar),
  'perdas', (SELECT COALESCE(jsonb_agg(jsonb_build_object('motivo', mo, 'n', n) ORDER BY n DESC), '[]'::jsonb) FROM (
      SELECT cs.da->>'motivo_perda' AS mo, count(*) AS n FROM cs
      WHERE COALESCE(cs.da->>'motivo_perda', '') <> ''
        AND (COALESCE(NULLIF(cs.da->>'motivo_perda_em', '')::timestamptz, cs.created_at) AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN (SELECT de FROM per) AND (SELECT ate FROM per)
      GROUP BY 1) p),
  'meses', (SELECT jsonb_agg(jsonb_build_object('mes', to_char(mm, 'YYYY-MM'),
      'recebido', (SELECT COALESCE(sum(v), 0) FROM receb WHERE date_trunc('month', receb.dia) = mm),
      'novos', (SELECT count(*) FROM cs WHERE date_trunc('month', cs.dia) = mm),
      'consultas', (SELECT count(*) FROM public.cobrancas co WHERE co.tipo = 'CONSULTA' AND co.status = 'PAGA' AND co.caso_id IN (SELECT id FROM cs) AND date_trunc('month', (co.pago_em AT TIME ZONE 'America/Sao_Paulo')::date) = mm),
      'contratos', (SELECT count(*) FROM contr WHERE date_trunc('month', (contr.em AT TIME ZONE 'America/Sao_Paulo')::date) = mm),
      'ads', (SELECT COALESCE(sum(custo), 0) FROM ads WHERE date_trunc('month', ads.dia) = mm)
    ) ORDER BY mm) FROM generate_series(date_trunc('month', (now() AT TIME ZONE 'America/Sao_Paulo')::date) - interval '11 months', date_trunc('month', (now() AT TIME ZONE 'America/Sao_Paulo')::date), interval '1 month') AS mm),
  'semanas', (SELECT jsonb_agg(jsonb_build_object('ini', to_char(ws, 'DD/MM'),
      'novos', (SELECT count(*) FROM cs WHERE cs.dia >= ws::date AND cs.dia < ws::date + 7),
      'msgs', (SELECT count(*) FROM public.mensagens mm WHERE mm.direction = 'INBOUND' AND mm.caso_id IN (SELECT id FROM cs) AND (mm.created_at AT TIME ZONE 'America/Sao_Paulo')::date >= ws::date AND (mm.created_at AT TIME ZONE 'America/Sao_Paulo')::date < ws::date + 7)
    ) ORDER BY ws) FROM generate_series(date_trunc('week', (now() AT TIME ZONE 'America/Sao_Paulo')::date) - interval '11 weeks', date_trunc('week', (now() AT TIME ZONE 'America/Sao_Paulo')::date), interval '1 week') AS ws),
  'metas', (SELECT COALESCE(jsonb_object_agg(chave, valor), '{}'::jsonb) FROM public.app_metas)
) AS dados;
`;
return $input.all().map((it) => {
  const j = Object.assign({}, it.json);
  if (!ACOES.includes(acao)) return { json: j };
  let email = '';
  try { email = String($('Conferir Sessão').first().json.email || ''); } catch (e) {}
  if (!email) return { json: { modo: 'NEGADO', status: 401, resposta: { ok: false, erro: 'sessao' } } };
  if (acao === 'fases') return { json: { modo: 'SQL', params: [], sql: FASES_SQL } };
  if (acao === 'indicadores') {
    const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
    let de = dia(b.de) || (hoje.slice(0, 8) + '01'), ate = dia(b.ate) || hoje;
    if (de > ate) { const t = de; de = ate; ate = t; }
    const serv = ['imovel', 'veiculo', 'investidor'].concat(AREAS).includes(String(b.servico || '')) ? String(b.servico) : '';
    return { json: { modo: 'SQL', params: [de, ate, serv], sql: IND_SQL } };
  }
  if (acao === 'metas_salvar') {
    const r = Number(b.recebido_mes), c = Number(b.contratos_mes);
    if (!(r > 0 && r < 10000000) || !(c >= 0 && c < 1000)) return { json: { modo: 'NEGADO', status: 400, resposta: { ok: false, erro: 'Informe valores válidos para as metas.' } } };
    return { json: { modo: 'SQL', params: [String(r), String(Math.round(c)), email], sql: `WITH u AS (
  INSERT INTO public.app_metas (chave, valor, atualizado_em, atualizado_por) VALUES ('recebido_mes', $1::numeric, now(), $3), ('contratos_mes', $2::numeric, now(), $3)
  ON CONFLICT (chave) DO UPDATE SET valor = EXCLUDED.valor, atualizado_em = now(), atualizado_por = EXCLUDED.atualizado_por RETURNING chave, valor
)
SELECT (SELECT jsonb_object_agg(chave, valor) FROM u) AS dados;` } };
  }
  // area_salvar: o Dr. Fábio corrige a área do caso (vazio = volta ao cálculo automático)
  if (acao === 'area_salvar') {
    const idA = uuid(b.id), ar = String(b.area || '');
    if (!idA || (ar && !AREAS.includes(ar))) return { json: { modo: 'NEGADO', status: 400, resposta: { ok: false, erro: 'Área inválida.' } } };
    return { json: { modo: 'SQL', params: [idA, ar, email], sql: `WITH u AS (
  UPDATE public.casos SET area_manual = ($2 <> ''), area = CASE WHEN $2 <> '' THEN $2 ELSE area END, area_em = now(), updated_at = now() WHERE id = $1::uuid AND deleted_at IS NULL RETURNING id, area, area_manual
), a AS (
  INSERT INTO public.eventos_auditoria (tipo_evento, caso_id, ator_tipo, ator_id, metadata)
  SELECT 'DECISAO_FABIO', u.id, 'HUMANO', 'Dr. Fábio (app) ' || $3, jsonb_build_object('acao', 'area_manual', 'area', NULLIF($2,'')) FROM u RETURNING id
)
SELECT jsonb_build_object('ok', EXISTS (SELECT 1 FROM u), 'area', (SELECT area FROM u), 'manual', (SELECT area_manual FROM u)) AS dados;` } };
  }
  // situacao: o Dr. Fábio corrige a subcategoria do caso (vazio = volta ao automático)
  const id = uuid(b.id), sub = String(b.sub || '');
  if (!id || (sub && !SUBS.includes(sub))) return { json: { modo: 'NEGADO', status: 400, resposta: { ok: false, erro: 'Situação inválida.' } } };
  return { json: { modo: 'SQL', params: [id, sub, email], sql: `WITH u AS (
  UPDATE public.casos SET situacao_manual = NULLIF($2,''), situacao_manual_em = now(), updated_at = now() WHERE id = $1::uuid AND deleted_at IS NULL RETURNING id
), a AS (
  INSERT INTO public.eventos_auditoria (tipo_evento, caso_id, ator_tipo, ator_id, metadata)
  SELECT 'DECISAO_FABIO', u.id, 'HUMANO', 'Dr. Fábio (app) ' || $3, jsonb_build_object('acao', 'situacao_manual', 'situacao', NULLIF($2,'')) FROM u RETURNING id
)
SELECT jsonb_build_object('ok', EXISTS (SELECT 1 FROM u), 'situacao', NULLIF($2,'')) AS dados;` } };
});
