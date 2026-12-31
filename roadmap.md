# Roadmap — Lockcopy

## Aprovação de conteúdo (2026-12-26)
- [x] Página inicial: texto de pesquisa e subtítulo a destacar a aprovação antes da construção, mantendo o título principal.
- [x] Novo guia `/guides/website-content-approval-workflow` (passos, estados, regras, perguntas, lista para copiar).
- [x] Ligações a partir dos guias de recolha, lançamento, emails e copy deck, do rodapé e do resumo para IA.
- [ ] Utilizador: publicar para as alterações chegarem a lockcopy.com.

## Aquisição orgânica (2026-12-26)
- [x] Tirar a página de entrada do sitemap e marcá-la como não indexável.
- [x] Guia de emails: texto de pesquisa mais específico, secção "quando enviar" e ligações aos outros guias.
- [x] Guia do copy deck: texto de pesquisa mais específico e ligação ao gerador gratuito.
- [x] Guia de entrega: modelo de documento de entrega pronto a copiar.
- [x] Ligar os dois migradores gratuitos a partir dos guias de recolha, lançamento e copy deck.
- [ ] Utilizador: publicar para as alterações chegarem a lockcopy.com.

## Revisão SEO (2026-12-24)
- [x] Especificar o texto de pesquisa da página inicial para agências Webflow e Framer.
- [x] Alinhar datas de atualização dos guias com o histórico editorial, preservando publicação original.
- [x] Verificar metadados e datas dos oito guias no navegador e registar os alertas tratados.

## Ferramentas gratuitas: feedback e uso (2026-12-24)
- [x] Base de dados: contadores diários anónimos e feedback sem conta (`db/0034_tool_insights.sql`).
- [x] Servidor: registo de eventos e envio de feedback com anti-spam.
- [x] Ferramentas: botão de feedback e eventos (abertura, ficheiro, exemplo, erro, exportação, cliques).
- [x] Painel do proprietário: tabela de uso 7/30 dias e feedback das ferramentas.
- [x] Testes, verificação no navegador e revisão.
- [ ] Utilizador: correr `db/0034_tool_insights.sql` no Supabase.

## Revisão SEO (2026-12-22)
- [x] Clarificar que a ação final da demonstração não envia nem guarda respostas.
- [x] Refinar o texto de pesquisa da página inicial sem alterar a oferta.
- [x] Verificar o título Google Docs e as alterações no navegador; título específico já existente confirmado.
- [x] Concluir os 200 testes e registar os três alertas como corrigidos, aguardando nova análise.

## Oportunidade SEO (2026-12-21)
- [x] Criar um guia de entrega de sites ao cliente, sustentado por pesquisa de palavras-chave e documentação oficial.
- [x] Ligar ao guia de lançamento, verificar no navegador e registar a correção do alerta.

## Correções SEO (2026-12-01)
- [x] Dar nomes acessíveis aos campos de agência, email e palavra-passe no login/registo.
- [x] Confirmar e corrigir a ligação de criação de contas usada pelos CTAs de teste gratuito.

## Estado
- Camada visual completa e a funcionar (landing com demo, checkout, painel, portal, revisão, exportações).
- SQL do Supabase próprio escrito em `db/`, executado por ordem e validado com 41 verificações funcionais.
- Camada de ligação escrita: `src/integrations/supabase/client.ts`, `client.server.ts`, `auth-middleware.ts`, `auth-attacher.ts`, `src/lib/supabase-types.ts`, `.env.example`.
- Funções de servidor prontas em `src/lib/api.functions.ts`: sessão da agência, lista e detalhe de pedidos, criar pedido, aprovar/devolver campo, ligar/desligar link, lembrete, e portal (`portal_load` / `portal_save` / `portal_register_file`).
- Cobrança escrita em `src/lib/billing.functions.ts` + `src/routes/api/public/stripe-webhook.ts`: checkout com 14 dias de teste e estado aplicado só pelo webhook, com assinatura verificada e eventos registados.
- App ligada ao Supabase do utilizador: entrar/criar conta, conta da agência, pedidos, revisão, portal com autosave e uploads reais, ZIP real, CSV/JSON.
- Ecrã de início do teste abre o checkout do Stripe; faturação abre o portal do Stripe.

## Por fazer
- [x] Simplificar emails de lembrete, convite e feedback sem alterar prazos nem envio.
- [x] Aplicar `db/0018_natural_email_copy.sql` no Supabase externo — verificado na base de dados ao vivo (revisar campo com `no_answer`).
- [x] Interface 100% em inglês (língua global); chat com o utilizador fica em português.
- [x] Correr `db/0008_english.sql` no Supabase — verificado ao vivo (4 modelos com nomes ingleses).
- [x] Fluxo completo testado com sessão real (agência, pedido, portal, upload+WebP, aprovar, ajuste, link, exportações).
- [x] `db/0007_webp.sql` corrido e corrigido.
- [ ] Voltar a ligar "Confirm email" no Supabase.
- [x] Cron externo configurado: POST /api/public/cron/notifications com `CRON_SECRET` (cron-job.org, URL dev).
- [x] `BREVO_API_KEY` guardada no cofre de segredos.
- [x] Stripe configurado (modo real): planos Solo/Agency mensal e anual, webhook ligado à pré-visualização, chaves guardadas. Ao publicar, mudar o webhook e `APP_URL` para o domínio final.

## Bloqueios
- [x] Chave secreta do Supabase guardada; fila de emails envia pelo Brevo (teste enviado com sucesso). Remetente atual: o Gmail verificado no Brevo; trocar por um email do domínio quando houver.
- [ ] Primeiro checkout real no Stripe (modo real) — não testado por mim.
- [ ] Voltar a ligar 'Confirm email' no Supabase antes de publicar.

## Nível de mercado
- [x] Bloco 1 — Landing: antes/depois, ZIP de exemplo real, calculadora de poupança.
- [x] Bloco 2 — Entrar em ecrã dividido, onboarding em 3 passos (logótipo, pedido de exemplo, abrir portal).
- [x] Bloco 3 — (campos personalizados no pedido ficam para depois: precisam de SQL novo) Pedido editável, portal por páginas com progresso, upload múltiplo, copiar campo na revisão.

## Auditoria dentro/fora da app
- [x] Acrescentar e verificar microinterações de limite de texto, foto de exemplo e aprovação na demonstração (telemóvel, computador e movimento reduzido).
- [x] Criar comparação Google Docs/Drive com conteúdo honesto, demonstração, ligações internas e metadados SEO.
- [x] Texto dos preços do teste corrigido (Solo completo, sem cartão).
- [x] Equipa: página Team, convites por email, aceitar em /join (db/0010_team_invites.sql).
- [x] Correr db/0010_team_invites.sql no Supabase — verificado ao vivo (tabela org_invites existe).
- [x] Correr `db/0021_reminders_unopened.sql` no Supabase — aplicado pelo utilizador e confirmado ao vivo: inclui pedidos nunca abertos (`draft`) e conta campos sem resposta como em falta.
- [x] Arquivar/filtrar pedidos e "Approve all".
- [x] "Send to agency" no portal + email à agência (SQL em 0010).
- [x] Acabamento visual (emojis, loading do portal).

## Redesenho por fases (plano 2026-12-01)
- [x] Fase 0 — Sistema base: escala de texto, ritmo, secções sempre visíveis, tema escuro não usado removido, verificação automática de padrões rejeitados, fecho escuro removido das comparações/guias/modelos.
- [x] Fase 1 — Página inicial: escala aplicada, cabeçalhos divididos, funcionalidades assimétricas, preços alinhados à esquerda, perguntas em duas colunas.
- [x] Revisão da Fase 1.
- [x] Fase 2 — Comparações, guias, modelos: escala aplicada, células vazias da tabela trocadas por "Not confirmed in our review".
- [x] Fase 3 — Portal do cliente.
- [x] Fase 4 — Área da agência.
- [x] Grelha e espaçamento únicos em páginas públicas, portal e app.

## Redesign consolidado (plano 2026-12-01, referências de designers)
- [x] Fase B — Botões e campos com relevo (btn-primary / btn-quiet / shadow-field) em todo o site.
- [x] Fase C (parte) — Preços sem lista de vistos repetida; FAQ aberta em vez de acordeão; testes a bloquear o regresso.
- [x] Fase A — Fichas por ecrã (Files › Design Audit).
- [x] Fase C (resto) — Funcionalidades contadas como fluxo real (enviar → preencher → lembrar → rever → exportar).
- [x] Fases D, E, F — Contagens da agência em linha compacta; verificação final feita nas páginas públicas.
- [ ] Confirmar portal e área da agência com sessão iniciada (utilizador).

## Equipa Agency (2026-12-17)
- [x] Reenvio de convites e lugares reservados com validação no servidor.
- [x] Papel Admin com gestão de membros, sem faturação nem promoção de papéis.
- [x] Responsável por pedido, filtro na lista e notificações direcionadas.
- [x] Testes isolados das permissões, convites, atribuições e interface; revisão independente e proteção sem sessão no navegador.
- [ ] Verificação com sessão real da área Team e pedidos — depende do proprietário, pois o ambiente não pode emitir sessões deste Supabase externo.
- [ ] Aplicar atualizações SQL no Supabase externo — execução manual pelo proprietário.

## Envio do portal (2026-12-17)
- [x] Bloquear envio da demo e portal com respostas acima do limite em qualquer página.
- [x] Preservar gravações entre páginas e aguardar gravações válidas antes de enviar.
- [x] Testes de regressão e simulação da demo no navegador; portal com chamadas simuladas nos testes.

## Proposta dos planos (2026-12-17)
- [x] Distinguir Solo para trabalho individual e Agency para atribuição e revisão em equipa, sem alterar preços.
- [x] Verificar apresentação, preços mensal/anual e botões de registo em computador e telemóvel.

## Acabamento visual dos preços (2026-12-17)
- [x] Integrar desconto no seletor anual, estabilizar preços e substituir etiquetas por uma faixa contínua.
- [x] Verificar alinhamento, alternância e legibilidade em computador e telemóvel.

## Correção dos espaçamentos dos preços
- [x] Remover vazio mensal, separar cartões no telemóvel e retirar notas da moldura de compra.
- [x] Verificar mensal/anual, alinhamentos e leitura em computador e telemóvel (360, 411, 768 e 1280px).

## Refinamento da ferramenta gratuita
- [x] Reordenação de secções, Enter para inserir texto e limites discretos com relevo.
- [x] Verificar teclado, exportação, demo e apresentação no computador e telemóvel; 161 testes passam.

## Modelos dos guias SEO (2026-12-21)
- [x] Substituir marcadores dos emails por exemplos identificados e manter o copy deck com campos vazios identificados.
- [x] Verificar páginas e cópia do modelo; registar a correção do alerta.

## Free CMS Redesign Migrator (2026-12-21)
- [x] Motor do migrador (export do WordPress, limpeza, CSV Webflow/Framer, JSON) com testes.
- [x] Pagina /tools/site-migrator com SEO, exemplo e passagem para a demo.
- [ ] Modo por endereco (URL) de paginas soltas: nao construido; precisa de servidor e contraria a regra das ferramentas 100% no browser.
- [x] Refinamento: lista completa com pesquisa e teclas, inspetor por artigo (pre-visualizacao isolada, HTML limpo, original), paginas e tipos personalizados, logotipos reais e acabamento da marca; verificado no computador e telemovel.
- [x] Webflow para Framer: ler os CSV das colecoes do Webflow (varios de uma vez), retirar colunas internas, limpar texto formatado, datas em ISO, CSV e JSON para o Framer; pagina propria /tools/webflow-to-framer.
- [ ] Referencias entre colecoes do Webflow seguem como texto (slug); ligar no Framer continua manual.

## Páginas para pesquisas com procura (2026-12-31)
- [x] Página /content-approval-software e guia /guides/client-onboarding-checklist, com ligações internas, rodapé e llms.txt.
- [x] Títulos das comparações, copy deck e questionário ajustados às pesquisas.
- [ ] Publicar e pedir indexação das duas páginas no Search Console: depende do proprietário.

## Correções nas ferramentas gratuitas (2026-12-31)
- [x] Ficheiros: texto com + - @ intacto, imagens sem domínio mantidas, idioma à escolha, leitura do export mais tolerante.
- [x] Redirecionamentos do WordPress, ZIP com todas as coleções, rascunho e link do gerador, novas secções e textos corrigidos.
- [x] Ficheiro de teste com 3 itens, aviso junto às descargas e relatório de problemas de importação com filtros no painel do proprietário.

## Simplicidade das ferramentas gratuitas (2026-12-31)
- [x] Passos de importação junto às descargas, indicação do tipo de conteúdo e avisos secundários agrupados.
- [x] Atalhos entre edição e resultado do gerador em ecrãs pequenos.
- [x] Verificar os três fluxos no navegador em computador, telemóvel e janela estreita; 230 testes passam.
