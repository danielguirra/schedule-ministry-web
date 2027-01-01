# Escala AD Vera Cruz

Painel web **Escala AD Vera Cruz**, feito para a **Igreja Assembleia de Deus Jardim Vera Cruz** ([@veracruzfranca_](https://www.instagram.com/veracruzfranca_) no Instagram, de onde vêm nome e foto de perfil usados na interface). É o painel do **schedule-ministry**, sistema público e voluntário de escala de ministério, sem finalidade financeira. Consome a API do repositório [schedule-ministry](https://github.com/danielguirra/schedule-ministry) (.NET 10 + SQLite).

Stack: **React + Vite + TypeScript**, hospedagem prevista no **Firebase Hosting**.

## Telas (MVP)

- **Login** — administrador e membro escalável.
- **Minhas escalas** (voluntário, pensado para o celular) — agenda em lista, confirmar presença, recusar com motivo opcional e bloquear datas indisponíveis.
- **Matriz de escalas e montar escala** (admin) — datas nas colunas e funções nas linhas, por ministério; criar, editar e inativar escala; escalar pessoas, trocar função/observação/confirmação e remover pessoa da escala.
- **Cadastros** (admin) — membros e ministérios com detalhe, edição, inativação, exclusão, busca e paginação; campos de função, função no ministério, telefone, nascimento e coordenadores do ministério.
- **Usuários** (admin) — criar usuário de acesso vinculado a um membro, editar e inativar. A API ainda não expõe listagem de usuários, então a tela opera pelo identificador retornado na criação e declara essa limitação.

Status sempre com **cor + ícone + texto** (confirmado, aguardando resposta, recusou, vaga aberta), textos em pt-BR, alvos de toque de pelo menos 44px e tudo operável sem arrastar e soltar.

A paleta segue a identidade da igreja: azul-marinho profundo da foto de perfil, dourado e laranja da chama da marca, sobre fundo marfim. Os pares texto/fundo foram calculados para WCAG 2.2 AA (texto comum acima de 4,5:1; foco e bordas acima de 3:1) e há teste automatizado travando esses mínimos.

## Como rodar

Pré-requisitos: Node.js 20+.

```bash
npm install
cp .env.example .env
npm run dev
```

Com `VITE_DEMO_MODE=true` (padrão do `.env.example`), o painel usa dados locais de demonstração e não chama a API: entre com o usuário `admin` para a visão do administrador ou qualquer outro usuário para a visão do voluntário.

Para usar a API de verdade, ajuste no `.env`:

```bash
VITE_API_URL=http://localhost:5248
VITE_DEMO_MODE=false
```

## Integração com a API

A camada tipada fica em `src/api/client.ts`, integrada ao contrato real completo da API (usuários, membros, ministérios e escalas, incluindo edição, inativação e exclusão), documentado no topo do arquivo. Erros aparecem para a pessoa usuária em linguagem simples, sem detalhe técnico na tela. O modo demonstração (`src/api/demo.ts`) continua disponível com `VITE_DEMO_MODE=true`. Bloqueio de datas ainda não existe na API, então essa seção só aparece no modo demonstração.

A API só aceita chamadas do navegador vindas de origens liberadas no CORS. Ao subir a API local, libere a origem do painel, por exemplo:

```bash
Cors__Origins__0=http://localhost:5173 dotnet run
```

## Build e testes

```bash
npm run lint   # checagem de tipos
npm test       # testes automatizados
npm run build  # gera dist/
```

O arquivo de CI (lint, testes e build a cada push na `main` e em pull requests) está preparado, mas ainda não entrou neste repositório por limitação de permissão de workflows da integração usada na publicação; até ele ser adicionado manualmente em `.github/workflows/ci.yml`, rode lint, testes e build localmente com os comandos acima.

## Deploy no Firebase Hosting (quando for hospedar)

> Decisão atual: **ainda não hospedar**. O passo a passo abaixo deixa tudo pronto para quando for a hora.

1. Criar um projeto no [console do Firebase](https://console.firebase.google.com/) (plano Spark/gratuito basta para este tamanho) e ativar o **Hosting**.
2. Instalar a CLI: `npm install -g firebase-tools` e entrar com `firebase login`.
3. Na raiz deste repositório, associar o projeto: `firebase use --add` (escolher o projeto criado). O `firebase.json` já está configurado com a pasta `dist` e o rewrite de SPA.
4. Gerar o build apontando para a API publicada:
   ```bash
   VITE_API_URL=https://URL-DA-API VITE_DEMO_MODE=false npm run build
   ```
5. Publicar: `firebase deploy --only hosting`.

Lembretes para a hora do deploy: a API precisa estar publicada em HTTPS e liberar o CORS para o domínio do Firebase Hosting; nenhuma senha ou chave deve ser versionada neste repositório.

## Licença

MIT — veja [LICENSE](LICENSE). Projeto voluntário; contribuições são bem-vindas.

### Página estática pronta para o Hosting

O build de produção gera só arquivos estáticos em `dist/` (`index.html` + assets com hash), sem servidor: é isso que o Firebase Hosting publica. O `firebase.json` já traz rewrite de SPA (todas as rotas caem no `index.html`), cache longo e imutável para `/assets/**` e `no-cache` para o `index.html`. O `.env.production` versionado desliga o modo demonstração em produção; a URL oficial da API (https://api-schedule-vera.vaulto.com.br) já está no .env.production. Há ainda `.firebaserc.example` como modelo (copie para `.firebaserc` com o id do seu projeto, ou use `firebase use --add`, que cria esse arquivo).

Quando for subir, o passo exato é:

```bash
npm install
npm run deploy   # usa a API oficial do .env.production   # build estático + firebase deploy --only hosting
```
