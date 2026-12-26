# StockControl

## Demonstração pública

Abra a [demonstração pública](https://stockcontrol-romulobass08.vercel.app/demo). Explore 100 produtos, 10 categorias, 15 fornecedores e 300 movimentações fictícias. Simule uma movimentação pelo catálogo. A vitrine funciona inteiramente no navegador, sem consumir a API operacional. A [área particular](https://stockcontrol-romulobass08.vercel.app/login) exige sessão e não oferece cadastro.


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

## Vitrine local ampliada

Na demonstração, 100 produtos, dez categorias, 15 fornecedores e 300 movimentos formam um catálogo isolado no navegador. Entradas, saídas e inventário simulados atualizam somente o cenário local.

No Docker local, o Vite encaminha `/api` para o contêiner da API. O script de inicialização aguarda a saúde da API, executa o seed e verifica a página estática da demonstração pela mesma porta usada pelo navegador.

A **Visão geral** consolida saldo ativo, custo, reposição e movimentos; o fluxo conta apenas entradas e saídas dos últimos 30 dias UTC. Na demonstração, o período termina na data de referência da carga. Em **Como funciona**, a simulação registra retiradas em memória no navegador e pode ser reiniciada a qualquer momento.

O inicializador consolidado está em [Start-PortfolioLocal.ps1](../documentacao/Start-PortfolioLocal.ps1).
