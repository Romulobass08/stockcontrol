# Preparação de publicação

Execute `scripts/Publish.ps1 -Etapa Plano`. O manifesto define `stockcontrol`, a CA TiDB existente, o nome do serviço e a matriz inicial de permissões. A matriz deve ser homologada com o TiDB antes da concessão, incluindo a leitura de conta com bloqueio e a limpeza de sessões.

Confirme projeto e domínio Vercel Hobby, Node 24, branch, SHA e quota Render Free antes de provisionar. Use o cofre DPAPI reutilizável do Starter para gerar segredos locais. Inspecione SCHEMATA e o inventário de objetos com uma conta administrativa autorizada. Com grants por tabela, o retorno vazio da conta restrita não confirma se o schema está vazio. Avance com migrador e conta de API distintos, TLS com verificação de identidade e autorização separada para alterações.

Reutilize o Web Service associado ao repositório ou o auxiliar de criação do Starter se o operador aprovar a criação. Instale a CA dedicada no serviço, configure as origens reais, desative deploy automático e publique o SHA aprovado. A verificação do Starter permite consultar o deploy Live sem iniciar outro.

Para o frontend, configure o rewrite `/api` com a URL atribuída pelo Render e mantenha `no-store` e fallback SPA. A inspeção deve incluir somente manifestos, configuração e web. Demonstrações devem usar catálogo e operações fictícias isoladas, sem rodar o seed local em produção.

## Comandos compartilhados após autorização

No manifesto do projeto, a etapa `PublicarRender` de `scripts/Publish.ps1` exige SHA registrado, workspace, usuário da API, origem Vercel confirmada e confirmações distintas de banco homologado e produção. A etapa relê o serviço existente, evita outro deploy se o SHA já estiver Live e reutiliza a CA dedicada e o cofre DPAPI. Ela não cria contas nem aplica migrations.

O publicador `00-fullstack-starter/scripts/Publish-PortfolioFrontend.ps1` exige projeto existente no escopo Hobby e domínio de produção verificado. Ele confirma a lista de inclusão, prepara o rewrite para a API indicada, usa Node.js 24, solicita autorização no terminal e verifica SPA, CORS e cache após o deploy. Para o TaskManager, passe também `-WebSocket`; o build recebe a origem do Render.
