# Plano de direção de arte do Lockcopy

## Objetivo
Passar de "correto e limpo" para "desenhado por alguém com intenção": uma identidade própria, reconhecível sem o logótipo, aplicada a todo o site, portal e área da agência. Nenhum plano garante que ninguém volte a dizer "parece IA"; o que este plano garante é que cada decisão vem de uma tese validada e tem uma razão própria do Lockcopy.

## Quem estudamos e o que o mercado validou
- Paul Rand (IBM, ABC) — uma identidade é uma ideia simples repetida com disciplina. Validação: marcas que duram décadas.
- Michael Bierut / Pentagram — um sistema de identidade nasce de uma verdade do produto, não de uma moda.
- Massimo Vignelli (The Vignelli Canon) — poucas fontes, poucos tamanhos, grelha rígida; a liberdade vem da regra.
- Josef Müller-Brockmann (Grid Systems) — a grelha visível como linguagem, não como andaime escondido.
- Dieter Rams (Braun) — "menos, mas melhor"; o objeto explica-se sozinho.
- Teenage Engineering — produto técnico com personalidade: medidas, marcas de régua, cor funcional como acento. Validação: preço premium e culto de marca.
- Stripe (direção de arte de Ben Ryan e equipa) — o produto mostrado como ilustração editorial de alta qualidade. Validação: a referência mais copiada em SaaS.
- Karri Saarinen (Linear) — qualidade como estratégia; o produto real é o herói.
- Rauno Freiberg (Vercel) e Emil Kowalski (Sonner, Vaul) — detalhes de interação e movimento com propósito.
- Steve Schoger e Adam Wathan (Refactoring UI) — hierarquia por peso e cor, não por tamanho; validado como best-seller entre equipas de produto.

## A ideia central (a tese do Lockcopy)
"O conteúdo tem medida." Tudo no Lockcopy é um espaço com limite. A identidade usa a linguagem de régua, gabarito e prova tipográfica:
- Marcas de régua e contadores (ex.: 62 / 70) como motivo gráfico em títulos, secções e estados.
- O excesso tem uma cor e um gesto próprios: o texto que passa do limite é cortado por uma linha, como numa prova de impressão.
- Secções desenhadas como folhas de especificação: medidas, etiquetas de campo, linhas finas de cota.
- Cor funcional da marca: azul-tinta = estrutura, verde-sálvia = dentro do limite, um único acento quente = excesso.
Mantém-se: marfim, azul-tinta, verde-sálvia, Plus Jakarta Sans. Sem serifas, sem lima, sem modo escuro forçado.

## Fases
1. Conceito visual: 2 direções desenhadas sobre a mesma tese (uma mais editorial "folha de especificação", outra mais "instrumento" ao estilo Teenage Engineering). Tu escolhes uma.
2. Sistema: marca (símbolo derivado da ideia de limite), régua e cotas como componentes, escala de cor funcional, iconografia própria, regras de movimento (o contador enche, o excesso corta).
3. Página inicial: topo reconstruído em torno de uma interação única (escrever e ver o layout reagir ao limite); narrativa em página de especificação; preços e FAQ no mesmo vocabulário.
4. Páginas públicas: comparações, guias e modelos com o mesmo sistema de cotas e etiquetas.
5. Portal do cliente: cada campo mostra a sua medida como uma régua viva; o excesso usa o mesmo gesto da landing.
6. Área da agência: listas densas com o mesmo vocabulário de medidas; estados vazios que ensinam.
7. Verificação: capturas antes/depois em computador e telemóvel, teste automático que impede o regresso de padrões genéricos, e uma lista "porquê esta decisão" por ecrã. A área da agência confirmas tu com sessão iniciada.

## Detalhes técnicos
- Novos tokens em src/styles.css para cores funcionais (dentro, perto, excesso) e para linhas de cota.
- Componentes partilhados: Ruler, LimitCounter, OverflowMark, SpecLabel, usados em landing, portal e app.
- Movimento só ao interagir e respeitando reduced motion; o conteúdo nunca fica escondido.
- design-guard alargado para exigir o uso destes componentes nas secções principais.
