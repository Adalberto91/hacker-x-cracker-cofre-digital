![Hacker x Cracker: O Cofre Digital](capa-post-cofre-digital.jpg)

# Hacker x Cracker: O Cofre Digital — Candrix

Dinâmica de Banco de Dados para a turma: 15 Hackers (seguranças) defendem o
Cofre Digital escondido num departamento da empresa Candrix; 15 Crackers
(ladrões) investigam, se disfarçam e tentam abrir o cofre — tudo com os
comandos SQL já vistos em aula (SELECT, INSERT, UPDATE, DELETE).

**Professor Adalberto Santana — Educação que forma, inspira e transforma**

## Como testar no seu computador (antes de publicar)

Pré-requisito: [Node.js](https://nodejs.org) instalado (versão 18 ou mais nova).

```bash
cd jogo-candrix
node server.js
```

Abra **http://localhost:3000** no navegador. Senhas padrão **só para teste
local**: professor `professor123`, turma `senai123`.

Para rodar a suíte de testes (joga duas rodadas completas sozinha):

```bash
node test.js
```

## Como publicar de graça e gerar o link da turma (Render)

A rota principal é o **Render** (plano gratuito de web service). O jogo não
tem dependências: é só Node.js puro, então a publicação é simples.
**Importante:** a conta precisa ser sua — ninguém pode criar a conta em seu
nome. São uns 10 minutos, uma única vez.

### Passo 1 — Colocar o código no GitHub

1. Entre em [github.com](https://github.com) com a sua conta (Adalberto91).
2. Crie um repositório novo, ex.: `cofre-digital-candrix` (pode ser público).
3. Envie os arquivos desta pasta (`server.js`, `public/index.html`,
   `package.json`, `render.yaml`, `README.md`, `test.js`) pelo botão
   **Add file → Upload files**. Não envie `data.json` (ele é gerado sozinho).

### Passo 2 — Criar o serviço no Render

1. Entre em [render.com](https://render.com) e crie a conta gratuita
   (dá para entrar com o próprio GitHub).
2. Clique em **New + → Web Service** e conecte o repositório
   `cofre-digital-candrix`.
3. Confira as configurações:
   - **Runtime:** Node
   - **Build Command:** `echo "sem build"` (não há nada para instalar)
   - **Start Command:** `node server.js`
   - **Instance Type:** Free
4. Em **Environment Variables**, adicione as duas senhas (escolha as suas,
   não use as padrão de teste):
   - `PROFESSOR_PASSWORD` = a sua senha de professor (só você sabe)
   - `CLASS_PASSWORD` = a senha que você vai passar para a turma
5. Clique em **Create Web Service** e aguarde o primeiro deploy
   (alguns minutos). O Render mostra o link público, algo como
   `https://cofre-digital-candrix.onrender.com` — **esse é o link da turma**.

> Alternativas gratuitas equivalentes: Railway, Fly.io ou Cyclic. Em todas,
> o comando de início é `node server.js`, a porta vem da variável `PORT`
> (o servidor já lê isso sozinho) e as senhas vão nas variáveis de ambiente
> `PROFESSOR_PASSWORD` e `CLASS_PASSWORD`.

### Avisos do plano gratuito

- **Primeira abertura do dia pode demorar ~1 minuto**: serviços gratuitos
  "dormem" sem uso e acordam no primeiro acesso. Abra o link uns minutos
  antes da aula para acordar o servidor.
- **O estado do jogo fica na memória do servidor**: se o serviço reiniciar
  (deploy novo ou sono longo), a rodada volta para a preparação e os
  funcionários editados podem voltar ao padrão. Durante a aula, com a turma
  jogando, ele não dorme.
- Não compartilhe a `PROFESSOR_PASSWORD` com a turma. Aluno só recebe o
  link, o login dele (`hacker01`–`hacker15` / `cracker01`–`cracker15`) e a
  senha da turma.

## Como conduzir a aula

1. **Antes**: entre como professor, confira/edite os 15 funcionários da
   Candrix e escolha os dois líderes. Converse sobre as funções com eles.
2. **Reunião (10 min)**: cada líder distribui as tarefas na equipe usando a
   tabela "Quem faz o quê" e o organograma, visíveis na tela do aluno.
3. **Aquecimento (10 min)**: alunos treinam os 3 comandos no modo treino,
   sem valer vidas nem placar.
4. **Rodada (30–40 min)**: esconda o cofre num departamento (segredo dos
   Crackers), defina a duração e clique em **Iniciar rodada**. Deixe a tela
   de **telespectadores** no projetor (botão "Transmissão ao vivo", sem login).
5. **Reset e troca de lados**: resete, esconda o cofre em outro departamento
   e, se der tempo, quem foi Hacker vira Cracker e vice-versa.
6. **Fechamento**: discuta o disfarce que passou, o clone detectado, a
   punição errada e conecte com controle de acesso de verdade.

## Regras em resumo

- Cracker: investigar com SELECT + WHERE (silencioso), disfarçar com INSERT
  (nome novo no padrão ou **clone** de colaborador, nascendo nível 1), subir
  a permissão do próprio disfarce até nível 5 com UPDATE e acessar o
  `cofre_digital` no departamento certo.
- Hacker: vigiar alertas, conferir cadastros (consulta embaralhada, sem
  revelar cadastro recente) e permissões; só rebaixa e apaga, nunca sobe
  permissão.
- Barulho (consulta sem filtro) e erro de sintaxe só geram **alerta**: o
  Cracker só perde vida se um Hacker enxergar e punir.
- **Punição errada** em inocente restaura o funcionário e custa 1 vida do
  Hacker; na segunda, ele está eliminado. Todos têm 2 vidas.
- Comandos permitidos: SELECT com WHERE/IN/BETWEEN/ORDER BY/LIMIT/DISTINCT,
  INSERT, UPDATE, DELETE. Sem JOIN, GROUP BY, LIKE, agregações ou DROP —
  só o conteúdo já trabalhado com a turma.

## Segurança

- Senha do professor e senha da turma vêm de variáveis de ambiente
  (`PROFESSOR_PASSWORD`, `CLASS_PASSWORD`); os valores padrão do código são
  apenas para teste local e **devem** ser trocados na publicação.
- Sessão verificada no servidor: aluno só age com o próprio login, não
  acessa o painel do professor nem se passa por outro aluno.
- Tela de telespectadores é somente leitura: não mostra senha, comando dos
  alunos nem o local do cofre antes da invasão.
- O terminal SQL usa um parser próprio e seguro: só executa os comandos da
  aula sobre as tabelas do jogo, nada de SQL arbitrário.
