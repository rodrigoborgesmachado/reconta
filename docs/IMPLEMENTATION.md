# WPP Group Data 2.0 — análise e implementação

## Diagnóstico do projeto anterior

O frontend utilizava Create React App, JavaScript, MUI Charts e Axios. As telas eram upload, relatório, retrospectiva, contatos e erro. O upload de ZIP enviava as conversas para uma URL fixa da SunSaleAPI; os relatórios eram consultados por token. Os gráficos tinham larguras fixas de 800/1000 pixels, sem filtros compartilhados. Não havia parser local, testes, lint executável por script ou descrição SEO específica.

Foram examinados os fontes do frontend e, no repositório `C:\Repos\Sunsale\SunSaleAPI`, `WppController`, `WppData`, os modelos de mensagens/relatórios/retrospectivas e o serviço de resultados salvos. A API oferece POST `/api/Wpp`, POST `/api/Wpp/retrospective` e GET `/api/Wpp?id=…&type=1|2`, com envelope `success`, `message`, `object`. O serviço persiste resultados para consulta por token. Isso contradizia a afirmação anterior do frontend de que nada era guardado depois da análise.

O parser .NET reconhece poucos formatos numéricos, concatena continuações sem preservar quebras de linha, repete parsing de datas e varreduras por participante e usa heurísticas de tempo como “resposta”. As classificações pessoais baseadas em listas de palavras não foram reproduzidas. A nova versão apresenta apenas medidas observáveis e dicionário explícito de palavrões.

## Plano executado

1. Migrar para React + TypeScript e Vite, substituir dependências antigas e manter as URLs anteriores.
2. Criar tipos de domínio, parser conservador e análise agregada independente de React.
3. Executar importação e análises em Web Worker, com progresso e cache das mensagens entre filtros.
4. Criar landing page, demonstração isolada e navegação responsiva com temas.
5. Implementar atividade, perfis, comparação, 23 premiações, análise textual, interações e sessões/momentos.
6. Criar stories com seleção de telas, humor, navegação por teclado/toque e exportações locais.
7. Adicionar persistência local explícita, anonimização, limpeza, metadados e documentação.
8. Validar fixtures sintéticas, integração, navegador desktop/mobile, escala, lint, tipos e build.

## Decisões

- A análise continua local, com salvamento automático dos resultados via POST `/api/Wpp/snapshot`. O serviço existente gera token e salva JSON na mesma `SavedResultsWpp` (tipo 3). GET `/api/Wpp?id=…&type=3` recupera a v2; tipos 1/2 permanecem compatíveis. A narrativa continua no endpoint de IA autorizado. Nenhum deploy foi realizado.
- Recharts oferece visualizações temporais; CSS e SVG implementam calendário, heatmap, rankings e grafo. Lucide fornece ícones. CSS usa variáveis para os temas, sem Tailwind/shadcn/Motion para evitar camadas sem necessidade.
- O parser usa coordenadas de calendário UTC internamente para preservar a hora escrita no arquivo. Isso não atribui um instante UTC real à mensagem. O fuso informado é metadado: TXT não informa offset de origem e não permite conversão segura.
- Eventos de sistema podem ser incluídos no contador separado. Totais de mensagens, atividade e rankings referem-se a mensagens com autor, incluindo mídia e apagadas. Contagens de palavras, caracteres, emojis e links referem-se a mensagens classificadas como texto.
- Mensagens consecutivas usam a sequência dos autores no recorte. Sessões usam o intervalo configurável (30 minutos inicialmente); retomadas após silêncio usam 6 horas. Proximidade entre autores usa 5 minutos e nunca é apresentada como resposta comprovada.
- Rankings usam posições de competição: 1, 1, 3. Todos os empatados recebem troféu. Médias e rankings proporcionais exigem amostra mínima; critérios são exibidos na interface.
- O relatório é salvo automaticamente na API, sem o histórico bruto completo; somente mensagens da cópia local ficam no navegador. IndexedDB guarda essa cópia após ação explícita. Ao salvar explicitamente, também são guardados filtros, momentos, configurações de importação e seleção de stories.
- A IA usa `src/services/ai.ts` e um endpoint específico na SunSaleAPI. O envio exige seleção e consentimento por trecho. O servidor reconstrói citações, rejeita IDs desconhecidos, números não fornecidos e saídas inválidas. O modelo pode cometer erros semânticos, portanto a sugestão precisa de revisão.

## Limitações e próximos aprimoramentos

- Datas com nomes de meses, calendários não gregorianos e idiomas não latinos nos marcadores de sistema/mídia ainda não têm suporte completo. Cabeçalhos sem `: ` entre autor e mensagem não são reconhecidos como autoria. Linhas de texto que imitam perfeitamente um cabeçalho podem ser interpretadas como novas mensagens. Datas numéricas ambíguas exigem conferência do usuário.
- Mídia genérica permanece “não identificada”. Sem análise de anexos, duração de áudios, conteúdo de enquetes, respostas citadas ou identificação garantida de edições não marcadas no TXT. As palavras comuns têm dicionários básicos PT/EN/ES; o dicionário de palavrões é limitado e não interpreta intenção.
- Menções exigem `@nome`/`@telefone` correspondente a um participante observado; não há resolução dos identificadores internos do WhatsApp. Grafo mostra até 24 pessoas; listas mantêm os demais registros.
- A comparação temporal aceita dois intervalos arbitrários e médias diárias. Atividade oferece gráfico multissérie selecionável; meses parciais e filtros afetam os valores.
- A relevância de momentos é uma heurística objetiva, não uma interpretação semântica. Enquetes contam na sessão, mas não recebem uma análise causal da atividade posterior. Os títulos automáticos usam palavras frequentes; descrições narrativas podem ser editadas manualmente ou geradas pelo provedor autorizado.
- Stories têm números animados, reprodução opcional com pausa e uma tela de crescimento entre o primeiro e o último mês observado. As citações podem vir do trecho original mais longo ou da narrativa aplicada pelo usuário.
- Exportação não garante remoção de nomes de terceiros escritos no corpo da conversa. Anonimização troca autores, elimina citações originais e remove palavras dos nomes conhecidos dos destaques. Mensagens/citações ficam ocultas por padrão. Revise os cards antes de compartilhar. CSV/JSON exportam estatísticas, sem o conteúdo bruto das mensagens.
- Exportação PNG de uma tela reflete o layout renderizado; PDF e sequência PNG usam templates Canvas próprios. Textos muito longos podem demandar ajuste manual do título/descrição. Emoji depende das fontes instaladas. Não há exportação de vídeo.
- Relatórios antigos têm gráficos e rankings com os campos disponíveis, além do JSON original. Os novos filtros exigem reimportação do TXT. A disponibilidade de tokens reais não foi validada com dados privados.
- TXT é lido integralmente e mensagens ficam em memória; o Worker evita bloquear os cálculos, mas a transferência inicial, busca textual e DOM de dados agregados ainda podem pesar em dispositivos modestos. Listas de mensagens usam paginação de 50 registros. Streaming completo do parser, índice invertido, armazenamento colunar e medição em celulares reais são os próximos passos para grande escala.
- Limites de importação: 250 MB no arquivo e 150 milhões de caracteres durante descompactação do TXT. ZIPs com múltiplas conversas precisam ser extraídos para seleção do TXT correto.
- Open Graph inclui imagem PNG. Lighthouse e validação manual com leitores de tela ainda são recomendados antes de publicar.

## Evidências de validação

As conversas de teste e de demonstração são integralmente sintéticas. Em uma execução Node local, 100.100 mensagens foram analisadas em aproximadamente 5,7 s (73 MB de heap), e 1.000.100 mensagens em aproximadamente 58,8 s (655 MB de heap), sem truncamento. Essas medições incluem parser e agregação, não a cópia entre threads, extração de ZIP ou renderização. O consumo em navegador depende do dispositivo e do conteúdo.

Os resultados finais dos comandos de validação são registrados no README e na entrega. A auditoria de dependências foi repetida após substituir o toolchain antigo.

Validação da primeira entrega: 39 testes de motor/integração e 8 testes E2E aprovados, além do ensaio dedicado com 1.000.100 mensagens. Axe não encontrou violações WCAG A/AA na visão geral em temas claro e escuro. Build de produção e lint aprovados; npm audit sem vulnerabilidades reportadas. A landing, o dashboard desktop e os layouts mobile foram inspecionados por screenshots e testes. Metadados, favicon SVG, imagem Open Graph PNG e sitemap incluídos.

## Versão para teste com IA

Inclui comparação livre de períodos, evolução multissérie, relatórios antigos com gráficos, reprodução automática, números animados, crescimento na retrospectiva e persistência explícita das edições. A integração de IA está implementada nos dois repositórios e usa um endpoint novo, sem alteração de banco. Consulte [o guia operacional](TESTAR.md). Os testes de IA são sintéticos, sem chamada paga ou conteúdo privado; a validação real depende do token de projeto e da configuração OpenAI do ambiente.

Validação desta versão: 47 testes do frontend, 10 testes E2E desktop/mobile e 35 testes selecionados do backend (narrativa, cliente OpenAI, autorização de projetos e regressões dos endpoints de redação), todos aprovados. Lint e build do frontend aprovados. O backend compilou durante os testes; há avisos de nulabilidade já existentes no repositório. Nenhum servidor foi mantido em execução e não houve deploy ou chamada paga à IA.

## Correção dos stories e restauração da persistência

O card dos stories passou a ter altura calculada pelo viewport, conteúdo com ajuste proporcional e decoração isolada em uma camada com recorte. Isso elimina barras horizontais/verticais sem cortar títulos e frases. O salvamento automático foi restaurado na mesma estrutura de banco usada anteriormente, com indicação de sucesso/falha, tentativa manual, link de relatório e link de retrospectiva. Links antigos permanecem ativos. O dashboard salvo disponibiliza os resultados sem o histórico completo; consultas ao texto original e recálculo de filtros exigem reimportação/cópia local.

Validação da correção de stories e persistência: 52 testes do frontend, os 14 cenários E2E desktop/mobile (incluindo recuperação por token e ausência de overflow em todas as telas da retrospectiva), 38 testes selecionados do backend, lint e build aprovados. Os testes da API usam repositório/IA falsos e não acessam banco real ou provedor pago. O salvamento usa a mesma tabela e serviço anteriores, com novo tipo de relatório; o backend atualizado deve ser publicado junto com o frontend. Nenhum servidor de teste foi mantido em execução.
