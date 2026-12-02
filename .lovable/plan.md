# Reforçar as páginas SEO que já têm impressões

## Objetivo
Subir de posição (hoje entre 30 e 90) as páginas que o Google já mostra, tornando-as as respostas mais completas e úteis para cada pesquisa. Não são criadas páginas novas.

## Páginas e pesquisa-alvo (volumes estimados pelo Semrush, EUA)
| Página | Posição atual | Pesquisa principal | Volume | Dificuldade |
|---|---|---|---|---|
| /templates/web-design-intake-form | ~87 | web design intake form | 90/mês | baixa (5) |
| /templates/webflow-cms-content-checklist | ~67 | website content checklist | 210/mês | baixa (29) |
| /guides/collect-website-content | ~35 | how to get website content from clients | 20/mês | baixa |
| /templates/real-estate-website-content-template | ~30 | website content template (+ real estate) | 210/mês | baixa (24) |
| /compare/content-snare | ~32 | content snare alternative | baixo, mas com intenção de compra | baixa |

## O que muda em cada página
1. **Conteúdo mais profundo**: hoje cada template tem cerca de 25 linhas de conteúdo. Cada página passa a ter uma lista completa e copiável (perguntas e campos reais, com limites de caracteres), uma secção "como usar", erros comuns e um exemplo preenchido.
2. **Resposta logo no topo**: um resumo de 2–3 frases que responde diretamente à pesquisa, seguido da lista.
3. **Títulos e descrições** alinhados com a pesquisa principal (por exemplo "Web Design Intake Form Template (Free, Copy-Ready)").
4. **Links internos**: o guia passa a ligar aos templates e os templates ligam entre si e ao guia. A landing e o rodapé passam a ligar a "Templates".
5. **Ação clara**: cada página termina com "Use this template in Lockcopy" e abre o pedido já pré-preenchido, com uma ligação para a /demo.
6. **Comparação Content Snare**: tabela factual e honesta (preço, limites de caracteres, exportação Webflow/Framer), só com factos verificáveis nos sites públicos.

## Regras
- Todo o texto em inglês; nada inventado (sem testemunhos, números ou casos fictícios).
- Factos sobre concorrentes confirmados por pesquisa web antes de os publicar.

## Detalhes técnicos
- Expandir `SEO_TEMPLATES` em `src/lib/seo-templates.ts` com campos `summary`, `sections`, `mistakes` e `example`, renderizados pelo `templates_.$slug.tsx` partilhado, que já é a regra do projeto.
- Atualizar `head()` (título, descrição e canonical) nas cinco páginas; adicionar JSON-LD BreadcrumbList nos templates e Article no guia.
- Ter em atenção o limite de tamanho do texto longo no código (skill server-runtime-limits).
- No fim: build, testes (english-only, design-guard) e verificação visual em desktop e mobile.
- As mudanças só chegam ao lockcopy.com depois de publicar, e o Google leva semanas a reavaliar.
