# Completar a apresentação dos planos

## Objetivo
Tornar a escolha entre Solo e Agency mais clara, completando as duas melhorias de texto que faltam. Manter os preços, limites, cobrança e apresentação anual existentes.

## 1. Explicar os pedidos ativos
Adicionar uma explicação visível e partilhada pelos dois planos, junto dos limites:

> Active requests are unarchived requests with the client link switched on. Archive a request or switch off its link to free a slot. Completing it alone does not free a slot.

Esta explicação deve evitar que o visitante interprete 15 ou 50 como um limite total da conta ou como uma quota mensal. Não chamar aos pedidos “projetos”, porque essa equivalência não é garantida.

**Correção à recomendação anterior:** concluir um pedido não liberta automaticamente uma vaga. As regras SQL consultadas excluem pedidos arquivados ou com o link desativado; o estado concluído continua a contar se nenhuma dessas condições se verificar.

## 2. Valorizar o white-label com precisão
Substituir a frase do Agency por uma proposta orientada ao benefício:

> Keep your agency front and centre: use your logo and colour, and hide the “Powered by Lockcopy” link on a paid Agency plan.

Manter uma distinção curta no Solo:

> Your logo and colour, with a small “Powered by Lockcopy” link.

Explicitar que ocultar o link exige Agency pago, para não sugerir que a experiência gratuita sem cartão já o remove. Não prometer domínio personalizado, emails sem marca ou uma experiência totalmente sem referências à Lockcopy.

## 3. Verificar a apresentação
- Verificar os dois planos no navegador em computador e telemóvel.
- Confirmar que a explicação dos pedidos ativos é legível sem abrir uma dica escondida.
- Confirmar que o texto de marca distingue Solo, trial e Agency pago sem acrescentar funcionalidades.
- Verificar que a troca mensal/anual continua a mostrar os preços, totais anuais e poupanças corretos.
- Consultar o resultado da verificação do projeto após as alterações.

## Detalhes técnicos
Alteração de apresentação apenas em `src/routes/index.tsx`, na secção de preços. Reutilizar os estilos existentes e apresentar a explicação de capacidade uma única vez, junto dos cartões. Sem alterações a SQL, Stripe, permissões ou lógica de capacidade.

As regras foram confirmadas nos ficheiros `db/0014_security_fixes.sql` e `db/0030_white_label_grace.sql`; isto confirma a definição no projeto, não constitui uma nova validação do estado da base de dados em produção.

## Resultado esperado
O visitante compreende o limite de pedidos e o benefício específico do Agency sem promessas exageradas. Estas melhorias aumentam a clareza da proposta; não garantem mais conversões nem, por si só, equivalência com os melhores produtos do mercado.
