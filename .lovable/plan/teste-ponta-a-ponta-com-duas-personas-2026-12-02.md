# Teste ponta a ponta com duas personas

Objetivo: usar a app como a usariam uma agência com pressa e um cliente não-técnico, registar tudo o que irrita, confunde ou falha, e corrigir o que for da app.

## Persona 1 — Designer Webflow/Framer (computador, com pressa)
1. Criar conta e chegar ao New request sem ler instruções.
2. Escolher um modelo inicial, mudar 2–3 limites de caracteres, tirar uma pergunta, acrescentar uma pergunta de escolha.
3. Tentar criar com dados em falta (email inválido, sem título), depois criar o pedido e copiar o link.
4. Guardar como template próprio e confirmar que aparece em "Your templates".
5. Depois de o cliente responder: aprovar campo a campo e por secção, usar os atalhos A/R, pedir uma alteração, destrancar um campo aprovado.
6. Copiar o texto aprovado (por campo e por secção) e confirmar que sai limpo: sem asteriscos, rótulos ou espaços a mais. Exportar CSV/JSON e verificar colunas e conteúdo.
7. Duplicar o pedido para outro cliente e confirmar que não traz respostas antigas.

## Persona 2 — Cliente não-técnico (telemóvel 411 px)
1. Abrir o link sem conta e perceber o que fazer só pelo ecrã.
2. Colar textos longos demais em vários campos e confirmar o aviso, sem cortes.
3. Enviar ficheiros errados: PDF num campo de imagem, ficheiro enorme, formato não aceite. As mensagens de erro têm de ser claras.
4. Escrever a meio, fechar o separador e reabrir: confirmar o que ficou gravado (texto, escolhas, ficheiros).
5. Saltar páginas, deixar campos obrigatórios vazios, tentar enviar à agência cedo, fazer uma pergunta à agência.
6. Responder depois de um pedido de alteração e confirmar que o campo destrancado é editável e o resto continua bloqueado.

## Registo e resultado
- Capturas de ecrã dos momentos de atrito, nos dois lados.
- Lista final ordenada por gravidade: falha, irrita, pode melhorar. Cada ponto com a causa e a correção proposta.
- As correções pequenas e claras são aplicadas na mesma ronda e voltam a ser testadas. As maiores ficam propostas para decidires.
- Conta, pedidos e ficheiros de teste apagados no fim.

## Technical details
- Playwright headless: agência a 1280x1800, cliente a 411x800 em contextos separados (sem sessão partilhada).
- Conta temporária criada pelo registo da app. O token do link é lido no Supabase com a chave de serviço, e a limpeza no fim apaga a organização, o utilizador e os ficheiros no storage client-uploads.
- Ficheiros de teste gerados no momento: PNG real com cor, PDF pequeno, ficheiro acima do limite de tamanho, .exe falso.
- A persistência é verificada recarregando a página e lendo os dados gravados na base.
- Não cobre o envio real de emails nem a ligação direta ao Webflow CMS (precisa de um token real).
