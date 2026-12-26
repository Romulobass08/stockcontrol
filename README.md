# StockControl

## Demonstração pública

Abra o [site publicado](https://stockcontrol-romulobass08.vercel.app/login) e escolha **Experimentar demonstração**. O botão cria uma sessão individual sem exigir cadastro ou senha. A demonstração oferece catálogo fictício separado do estoque operacional, com filtros, movimentos de exemplo e CSV em modo somente leitura.


Controle de estoque com catálogo, categorias, fornecedores, entradas, expedições e inventário. A interface mostra saldo, custo total, alertas de mínimo, histórico e exportação CSV. Operadores registram movimentos. Usuários de consulta têm acesso somente à leitura.

O saldo é resultado dos movimentos. A API não aceita saldo no cadastro ou na edição do produto. Os valores monetários são DECIMAL no MySQL. A API e a interface transportam custos como strings decimais.

![Captura real do painel de estoque](docs/capturas/dashboard-desktop.png)

[Captura da versão mobile](docs/capturas/dashboard-mobile.png)

## Executar localmente

Instale as dependências com `npm ci`. Com Docker, Compose, OpenSSL e Node.js 24:

```powershell
& 'C:\Projetos\Portfolio2027\04-stockcontrol\scripts\Start-Local.ps1'
```

O site abre em [localhost:5177](http://localhost:5177). A API usa 3004 e o MySQL local 3312. O seed idempotente gera contas fictícias em `ACESSOS-TESTE.txt`, produtos, fornecedores, saldos abaixo do mínimo e movimentos auditados. Encerre apenas esta pilha com `docker compose down` no diretório do projeto.

## Verificações e arquitetura

Execute `npm test`, `npm run build`, `npm run build:web` e `npm run test:integration`. A integração usa MySQL local e verifica retirada concorrente com operadores distintos, saldo insuficiente, um único resultado por chave idempotente, autorização e reconciliação com o histórico.

O backend Express usa sessões revogáveis herdadas do Starter e Zod na entrada. A API Express e o frontend React/Styled Components são compilados separadamente. A [publicação](docs/DEPLOYMENT.md) está preparada para planejamento, inspeção e verificação, sem ambiente remoto publicado. O [guia técnico](material-de-estudo/01-estoque.md) explica concorrência e integridade.

## Primeiro acesso à demonstração

O formulário é exibido enquanto o ambiente é preparado. A disponibilidade da demonstração é confirmada pela API, com até seis tentativas de leitura após falha temporária. Use **Tentar novamente** se a espera se esgotar. Nenhuma operação de estoque é reenviada pelo mecanismo de recuperação.

## Vitrine local ampliada

Na demonstração, 100 produtos, dez categorias, 15 fornecedores e 300 movimentos formam um catálogo isolado. Entradas e saídas passam pela mesma função de cálculo de saldo da operação. O catálogo não grava essas simulações no estoque. O seed local grava esse catálogo fictício em `TblDemoLocal` no MySQL, separado das tabelas operacionais. A tabela é criada de forma aditiva, inclusive para volumes já inicializados. O seed preserva a identidade reservada, os acessos existentes e a data de referência da primeira carga. O endpoint de disponibilidade exige a identidade ativa e a carga local. No perfil TiDB, a demonstração continua usando o catálogo fictício do servidor.

No Docker local, o Vite encaminha `/api` para o contêiner da API. O script de inicialização aguarda a saúde da API, executa o seed e verifica a disponibilidade da demonstração pela mesma porta usada pelo navegador.

A **Visão geral** consolida saldo ativo, custo, reposição e movimentos; o fluxo conta apenas entradas e saídas dos últimos 30 dias UTC. Na demonstração, o período termina na data de referência da carga. Em **Como funciona**, a simulação registra retiradas em memória no navegador e pode ser reiniciada a qualquer momento.

O inicializador consolidado está em [Start-PortfolioLocal.ps1](../documentacao/Start-PortfolioLocal.ps1).
