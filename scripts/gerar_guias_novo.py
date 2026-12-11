"""Gera os guias (/guia/) no layout novo do site.

Fonte: content/guias/*.json (mesmo formato dos guias antigos).
Molde: a página de análise analises/aval-e-fianca-divida-da-empresa/index.html
(cabeçalho, estilos, contato e rodapé do layout novo).
Também acrescenta /guia/ e os guias ao sitemap.xml.

Uso: python3 scripts/gerar_guias_novo.py
"""
import json, re, os, glob, html, datetime

SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = 'https://fceadvogados.com.br'
MOLDE = open(os.path.join(SITE, 'analises/aval-e-fianca-divida-da-empresa/index.html'), encoding='utf-8').read()
MOLDE_SLUG = 'aval-e-fianca-divida-da-empresa'

# Páginas antigas que hoje redirecionam: os links dentro dos guias passam a apontar
# direto para o destino novo (os guias em si voltam a existir e ficam de fora).
REDIR = {}
for linha in open(os.path.join(SITE, 'content/redirecionamentos.tsv'), encoding='utf-8').read().splitlines()[1:]:
    if '\t' in linha:
        a, b = linha.split('\t')
        if not a.startswith('/guia/'):
            REDIR[a] = b

SERVICOS = {
    '/servicos/alienacao-fiduciaria-leilao/': 'Imóvel em alienação fiduciária e leilões',
    '/servicos/leilao-de-imovel-marcado/': 'Leilão de imóvel marcado',
    '/servicos/execucoes-penhoras/': 'Execuções e penhoras',
    '/servicos/dividas-de-condominio/': 'Dívidas de condomínio',
    '/servicos/empresas-socios-garantias/': 'Empresas, sócios e garantias',
    '/servicos/revisao-contratos-bancarios/': 'Revisão de contratos bancários',
    '/servicos/negociacao-dividas-bancarias/': 'Negociação e reestruturação de dívidas bancárias',
    '/servicos/desbloqueio-contas-ativos/': 'Desbloqueio de contas e ativos',
    '/servicos/veiculos-maquinas/': 'Veículos e máquinas',
    '/servicos/superendividamento/': 'Superendividamento',
}

# Página de serviço ligada a cada guia ("Área relacionada").
# None = guia para quem compra em leilão: o site novo não tem página de serviço para
# investidores, então o quadro leva ao contato.
AREA = {
    'alienacao-fiduciaria-fase-a-fase': '/servicos/alienacao-fiduciaria-leilao/',
    'intimacao-do-cartorio-parcelas-atrasadas': '/servicos/alienacao-fiduciaria-leilao/',
    'leilao-extrajudicial-caixa': '/servicos/leilao-de-imovel-marcado/',
    'propriedade-consolidada-no-nome-do-banco': '/servicos/alienacao-fiduciaria-leilao/',
    'como-saber-se-meu-imovel-vai-a-leilao': '/servicos/leilao-de-imovel-marcado/',
    'arrematei-imovel-ocupado-desocupacao': None,
    'o-banco-pode-leiloar-minha-casa': '/servicos/leilao-de-imovel-marcado/',
    'arrematacao-carta-registro-matricula': None,
    'purgacao-da-mora-apos-consolidacao-tema-1288': '/servicos/alienacao-fiduciaria-leilao/',
    'antigo-dono-pede-anulacao-do-leilao': None,
    'leilao-judicial-ou-extrajudicial-diferencas': '/servicos/leilao-de-imovel-marcado/',
    'arrematei-e-nao-consigo-pagar-o-lance': None,
    'direito-de-preferencia-recomprar-imovel-antes-do-leilao': '/servicos/leilao-de-imovel-marcado/',
    'saldo-do-leilao-como-receber': '/servicos/alienacao-fiduciaria-leilao/',
    'comprar-imovel-em-leilao-checklist-do-edital': None,
    'imovel-leiloado-o-que-ainda-e-possivel': '/servicos/leilao-de-imovel-marcado/',
    'iptu-e-condominio-imovel-arrematado-quem-paga': None,
    'riscos-de-comprar-imovel-em-leilao': None,
    'alienacao-fiduciaria-no-rio-grande-do-sul': '/servicos/alienacao-fiduciaria-leilao/',
    'leilao-extrajudicial-em-sao-paulo': '/servicos/leilao-de-imovel-marcado/',
    'avalista-da-empresa-patrimonio-pessoal-responde': '/servicos/empresas-socios-garantias/',
    'fiador-aluguel-comercial-o-que-pode-ser-cobrado': '/servicos/empresas-socios-garantias/',
    'imovel-em-garantia-de-emprestimo-da-empresa-atraso': '/servicos/empresas-socios-garantias/',
    'hipoteca-ou-alienacao-fiduciaria-diferenca': '/servicos/alienacao-fiduciaria-leilao/',
    'cedula-de-credito-bancario-o-que-conferir': '/servicos/revisao-contratos-bancarios/',
    'fui-citado-numa-execucao-o-que-conferir': '/servicos/execucoes-penhoras/',
    'imovel-penhorado-vender-negociar-substituir': '/servicos/execucoes-penhoras/',
    'bloqueio-de-conta-sisbajud-o-que-pode': '/servicos/desbloqueio-contas-ativos/',
    'condominio-atrasado-quando-o-imovel-vai-a-leilao': '/servicos/dividas-de-condominio/',
    'iptu-atrasado-vira-penhora-execucao-fiscal': '/servicos/execucoes-penhoras/',
    'vou-atrasar-o-financiamento-o-que-fazer-antes': '/servicos/negociacao-dividas-bancarias/',
    'renegociar-ou-deixar-atrasar-o-que-muda': '/servicos/negociacao-dividas-bancarias/',
    'busca-e-apreensao-veiculo-maquina-prazos': '/servicos/veiculos-maquinas/',
}

# Análises que tratam do mesmo assunto: o guia ganha um link para elas.
ANALISES = {
    'avalista-da-empresa-patrimonio-pessoal-responde': ('/analises/aval-e-fianca-divida-da-empresa/', 'Aval e fiança: quando a dívida da empresa chega ao patrimônio do sócio'),
    'renegociar-ou-deixar-atrasar-o-que-muda': ('/analises/renegociar-nao-e-reestruturar/', 'Renegociar não é reestruturar: a diferença que pesa no saldo'),
    'purgacao-da-mora-apos-consolidacao-tema-1288': ('/analises/tema-1288-data-da-consolidacao/', 'Tema 1.288: a data da consolidação define o que ainda pode ser feito'),
    'juros-abusivos-emprestimo-como-saber': ('/analises/tema-1378-juros-acima-da-media/', 'Juros acima da média do mercado: o que está em jogo no Tema 1.378'),
}

MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
def data_br(d):
    a, m, dd = d.split('-')
    return f'{int(dd)} de {MESES[int(m) - 1]} de {a}'

def esc(s):
    return html.escape(s, quote=True)

def troca_links(c):
    def f(m):
        u = m.group(2)
        cam, _, anc = u.partition('#')
        if cam in REDIR:
            novo = REDIR[cam]
            u = novo if '#' in novo or not anc else novo + '#' + anc
        return m.group(1) + u + m.group(3)
    return re.sub(r'(href=")(/[^"]*)(")', f, c)

G = sorted([json.load(open(f, encoding='utf-8')) for f in glob.glob(os.path.join(SITE, 'content/guias/*.json'))],
           key=lambda g: (g.get('ordem', 999), g['slug']))
SLUGS = {g['slug'] for g in G}
faltam = SLUGS - set(AREA) - {g['slug'] for g in G if 'area' in g}
assert not faltam, f'guias sem área relacionada definida: {faltam}'

i_hero = MOLDE.index('<section class="s-hero"')
i_contato = MOLDE.index('<section id="contato"')
CABECA, RODAPE = MOLDE[:i_hero], MOLDE[i_contato:]
# Menu: acrescenta "Guias" antes de "Análises".
NAV_ANTES = '<a href="/#analises">Análises</a>'
assert NAV_ANTES in CABECA
CSS_GUIA = ('<style>.artigo .vei-faq details{border-bottom:1px solid #E2E4E7;padding:14px 0}'
            '.artigo .vei-faq summary{cursor:pointer;font-weight:600;color:#16191D;font-size:17px}'
            '.artigo .vei-faq details p{margin:10px 0 0}'
            '.rel-guias a{display:block;padding:10px 0;border-top:1px solid #E2E4E7;text-decoration:none}'
            'html[data-tema=escuro] .artigo .vei-faq summary{color:#F1F2F4}'
            'html[data-tema=escuro] .artigo .vei-faq details,html[data-tema=escuro] .rel-guias a{border-color:rgba(255,255,255,.12)}'
            '</style>')

def cabeca(titulo, desc, url, tipo, ld):
    h = CABECA
    h = re.sub(r'<title>.*?</title>', f'<title>{esc(titulo)}</title>', h, count=1)
    h = re.sub(r'(<meta name="description" content=")[^"]*', lambda m: m.group(1) + esc(desc), h, count=1)
    h = re.sub(r'(<link rel="canonical" href=")[^"]*', lambda m: m.group(1) + url, h, count=1)
    h = re.sub(r'(<meta property="og:type" content=")[^"]*', lambda m: m.group(1) + tipo, h, count=1)
    h = re.sub(r'(<meta property="og:title" content=")[^"]*', lambda m: m.group(1) + esc(titulo), h, count=1)
    h = re.sub(r'(<meta property="og:description" content=")[^"]*', lambda m: m.group(1) + esc(desc), h, count=1)
    h = re.sub(r'(<meta property="og:url" content=")[^"]*', lambda m: m.group(1) + url, h, count=1)
    ldj = json.dumps(ld, ensure_ascii=False).replace('</', '<\\/')
    h = h.replace('</head>', f'<script type="application/ld+json">{ldj}</script>\n{CSS_GUIA}</head>', 1)
    h = h.replace(NAV_ANTES, '<a href="/guia/">Guias</a>' + NAV_ANTES, 1)
    return h

def rodape(tag):
    return RODAPE.replace('p=analise-' + MOLDE_SLUG, 'p=' + tag)

def hero(eyebrow, titulo, linha):
    return ('<section class="s-hero" style="min-height:440px">\n'
            '<div class="larga" style="display:flex;flex-direction:column;gap:20px;width:100%">\n'
            '<a href="/guia/" style="font-size:11px;letter-spacing:.3em;text-transform:uppercase;font-weight:600;color:#F3DFB6;text-decoration:none;text-shadow:0 1px 12px rgba(0,0,0,.6)">' + esc(eyebrow) + '</a>\n'
            '<h1 class="serif" style="margin:0;font-size:50px;line-height:1.1;font-weight:300;max-width:880px;text-shadow:0 2px 30px rgba(0,0,0,.35)">' + esc(titulo) + '</h1>\n'
            + (f'<p style="margin:0;font-size:13px;letter-spacing:.04em;color:#E6E8EB">{linha}</p>\n' if linha else '') +
            '</div>\n</section>\n')

AUTOR = {'@type': 'Person', 'name': 'Fábio de Castro Emerim', 'jobTitle': 'Advogado', 'identifier': 'OAB/RS 88.912'}
ORG = {'@type': 'LegalService', 'name': 'FCE Advocacia', 'url': BASE + '/'}

def grupo(g):
    return g.get('categoria') or g['eyebrow'].split('·')[0].strip()

def pagina_guia(g):
    slug = g['slug']
    url = f'{BASE}/guia/{slug}/'
    atual = g.get('atualizado') or g['data']
    titulo_seo = g['seo'].replace(' | FCE Advogados', ' · FCE Advocacia')
    ld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'Article', 'headline': g['titulo'], 'description': g['desc'], 'url': url, 'inLanguage': 'pt-BR',
         'datePublished': g['data'], 'dateModified': atual, 'author': AUTOR, 'publisher': ORG},
        {'@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': 'Início', 'item': BASE + '/'},
            {'@type': 'ListItem', 'position': 2, 'name': 'Guias', 'item': BASE + '/guia/'},
            {'@type': 'ListItem', 'position': 3, 'name': g['titulo'], 'item': url}]}]}
    area = g['area'] if 'area' in g else AREA[slug]
    corpo = troca_links(g['corpo']).strip()
    p = [cabeca(titulo_seo, g['desc'], url, 'article', ld),
         hero('Guias · ' + grupo(g), g['titulo'],
              f'Dr. Fábio de Castro Emerim · OAB/RS 88.912 · atualizado em {data_br(atual)}'),
         '<div class="painel"><div class="col artigo" style="padding-top:48px;padding-bottom:72px">\n']
    p.append(f'<p class="serif" style="font-size:23px;line-height:1.55;font-weight:300;color:#16191D;margin:0 0 8px">{esc(g["lead"])}</p>\n\n')
    p.append(corpo + '\n')
    # Temas relacionados: os do próprio guia (com links atualizados) e a análise do mesmo assunto.
    rel, vistos = [], {area}
    for u, t in (g.get('relacionados') or []):
        u = REDIR.get(u, u)
        if u in vistos or u in ('/', '/#contato'):
            continue
        vistos.add(u)
        rel.append((u, SERVICOS.get(u, t)))
    if slug in ANALISES and ANALISES[slug][0] not in vistos:
        rel.append(ANALISES[slug])
    if rel:
        p.append('<div class="rel-guias" style="margin-top:40px"><p style="margin:0 0 6px;font-size:12px;letter-spacing:.2em;text-transform:uppercase;font-weight:600;color:#8A6A2E">Leia também</p>'
                 + ''.join(f'<a href="{u}">{esc(t)}</a>' for u, t in rel) + '</div>\n')
    if area:
        p.append('<div style="margin-top:44px;padding:24px 26px;border-left:2px solid #B8965A;background:rgba(184,150,90,.07)"><p style="margin:0 0 6px;font-size:12px;letter-spacing:.2em;text-transform:uppercase;font-weight:600;color:#8A6A2E">Área relacionada</p>'
                 f'<a href="{area}" style="font-family:\'Source Serif 4\',Georgia,serif;font-size:21px;text-decoration:none">{esc(SERVICOS[area])} →</a></div>\n')
    else:
        p.append('<div style="margin-top:44px;padding:24px 26px;border-left:2px solid #B8965A;background:rgba(184,150,90,.07)"><p style="margin:0 0 6px;font-size:12px;letter-spacing:.2em;text-transform:uppercase;font-weight:600;color:#8A6A2E">Vai comprar ou já arrematou?</p>'
                 '<a href="#contato" style="font-family:\'Source Serif 4\',Georgia,serif;font-size:21px;text-decoration:none">Fale com o escritório antes do lance →</a></div>\n')
    p.append('<p style="margin-top:40px;font-size:14px;line-height:1.7;color:#5B6168"><em>Conteúdo informativo, conforme o Código de Ética e Disciplina da OAB e o Provimento 205/2021. Não substitui a análise individual de cada caso e não representa promessa de resultado.</em></p>\n'
             '<p style="margin-top:20px"><a href="/guia/">← Todos os guias</a></p>\n</div></div>\n')
    p.append(rodape('guia-' + slug[:40]))
    return ''.join(p)

def pagina_indice():
    url = BASE + '/guia/'
    desc = 'Guias da FCE Advocacia sobre leilão de imóveis, alienação fiduciária, execuções, penhoras e dívidas bancárias, explicados sem juridiquês.'
    ld = {'@context': 'https://schema.org', '@type': 'CollectionPage', 'name': 'Guias', 'url': url, 'publisher': ORG}
    grupos = {}
    for g in G:
        grupos.setdefault(grupo(g), []).append(g)
    lista = []
    for nome, gs in grupos.items():
        lista.append(f'<h2>{esc(nome)}</h2>\n<div class="lista-an">' + ''.join(
            f'<a href="/guia/{g["slug"]}/"><span class="serif" style="font-size:23px;line-height:1.3">{esc(g["titulo"])}</span>'
            f'<span style="font-size:15px;color:#5B6168">{esc(g["desc"])}</span></a>' for g in gs) + '</div>\n')
    return ''.join([cabeca('Guias sobre leilão de imóveis, execuções e dívidas bancárias · FCE Advocacia', desc, url, 'website', ld),
                    hero('Guias', 'Guias', ''),
                    '<div class="painel"><div class="col artigo" style="padding-top:48px;padding-bottom:72px">\n',
                    '<p class="serif" style="font-size:23px;line-height:1.55;font-weight:300;color:#16191D;margin:0 0 8px">Respostas diretas para quem está com o imóvel em risco, com uma dívida no banco ou pensando em comprar em leilão.</p>\n',
                    *lista,
                    '<p style="margin-top:40px;font-size:14px;line-height:1.7;color:#5B6168"><em>Conteúdo informativo, conforme o Código de Ética e Disciplina da OAB e o Provimento 205/2021. Não substitui a análise individual de cada caso e não representa promessa de resultado.</em></p>\n</div></div>\n',
                    rodape('guias')])

# Fotos de fundo (desfocadas) por guia: lista de arquivos de img/novo/ (ou img/); a 1ª abre a página
# e as demais entram com a rolagem. Guia que não está aqui usa filme-elevadores.
FUNDOS = {
 "busca-e-apreensao-veiculo-maquina-prazos": [
  "veiculos-garagem",
  "guia-trator",
  "guia-colheitadeira",
  "guia-estacionamento"
 ],
 "como-saber-se-meu-imovel-vai-a-leilao": [
  "guia-cidade"
 ],
 "leilao-extrajudicial-em-sao-paulo": [
  "guia-cidade"
 ],
 "o-banco-pode-leiloar-minha-casa": [
  "guia-cidade"
 ],
 "leilao-judicial-ou-extrajudicial-diferencas": [
  "guia-cidade"
 ],
 "leilao-extrajudicial-caixa": [
  "guia-cidade"
 ],
 "condominio-atrasado-quando-o-imovel-vai-a-leilao": [
  "filme-predio"
 ],
 "iptu-e-condominio-imovel-arrematado-quem-paga": [
  "filme-predio"
 ],
 "iptu-atrasado-vira-penhora-execucao-fiscal": [
  "filme-predio"
 ],
 "bem-de-familia-banco-pode-penhorar-casa": [
  "filme-predio"
 ],
 "hipoteca-ou-alienacao-fiduciaria-diferenca": [
  "filme-predio"
 ],
 "fui-citado-numa-execucao-o-que-conferir": [
  "filme-catracas"
 ],
 "embargos-execucao-contrato-bancario": [
  "filme-catracas"
 ],
 "acao-monitoria-do-banco-citacao": [
  "filme-catracas"
 ],
 "imovel-penhorado-vender-negociar-substituir": [
  "filme-catracas"
 ],
 "bloqueio-de-conta-sisbajud-o-que-pode": [
  "filme-catracas"
 ],
 "intimacao-do-cartorio-parcelas-atrasadas": [
  "filme-catracas"
 ],
 "cedula-de-credito-bancario-o-que-conferir": [
  "biblioteca-fundo"
 ],
 "acordo-com-o-banco-o-que-conferir": [
  "biblioteca-fundo"
 ],
 "juros-abusivos-emprestimo-como-saber": [
  "biblioteca-fundo"
 ],
 "divida-bancaria-prescreve-prazo": [
  "biblioteca-fundo"
 ],
 "seguro-embutido-emprestimo-venda-casada": [
  "biblioteca-fundo"
 ],
 "consignado-acima-da-margem-limite-desconto": [
  "biblioteca-fundo"
 ],
 "superendividamento-plano-de-pagamento": [
  "filme-balcao"
 ],
 "banco-reteve-salario-desconto-na-conta": [
  "filme-balcao"
 ],
 "renegociar-ou-deixar-atrasar-o-que-muda": [
  "filme-balcao"
 ],
 "vou-atrasar-o-financiamento-o-que-fazer-antes": [
  "filme-balcao"
 ],
 "alienacao-fiduciaria-fase-a-fase": [
  "saguao-fundo"
 ],
 "purgacao-da-mora-apos-consolidacao-tema-1288": [
  "saguao-fundo"
 ],
 "propriedade-consolidada-no-nome-do-banco": [
  "saguao-fundo"
 ],
 "direito-de-preferencia-recomprar-imovel-antes-do-leilao": [
  "saguao-fundo"
 ],
 "arrematei-e-nao-consigo-pagar-o-lance": [
  "filme-lounge2"
 ],
 "arrematei-imovel-ocupado-desocupacao": [
  "filme-lounge2"
 ],
 "arrematacao-carta-registro-matricula": [
  "filme-lounge2"
 ],
 "antigo-dono-pede-anulacao-do-leilao": [
  "filme-lounge2"
 ],
 "comprar-imovel-em-leilao-checklist-do-edital": [
  "filme-lounge2"
 ],
 "riscos-de-comprar-imovel-em-leilao": [
  "filme-lounge2"
 ],
 "saldo-do-leilao-como-receber": [
  "filme-lounge2"
 ],
 "imovel-leiloado-o-que-ainda-e-possivel": [
  "filme-vista"
 ],
 "alienacao-fiduciaria-no-rio-grande-do-sul": [
  "filme-vista"
 ],
 "avalista-da-empresa-patrimonio-pessoal-responde": [
  "filme-vista"
 ],
 "fiador-aluguel-comercial-o-que-pode-ser-cobrado": [
  "filme-vista"
 ],
 "imovel-em-garantia-de-emprestimo-da-empresa-atraso": [
  "filme-vista"
 ]
}
def aplica_fundo(caminho, texto):
    slug = os.path.basename(os.path.dirname(caminho))
    lst = FUNDOS.get(slug)
    if lst:
        def url(n):
            return '/img/novo/%s.jpg' % n if os.path.exists(os.path.join(SITE, 'img/novo', n + '.jpg')) else '/img/%s.jpg' % n
        q = ''.join('<div class="quadro" style="background-image:url(%s);opacity:%d%s"></div>' % (url(n), 1 if i == 0 else 0, ';transform:scale(1.06)' if i == 0 else '') for i, n in enumerate(lst))
        texto = re.sub(r'(<div class="filme" aria-hidden="true">)(<div class="quadro"[^>]*></div>)+(<div class="veu"></div></div>)', lambda m: m.group(1) + q + m.group(3), texto, count=1)
    return texto

def grava(caminho, texto):
    texto = aplica_fundo(caminho, texto)
    os.makedirs(os.path.dirname(caminho), exist_ok=True)
    with open(caminho, 'w', encoding='utf-8') as f:
        f.write(texto)

for g in G:
    grava(os.path.join(SITE, 'guia', g['slug'], 'index.html'), pagina_guia(g))
grava(os.path.join(SITE, 'guia', 'index.html'), pagina_indice())

# Sitemap: remove entradas antigas de /guia/ e acrescenta as atuais.
sm_path = os.path.join(SITE, 'sitemap.xml')
sm = open(sm_path, encoding='utf-8').read()
sm = re.sub(r'\s*<url>\s*<loc>https://fceadvogados\.com\.br/guia/[^<]*</loc>.*?</url>', '', sm, flags=re.S)
hoje = datetime.date.today().isoformat()
novas = [f'  <url><loc>{BASE}/guia/</loc><lastmod>{hoje}</lastmod></url>'] + [
    f'  <url><loc>{BASE}/guia/{g["slug"]}/</loc><lastmod>{g.get("atualizado") or g["data"]}</lastmod></url>' for g in G]
sm = sm.replace('</urlset>', '\n'.join(novas) + '\n</urlset>')
open(sm_path, 'w', encoding='utf-8').write(sm)
print(f'{len(G)} guias gerados, mais o índice /guia/')
