WITH h AS (SELECT (now() AT TIME ZONE 'America/Sao_Paulo')::date AS d),
s AS (SELECT (SELECT d FROM h) - 7 AS de, (SELECT d FROM h) - 1 AS ate, date_trunc('month', (SELECT d FROM h))::date AS m),
receb AS (
  SELECT y.v, (y.created_at AT TIME ZONE 'America/Sao_Paulo')::date AS dia FROM (
    SELECT DISTINCT ON (e.payment_id) COALESCE(NULLIF(e.payload->'payment'->>'netValue','')::numeric, NULLIF(e.payload->'payment'->>'value','')::numeric, 0) AS v, e.created_at
    FROM public.asaas_eventos e WHERE e.evento IN ('PAYMENT_RECEIVED','PAYMENT_CONFIRMED') AND e.payment_id IS NOT NULL ORDER BY e.payment_id, e.created_at) y),
contr AS (
  SELECT p.caso_id, p.valor_total, COALESCE((SELECT (x->>'em')::timestamptz FROM jsonb_array_elements(COALESCE(p.historico, '[]'::jsonb)) x WHERE x->>'evento' = 'assinado_por_todos' LIMIT 1), p.updated_at) AS em
  FROM public.propostas p WHERE p.status IN ('ASSINADO','COBRANCA_ENVIADA')),
dv AS (
  SELECT a.nome, d->>'banco' AS banco, NULLIF(d->>'ult_pag','')::date AS up, COALESCE(NULLIF(d->>'situacao',''),'') AS sit
  FROM public.app_atend_bancario a, jsonb_array_elements(CASE WHEN jsonb_typeof(a.dados->'dividas') = 'array' THEN a.dados->'dividas' ELSE '[]'::jsonb END) d
  WHERE COALESCE(d->>'ult_pag','') ~ '^\d{4}-\d{2}-\d{2}$'),
ml AS (
  SELECT a.nome, m->>'banco' AS banco, m->>'tipo' AS tipo, NULLIF(m->>'enviado','')::date AS env, COALESCE(m->>'resp','') AS resp
  FROM public.app_atend_bancario a, jsonb_array_elements(CASE WHEN jsonb_typeof(a.dados->'malotes') = 'array' THEN a.dados->'malotes' ELSE '[]'::jsonb END) m
  WHERE COALESCE(m->>'enviado','') ~ '^\d{4}-\d{2}-\d{2}$')
SELECT jsonb_build_object(
  'de', (SELECT de FROM s), 'ate', (SELECT ate FROM s),
  'novos', (SELECT count(*) FROM public.casos c WHERE c.deleted_at IS NULL AND (c.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN (SELECT de FROM s) AND (SELECT ate FROM s)),
  'fora', (SELECT count(*) FROM public.casos c WHERE c.deleted_at IS NULL AND c.area = 'fora' AND (c.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN (SELECT de FROM s) AND (SELECT ate FROM s)),
  'areas', (SELECT string_agg(a || ' ' || n, ', ' ORDER BY n DESC) FROM (SELECT COALESCE(c.area,'indefinido') a, count(*) n FROM public.casos c WHERE c.deleted_at IS NULL AND COALESCE(c.area,'') NOT IN ('fora') AND (c.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN (SELECT de FROM s) AND (SELECT ate FROM s) GROUP BY 1 LIMIT 4) x),
  'consultas', (SELECT count(*) FROM public.cobrancas co WHERE co.tipo = 'CONSULTA' AND co.status = 'PAGA' AND (co.pago_em AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN (SELECT de FROM s) AND (SELECT ate FROM s)),
  'contratos', (SELECT count(*) FROM contr WHERE (contr.em AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN (SELECT de FROM s) AND (SELECT ate FROM s)),
  'contratos_valor', (SELECT COALESCE(sum(valor_total),0) FROM contr WHERE (contr.em AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN (SELECT de FROM s) AND (SELECT ate FROM s)),
  'recebido_sem', (SELECT COALESCE(sum(v),0) FROM receb WHERE dia BETWEEN (SELECT de FROM s) AND (SELECT ate FROM s)),
  'recebido_mes', (SELECT COALESCE(sum(v),0) FROM receb WHERE dia >= (SELECT m FROM s)),
  'meta_mes', (SELECT valor FROM public.app_metas WHERE chave = 'recebido_mes'),
  'ads', (SELECT COALESCE(sum(custo),0) FROM public.gabriel_metricas WHERE data BETWEEN (SELECT de FROM s) AND (SELECT ate FROM s)) + (SELECT COALESCE(sum(custo),0) FROM public.marina_metricas WHERE data BETWEEN (SELECT de FROM s) AND (SELECT ate FROM s)),
  'prazos7', (SELECT count(*) FROM public.prazos WHERE status = 'ABERTO' AND data_hora BETWEEN now() - interval '1 day' AND now() + interval '7 days'),
  'compromissos7', (SELECT count(*) FROM public.processos_compromissos pc WHERE NOT COALESCE(pc.concluido,false) AND pc.data BETWEEN (SELECT d FROM h) AND (SELECT d FROM h) + 7),
  'aprov', (SELECT count(*) FROM public.aprovacoes WHERE status = 'PENDENTE' AND exige_decisao),
  'malotes_vencidos', (SELECT count(*) FROM ml WHERE resp <> 'tecnica' AND (resp <> '' OR env + 21 < (SELECT d FROM h))),
  'malotes_lista', (SELECT string_agg(nome || ' (' || COALESCE(NULLIF(banco,''),'banco') || ')', ', ') FROM (SELECT * FROM ml WHERE resp <> 'tecnica' AND (resp <> '' OR env + 21 < (SELECT d FROM h)) LIMIT 4) x),
  'estagio3', (SELECT string_agg(nome || ' (' || COALESCE(NULLIF(banco,''),'banco') || ', ' || to_char(up + 91, 'DD/MM') || ')', ', ') FROM dv WHERE sit <> 'emdia' AND up + 91 BETWEEN (SELECT d FROM h) AND (SELECT d FROM h) + 7)
) AS r;
