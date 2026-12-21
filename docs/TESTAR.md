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

Reinicie o Vite depois de mudar `.env.local`. O token de projeto é uma credencial de acesso do site vinculada à origem; não é a chave secreta da OpenAI.

## 3. Uma retrospectiva de lembranças

Escolha ano, participante e tom e clique em **Começar retrospectiva**. A aplicação seleciona conversas do ano e chama **POST `/api/Wpp/recap`**, usando o mesmo cliente OpenAI, token de Projetos e política de limite já existentes. Publique a API com esse novo endpoint. Não há campos de conexão no produto.

A seleção busca contexto em até 12 janelas distribuídas pelos meses disponíveis (até 24 mensagens e cerca de 3800 caracteres por janela). São consideradas mensagens textuais e enquetes; conteúdo de áudio/imagem não é interpretado. Trechos isolados sem contexto não viram lembranças automaticamente. O recorte pode deixar de fora acontecimentos importantes; a interface informa essa limitação.

A IA escreve uma abertura, até sete lembranças e um encerramento. As histórias aparecem entre poucos cards numéricos, em vez de uma sequência de rankings. Cada lembrança precisa referenciar mensagens da sua própria janela. O servidor reconstrói as citações literalmente e valida ano, IDs, comprimentos e números; isso não garante a interpretação semântica, que deve ser conferida em **Rever o trecho da conversa**. O prompt diferencia planos de acontecimentos confirmados, impede juntar episódios desconectados e permite retornar nenhuma lembrança quando não há contexto suficiente.

Antes de começar, a tela informa que **trechos de mensagens serão enviados** à API/provedor. Autores e nomes completos reconhecidos dos participantes são trocados por pseudônimos; links, e-mails e telefones reconhecidos são ocultados. O corpo do texto ainda pode conter dados pessoais ou nomes não reconhecidos. Mensagens longas podem ser fragmentadas. Não é correto prometer anonimização completa.

**Salvar nova versão** guarda as lembranças e suas citações selecionadas no mesmo snapshot/tabela, sem o histórico completo. Quem tem o link pode acessar esse conteúdo. Um relatório que só contém estatísticas precisa do TXT para gerar histórias novas; lembranças já geradas e salvas podem ser reabertas sem o arquivo.

A demonstração continua local e fictícia. Falhas não causam tentativas automáticas infinitas; existe uma opção explícita de abrir somente as estatísticas. Não são criadas lembranças fictícias como substituição.

Exportações anônimas ou com textos personalizados ocultos suprimem a narrativa e suas fontes, mantendo os números. Para exportar as lembranças, desative as duas opções e confira o conteúdo. Cards de palavras soltas continuam fora da retrospectiva; a tela Palavras permanece disponível para consulta.

## Retrospectiva por ano e pessoa

Em **Retrospectiva**, escolha **Ano da retrospectiva** e **Quem é você no grupo?** antes de começar. O padrão é o último ano com registros e a visão do grupo. A escolha do ano usa todo o grupo naquele ano e não altera os filtros do dashboard; aliases e filtros de palavras continuam valendo. A cobertura real do arquivo aparece na tela, pois um ano selecionado pode estar incompleto.

A visão pessoal mistura os totais do grupo com mensagens e percentual, dias ativos e sequência, junto de lembranças dos trechos selecionados. Quem não enviou mensagens no ano aparece com zero, sem ranking ou hábitos inventados. Também é possível continuar em **Ver somente o grupo**.

Novos relatórios incluem estatísticas agregadas de todos os anos do arquivo em `settings.wrappedYears`, no mesmo snapshot e na mesma tabela da API, sem TXT nem mensagens originais. O ano escolhido pode ser guardado em **Salvar nova versão**. A identidade selecionada não é salva no link: cada visitante escolhe seu nome. Relatórios antigos de vários anos precisam de uma nova importação para oferecer o recorte anual correto; o aplicativo avisa quando só tem o período completo.

A IA e as exportações usam o ano e a pessoa selecionados. As lembranças do grupo são vinculadas ao ano, aos dados e ao tom; trocar de pessoa reaproveita essas histórias e recalcula os cards pessoais. Relatórios já gerados podem oferecer outras visões pessoais sem reenviar mensagens. As mensagens recebem os tratamentos descritos acima; a exportação anônima continua ativa por padrão. O novo endpoint de lembranças requer deploy da API.

## Erros mais comuns

| Retorno | O que conferir                                                 |
| ------- | -------------------------------------------------------------- |
| 401     | Token ativo do projeto e origem exata cadastrada               |
| 404     | API atualizada com `/api/Wpp/recap`                            |
| 429     | Aguarde um minuto antes de gerar novamente                     |
| 502     | Resposta recusada/inválida; tente gerar novamente              |
| 503     | Configuração OpenAI no servidor ou disponibilidade do provedor |
| 504     | Tempo limite do provedor; tente novamente manualmente          |

Os testes automatizados da integração usam um cliente de IA falso e interceptação de rede. Não foi feita uma chamada real paga nem enviado conteúdo privado ao provedor nesta entrega.

## Relatórios salvos como na versão anterior

O frontend usa POST `/api/Wpp/snapshot`, que chama o mesmo `ISavedResultsWppService` e persiste JSON na mesma tabela `SavedResultsWpp`. O serviço gera um GUID/token como antes. A recuperação usa GET `/api/Wpp?id=TOKEN&type=3`, enquanto tipos 1 e 2 continuam atendendo links antigos. Nenhuma tabela nova é necessária. O backend atualizado precisa estar em execução/publicado. Esse salvamento não exige o token de Projetos; ele é usado apenas na IA.

Links v2: `/relatorio/TOKEN/v2` e `/relatorio/TOKEN/v2?view=wrapped`. Atualizar a página do dashboard também recupera o token presente em `?report=TOKEN`. Relatórios salvos contêm os resultados e a retrospectiva, sem as mensagens originais completas. Para recalcular outro período ou consultar mensagens, reimporte o TXT ou restaure a cópia local. “Salvar nova versão” preserva mudanças de filtros e momentos com outro token, sem sobrescrever links antigos.

## Limite do salvamento

O endpoint de snapshot aceita até **64 MiB** (67.108.864 bytes), com `RequestSizeLimit` no ASP.NET Core e `maxAllowedContentLength` restrito a `api/Wpp/snapshot` no `web.config`. Publique também o `web.config` atualizado. Os limites dos demais endpoints continuam iguais. Os limites da aplicação e do IIS precisam estar alinhados ([documentação Microsoft](https://learn.microsoft.com/en-us/aspnet/core/tutorials/razor-pages/uploading-files)).

O frontend envia até 300 termos por participante em cada agregado anual e no relatório principal, preservando os totais. Isso reduz o tamanho dos snapshots; os dicionários completos continuam disponíveis na análise local do TXT. A persistência continua no mesmo serviço, tabela `SavedResultsWpp` e links por token.

## Netlify

Crie `VITE_API_URL=https://apisunsale.azurewebsites.net/api` e `VITE_PROJECT_TOKEN=TOKEN_GERADO_EM_PROJETOS` nas variáveis de ambiente do projeto, disponíveis para o build, e faça novo deploy. A origem cadastrada em Projetos deve ser exatamente a do site. `VITE_*` vai para o bundle do frontend: não use a chave OpenAI nessas variáveis; ela pertence à configuração do servidor. A API precisa do deploy dos endpoints de cards e snapshot desta entrega.
