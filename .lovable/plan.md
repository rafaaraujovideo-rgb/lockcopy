# Reforçar a proposta de Solo e Agency

## Objetivo
Mostrar para quem serve cada plano e qual o benefício de o escolher, mantendo preços, limites e cobrança. Comunicar valor operacional, não uma promessa de ser o melhor ou mais barato de todo o mercado.

## 1. Apresentação comum
Substituir o título atual, que diz que ambos têm as mesmas funcionalidades, por:

> Client copy, ready for your next website.

Adicionar uma frase curta:

> Set character limits, approve each answer, and export the copy. Choose a plan for yourself or your team.

A apresentação atual já diferencia capacidade e remoção de marca; o novo título evita a contradição de dizer que tudo é igual. Manter uma única zona de benefícios partilhados, sem repetir listas em ambos os planos.

## 2. Solo: uma pessoa a gerir conteúdo de clientes
Manter o nome Solo e a indicação “For freelancers”. Substituir a descrição por:

> Collect and approve client copy without juggling documents.

Manter visíveis os 15 pedidos ativos, 1 utilizador e 5 GB, além da indicação de que o portal mostra um pequeno link da Lockcopy. Não apresentar Solo como inadequado ou incompleto: o fluxo central de recolha, aprovação e exportação continua disponível.

## 3. Agency: trabalho de equipa, não apenas remoção de marca
Substituir a descrição por:

> Assign requests and review client copy together.

Adicionar uma indicação curta junto da capacidade:

> One subscription for your team, not a price per user.

Manter 50 pedidos ativos, 5 utilizadores e 20 GB. Dar protagonismo à colaboração na descrição e encurtar o texto de white-label para:

> Hide the “Powered by Lockcopy” link on a paid Agency plan.

O logótipo e a cor permanecem nos benefícios comuns. Manter “Included in your trial”, sem acrescentar “Most popular” ou outras alegações sem dados.

## 4. Preservar a clareza já conseguida
- Manter a explicação de pedidos ativos e de como libertar uma vaga.
- Manter o equivalente mensal no anual, total cobrado e poupança.
- Manter os 14 dias sem cartão e esclarecer que a remoção do link exige Agency pago.
- Manter o mesmo destino de registo e os botões de início do trial.
- Não acrescentar comparação de preços com concorrentes à página: as ofertas diferem e os preços podem mudar.

## 5. Verificação
Verificar no navegador em computador e telemóvel: legibilidade, alinhamento dos cartões, ausência de cortes, troca mensal/anual e destino dos botões. Confirmar que a nova proposta não sugere utilizadores ilimitados, garantia de lançamento a tempo ou funcionalidades exclusivas do Agency que também existem no Solo. Consultar a verificação do projeto após a alteração.

## Detalhes técnicos
Alteração de texto e apresentação na secção de preços de `src/routes/index.tsx`, com os estilos existentes. A atribuição de pedidos e os papéis da equipa foram confirmados no código consultado nesta etapa. Sem alterar SQL, Stripe, preços, permissões ou lógica de produto.

## Critério de conclusão
Cada cartão explica uma razão concreta para a escolha: Solo para gerir conteúdo individualmente; Agency para atribuir e rever em equipa. O preço é apresentado como uma subscrição do plano, sem ambiguidade de cobrança por pessoa. Esta melhoria reforça a clareza, mas não prova aceitação de mercado nem garante conversões.
