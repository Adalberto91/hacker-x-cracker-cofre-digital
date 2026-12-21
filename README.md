![Hacker x Cracker: O Cofre Digital](capa-post-cofre-digital.jpg)

# Hacker x Cracker: O Cofre Digital — Candrix

Dinâmica de Banco de Dados para a turma: 15 Hackers (seguranças) defendem o Cofre Digital escondido num departamento da empresa Candrix; 15 Crackers (ladrões) investigam, se disfarçam e tentam abrir o cofre — tudo com os comandos SQL já vistos em aula (SELECT, INSERT, UPDATE, DELETE).

**Professor Adalberto Santana — Educação que forma, inspira e transforma**

> ▶ **Jogue online:** https://hacker-x-cracker-cofre-digital.onrender.com
>
> Repositório: https://github.com/Adalberto91/hacker-x-cracker-cofre-digital

## Tecnologias

- **Node.js** — servidor do jogo, sem dependências externas
- **HTML, CSS e JavaScript** — interface do jogo no navegador
- **SQL** — comandos usados nas missões da dinâmica (SELECT, INSERT, UPDATE, DELETE)

## Como rodar localmente

Pré-requisito: [Node.js](https://nodejs.org) instalado (versão 18 ou mais nova).

```bash
git clone https://github.com/Adalberto91/hacker-x-cracker-cofre-digital.git
cd hacker-x-cracker-cofre-digital
node server.js
```

Abra **http://localhost:3000** no navegador. Senhas padrão **só para teste local**: professor `professor123`, turma `senai123`.

Para usar outra porta: `PORT=3001 node server.js` (e abra `http://localhost:3001`).

## Como funciona a dinâmica (resumo)

1. O professor abre a sala e projeta o **código de entrada** e a lista de alunos.
2. Cada aluno entra com o **nome de usuário** (ex.: `joao.silva`). O sistema sorteia
   **15 Hackers** e **15 Crackers** — ninguém sabe o papel dos outros.
3. Os Hackers escolhem, em segredo, **em qual departamento** o cofre fica escondido
   (RH, Financeiro, TI, Comercial, Produção ou Logística).
4. Cada rodada tem **5 missões de SQL**; ao completar, a equipe ganha um **token**.
   Com 3 tokens, os Crackers podem **tentar abrir o cofre** em um departamento —
   se errarem, são pegos; se acertarem, vencem.
5. Os Hackers vencem se o tempo acabar sem o cofre ser aberto.

## Estrutura do projeto

- `server.js` — servidor Node.js (sem dependências), com as regras do jogo
- `index.html` — página do jogo
- `public/` — estilos, scripts e imagens da interface
- `render.yaml` — configuração de publicação no Render
- `capa-post-cofre-digital.jpg` — arte de divulgação do jogo

## Publicação

O jogo está publicado no Render: **https://hacker-x-cracker-cofre-digital.onrender.com**

Para publicar uma nova versão, basta enviar as alterações para a branch `main`
deste repositório (o `render.yaml` já define o serviço). Em hospedagem gratuita,
o primeiro acesso pode demorar alguns segundos enquanto o servidor "acorda".

## Autor

**Adalberto Santana** — professor de Desenvolvimento de Sistemas no SENAI Bahia.

- 🌐 Portfólio: https://adalberto91.github.io/portfolio/
- 📸 Instagram: [@adalbertotsantana](https://www.instagram.com/adalbertotsantana)
