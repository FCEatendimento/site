// Decide o que fazer com o pedido do app: SQL (lista fechada), chamada a outra página do escritório, ou orquestrador.
const cfg = $('Config Final').first().json;
const b = $('Pedido do App').first().json.body || {};
const s = $input.first().json || {};
const acao = String(b.acao || '');
const P = (v, n) => String(v ?? '').trim().slice(0, n || 500);
const uuid = (v) => /^[0-9a-f-]{36}$/i.test(String(v || '')) ? String(v) : '00000000-0000-0000-0000-000000000000';
if (!s.email) return [{ json: { modo: 'NEGADO', status: 401, resposta: { ok: false, erro: 'sessao' } } }];
const Q = {
  pc: `WITH pc AS (
  SELECT ca.id, ca.titulo, ca.resumo, ca.etapa, ca.etapa_atualizada_em, ca.perfil, ca.area, ca.area_manual, ca.urgencia, ca.origem_canal, ca.created_at, ca.updated_at, ca.proxima_data_critica,
    COALESCE(NULLIF(cl.nome,''), NULLIF(ct.nome,''), 'Sem nome') AS nome, ct.wa_phone AS telefone, cv.id AS conversa_id, cv.status AS conv_status, cv.last_message_at
  FROM public.casos ca
  LEFT JOIN public.clientes cl ON cl.id = ca.cliente_id
  LEFT JOIN LATERAL (SELECT c2.* FROM public.conversas c2 WHERE c2.caso_id = ca.id ORDER BY c2.updated_at DESC LIMIT 1) cv ON true
  LEFT JOIN public.contatos ct ON ct.id = cv.contato_id
  WHERE ca.deleted_at IS NULL
), h AS (SELECT (now() AT TIME ZONE 'America/Sao_Paulo')::date AS d, date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo')::date AS m)
`,
  painel: `SELECT jsonb_build_object(
  'agora', to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD"T"HH24:MI'),
  'kpis', jsonb_build_object(
    'novos_7d', (SELECT count(*) FROM pc WHERE created_at > now() - interval '7 days'),
    'novos_7d_ant', (SELECT count(*) FROM pc WHERE created_at BETWEEN now() - interval '14 days' AND now() - interval '7 days'),
    'ativos', (SELECT count(*) FROM pc WHERE etapa NOT IN ('ENCERRADO','ENCERRADO_SEM_CONTRATO','FORA_DO_PERFIL')),
    'consultas_mes', (SELECT count(*) FROM public.cobrancas co WHERE co.tipo = 'CONSULTA' AND co.status = 'PAGA' AND (co.pago_em AT TIME ZONE 'America/Sao_Paulo')::date >= (SELECT m FROM h)),
    'contratos_mes', (SELECT count(*) FROM public.propostas p WHERE p.status IN ('ASSINADO','COBRANCA_ENVIADA') AND (p.updated_at AT TIME ZONE 'America/Sao_Paulo')::date >= (SELECT m FROM h)),
    'honorarios_mes', (SELECT COALESCE(sum(p.valor_total),0) FROM public.propostas p WHERE p.status IN ('ASSINADO','COBRANCA_ENVIADA') AND (p.updated_at AT TIME ZONE 'America/Sao_Paulo')::date >= (SELECT m FROM h)),
    'recebido_mes', (SELECT COALESCE(sum(COALESCE(co.valor_liquido, co.valor)),0) FROM public.cobrancas co WHERE co.status = 'PAGA' AND (co.pago_em AT TIME ZONE 'America/Sao_Paulo')::date >= (SELECT m FROM h)),
    'gasto_ads_mes', (SELECT COALESCE((SELECT sum(custo) FROM public.gabriel_metricas WHERE data >= (SELECT m FROM h)),0) + COALESCE((SELECT sum(custo) FROM public.marina_metricas WHERE data >= (SELECT m FROM h)),0))
  ),
  'atencao', (SELECT COALESCE(jsonb_agg(x ORDER BY x.ordem, x.quando NULLS LAST), '[]'::jsonb) FROM (
      SELECT 1 AS ordem, 'prazo' AS tipo, CASE WHEN pr.data_hora < now() THEN 'vencido' WHEN pr.data_hora < now() + interval '3 days' THEN 'urgente' ELSE 'normal' END AS nivel,
        pr.tipo || COALESCE(' · ' || pr.descricao, '') AS titulo, pc.nome AS sub, pc.id::text AS caso_id, pr.data_hora AS quando, pr.id::text AS ref
      FROM public.prazos pr JOIN pc ON pc.id = pr.caso_id WHERE pr.status = 'ABERTO' AND pr.data_hora < now() + interval '7 days'
      UNION ALL
      SELECT 2, 'assinar', 'urgente', 'Contrato para você assinar', pc.nome, pc.id::text, p.updated_at, p.zapsign_url_fabio
      FROM public.propostas p JOIN pc ON pc.id = p.caso_id WHERE p.status = 'ASSINADO_CLIENTE'
      UNION ALL
      SELECT 3, 'humano', 'urgente', 'Pediu atendimento humano', pc.nome, pc.id::text, pc.last_message_at, NULL
      FROM pc WHERE pc.conv_status = 'ENCAMINHADA_HUMANO'
      UNION ALL
      SELECT 4, 'decisao', 'normal', a.tipo || ': ' || COALESCE(a.titulo, ''), COALESCE(pc.nome, ''), pc.id::text, a.created_at, a.id::text
      FROM public.aprovacoes a LEFT JOIN pc ON pc.id = a.caso_id WHERE a.status = 'PENDENTE' AND a.exige_decisao AND a.created_at > now() - interval '30 days' AND a.tipo NOT IN ('CAMPANHA','CONTEUDO')
      UNION ALL
      SELECT 5, 'consulta_paga', 'normal', 'Consulta paga: registrar proposta', pc.nome, pc.id::text, co.pago_em, NULL
      FROM public.cobrancas co JOIN pc ON pc.id = co.caso_id
      WHERE co.tipo = 'CONSULTA' AND co.status = 'PAGA' AND pc.etapa NOT IN ('PROPOSTA_ENVIADA','CONTRATADO','EM_EXECUCAO','ACOMPANHAMENTO','ENCERRADO','ENCERRADO_SEM_CONTRATO','FORA_DO_PERFIL')
        AND NOT EXISTS (SELECT 1 FROM public.propostas pp WHERE pp.caso_id = co.caso_id AND pp.status NOT IN ('CANCELADA','FALHOU'))
    ) x),
  'aprovacoes', jsonb_build_object(
    'anuncios', (SELECT count(*) FROM public.marina_criativos WHERE status = 'AGUARDANDO'),
    'google', (SELECT count(*) FROM public.gabriel_sugestoes WHERE status = 'PENDENTE'),
    'posts', (SELECT count(*) FROM public.beatriz_posts WHERE status = 'AGUARDANDO'),
    'decisoes', (SELECT count(*) FROM public.aprovacoes WHERE status = 'PENDENTE' AND exige_decisao AND created_at > now() - interval '30 days' AND tipo NOT IN ('CAMPANHA','CONTEUDO'))),
  'proximos', (SELECT COALESCE(jsonb_agg(x ORDER BY x.quando), '[]'::jsonb) FROM (
      SELECT 'consulta' AS tipo, ag.inicio AS quando, 'Consulta com ' || pc.nome AS titulo, ag.meet_url AS link, pc.id::text AS caso_id
      FROM public.agendamentos ag JOIN pc ON pc.id = ag.caso_id WHERE ag.inicio > now() AND ag.inicio < now() + interval '7 days' AND ag.status IN ('CONFIRMADO','REALIZADO','FALTOU')
      UNION ALL
      SELECT 'post', (b.data_publicacao + time '08:00') AT TIME ZONE 'America/Sao_Paulo', 'Post do LinkedIn: ' || COALESCE(b.tema, ''), NULL, NULL
      FROM public.beatriz_posts b WHERE b.status NOT IN ('DESCARTADO','PUBLICADO') AND b.data_publicacao BETWEEN (SELECT d FROM h) AND (SELECT d FROM h) + 7
    ) x),
  'funil', (SELECT COALESCE(jsonb_object_agg(etapa, n), '{}'::jsonb) FROM (SELECT etapa, count(*) AS n FROM pc GROUP BY etapa) x),
  'serie', (SELECT jsonb_agg(jsonb_build_object('dia', to_char(g.d, 'DD/MM'), 'n', (SELECT count(*) FROM pc WHERE (pc.created_at AT TIME ZONE 'America/Sao_Paulo')::date = g.d)) ORDER BY g.d)
      FROM generate_series((SELECT d FROM h) - 13, (SELECT d FROM h), interval '1 day') AS g(d)),
  'novos', (SELECT COALESCE(jsonb_agg(x ORDER BY x.created_at DESC), '[]'::jsonb) FROM (SELECT id::text AS id, nome, perfil, etapa, origem_canal, created_at FROM pc ORDER BY created_at DESC LIMIT 6) x),
  'agentes', jsonb_build_object(
    'gabriel', (SELECT linha_resumo FROM public.gabriel_relatorios ORDER BY data DESC LIMIT 1),
    'marina', (SELECT linha_resumo FROM public.marina_relatorios ORDER BY data DESC LIMIT 1),
    'beatriz', (SELECT to_jsonb(b) FROM (SELECT tema, status, to_char(data_publicacao, 'DD/MM') AS dia FROM public.beatriz_posts WHERE status <> 'DESCARTADO' AND data_publicacao >= (SELECT d FROM h) ORDER BY data_publicacao LIMIT 1) b))
) AS dados;
`,
  casos: `SELECT COALESCE(jsonb_agg(x ORDER BY x.ord DESC), '[]'::jsonb) AS dados FROM (
  SELECT pc.id::text AS id, pc.nome, pc.telefone, pc.titulo, left(pc.resumo, 220) AS resumo, pc.etapa, pc.perfil, pc.area, pc.urgencia, pc.origem_canal,
    pc.created_at, pc.last_message_at, pc.proxima_data_critica, pc.conv_status, COALESCE(pc.last_message_at, pc.updated_at) AS ord
  FROM pc
  WHERE ($1 = '' OR pc.nome ILIKE '%' || $1 || '%' OR COALESCE(pc.titulo,'') ILIKE '%' || $1 || '%' OR COALESCE(pc.telefone,'') LIKE '%' || $1 || '%')
    AND ($2 = '' OR pc.etapa = $2) AND ($3 = '' OR pc.perfil = $3)
  ORDER BY COALESCE(pc.last_message_at, pc.updated_at) DESC LIMIT 300) x;
`,
  caso: `SELECT (SELECT to_jsonb(c) FROM (
  SELECT pc.id::text AS id, pc.nome, pc.telefone, pc.titulo, pc.resumo, pc.etapa, pc.etapa_atualizada_em, pc.perfil, pc.area, pc.area_manual, pc.urgencia, pc.origem_canal, pc.created_at, pc.last_message_at,
    pc.proxima_data_critica, pc.conv_status, pc.conversa_id::text AS conversa_id,
    (SELECT to_jsonb(a) FROM (SELECT versao, perfil, fase_procedimento, urgencia, nota_viabilidade, resumo_para_fabio, fatos, datas_relevantes, possiveis_vicios,
       documentos_analisados, documentos_faltantes, perguntas_em_aberto, recomendacao, created_at FROM public.analises_juridicas WHERE caso_id = pc.id ORDER BY versao DESC LIMIT 1) a) AS analise,
    (SELECT to_jsonb(f) FROM (SELECT resumo_fatos, objetivo_cliente, parte_contraria, existe_processo_judicial, numero_processo, comarca, observacoes FROM public.fatos_caso WHERE caso_id = pc.id) f) AS fatos,
    (SELECT COALESCE(jsonb_agg(i), '[]'::jsonb) FROM (SELECT im.endereco, im.cidade, im.uf, im.matricula, im.cartorio, im.tipo_imovel, fl.instituicao_credora, fl.leiloeiro,
       fl.consolidacao_realizada, fl.data_consolidacao, fl.data_primeiro_leilao, fl.data_segundo_leilao, fl.data_leilao, fl.imovel_residencia, fl.imovel_ocupado, fl.numero_processo
       FROM public.caso_imoveis ci JOIN public.imoveis im ON im.id = ci.imovel_id LEFT JOIN public.fatos_leilao_imovel fl ON fl.caso_imovel_id = ci.id WHERE ci.caso_id = pc.id) i) AS imoveis,
    (SELECT COALESCE(jsonb_agg(m ORDER BY m.t), '[]'::jsonb) FROM (SELECT direction AS dir, origem, tipo, COALESCE(texto, texto_ia) AS texto, COALESCE(wa_timestamp, created_at) AS t
       FROM public.mensagens WHERE caso_id = pc.id OR conversa_id IN (SELECT id FROM public.conversas WHERE caso_id = pc.id) ORDER BY COALESCE(wa_timestamp, created_at) DESC LIMIT 400) m) AS mensagens,
    (SELECT COALESCE(jsonb_agg(d ORDER BY d.recebido_em DESC), '[]'::jsonb) FROM (SELECT id::text AS id, COALESCE(nome_original, nome_arquivo) AS nome, mime_type, tipo_documento, tamanho_bytes,
       recebido_em, left(texto_extraido, 600) AS trecho, dados_extraidos FROM public.documentos WHERE caso_id = pc.id) d) AS documentos,
    (SELECT COALESCE(jsonb_agg(p ORDER BY p.data_hora), '[]'::jsonb) FROM (SELECT id::text AS id, tipo, data_hora, descricao, fonte, confirmado, status FROM public.prazos WHERE caso_id = pc.id) p) AS prazos,
    (SELECT COALESCE(jsonb_agg(p ORDER BY p.inicio DESC), '[]'::jsonb) FROM (SELECT status, inicio, fim, meet_url FROM public.agendamentos WHERE caso_id = pc.id AND inicio IS NOT NULL) p) AS agendamentos,
    (SELECT COALESCE(jsonb_agg(p ORDER BY p.created_at DESC), '[]'::jsonb) FROM (SELECT tipo, valor, status, link_url, forma_pagamento, enviada_em, pago_em, created_at,
       jsonb_array_length(COALESCE(payload_criacao->'pagos','[]'::jsonb)) AS pagas, jsonb_array_length(COALESCE(payload_criacao->'payment_ids','[]'::jsonb)) AS parcelas FROM public.cobrancas WHERE caso_id = pc.id) p) AS cobrancas,
    (SELECT COALESCE(jsonb_agg(p ORDER BY p.created_at DESC), '[]'::jsonb) FROM (SELECT modelo, objeto_servico, valor_total, valor_consulta, parcelas, percentual_exito, status, zapsign_url_fabio, created_at
       FROM public.propostas WHERE caso_id = pc.id) p) AS propostas,
    (SELECT COALESCE(jsonb_agg(p ORDER BY p.created_at DESC), '[]'::jsonb) FROM (SELECT tipo_documento, descricao, obrigatoria, status, created_at FROM public.pendencias_documentais WHERE caso_id = pc.id) p) AS pendencias,
    (SELECT COALESCE(jsonb_agg(n ORDER BY n.created_at DESC), '[]'::jsonb) FROM (SELECT texto, autor, created_at FROM public.app_notas WHERE caso_id = pc.id) n) AS notas,
    (SELECT COALESCE(jsonb_agg(e ORDER BY e.created_at DESC), '[]'::jsonb) FROM (SELECT tipo_evento, ator_tipo, ator_id, payload_antes, payload_depois, metadata->>'motivo' AS motivo, created_at
       FROM public.eventos_auditoria WHERE caso_id = pc.id AND tipo_evento NOT IN ('MSG_RECEBIDA','MSG_ENVIADA') ORDER BY created_at DESC LIMIT 60) e) AS eventos,
    (SELECT COALESCE(jsonb_agg(a ORDER BY a.created_at DESC), '[]'::jsonb) FROM (SELECT id::text AS id, tipo, titulo, resumo, status, exige_decisao, decisao_obs, created_at FROM public.aprovacoes WHERE caso_id = pc.id) a) AS aprovacoes
  FROM pc WHERE pc.id::text = $1) c) AS dados;
`,
  aprovacoes: `SELECT jsonb_build_object(
  'anuncios', (SELECT COALESCE(jsonb_agg(x ORDER BY x.created_at), '[]'::jsonb) FROM (
     SELECT token::text AS token, versao, formato, tema, angulo, texto_principal, titulo, descricao, pecas, html #>> '{}' AS html, created_at
     FROM public.marina_criativos WHERE status = 'AGUARDANDO') x),
  'google', (SELECT COALESCE(jsonb_agg(x ORDER BY x.created_at), '[]'::jsonb) FROM (
     SELECT id::text AS id, tipo, titulo, motivo, created_at FROM public.gabriel_sugestoes WHERE status = 'PENDENTE') x),
  'posts', (SELECT COALESCE(jsonb_agg(x ORDER BY x.data_publicacao), '[]'::jsonb) FROM (
     SELECT token::text AS token, versao, tema, publico, texto, html, data_publicacao, created_at FROM public.beatriz_posts WHERE status = 'AGUARDANDO') x),
  'decisoes', (SELECT COALESCE(jsonb_agg(x ORDER BY x.created_at DESC), '[]'::jsonb) FROM (
     SELECT a.id::text AS id, a.tipo, a.titulo, a.resumo, a.created_at, pc.id::text AS caso_id, pc.nome, pc.perfil, pc.etapa
     FROM public.aprovacoes a LEFT JOIN pc ON pc.id = a.caso_id
     WHERE a.status = 'PENDENTE' AND a.exige_decisao AND a.created_at > now() - interval '30 days' AND a.tipo NOT IN ('CAMPANHA','CONTEUDO')) x),
  'avisos', (SELECT COALESCE(jsonb_agg(x ORDER BY x.created_at DESC), '[]'::jsonb) FROM (
     SELECT a.id::text AS id, a.tipo, a.titulo, a.resumo, a.status, a.created_at, a.payload->>'origem' AS origem, pc.id::text AS caso_id, pc.nome
     FROM public.aprovacoes a LEFT JOIN pc ON pc.id = a.caso_id
     WHERE a.created_at > now() - interval '10 days' ORDER BY a.created_at DESC LIMIT 60) x)
) AS dados;
`,
  agenda: `SELECT COALESCE(jsonb_agg(x ORDER BY x.quando), '[]'::jsonb) AS dados FROM (
  SELECT 'consulta' AS tipo, ag.inicio AS quando, ag.fim, 'Consulta · ' || pc.nome AS titulo, ag.meet_url AS link, pc.id::text AS caso_id, NULL::text AS ref, ag.status
  FROM public.agendamentos ag JOIN pc ON pc.id = ag.caso_id
  WHERE ag.inicio BETWEEN now() - interval '7 days' AND now() + interval '60 days' AND ag.status IN ('CONFIRMADO','REALIZADO','FALTOU')
  UNION ALL
  SELECT 'prazo', pr.data_hora, NULL, pr.tipo || ' · ' || pc.nome || COALESCE(' — ' || pr.descricao, ''), NULL, pc.id::text, pr.id::text, CASE WHEN pr.confirmado THEN 'CONFIRMADO' ELSE 'A CONFIRMAR' END
  FROM public.prazos pr JOIN pc ON pc.id = pr.caso_id WHERE pr.status = 'ABERTO' AND pr.data_hora < now() + interval '60 days'
  UNION ALL
  SELECT 'leilao', d.q, NULL, d.rotulo || ' · ' || pc.nome || COALESCE(' — ' || fl.instituicao_credora, ''), NULL, pc.id::text, NULL, NULL
  FROM public.caso_imoveis ci JOIN pc ON pc.id = ci.caso_id JOIN public.fatos_leilao_imovel fl ON fl.caso_imovel_id = ci.id
  CROSS JOIN LATERAL (VALUES (fl.data_primeiro_leilao, '1º leilão'), (fl.data_segundo_leilao, '2º leilão'), (fl.data_leilao, 'Leilão')) AS d(q, rotulo)
  WHERE d.q BETWEEN now() - interval '7 days' AND now() + interval '60 days'
  UNION ALL
  SELECT 'post', (b.data_publicacao + time '08:00') AT TIME ZONE 'America/Sao_Paulo', NULL, 'LinkedIn · ' || COALESCE(b.tema, 'post'), NULL, NULL, b.token::text, b.status
  FROM public.beatriz_posts b WHERE b.status <> 'DESCARTADO' AND b.data_publicacao BETWEEN (SELECT d FROM h) - 7 AND (SELECT d FROM h) + 60
) x;
`,
  financeiro: `SELECT jsonb_build_object(
  'mes', jsonb_build_object(
    'recebido', (SELECT COALESCE(sum(COALESCE(valor_liquido, valor)),0) FROM public.cobrancas WHERE status = 'PAGA' AND (pago_em AT TIME ZONE 'America/Sao_Paulo')::date >= (SELECT m FROM h)),
    'consultas', (SELECT count(*) FROM public.cobrancas WHERE tipo = 'CONSULTA' AND status = 'PAGA' AND (pago_em AT TIME ZONE 'America/Sao_Paulo')::date >= (SELECT m FROM h)),
    'contratado', (SELECT COALESCE(sum(valor_total),0) FROM public.propostas WHERE status IN ('ASSINADO','COBRANCA_ENVIADA') AND (updated_at AT TIME ZONE 'America/Sao_Paulo')::date >= (SELECT m FROM h)),
    'gasto_ads', (SELECT COALESCE((SELECT sum(custo) FROM public.gabriel_metricas WHERE data >= (SELECT m FROM h)),0) + COALESCE((SELECT sum(custo) FROM public.marina_metricas WHERE data >= (SELECT m FROM h)),0))),
  'meses', (SELECT jsonb_agg(jsonb_build_object('mes', to_char(g.m, 'MM/YY'),
      'recebido', (SELECT COALESCE(sum(COALESCE(valor_liquido, valor)),0) FROM public.cobrancas WHERE status = 'PAGA' AND date_trunc('month', pago_em AT TIME ZONE 'America/Sao_Paulo') = g.m),
      'contratado', (SELECT COALESCE(sum(valor_total),0) FROM public.propostas WHERE status IN ('ASSINADO','COBRANCA_ENVIADA') AND date_trunc('month', updated_at AT TIME ZONE 'America/Sao_Paulo') = g.m)) ORDER BY g.m)
     FROM generate_series(date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo') - interval '5 months', date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo'), interval '1 month') AS g(m)),
  'propostas', (SELECT COALESCE(jsonb_agg(x ORDER BY x.updated_at DESC), '[]'::jsonb) FROM (
     SELECT p.status, p.modelo, p.valor_total, p.parcelas, p.percentual_exito, p.zapsign_url_fabio, p.updated_at, pc.nome, pc.id::text AS caso_id
     FROM public.propostas p JOIN pc ON pc.id = p.caso_id WHERE p.status NOT IN ('CANCELADA') ORDER BY p.updated_at DESC LIMIT 60) x),
  'honorarios', (SELECT COALESCE(jsonb_agg(x ORDER BY x.nome), '[]'::jsonb) FROM (
     SELECT pc.nome, pc.id::text AS caso_id, co.valor, co.status, co.link_url,
       jsonb_array_length(COALESCE(co.payload_criacao->'pagos','[]'::jsonb)) AS pagas, jsonb_array_length(COALESCE(co.payload_criacao->'payment_ids','[]'::jsonb)) AS parcelas
     FROM public.cobrancas co JOIN pc ON pc.id = co.caso_id WHERE co.tipo = 'HONORARIOS') x),
  'consultas', (SELECT COALESCE(jsonb_agg(x ORDER BY x.created_at DESC), '[]'::jsonb) FROM (
     SELECT pc.nome, pc.id::text AS caso_id, co.valor, co.status, co.link_url, co.enviada_em, co.pago_em, co.created_at
     FROM public.cobrancas co JOIN pc ON pc.id = co.caso_id WHERE co.tipo = 'CONSULTA' ORDER BY co.created_at DESC LIMIT 60) x)
) AS dados;
`,
  marketing: `SELECT jsonb_build_object(
  'canais', (SELECT COALESCE(jsonb_agg(x ORDER BY x.leads DESC), '[]'::jsonb) FROM (
     SELECT COALESCE(c.origem_canal, 'SEM_REGISTRO') AS canal, count(*)::int AS leads,
       count(*) FILTER (WHERE c.perfil IN ('DEVEDOR','ARREMATANTE','VEICULO') AND c.etapa NOT IN ('NOVO_LEAD','EM_ATENDIMENTO','FORA_DO_PERFIL'))::int AS qualificados,
       count(*) FILTER (WHERE EXISTS (SELECT 1 FROM public.cobrancas co WHERE co.caso_id = c.id AND co.tipo = 'CONSULTA' AND co.status = 'PAGA'))::int AS consultas,
       count(*) FILTER (WHERE EXISTS (SELECT 1 FROM public.propostas p WHERE p.caso_id = c.id AND p.status IN ('ASSINADO','COBRANCA_ENVIADA')))::int AS contratos,
       COALESCE(sum((SELECT p.valor_total FROM public.propostas p WHERE p.caso_id = c.id AND p.status IN ('ASSINADO','COBRANCA_ENVIADA') ORDER BY p.created_at DESC LIMIT 1)), 0)::numeric AS honorarios
     FROM public.casos c WHERE c.deleted_at IS NULL AND c.created_at > now() - ($1 || ' days')::interval GROUP BY 1) x),
  'gasto', jsonb_build_object(
     'GOOGLE_ADS', (SELECT COALESCE(sum(custo),0) FROM public.gabriel_metricas WHERE data > (SELECT d FROM h) - $1::int),
     'META_ADS', (SELECT COALESCE(sum(custo),0) FROM public.marina_metricas WHERE data > (SELECT d FROM h) - $1::int)),
  'google', jsonb_build_object('linha', (SELECT linha_resumo FROM public.gabriel_relatorios ORDER BY data DESC LIMIT 1),
     'dias', (SELECT COALESCE(jsonb_agg(x ORDER BY x.data), '[]'::jsonb) FROM (SELECT data, to_char(data, 'DD/MM') AS dia, sum(custo) AS custo, sum(cliques) AS cliques, sum(impressoes) AS impressoes, sum(conversoes) AS conversoes
        FROM public.gabriel_metricas WHERE data > (SELECT d FROM h) - 15 GROUP BY data) x),
     'acoes', (SELECT COALESCE(jsonb_agg(x ORDER BY x.created_at DESC), '[]'::jsonb) FROM (SELECT descricao, status, created_at FROM public.gabriel_acoes WHERE created_at > now() - interval '14 days' AND status IN ('FEITO','FALHOU') ORDER BY created_at DESC LIMIT 20) x)),
  'meta', jsonb_build_object('linha', (SELECT linha_resumo FROM public.marina_relatorios ORDER BY data DESC LIMIT 1),
     'dias', (SELECT COALESCE(jsonb_agg(x ORDER BY x.data), '[]'::jsonb) FROM (SELECT data, to_char(data, 'DD/MM') AS dia, sum(custo) AS custo, sum(cliques) AS cliques, sum(impressoes) AS impressoes, sum(conversas) AS conversas
        FROM public.marina_metricas WHERE data > (SELECT d FROM h) - 15 GROUP BY data) x),
     'criativos', (SELECT COALESCE(jsonb_object_agg(status, n), '{}'::jsonb) FROM (SELECT status, count(*) AS n FROM public.marina_criativos WHERE status NOT IN ('DESCARTADO','RASCUNHO') GROUP BY status) x),
     'acoes', (SELECT COALESCE(jsonb_agg(x ORDER BY x.created_at DESC), '[]'::jsonb) FROM (SELECT descricao, status, created_at FROM public.marina_acoes WHERE created_at > now() - interval '14 days' ORDER BY created_at DESC LIMIT 20) x)),
  'beatriz', (SELECT COALESCE(jsonb_agg(x ORDER BY x.data_publicacao DESC), '[]'::jsonb) FROM (SELECT token::text AS token, tema, status, data_publicacao, linkedin_url FROM public.beatriz_posts WHERE status <> 'DESCARTADO' ORDER BY data_publicacao DESC LIMIT 12) x)
) AS dados;
`
};
const base = 'https://emerim.app.n8n.cloud/webhook/';
const form = (o) => Object.entries(o).map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(String(v ?? ''))).join('&');
const sql = (nome, params) => [{ json: { modo: 'SQL', sql: Q.pc + '\n' + Q[nome], params: params || [] } }];
const ETAPAS = ['NOVO_LEAD','EM_ATENDIMENTO','EM_ANALISE','DECISAO_FABIO','PROPOSTA_ENVIADA','CONTRATADO','EM_EXECUCAO','ACOMPANHAMENTO','ENCERRADO','ENCERRADO_SEM_CONTRATO','FORA_DO_PERFIL'];
switch (acao) {
  case 'eu': return [{ json: { modo: 'PRONTO', resposta: { ok: true, dados: { email: s.email, nome: s.nome, foto: s.foto } } } }];
  case 'painel': return sql('painel');
  case 'casos': return sql('casos', [P(b.q, 80), ETAPAS.includes(b.etapa) ? b.etapa : '', ['DEVEDOR','ARREMATANTE','VEICULO','FORA_DO_PERFIL'].includes(b.perfil) ? b.perfil : '']);
  case 'caso': return sql('caso', [uuid(b.id)]);
  case 'aprovacoes': return sql('aprovacoes');
  case 'agenda': return sql('agenda');
  case 'financeiro': return sql('financeiro');
  case 'marketing': return sql('marketing', [String([7, 30, 90].includes(Number(b.dias)) ? Number(b.dias) : 30)]);
  case 'nota':
    if (P(b.texto, 4000).length < 2) break;
    return [{ json: { modo: 'SQL', sql: "INSERT INTO public.app_notas (caso_id, texto, autor) SELECT $1::uuid, $2, $3 WHERE EXISTS (SELECT 1 FROM public.casos WHERE id = $1::uuid) RETURNING jsonb_build_object('ok', true) AS dados;", params: [uuid(b.id), P(b.texto, 4000), s.email] } }];
  case 'prazo':
    if (!['CUMPRIDO', 'CANCELADO', 'ABERTO'].includes(b.status)) break;
    return [{ json: { modo: 'SQL', sql: "UPDATE public.prazos SET status = $2, updated_at = now() WHERE id = $1::uuid RETURNING jsonb_build_object('ok', true, 'status', status) AS dados;", params: [uuid(b.id), b.status] } }];
  case 'consulta':
    if (!['REALIZADO', 'FALTOU'].includes(b.status)) break;
    return [{ json: { modo: 'SQL', sql: "UPDATE public.agendamentos SET status = $2, updated_at = now() WHERE caso_id = $1::uuid AND status = 'CONFIRMADO' AND inicio < now() + interval '1 day' RETURNING jsonb_build_object('ok', true) AS dados;", params: [uuid(b.id), b.status] } }];
  case 'etapa':
    if (!ETAPAS.includes(b.etapa)) break;
    return [{ json: { modo: 'ETAPA', caso_id: uuid(b.id), nova_etapa: b.etapa, motivo: P(b.motivo, 300) || 'Alterado pelo app', ator: s.email } }];
  case 'decidir': {
    const t = String(b.tipo || ''), a = String(b.decisao || '');
    if (t === 'anuncio' && ['aprovar', 'ajustar', 'descartar'].includes(a))
      return [{ json: { modo: 'HTTP', url: base + 'fce-marina', corpo: form({ t: b.token, acao: a, ajuste: P(b.obs, 1500) }) } }];
    if (t === 'post' && ['aprovar', 'ajustar', 'outro', 'descartar', 'manual'].includes(a))
      return [{ json: { modo: 'HTTP', url: base + 'fce-beatriz', corpo: form({ t: b.token, acao: a, ajuste: P(b.obs, 1500), texto: b.texto ? P(b.texto, 2900) : '' }) } }];
    if (t === 'google' && ['aprovar', 'recusar'].includes(a))
      return [{ json: { modo: 'HTTP', url: base + 'fce-gabriel', corpo: form({ c: cfg.codigo_acesso_fabio, id: uuid(b.id), acao: a }) } }];
    if (t === 'marina_novo')
      return [{ json: { modo: 'HTTP', url: base + 'fce-marina', corpo: form({ c: cfg.codigo_acesso_fabio, acao: 'novo', ajuste: P(b.obs, 1500), formato: ['IMAGEM', 'CARROSSEL'].includes(b.formato) ? b.formato : '' }) } }];
    if (t === 'aprovacao' && ['APROVADO', 'RECUSADO', 'CIENTE', 'MAIS_INFORMACOES'].includes(a))
      return [{ json: { modo: 'SQL', sql: "WITH u AS (UPDATE public.aprovacoes SET status = $2, decisao_obs = NULLIF($3, ''), decidido_em = now(), updated_at = now() WHERE id = $1::uuid AND status = 'PENDENTE' RETURNING id, caso_id, tipo),\nau AS (INSERT INTO public.eventos_auditoria (tipo_evento, caso_id, ator_tipo, ator_id, metadata) SELECT 'DECISAO_FABIO', caso_id, 'SISTEMA', 'Dr. Fábio (app) ' || $4, jsonb_build_object('aprovacao_id', id, 'tipo', tipo, 'decisao', $2, 'obs', $3, 'via', 'app') FROM u RETURNING id)\nSELECT jsonb_build_object('ok', (SELECT count(*) FROM u) > 0) AS dados;", params: [uuid(b.id), a, P(b.obs, 1500), s.email] } }];
    if (t === 'ciente_todos')
      return [{ json: { modo: 'SQL', sql: "WITH u AS (UPDATE public.aprovacoes SET status = 'CIENTE', decidido_em = now(), updated_at = now() WHERE status = 'PENDENTE' AND NOT exige_decisao RETURNING 1) SELECT jsonb_build_object('ok', true, 'n', (SELECT count(*) FROM u)) AS dados;", params: [] } }];
    break;
  }
  case 'sair':
    return [{ json: { modo: 'SQL', sql: "DELETE FROM public.app_sessoes WHERE token::text = $1 RETURNING jsonb_build_object('ok', true) AS dados;", params: [String(b.token || '')] } }];
}
return [{ json: { modo: 'NEGADO', status: 400, resposta: { ok: false, erro: 'pedido invalido' } } }];
