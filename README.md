# Reconta

**A história do grupo, pelo seu olhar.**

Analisador local de conversas exportadas do WhatsApp com dashboard, rankings, momentos e retrospectiva do WhatsApp. React + TypeScript, sem cadastro.

## Executar

Use Node.js 24, conforme `.nvmrc` e `netlify.toml`. Node 26+ também é aceito para desenvolvimento. Node 18 não é compatível com este projeto.

```sh
npm ci
npm run dev
```

Acesse http://localhost:5173. `npm start` também inicia o Vite. `npm run build` gera `build/`, compatível com a configuração Netlify incluída. Não foi realizado deploy.

Consulte o [guia rápido para testar, inclusive IA e token de Projetos](docs/TESTAR.md).

## Funcionalidades

- Landing page com drag and drop, instruções Android/iPhone e demonstração fictícia identificada.
- Importação TXT/ZIP em Web Worker; formatos Android e iOS, datas numéricas DMY/MDY/YMD, relógio de 12/24 horas, mensagens multilinha, Unicode, eventos de sistema, edições e mídia identificáveis.
- Filtros de período e participantes compartilhados, unificação de nomes, idioma PT/EN/ES e intervalo configurável entre sessões.
- Visão geral; atividade diária/semanal/mensal/anual, acumulada, por hora e dia da semana; calendário e heatmap clicáveis.
- Perfis individuais e comparação entre participantes; 23 premiações com critérios visíveis, mínimos, empates e valores proporcionais; quadro de troféus.
- Palavras, expressões, emojis compostos, risadas, palavrões e domínios; nuvem interativa e busca com mensagens, autores e evolução temporal.
- Menções explícitas e proximidade temporal separadas, grafo e métricas de início/retomada de conversas.
- Sessões classificadas por relevância, Top 10/20/50, títulos e descrições editáveis, favoritos, exclusão e reordenação.
- Retrospectiva por ano e participante, combinando totais do grupo e cards pessoais; humor configurável, escolha de telas, navegação por teclado, botões e swipe. Anos disponíveis também nos novos relatórios salvos.
- Cards e rankings PNG, sequência PNG em ZIP, PDF, CSV, JSON e texto para WhatsApp; proporções 1:1, 9:16 e 16:9; anonimização ativada inicialmente.
- Tema claro/escuro, foco visível, navegação de modais por teclado, redução de movimento e layouts mobile.
- Armazenamento local explícito com IndexedDB, restauração e limpeza completa dos dados da aplicação.

## Arquitetura

```text
src/core/        Tipos, parsing, texto, agregações, premiações, privacidade e stories
src/workers/     Leitura/extração, cache de mensagens e execução dos cálculos
src/services/    IndexedDB, exportações, consulta legada e integração de IA via SunSaleAPI
src/ui/          Landing, dashboard, gráficos, filtros, retrospectiva e exportação
src/state.tsx    Estado em memória, filtros e protocolo com Worker
src/App.tsx      Rotas, navegação e temas
```

O motor não depende de React. Uma varredura de agregação atualiza pessoas, tempo, texto, sessões e interações. Ordenações são aplicadas aos resultados agregados; o parser ordena mensagens cronologicamente. Filtros reutilizam as mensagens em memória do Worker. Listas de mensagens são paginadas em blocos de 50. Preparar os dados de exportação também usa Worker. Bibliotecas de PNG/PDF são carregadas sob demanda.

## SunSaleAPI e compatibilidade

O backend existente foi analisado em `C:\Repos\Sunsale\SunSaleAPI`. A análise é local, e novas importações salvam automaticamente o relatório na API. Links antigos continuam consultáveis:

- `/relatorio/:id` → GET `/api/Wpp?id=:id&type=1`
- `/relatorio/:id/retrospective` → GET `/api/Wpp?id=:id&type=2`

A tela de compatibilidade apresenta gráficos, rankings e os dados originais. Novos filtros exigem reimportação do TXT. O endpoint legado usa `VITE_LEGACY_API_URL`. Os POSTs antigos de upload não são chamados pela versão 2.0. O backend recebeu POST `/api/Wpp/snapshot` para persistir relatórios v2 na mesma tabela `SavedResultsWpp`, com token e recuperação por GET `/api/Wpp?id=…&type=3`. Os tipos 1/2 continuam atendendo links antigos. A experiência de lembranças usa POST `/api/Wpp/recap`; o endpoint anterior POST `/api/Wpp/wrapped` continua disponível para compatibilidade, reutiliza o cliente OpenAI existente, exige `X-Project-Token` e sugere títulos, comentários, cores e composições a partir de estatísticas autorizadas. Configure `VITE_API_URL` e `VITE_PROJECT_TOKEN` conforme [o guia de teste](docs/TESTAR.md).

## Privacidade

O processamento ocorre neste dispositivo, e os resultados são salvos automaticamente na SunSaleAPI como na versão anterior. O salvamento envia estatísticas, configurações e momentos editados, sem o TXT ou o histórico completo das mensagens. Citações aplicadas aos momentos fazem parte do relatório. O acesso ocorre pelo link/token; pessoas com esse link podem abrir os resultados. Ao começar a retrospectiva, a IA recebe trechos selecionados do ano e prepara uma sequência de lembranças com referências às mensagens. Nomes de participantes e contatos reconhecidos são substituídos, mas o texto pode conter dados pessoais. Lembranças e citações selecionadas entram no relatório ao salvar uma nova versão. URL e token são configurados apenas no deploy. A cópia local em IndexedDB é opcional e guarda também as mensagens para consultas posteriores. Apagar dados locais não exclui relatórios da API.

A anonimização substitui nomes de autores por identificadores, oculta citações e remove palavras de nomes conhecidos dos destaques. Não é um detector de informações pessoais em texto livre: nomes de terceiros e outros detalhes escritos nas conversas exigem revisão antes do compartilhamento. Momentos e textos personalizados são ocultados inicialmente nas exportações. A chave OpenAI fica no servidor; o frontend usa apenas o token do projeto vinculado à origem.

Os horários mantêm os valores do TXT. O fuso informado serve como referência, pois a exportação não inclui offset para uma conversão confiável. Interações temporais não são evidência de resposta direta ou relacionamento. As estatísticas representam somente o conteúdo do arquivo exportado.

## Validação

```sh
npm test
npm run lint
npm run build
npx playwright install chromium
npm run test:e2e
npm run test:performance
```

Fixtures e demonstração usam somente dados sintéticos. A suíte unitária cobre parser Android/iOS, datas, mensagens multilinha, normalização, classificação, contagens, risadas, emojis, rankings, mínimos, empates, filtros, sessões, picos, premiações, diferenças, privacidade e mais de 100 mil mensagens. Playwright cobre desktop/mobile: importação TXT/ZIP, filtros, busca, perfis, stories, exportações, salvamento/restauração/limpeza, erros, tema e contrato da API legada. Axe verifica a visão geral em temas claro/escuro.

Para o ensaio de 1 milhão de mensagens no PowerShell:

```powershell
$env:WPP_PERF_COUNT='1000100'
npm run test:performance -- --reporter=verbose
```

Medições locais do parser + motor Node: 100.100 mensagens em aproximadamente 5,7 s / 73 MB de heap; 1.000.100 em aproximadamente 58,8 s / 655 MB. Não incluem extração, transferência entre threads ou renderização. Dispositivos e conteúdos diferentes alteram o resultado; 1 milhão de mensagens em celulares ainda exige validação dedicada.

## Limitações

TXT até 250 MB; a extração de ZIP limita o texto a 150 milhões de caracteres. ZIP com múltiplas conversas exige seleção manual do TXT após extração. Datas ambíguas precisam de conferência; nomes de meses escritos por extenso e todos os marcadores de mídia em outros idiomas ainda não estão cobertos. Tipos não informados ficam como mídia não identificada. Anexos não são reproduzidos ou interpretados.

A comparação temporal permite intervalos livres e evolução multissérie. O parser percorre as linhas sem criar um array de todo o arquivo, mas ainda mantém o texto e as mensagens em memória; busca usa varredura. Streaming completo e índices compactos ficam como otimizações futuras. A criação automática de cards com IA depende da API atualizada e de configuração válida; não há exportação de vídeo.

Consulte [a análise, decisões e limitações detalhadas](docs/IMPLEMENTATION.md) para o relatório completo de implementação e os próximos aprimoramentos.

Validação automatizada inclui testes de análise, filtros editoriais, contratos da API, persistência e navegação desktop/mobile, além de lint e build. Os testes de IA usam respostas simuladas, sem consumir o provedor real.
