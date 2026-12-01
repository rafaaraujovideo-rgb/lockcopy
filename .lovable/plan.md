# Plano: acabamento de designer em todo o Lockcopy

## Honestidade primeiro
Não me torno designer com mestrado. Consigo aplicar regras escritas e verificáveis de designers reconhecidos, e confirmar cada uma no site. Não posso garantir que um designer aprove.

## Referências (quem são e o que tiro de cada um)
- Dieter Rams (Braun): "menos, mas melhor" — cortar tudo o que não ajuda a tarefa.
- Josef Müller-Brockmann: grelha suíça — colunas fixas, alinhamentos partilhados entre secções.
- Massimo Vignelli: poucas fontes, poucos tamanhos, hierarquia por peso e espaço.
- Adam Wathan e Steve Schoger (Refactoring UI): hierarquia por contraste em vez de tamanho, espaçamento em escala fixa, cinzentos com cor.
- Karri Saarinen (Linear): densidade calma, bordas de 1px, produto real como protagonista.
- Rauno Freiberg (Vercel): detalhe de interface — estados de foco, hover, alinhamento óptico.
- Emil Kowalski: movimento curto, com propósito, que respeita "reduzir movimento".

## Fase A — Auditoria
Capturas de todas as páginas (computador e telemóvel) e uma tabela por bloco: manter, refazer ou cortar, com a regra que justifica.

## Fase B — Sistema
- Grelha de 12 colunas com margens fixas, aplicada a cabeçalho, secções e rodapé.
- Escala de espaços fechada (4, 8, 12, 16, 24, 32, 48, 72, 120) e escala de tipo já existente, sem tamanhos soltos.
- Estados de foco, hover e ativo iguais em botões, links e campos.

## Fase C — Página inicial com assinatura própria
- Um elemento visual que só o Lockcopy tem: o "contador de limite" como motivo gráfico (texto a encaixar na caixa), usado com moderação.
- Alinhamentos ópticos de títulos e números; legendas reais sob a captura.
- Texto: frases curtas e específicas de quem entrega sites.

## Fase D — Restantes páginas, portal e área da agência
Aplicar a grelha, espaços e estados da Fase B; revisão de tabelas, listas vazias e mensagens de erro.

## Verificação
- Teste automático alargado: proíbe tamanhos e espaços fora das escalas, além dos padrões já rejeitados.
- Capturas lado a lado antes/depois, em computador e telemóvel, para tu aprovares em cada fase.

## Detalhes técnicos
Tokens e utilitários em src/styles.css; regra nova no src/test/design-guard.test.ts; sem bibliotecas novas; demo interativa preservada.
