// Notícias (Início e noticiário), extras do Início (saúde do sistema, agenda, indicadores) e preparo da consulta (12/11/2026).
const b = $('Pedido do App').first().json.body || {};
const acao = String(b.acao || '');
if (!['noticias', 'preparar', 'inicio_extra', 'radar'].includes(acao) && !acao.startsWith('ab_')) return $input.all();
let email = '';
try { email = String($('Conferir Sessão').first().json.email || ''); } catch (e) {}
if (!email) return [{ json: { modo: 'NEGADO', status: 401, resposta: { ok: false, erro: 'sessao' } } }];
if (acao === 'inicio_extra') return [{ json: { modo: 'SQL', params: [], sql: `WITH conv AS (
  SELECT cv.id, cv.status,
    (SELECT max(m.created_at) FROM public.mensagens m WHERE m.conversa_id = cv.id AND m.direction = 'INBOUND') AS li,
    (SELECT max(m.created_at) FROM public.mensagens m WHERE m.conversa_id = cv.id AND m.direction = 'OUTBOUND') AS lo
  FROM public.conversas cv WHERE cv.last_message_at > now() - interval '24 hours'
)
SELECT jsonb_build_object(
  'saude', jsonb_build_object(
    'whats_ult_in', (SELECT max(created_at) FROM public.mensagens WHERE direction = 'INBOUND'),
    'helena_ult_out', (SELECT max(created_at) FROM public.mensagens WHERE direction = 'OUTBOUND' AND COALESCE(payload->>'autor', 'helena') <> 'fabio'),
    'sem_resposta', (SELECT count(*) FROM conv WHERE COALESCE(status, '') <> 'ENCAMINHADA_HUMANO' AND li IS NOT NULL AND li > COALESCE(lo, 'epoch'::timestamptz) AND li < now() - interval '10 minutes'),
    'com_voce', (SELECT count(*) FROM conv WHERE status = 'ENCAMINHADA_HUMANO' AND li IS NOT NULL AND li > COALESCE(lo, 'epoch'::timestamptz)),
    'erros_24h', (SELECT count(*) FROM public.aprovacoes WHERE tipo = 'ERRO_TECNICO' AND created_at > now() - interval '24 hours'),
    'ult_erro', (SELECT jsonb_build_object('titulo', titulo, 'resumo', left(resumo, 200), 'em', created_at) FROM public.aprovacoes WHERE tipo = 'ERRO_TECNICO' AND created_at > now() - interval '24 hours' ORDER BY created_at DESC LIMIT 1),
    'asaas_ult', (SELECT max(created_at) FROM public.asaas_eventos),
    'zapsign_ult', (SELECT max(created_at) FROM public.zapsign_eventos),
    'noticias_ult', (SELECT max(created_at) FROM public.noticias),
    'indicadores_ult', (SELECT max(atualizado_em) FROM public.app_indicadores),
    'google_ult', (SELECT max(data) FROM public.gabriel_metricas),
    'meta_ult', (SELECT max(data) FROM public.marina_metricas)
  ),
  'eventos', (SELECT COALESCE(jsonb_agg(jsonb_build_object('data', e.data, 'titulo', e.titulo, 'tema', e.tema, 'url', e.url, 'fonte', regexp_replace(COALESCE(e.fonte, ''), '^www\\.', '')) ORDER BY e.data), '[]'::jsonb)
    FROM (SELECT * FROM public.app_eventos_mercado WHERE data >= (now() AT TIME ZONE 'America/Sao_Paulo')::date ORDER BY data LIMIT 8) e),
  'indicadores', (SELECT COALESCE(jsonb_agg(to_jsonb(i) ORDER BY array_position(ARRAY['selic','ipca12','dolar','inad_pf','inad_pj'], i.chave)), '[]'::jsonb) FROM public.app_indicadores i)
) AS dados;` } }];
// Atendimento bancário (22/11/2026): formulário do curso ABM, um por caso (tabela app_atend_bancario)
if (acao.startsWith('ab_')) {
  const TB = "CREATE TABLE IF NOT EXISTS public.app_atend_bancario (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), caso_id uuid, nome text, dados jsonb NOT NULL DEFAULT '{}'::jsonb, criado_por text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());\n";
  const uu = (v) => /^[0-9a-f-]{36}$/i.test(String(v || '')) ? String(v) : '';
  if (acao === 'ab_lista') return [{ json: { modo: 'SQL', params: [], sql: TB + "SELECT jsonb_build_object('itens', COALESCE((SELECT jsonb_agg(x ORDER BY x.updated_at DESC) FROM (SELECT a.id::text AS id, a.caso_id::text AS caso_id, a.nome, a.dados->>'tipo' AS tipo, a.updated_at, jsonb_build_object('tipo', a.dados->'tipo', 'nome', a.dados->'nome', 'dividas', a.dados->'dividas', 'esteira', a.dados->'esteira', 'malotes', a.dados->'malotes') AS dados, (SELECT string_agg(DISTINCT NULLIF(CASE WHEN d->>'banco' = 'Outro' THEN d->>'banco_outro' ELSE d->>'banco' END, ''), ', ') FROM jsonb_array_elements(CASE WHEN jsonb_typeof(a.dados->'dividas') = 'array' THEN a.dados->'dividas' ELSE '[]'::jsonb END) d) AS bancos FROM public.app_atend_bancario a ORDER BY a.updated_at DESC LIMIT 100) x), '[]'::jsonb)) AS dados;" } }];
  if (acao === 'ab_abrir') return [{ json: { modo: 'SQL', params: [uu(b.id), uu(b.caso_id)], sql: TB + "SELECT COALESCE((SELECT jsonb_build_object('id', a.id::text, 'caso_id', a.caso_id::text, 'dados', a.dados) FROM public.app_atend_bancario a WHERE ($1 <> '' AND a.id = NULLIF($1, '')::uuid) OR ($1 = '' AND $2 <> '' AND a.caso_id = NULLIF($2, '')::uuid) ORDER BY a.updated_at DESC LIMIT 1), '{}'::jsonb) AS dados;" } }];
  if (acao === 'ab_salvar') {
    let dd = '{}'; try { dd = JSON.stringify(b.dados && typeof b.dados === 'object' ? b.dados : {}); } catch (e) {}
    if (dd.length > 300000) return [{ json: { modo: 'NEGADO', status: 400, resposta: { ok: false, erro: 'Formulário grande demais.' } } }];
    return [{ json: { modo: 'SQL', params: [uu(b.id), uu(b.caso_id), String(b.nome || '').slice(0, 200), dd, email], sql: TB + "WITH up AS (UPDATE public.app_atend_bancario SET dados = $4::jsonb, nome = NULLIF($3, ''), caso_id = COALESCE(NULLIF($2, '')::uuid, caso_id), updated_at = now() WHERE $1 <> '' AND id = NULLIF($1, '')::uuid RETURNING id), ins AS (INSERT INTO public.app_atend_bancario (caso_id, nome, dados, criado_por) SELECT NULLIF($2, '')::uuid, NULLIF($3, ''), $4::jsonb, NULLIF($5, '') WHERE NOT EXISTS (SELECT 1 FROM up) RETURNING id) SELECT jsonb_build_object('id', COALESCE((SELECT id FROM up), (SELECT id FROM ins))::text) AS dados;" } }];
  }
  // Análise de contrato com IA (22/11/2026): o fluxo Diagnóstico IA grava o resultado em app_ia_jobs; o app consulta aqui até ficar pronto.
  if (acao === 'ab_job') return [{ json: { modo: 'SQL', params: [String(b.job || '').replace(/[^a-z0-9-]/gi, '').slice(0, 80), email], sql: "CREATE TABLE IF NOT EXISTS public.app_ia_jobs (id text PRIMARY KEY, email text, tipo text, status text NOT NULL DEFAULT 'rodando', texto text, cortado boolean NOT NULL DEFAULT false, erro text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());\nSELECT COALESCE((SELECT jsonb_build_object('status', j.status, 'texto', j.texto, 'cortado', j.cortado, 'erro', j.erro) FROM public.app_ia_jobs j WHERE j.id = $1 AND (j.email = $2 OR $2 = '' OR j.email = '')), jsonb_build_object('status', 'rodando')) AS dados;" } }];
  return [{ json: { modo: 'NEGADO', status: 400, resposta: { ok: false, erro: 'Ação desconhecida.' } } }];
}
// Radar bancário (22/11/2026): último retrato gravado pelo fluxo Pautas | Noticias (BACEN SGS, IF.data, CVM IPE)
if (acao === 'radar') return [{ json: { modo: 'SQL', params: [], sql: `SELECT (SELECT dados FROM public.app_radar_bancos ORDER BY gerado_em DESC LIMIT 1) AS dados;` } }];
if (acao === 'noticias') {
  const tema = ['IMOBILIARIO', 'BANCARIO', 'AGRO', 'ECONOMIA', 'BACEN', 'TRIBUNAIS'].includes(String(b.tema || '')) ? String(b.tema) : '';
  return [{ json: { modo: 'SQL', params: [tema], sql: `SELECT COALESCE(jsonb_agg(x ORDER BY x.dia DESC, x.relevancia DESC, x.em DESC), '[]'::jsonb) AS dados FROM (
  SELECT n.id::text AS id, n.url, n.titulo, regexp_replace(COALESCE(n.fonte, ''), '^www\\.', '') AS fonte, n.resumo, n.impacto, COALESCE(n.tema, 'ECONOMIA') AS tema, n.publico, n.relevancia,
    NULLIF(n.imagem, '-') AS imagem, n.sugestoes,
    COALESCE(n.publicada_em, n.created_at) AS em, (COALESCE(n.publicada_em, n.created_at) AT TIME ZONE 'America/Sao_Paulo')::date AS dia,
    jsonb_array_length(COALESCE(n.sugestoes, '[]'::jsonb)) AS n_sug
  FROM public.noticias n
  WHERE n.created_at > now() - interval '10 days' AND ($1 = '' OR n.tema = $1)
    AND COALESCE(n.fonte, '') !~* '(advogad|advocacia|\\.adv\\.br|escritorio|blog\\.mege|meucurso)'
  ORDER BY COALESCE(n.publicada_em, n.created_at) DESC LIMIT 80) x;` } }];
}
const id = /^[0-9a-f-]{36}$/i.test(String(b.caso_id || '')) ? String(b.caso_id) : '';
if (!id) return [{ json: { modo: 'NEGADO', status: 400, resposta: { ok: false, erro: 'Caso inválido.' } } }];
return [{ json: { modo: 'SQL', params: [id], sql: `SELECT jsonb_build_object(
  'consulta', (SELECT jsonb_build_object('id', a.id::text, 'inicio', a.inicio, 'fim', a.fim, 'status', a.status, 'meet', a.meet_url, 'modalidade', COALESCE(a.modalidade, 'ONLINE'),
      'numero', (SELECT count(*) FROM public.agendamentos a2 WHERE a2.caso_id = a.caso_id AND a2.status = 'REALIZADO' AND a2.inicio < a.inicio) + 1)
    FROM public.agendamentos a WHERE a.caso_id = $1::uuid AND a.status IN ('CONFIRMADO','RESERVADO','REALIZADO') AND a.inicio > now() - interval '6 hours' ORDER BY a.inicio LIMIT 1),
  'documentos', (SELECT COALESCE(jsonb_agg(jsonb_build_object('id', d.id::text, 'tipo', d.tipo_documento, 'nome', COALESCE(NULLIF(d.nome_original, ''), d.nome_arquivo), 'mime', d.mime_type,
      'em', COALESCE(d.recebido_em, d.created_at), 'lido', d.analisado_em IS NOT NULL OR d.dados_extraidos IS NOT NULL, 'dados', d.dados_extraidos, 'texto', left(COALESCE(d.texto_extraido, ''), 1500),
      'tem_arquivo', d.storage_path IS NOT NULL OR EXISTS (SELECT 1 FROM public.documentos_arquivos x WHERE x.documento_id = d.id)) ORDER BY COALESCE(d.recebido_em, d.created_at) DESC), '[]'::jsonb)
    FROM public.documentos d WHERE d.caso_id = $1::uuid),
  'pendencias', (SELECT COALESCE(jsonb_agg(jsonb_build_object('tipo', pd.tipo_documento, 'descricao', pd.descricao, 'obrigatoria', pd.obrigatoria, 'pedido', pd.solicitado_em)), '[]'::jsonb)
    FROM public.pendencias_documentais pd WHERE pd.caso_id = $1::uuid AND pd.recebido_em IS NULL AND pd.dispensado_em IS NULL AND COALESCE(pd.status, 'PENDENTE') NOT IN ('RECEBIDO','DISPENSADO','CANCELADO'))
) AS dados;` } }];
