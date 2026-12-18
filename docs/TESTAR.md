# Como testar esta versão

## 1. Análise e retrospectiva

Na pasta `wpp-group-data`:

```powershell
npm ci
npm run dev
```

Abra **http://localhost:5173**. Use **Explorar demonstração** ou importe seu TXT/ZIP. Todas as análises estatísticas funcionam sem token. A importação salva automaticamente os resultados na SunSaleAPI; aguarde a confirmação e copie o link do relatório ou da retrospectiva. Se a API estiver indisponível, a análise permanece na aba e a tela permite tentar salvar novamente. A demonstração não é salva automaticamente.

## 2. IA usando a SunSaleAPI

A integração reaproveita o `IOpenAIClient` já usado nas redações. Foi adicionado o endpoint específico **POST `/api/Wpp/narrative`**, com o mesmo `X-Project-Token` + Origin dos endpoints públicos do Questões Aqui. O endpoint não depende de alteração de banco.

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

## 3. Gerar a narrativa

Em **Momentos**, clique em **Criar narrativa com IA**:

- Revise a amostra e desmarque mensagens que não quer enviar.
- Os nomes dos autores são trocados inicialmente por Participante 1, 2…; nomes escritos no corpo do texto não são removidos automaticamente.
- Autorize explicitamente o envio e clique em gerar. Nada é enviado ao abrir a janela.
- Revise a sugestão e clique em **Aplicar ao momento**. Você pode editar o título e a descrição depois.
- Para guardar sua edição, use **Preferências → Salvar conversa neste navegador**. Isso salva também filtros, momentos e escolhas da retrospectiva.

A amostra é de até 120 mensagens e 32 mil caracteres. Mensagens individuais acima de 4 mil caracteres são omitidas em vez de cortadas silenciosamente. O backend aceita até 200 mensagens / 48 mil caracteres e limita a três solicitações por minuto por IP. Requisições não são repetidas automaticamente. Citações são reconstruídas das mensagens originais; a narrativa é uma sugestão que exige revisão humana.

Para exportar descrições e citações, revise as opções de privacidade em **Exportar e compartilhar**: momentos/textos personalizados são ocultados inicialmente, e citações dependem também da seleção em Retrospectiva. A anonimização sempre suprime as citações originais.

## Erros mais comuns

| Retorno | O que conferir                                                 |
| ------- | -------------------------------------------------------------- |
| 401     | Token ativo do projeto e origem exata cadastrada               |
| 404     | API atualizada com `/api/Wpp/narrative`                        |
| 429     | Aguarde um minuto antes de gerar novamente                     |
| 502     | Resposta recusada/inválida; tente outro trecho                 |
| 503     | Configuração OpenAI no servidor ou disponibilidade do provedor |
| 504     | Tempo limite do provedor; tente novamente manualmente          |

Os testes automatizados da integração usam um cliente de IA falso e interceptação de rede. Não foi feita uma chamada real paga nem enviado conteúdo privado ao provedor nesta entrega.

## Relatórios salvos como na versão anterior

O frontend usa POST `/api/Wpp/snapshot`, que chama o mesmo `ISavedResultsWppService` e persiste JSON na mesma tabela `SavedResultsWpp`. O serviço gera um GUID/token como antes. A recuperação usa GET `/api/Wpp?id=TOKEN&type=3`, enquanto tipos 1 e 2 continuam atendendo links antigos. Nenhuma tabela nova é necessária. O backend atualizado precisa estar em execução/publicado. Esse salvamento não exige o token de Projetos; ele é usado apenas na IA.

Links v2: `/relatorio/TOKEN/v2` e `/relatorio/TOKEN/v2?view=wrapped`. Atualizar a página do dashboard também recupera o token presente em `?report=TOKEN`. Relatórios salvos contêm os resultados e a retrospectiva, sem as mensagens originais completas. Para recalcular outro período ou consultar mensagens, reimporte o TXT ou restaure a cópia local. “Salvar nova versão” preserva mudanças de filtros e momentos com outro token, sem sobrescrever links antigos.

## Netlify

Crie `VITE_API_URL=https://apisunsale.azurewebsites.net/api` e `VITE_PROJECT_TOKEN=TOKEN_GERADO_EM_PROJETOS` nas variáveis de ambiente do projeto, disponíveis para o build, e faça novo deploy. A origem cadastrada em Projetos deve ser exatamente a do site. `VITE_*` vai para o bundle do frontend: não use a chave OpenAI nessas variáveis; ela pertence à configuração do servidor. A API precisa do deploy dos endpoints de narrativa e snapshot desta entrega.
