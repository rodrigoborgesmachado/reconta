# Como testar esta versão

## 1. Análise e retrospectiva

Na pasta `wpp-group-data`:

```powershell
npm ci
npm run dev
```

Abra **http://localhost:5173**. Use **Explorar demonstração** ou importe seu TXT/ZIP. Todas as análises estatísticas funcionam sem token. A importação salva automaticamente os resultados na SunSaleAPI; aguarde a confirmação e copie o link do relatório ou da retrospectiva. Se a API estiver indisponível, a análise permanece na aba e a tela permite tentar salvar novamente. A demonstração não é salva automaticamente.

## 2. IA usando a SunSaleAPI

A integração reaproveita o `IOpenAIClient` já usado nas redações. Foi adicionado o endpoint específico **POST `/api/Wpp/wrapped`**, com o mesmo `X-Project-Token` + Origin dos endpoints públicos do Questões Aqui. O endpoint não depende de alteração de banco.

1. No cadastro de **Projetos** do Questões Aqui, cadastre um projeto com origem **`http://localhost:5173`** e copie o token gerado. `localhost` e `127.0.0.1` são origens diferentes; use exatamente o endereço cadastrado. Em produção, cadastre a origem de produção com outro projeto/token.
2. Execute a **SunSaleAPI com as alterações desta entrega**, ou publique essa versão do backend. Os endpoints de redação existentes não aceitam diretamente conversas do WhatsApp.
3. Se a OpenAI já funciona nas redações, não precisa configurar outra chave. Caso contrário, configure **`OpenAI__ApiKey` no servidor**, mantendo o modelo em `OpenAI__Model`. Nunca coloque a chave OpenAI em uma variável `VITE_*`.

Para executar o backend local:

```powershell
cd C:\Repos\Sunsale\SunSaleAPI
dotnet run --project APISunSale
```

A configuração de execução existente usa HTTPS em `https://localhost:7119`. Se necessário, confie no certificado de desenvolvimento .NET com `dotnet dev-certs https --trust`.

No frontend, copie `.env.example` para `.env.local` e preencha **somente o token do projeto**:

```dotenv
VITE_API_URL=https://localhost:7119/api
VITE_PROJECT_TOKEN=token-gerado-no-cadastro-de-projetos
VITE_LEGACY_API_URL=https://apisunsale.azurewebsites.net/api
```

Reinicie o Vite depois de mudar `.env.local`. Também é possível informar endereço e token na própria janela de IA, sem salvá-los no navegador. O token de projeto é uma credencial de acesso do site vinculada à origem; não é a chave secreta da OpenAI.

## 3. Gerar cards com IA

Em **Retrospectiva**, selecione os cards e clique em **Personalizar cards com IA**. Confira as estatísticas, mantenha a ocultação de nomes se desejar, informe o token do projeto e autorize o envio. Nenhuma mensagem ou citação é enviada.

Revise a prévia e clique em **Aplicar à retrospectiva**. A IA sugere títulos, comentários, cores e composições; números, datas e participantes continuam calculados pelo aplicativo. Para guardar a personalização no relatório da API, clique em **Salvar nova versão**. A cópia local opcional também inclui a personalização. Exportações respeitam as opções de anonimização.

São enviados até 30 cards e 32 mil caracteres em uma única chamada, sem repetição automática. O servidor valida IDs, tamanhos e estilos e recusa algarismos nos textos criativos. A revisão continua necessária para avaliar o conteúdo gerado.

**Momentos** não usa IA: os títulos descrevem atividade, risadas ou data. Marque como favorito ou edite um momento para incluí-lo na retrospectiva (até três). Novas análises limitam as sessões a 90 minutos. A seção Mídias foi removida.

Em **Palavras**, os filtros removem acentos para comparação, expressões comuns e nomes dos participantes. É possível adicionar palavras ignoradas sem alterar as mensagens ou os totais.

## Retrospectiva por ano e pessoa

Em **Retrospectiva**, escolha **Ano da retrospectiva** e **Quem é você no grupo?** antes de começar. O padrão é o último ano com registros e a visão do grupo. A escolha do ano usa todo o grupo naquele ano e não altera os filtros do dashboard; aliases e filtros de palavras continuam valendo. A cobertura real do arquivo aparece na tela, pois um ano selecionado pode estar incompleto.

A visão pessoal mistura os totais do grupo com mensagens e percentual, posição por volume (incluindo empates), dias ativos e sequência, horários, palavras e emojis da pessoa. Quem não enviou mensagens no ano aparece com zero, sem ranking ou hábitos inventados. Também é possível continuar em **Ver somente o grupo**.

Novos relatórios incluem estatísticas agregadas de todos os anos do arquivo em `settings.wrappedYears`, no mesmo snapshot e na mesma tabela da API, sem TXT nem mensagens originais. O ano escolhido pode ser guardado em **Salvar nova versão**. A identidade selecionada não é salva no link: cada visitante escolhe seu nome. Relatórios antigos de vários anos precisam de uma nova importação para oferecer o recorte anual correto; o aplicativo avisa quando só tem o período completo.

A IA e as exportações usam o ano e a pessoa selecionados. Textos da IA ficam vinculados àquela combinação e precisam ser gerados novamente se os dados mudarem. A anonimização continua ativa por padrão no envio à IA e na exportação. Não é necessário alterar o backend para estes novos campos do snapshot.

## Erros mais comuns

| Retorno | O que conferir                                                 |
| ------- | -------------------------------------------------------------- |
| 401     | Token ativo do projeto e origem exata cadastrada               |
| 404     | API atualizada com `/api/Wpp/wrapped`                          |
| 429     | Aguarde um minuto antes de gerar novamente                     |
| 502     | Resposta recusada/inválida; tente gerar novamente              |
| 503     | Configuração OpenAI no servidor ou disponibilidade do provedor |
| 504     | Tempo limite do provedor; tente novamente manualmente          |

Os testes automatizados da integração usam um cliente de IA falso e interceptação de rede. Não foi feita uma chamada real paga nem enviado conteúdo privado ao provedor nesta entrega.

## Relatórios salvos como na versão anterior

O frontend usa POST `/api/Wpp/snapshot`, que chama o mesmo `ISavedResultsWppService` e persiste JSON na mesma tabela `SavedResultsWpp`. O serviço gera um GUID/token como antes. A recuperação usa GET `/api/Wpp?id=TOKEN&type=3`, enquanto tipos 1 e 2 continuam atendendo links antigos. Nenhuma tabela nova é necessária. O backend atualizado precisa estar em execução/publicado. Esse salvamento não exige o token de Projetos; ele é usado apenas na IA.

Links v2: `/relatorio/TOKEN/v2` e `/relatorio/TOKEN/v2?view=wrapped`. Atualizar a página do dashboard também recupera o token presente em `?report=TOKEN`. Relatórios salvos contêm os resultados e a retrospectiva, sem as mensagens originais completas. Para recalcular outro período ou consultar mensagens, reimporte o TXT ou restaure a cópia local. “Salvar nova versão” preserva mudanças de filtros e momentos com outro token, sem sobrescrever links antigos.

## Netlify

Crie `VITE_API_URL=https://apisunsale.azurewebsites.net/api` e `VITE_PROJECT_TOKEN=TOKEN_GERADO_EM_PROJETOS` nas variáveis de ambiente do projeto, disponíveis para o build, e faça novo deploy. A origem cadastrada em Projetos deve ser exatamente a do site. `VITE_*` vai para o bundle do frontend: não use a chave OpenAI nessas variáveis; ela pertence à configuração do servidor. A API precisa do deploy dos endpoints de cards e snapshot desta entrega.
