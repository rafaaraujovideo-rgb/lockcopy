# Plano consolidado de redesign do Lockcopy

Objetivo: tirar ao site o ar de "gerado por IA", ao nível de cada detalhe. Um plano não garante que nenhum designer critique o resultado. O que garante é que cada regra abaixo é verificável e é verificada em cada ecrã.

## Direção visual
Ferramenta de precisão, não folheto. O produto real é o centro de cada página. Mantém-se a marca: marfim, azul-tinta, verde-sálvia e Plus Jakarta Sans. Sem serifas, sem lima e sem modo escuro forçado.

## Referências de design e onde entram
- Karri Saarinen (Linear): secções contínuas com linhas finas em vez de cartões soltos e o produto real como peça central. Entra nas fases B, C e E.
- Rauno Freiberg (Vercel): detalhes de interação, como a resposta ao pressionar, números alinhados e transições curtas. Entra nas fases B e D.
- Paco Coursey (cmdk, Sonner): cortar tudo o que não informa e nunca pôr uma caixa dentro de outra. Entra em todas as fases.
- Gavin Nelson (Raycast): relevo subtil com bordas em camadas, para os controlos não parecerem planos. Entra na fase B.
- Dieter Rams, Massimo Vignelli e Josef Müller-Brockmann: poucos tamanhos de letra, uma grelha única e "menos, mas melhor". Entram nas fases B e F.
- Cada ficha de ecrã da fase A diz que regra de que referência foi aplicada.

## Fase A — Inventário (nada fica de fora)
- Listar cada ecrã: página inicial, preços, comparações, guias, modelos, legais, entrar, reset, convite, início, portal do cliente e área da agência (pedidos, novo pedido, equipa, marca, faturação, definições, admin), mais o cabeçalho, o rodapé, os diálogos, o menu de pesquisa e o onboarding.
- Para cada ecrã, criar uma ficha com captura atual, padrões de IA encontrados, decisão e captura final. Tudo fica guardado nos teus ficheiros.

## Fase B — Linguagem base (vale para todo o site)
- Superfícies: menos cartões soltos e mais secções contínuas, separadas por linhas finas. Nunca uma caixa dentro de outra caixa.
- Controlos: botões e campos com relevo subtil (luz em cima e sombra curta em baixo) e estados claros para pressionar, desativar e carregar.
- Tipografia: a escala fechada que já existe, números alinhados em tabelas e preços, e cortes de linha cuidados nos títulos.
- Cor funcional: o verde só para sucesso e ação, e o azul-tinta para estrutura.
- Ícones: um único traço e um único tamanho, só onde dão informação.
- Movimento: curto e só em resposta ao utilizador.

## Fase C — Páginas públicas, bloco a bloco
- Início: o topo da página mostra o produto a funcionar em vez de um título ao lado de dois botões. Funcionalidades contadas como um fluxo real (pedido → cliente preenche → limites → exportação), não como uma grelha de 3 cartões. Preços sem a lista repetida de vistos, focados na diferença entre Solo e Agency. A FAQ deixa de ser um acordeão genérico.
- Preços, comparações, guias e modelos: o mesmo esqueleto editorial, tabelas de comparação próprias e páginas de leitura com ritmo de artigo.
- Cabeçalho e rodapé: revistos ao pormenor (alturas, links e estado ativo), iguais em todas as páginas públicas.

## Fase D — Portal do cliente
- Campos com limites visíveis em tempo real, progresso claro, envio de ficheiros com relevo e estados de erro escritos em linguagem humana.

## Fase E — Área da agência
- Listas densas em vez de cartões, barra lateral precisa, estados vazios úteis e diálogos consistentes.
- Tu confirmas com sessão iniciada, porque eu não tenho acesso à tua conta.

## Fase F — Verificação
- Capturas de antes e depois em computador e telemóvel, em todos os ecrãs.
- Testes automáticos que bloqueiam o regresso dos padrões rejeitados.
- Lista final de verificação por ecrã: grelha, escala, contraste, foco, conteúdo sem sair do ecrã e textos em inglês.

## Detalhes técnicos
- Tokens e utilidades novas em src/styles.css (relevo, superfícies, divisórias). Variantes nos componentes de src/components/ui.
- Ficheiros principais: src/routes/index.tsx, src/components/landing-sections.tsx, hero-stage.tsx, site-chrome.tsx, src/routes/pricing.tsx, compare/*, guides/*, templates*, c/$token.tsx, app.tsx, app/*.
- O design-guard.test.ts passa a cobrir também os cartões aninhados e as listas repetidas de vistos.
- Sem alterações à base de dados nem à lógica de faturação.

## Ordem
A → B → C → D → E → F. Revês cada fase antes de passar à seguinte.
