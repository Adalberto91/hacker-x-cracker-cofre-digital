// Hacker x Cracker: O Cofre Digital — Candrix
// Servidor Node.js usando apenas módulos nativos (sem dependências).
// Rodar: node server.js   |   Porta: process.env.PORT (padrão 3000)
// Senhas: PROFESSOR_PASSWORD e CLASS_PASSWORD via variáveis de ambiente.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const PROFESSOR_PASSWORD = process.env.PROFESSOR_PASSWORD || 'professor123';
const CLASS_PASSWORD = process.env.CLASS_PASSWORD || 'senai123';
const DATA_FILE = path.join(__dirname, 'data.json');
const PUBLIC_DIR = path.join(__dirname, 'public');

const DEPARTAMENTOS = [
  { id: 1, nome: 'Recepção' }, { id: 2, nome: 'Suporte' },
  { id: 3, nome: 'Desenvolvimento' }, { id: 4, nome: 'Financeiro' },
  { id: 5, nome: 'Diretoria' }, { id: 6, nome: 'Servidor' },
];
const FUNCIONARIOS_PADRAO = [
  ['Rafael Santos', 'atendente', 1, 1], ['Camila Duarte', 'recepcionista', 1, 1],
  ['Carlos Mendes', 'técnico', 2, 3], ['Thiago Nunes', 'analista', 2, 2],
  ['Larissa Pinto', 'analista', 2, 2], ['Fernando Lima', 'desenvolvedor', 3, 3],
  ['Beatriz Rocha', 'desenvolvedora', 3, 2], ['Gustavo Reis', 'desenvolvedor', 3, 2],
  ['Paula Ribeiro', 'analista', 4, 2], ['André Vieira', 'contador', 4, 3],
  ['Juliana Almeida', 'diretora', 5, 4], ['Roberto Sales', 'gerente', 5, 3],
  ['Marina Costa', 'administradora do sistema', 6, 5],
  ['Diego Ferreira', 'analista de infraestrutura', 6, 3],
  ['Vanessa Melo', 'analista de segurança', 6, 4],
];

let codigoSeq = 100;
function novoCodigo(estado) {
  let c;
  do { c = 100 + Math.floor(Math.random() * 900); }
  while (estado.funcionarios.some(f => f.codigo === c));
  return c;
}
function funcionariosPadrao(estado) {
  return FUNCIONARIOS_PADRAO.map(([nome, cargo, departamento_id, nivel]) => ({
    codigo: novoCodigo(estado || { funcionarios: [] }), nome, cargo,
    departamento_id, nivel, disfarce: false, dono: null,
  }));
}
function jogadoresPadrao() {
  const lista = [];
  for (let i = 1; i <= 15; i++) {
    const n = String(i).padStart(2, '0');
    lista.push({ id: 'hacker' + n, equipe: 'hacker', lider: i === 1, vidas: 2, vivo: true });
    lista.push({ id: 'cracker' + n, equipe: 'cracker', lider: i === 1, vidas: 2, vivo: true });
  }
  return lista;
}
function novoEstado() {
  const e = {
    fase: 'preparacao', // preparacao | rodada | encerrada
    cofreDepartamentoId: null, vencedor: null, motivoFim: null,
    duracaoSegundos: 35 * 60, inicioRodada: null,
    funcionarios: [], jogadores: jogadoresPadrao(),
    alertas: [], eliminacoes: [], eventos: [], acessos: [],
    proximoAlerta: 1, proximoAcesso: 1,
  };
  e.funcionarios = funcionariosPadrao(e);
  // códigos únicos garantidos
  const vistos = new Set();
  for (const f of e.funcionarios) { while (vistos.has(f.codigo)) f.codigo = novoCodigo(e); vistos.add(f.codigo); }
  return e;
}
let estado = novoEstado();
// Persiste apenas os funcionários oficiais editados pelo professor (best-effort).
try {
  if (fs.existsSync(DATA_FILE)) {
    const salvo = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    if (Array.isArray(salvo.funcionarios) && salvo.funcionarios.length) {
      estado.funcionarios = salvo.funcionarios.map(f => ({ ...f, disfarce: false, dono: null }));
    }
  }
} catch (e) { /* arquivo inválido: usa padrão */ }
function persistir() {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify({
      funcionarios: estado.funcionarios.filter(f => !f.disfarce),
    }, null, 2));
  } catch (e) { /* hospedagem gratuita pode ser somente leitura */ }
}

// ---------- sessões verificadas no servidor ----------
const sessoes = new Map(); // token -> { papel, jogadorId, expira }
function criarSessao(papel, jogadorId) {
  const token = crypto.randomBytes(32).toString('hex');
  sessoes.set(token, { papel, jogadorId: jogadorId || null, expira: Date.now() + 12 * 3600 * 1000 });
  return token;
}
function sessaoDe(req) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token || !sessoes.has(token)) return null;
  const s = sessoes.get(token);
  if (s.expira < Date.now()) { sessoes.delete(token); return null; }
  return s;
}
function jogador(id) { return estado.jogadores.find(j => j.id === id); }
function nomeDept(id) { const d = DEPARTAMENTOS.find(x => x.id === id); return d ? d.nome : '?'; }
function agora() { return new Date().toISOString(); }
function evento(texto, tipo) {
  estado.eventos.unshift({ horario: agora(), texto, tipo: tipo || 'info' });
  estado.eventos = estado.eventos.slice(0, 60);
}
function gerarAcessos() {
  estado.acessos = []; estado.proximoAcesso = 1;
  const oficiais = estado.funcionarios.filter(f => !f.disfarce);
  const doCofre = oficiais.filter(f => f.departamento_id === estado.cofreDepartamentoId);
  const outros = oficiais.filter(f => f.departamento_id !== estado.cofreDepartamentoId);
  const base = Date.now();
  const add = (f, arquivo, minutosAtras) => estado.acessos.push({
    id: estado.proximoAcesso++, funcionario_nome: f.nome,
    departamento_id: f.departamento_id, arquivo,
    data_hora: new Date(base - minutosAtras * 60000).toISOString(),
  });
  // pistas: funcionários do departamento do cofre mexendo em arquivo importante
  doCofre.forEach((f, i) => add(f, 'relatorio_confidencial', 12 + i * 7));
  if (doCofre[0]) add(doCofre[0], 'backup_diario', 30);
  // ruído normal da empresa
  outros.slice(0, 7).forEach((f, i) => add(f, ['planilha_mensal', 'manual_interno', 'relatorio_mensal'][i % 3], 20 + i * 11));
  estado.acessos.sort((a, b) => b.data_hora.localeCompare(a.data_hora));
}
function perderVida(j, motivo) {
  if (!j || !j.vivo) return;
  j.vidas = Math.max(0, j.vidas - 1);
  if (j.vidas === 0) {
    j.vivo = false;
    estado.eliminacoes.unshift({ jogador: j.id, equipe: j.equipe, motivo, horario: agora() });
    evento(j.id + ' foi eliminado (' + motivo + ').', 'eliminacao');
    if (estado.fase === 'rodada' && j.equipe === 'cracker' &&
        estado.jogadores.filter(x => x.equipe === 'cracker' && x.vivo).length === 0) {
      encerrar('hacker', 'Todos os Crackers foram eliminados. Cofre protegido!');
    }
  } else {
    evento(j.id + ' perdeu 1 vida (' + motivo + '). Restam ' + j.vidas + '.', 'vida');
  }
}
function encerrar(vencedor, motivo) {
  if (estado.fase !== 'rodada') return;
  estado.fase = 'encerrada'; estado.vencedor = vencedor; estado.motivoFim = motivo;
  evento(motivo, vencedor === 'cracker' ? 'cofre_invado' : 'cofre_protegido');
}
function checarTempo() {
  if (estado.fase === 'rodada' && estado.inicioRodada &&
      Date.now() - estado.inicioRodada >= estado.duracaoSegundos * 1000) {
    encerrar('hacker', 'Tempo esgotado. Cofre protegido!');
  }
}
function gerarAlerta(jogadorId, motivo, departamentoId) {
  const a = {
    id: estado.proximoAlerta++, horario: agora(), jogador: jogadorId,
    motivo, departamento_id: departamentoId || 6, punido: false, punidoPor: null,
  };
  estado.alertas.unshift(a);
  evento('Alerta em ' + nomeDept(a.departamento_id) + ': ' + motivo + '.', 'alerta');
  return a;
}

// ---------- tabelas do jogo para o terminal SQL ----------
function tabelas(estadoAlvo, sessao) {
  const papel = sessao ? sessao.papel : 'telespectador';
  const equipe = sessao && sessao.jogadorId ? jogador(sessao.jogadorId).equipe : null;
  const veCofre = papel === 'professor' || equipe === 'hacker' || estadoAlvo.fase === 'encerrada';
  return {
    departamentos: DEPARTAMENTOS.map(d => ({ ...d })),
    funcionarios: estadoAlvo.funcionarios.map(f => ({
      codigo: f.codigo, nome: f.nome, cargo: f.cargo,
      departamento_id: f.departamento_id, nivel: f.nivel,
    })),
    permissoes: estadoAlvo.funcionarios.map(f => ({
      funcionario_codigo: f.codigo, nome: f.nome, nivel: f.nivel,
    })),
    arquivos: [
      { id: 1, nome: 'cofre_digital', departamento_id: veCofre ? estadoAlvo.cofreDepartamentoId : null, bloqueado: estadoAlvo.vencedor !== 'cracker', nivel_necessario: 5 },
      { id: 2, nome: 'relatorio_confidencial', departamento_id: estadoAlvo.cofreDepartamentoId, bloqueado: false, nivel_necessario: 2 },
      { id: 3, nome: 'planilha_mensal', departamento_id: 4, bloqueado: false, nivel_necessario: 1 },
      { id: 4, nome: 'manual_interno', departamento_id: 1, bloqueado: false, nivel_necessario: 1 },
      { id: 5, nome: 'backup_diario', departamento_id: 6, bloqueado: false, nivel_necessario: 3 },
      { id: 6, nome: 'relatorio_mensal', departamento_id: 5, bloqueado: false, nivel_necessario: 2 },
    ],
    acessos: estadoAlvo.acessos.map(a => ({ ...a })),
    alertas: (papel === 'professor' || equipe === 'hacker')
      ? estadoAlvo.alertas.map(a => ({ id: a.id, horario: a.horario, jogador: a.jogador, departamento_id: a.departamento_id, motivo: a.motivo, punido: a.punido }))
      : [],
    eliminacoes: estadoAlvo.eliminacoes.map(e => ({ ...e })),
  };
}
const COLUNAS = {
  departamentos: ['id', 'nome'],
  funcionarios: ['codigo', 'nome', 'cargo', 'departamento_id', 'nivel'],
  permissoes: ['funcionario_codigo', 'nome', 'nivel'],
  arquivos: ['id', 'nome', 'departamento_id', 'bloqueado', 'nivel_necessario'],
  acessos: ['id', 'funcionario_nome', 'departamento_id', 'arquivo', 'data_hora'],
  alertas: ['id', 'horario', 'jogador', 'departamento_id', 'motivo', 'punido'],
  eliminacoes: ['jogador', 'equipe', 'motivo', 'horario'],
};
const ALIAS_COLUNA = { id: null, funcionario_id: 'funcionario_codigo' }; // id resolvido por tabela
function colunaReal(tabela, col) {
  col = col.toLowerCase();
  if (col === 'id' && (tabela === 'funcionarios')) return 'codigo';
  if (col === 'funcionario_id') return tabela === 'permissoes' ? 'funcionario_codigo' : 'codigo';
  if (col === 'codigo' && tabela === 'permissoes') return 'funcionario_codigo';
  return col;
}

// ---------- parser SQL seguro (só comandos já vistos) ----------
const PROIBIDO = /\b(drop|alter|create|join|group|having|like|count|sum|avg|min|max|union|truncate|grant|revoke|replace|into\s+outfile)\b/i;
function tokenizar(sql) {
  const tokens = []; let i = 0;
  while (i < sql.length) {
    const c = sql[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === "'" || c === '"') {
      let j = i + 1, s = '';
      while (j < sql.length && sql[j] !== c) { s += sql[j]; j++; }
      if (j >= sql.length) throw new Error('aspas não fechadas');
      tokens.push({ t: 'str', v: s }); i = j + 1; continue;
    }
    if ('(),;'.includes(c)) { tokens.push({ t: c, v: c }); i++; continue; }
    const op = sql.slice(i).match(/^(>=|<=|<>|!=|=|>|<)/);
    if (op) { tokens.push({ t: 'op', v: op[1] }); i += op[1].length; continue; }
    const num = sql.slice(i).match(/^-?\d+(\.\d+)?/);
    if (num && (i === 0 || /[\s(,=<>]/.test(sql[i - 1]))) {
      tokens.push({ t: 'num', v: parseFloat(num[0]) }); i += num[0].length; continue;
    }
    const palavra = sql.slice(i).match(/^[A-Za-z_À-ÿ][A-Za-z0-9_À-ÿ]*/);
    if (palavra) { tokens.push({ t: 'id', v: palavra[0] }); i += palavra[0].length; continue; }
    if (c === '*') { tokens.push({ t: '*', v: '*' }); i++; continue; }
    throw new Error('caractere não reconhecido: ' + c);
  }
  return tokens;
}
class Parser {
  constructor(tokens) { this.toks = tokens; this.pos = 0; }
  peek() { return this.toks[this.pos]; }
  next() { return this.toks[this.pos++]; }
  espera(tipo, valor) {
    const t = this.next();
    if (!t || t.t !== tipo || (valor && String(t.v).toLowerCase() !== valor)) {
      throw new Error('esperava ' + (valor || tipo));
    }
    return t;
  }
  aceitaPalavra(p) {
    const t = this.peek();
    if (t && t.t === 'id' && t.v.toLowerCase() === p) { this.pos++; return true; }
    return false;
  }
  fim() { if (this.pos < this.toks.length) throw new Error('texto sobrando no comando'); }
}
function valorDe(tok) {
  if (!tok) throw new Error('valor faltando');
  if (tok.t === 'str' || tok.t === 'num') return tok.v;
  if (tok.t === 'id') {
    const v = tok.v.toLowerCase();
    if (v === 'true') return true;
    if (v === 'false') return false;
    if (v === 'null') return null;
  }
  throw new Error('valor inválido');
}
function comparar(a, op, b) {
  if (typeof a === 'string' && typeof b === 'string') { a = a.toLowerCase(); b = b.toLowerCase(); }
  switch (op) {
    case '=': return a == b; case '!=': case '<>': return a != b;
    case '>': return a > b; case '<': return a < b;
    case '>=': return a >= b; case '<=': return a <= b;
  }
  return false;
}
function lerCondicoes(p, tabela) {
  // retorna { testar(linha), temWhere }
  const testes = []; let conectivo = 'and';
  while (true) {
    const colTok = p.espera('id');
    const col = colunaReal(tabela, colTok.v);
    if (!COLUNAS[tabela].includes(col)) throw new Error('coluna desconhecida: ' + colTok.v);
    if (p.aceitaPalavra('in')) {
      p.espera('('); const vals = [];
      vals.push(valorDe(p.next()));
      while (p.peek() && p.peek().t === ',') { p.next(); vals.push(valorDe(p.next())); }
      p.espera(')');
      testes.push({ conectivo, fn: l => vals.some(v => comparar(l[col], '=', v)) });
    } else if (p.aceitaPalavra('between')) {
      const a = valorDe(p.next()); p.espera('id', 'and'); const b = valorDe(p.next());
      testes.push({ conectivo, fn: l => l[col] >= a && l[col] <= b });
    } else {
      const op = p.espera('op').v; const v = valorDe(p.next());
      testes.push({ conectivo, fn: l => comparar(l[col], op, v) });
    }
    if (p.aceitaPalavra('and')) { conectivo = 'and'; continue; }
    if (p.aceitaPalavra('or')) { conectivo = 'or'; continue; }
    break;
  }
  return linha => {
    let r = testes[0].fn(linha);
    for (let i = 1; i < testes.length; i++) {
      r = testes[i].conectivo === 'and' ? (r && testes[i].fn(linha)) : (r || testes[i].fn(linha));
    }
    return r;
  };
}

// Executa SQL sobre estadoAlvo (real ou clone do aquecimento).
// Retorna { colunas, linhas, mensagem } ou lança Error com mensagem didática.
function executarSQL(sqlBruto, sessao, estadoAlvo, aquecimento) {
  const sql = String(sqlBruto || '').trim().replace(/;+\s*$/, '');
  if (!sql) throw new Error('Digite um comando SQL.');
  if (sql.includes(';') || sql.includes('--') || sql.includes('/*')) {
    throw new Error('Um comando por vez, sem comentários.');
  }
  if (PROIBIDO.test(sql)) {
    throw new Error('Comando fora do conteúdo da aula. Use SELECT, INSERT, UPDATE ou DELETE, sem JOIN, GROUP BY, LIKE ou agregações.');
  }
  const eu = sessao && sessao.jogadorId ? jogador(sessao.jogadorId) : null;
  const equipe = eu ? eu.equipe : null;
  const p = new Parser(tokenizar(sql));
  const verboTok = p.peek();
  const verbo = verboTok && verboTok.t === 'id' ? verboTok.v.toLowerCase() : '';

  if (verbo === 'select') {
    p.next();
    const distinto = p.aceitaPalavra('distinct');
    let colunas;
    if (p.peek() && p.peek().t === '*') { p.next(); colunas = null; }
    else {
      colunas = [];
      colunas.push(p.espera('id').v);
      while (p.peek() && p.peek().t === ',') { p.next(); colunas.push(p.espera('id').v); }
    }
    p.espera('id', 'from');
    const tabela = p.espera('id').v.toLowerCase();
    if (!COLUNAS[tabela]) throw new Error('Tabela desconhecida: ' + tabela + '. Tabelas: ' + Object.keys(COLUNAS).join(', ') + '.');
    if (tabela === 'alertas' && equipe !== 'hacker' && (!sessao || sessao.papel !== 'professor')) {
      throw new Error('Crackers não veem os alertas. Só os Hackers vigiam essa tabela.');
    }
    let testar = null;
    if (p.aceitaPalavra('where')) testar = lerCondicoes(p, tabela);
    let ordem = null;
    if (p.aceitaPalavra('order')) {
      p.espera('id', 'by');
      const col = colunaReal(tabela, p.espera('id').v);
      if (!COLUNAS[tabela].includes(col)) throw new Error('coluna de ordenação desconhecida');
      let desc = false;
      if (p.aceitaPalavra('desc')) desc = true; else p.aceitaPalavra('asc');
      ordem = { col, desc };
    }
    let limite = null;
    if (p.aceitaPalavra('limit')) limite = p.espera('num').v;
    p.fim();

    // barulho: varrer tabela sensível sem filtro
    const barulhento = !testar && ['funcionarios', 'permissoes', 'acessos', 'arquivos'].includes(tabela);
    if (barulhento && equipe === 'cracker' && !aquecimento && estadoAlvo.fase === 'rodada') {
      const disfarce = estadoAlvo.funcionarios.find(f => f.disfarce && f.dono === eu.id);
      gerarAlerta(eu.id, 'consulta sem filtro em ' + tabela, disfarce ? disfarce.departamento_id : 6);
    }
    let linhas = tabelas(estadoAlvo, sessao)[tabela].filter(l => !testar || testar(l));
    // Hacker conferindo cadastros/permissões: embaralhado, sem revelar cadastro recente
    if (equipe === 'hacker' && (tabela === 'funcionarios' || tabela === 'permissoes')) {
      linhas = linhas.slice().sort(() => Math.random() - 0.5);
    } else if (ordem) {
      linhas = linhas.slice().sort((a, b) => {
        const x = a[ordem.col], y = b[ordem.col];
        const r = x < y ? -1 : x > y ? 1 : 0;
        return ordem.desc ? -r : r;
      });
    }
    if (distinto) {
      const vistos = new Set();
      linhas = linhas.filter(l => {
        const chave = JSON.stringify(colunas ? colunas.map(c => l[colunaReal(tabela, c)]) : l);
        if (vistos.has(chave)) return false; vistos.add(chave); return true;
      });
    }
    if (limite !== null) linhas = linhas.slice(0, limite);
    const colsSaida = colunas ? colunas.map(c => colunaReal(tabela, c)) : COLUNAS[tabela];
    for (const c of colsSaida) if (!COLUNAS[tabela].includes(c)) throw new Error('coluna desconhecida: ' + c);

    // tentativa de abrir o cofre
    let mensagem = linhas.length + ' linha(s) retornada(s).' + (barulhento && equipe === 'cracker' ? ' Atenção: consulta sem filtro faz barulho e gera alerta!' : '');
    if (tabela === 'arquivos' && equipe === 'cracker' && !aquecimento && estadoAlvo.fase === 'rodada' &&
        /cofre_digital/i.test(sql)) {
      const disfarce = estadoAlvo.funcionarios.find(f => f.disfarce && f.dono === eu.id);
      if (disfarce && disfarce.nivel >= 5 && disfarce.departamento_id === estadoAlvo.cofreDepartamentoId) {
        encerrar('cracker', 'COFRE INVADIDO! Os Crackers abriram o Cofre Digital em ' + nomeDept(estadoAlvo.cofreDepartamentoId) + '.');
        mensagem = '🏆 COFRE INVADIDO! Você abriu o Cofre Digital. Vitória dos Crackers!';
      } else if (!disfarce) {
        mensagem = 'Acesso negado: você ainda não tem um disfarce dentro da empresa. Crie um com INSERT.';
      } else if (disfarce.nivel < 5) {
        mensagem = 'Acesso negado: seu disfarce está nível ' + disfarce.nivel + '. O cofre exige nível 5.';
      } else {
        mensagem = 'Acesso negado: nível 5 ok, mas o cofre não está no departamento do seu disfarce (' + nomeDept(disfarce.departamento_id) + '). Siga as pistas de acessos.';
        gerarAlerta(eu.id, 'tentativa de acesso ao cofre no departamento errado', disfarce.departamento_id);
      }
    }
    return { colunas: colsSaida, linhas: linhas.map(l => colsSaida.map(c => l[c])), mensagem };
  }

  if (verbo === 'insert') {
    p.next(); p.espera('id', 'into');
    const tabela = p.espera('id').v.toLowerCase();
    if (tabela !== 'funcionarios') throw new Error('INSERT só é permitido em funcionarios (criar o disfarce).');
    if (equipe !== 'cracker') throw new Error('Só Crackers criam disfarce com INSERT.');
    p.espera('(');
    const cols = [p.espera('id').v.toLowerCase()];
    while (p.peek() && p.peek().t === ',') { p.next(); cols.push(p.espera('id').v.toLowerCase()); }
    p.espera(')'); p.espera('id', 'values'); p.espera('(');
    const vals = [valorDe(p.next())];
    while (p.peek() && p.peek().t === ',') { p.next(); vals.push(valorDe(p.next())); }
    p.espera(')'); p.fim();
    if (cols.length !== vals.length) throw new Error('Número de colunas e valores não bate.');
    const dados = {};
    cols.forEach((c, i) => { dados[c] = vals[i]; });
    if (!dados.nome || !dados.cargo || !dados.departamento_id) {
      throw new Error('O disfarce precisa de nome, cargo e departamento_id.');
    }
    if (!DEPARTAMENTOS.some(d => d.id === Number(dados.departamento_id))) {
      throw new Error('departamento_id inválido. Use de 1 a 6.');
    }
    if (estadoAlvo.funcionarios.some(f => f.disfarce && f.dono === eu.id)) {
      throw new Error('Você já tem um disfarce ativo na empresa. Um por Cracker.');
    }
    const novo = {
      codigo: novoCodigo(estadoAlvo), nome: String(dados.nome), cargo: String(dados.cargo),
      departamento_id: Number(dados.departamento_id), nivel: 1, disfarce: true, dono: eu.id,
    };
    estadoAlvo.funcionarios.push(novo);
    const clone = estadoAlvo.funcionarios.some(f => !f.disfarce && f.nome.toLowerCase() === novo.nome.toLowerCase());
    return {
      colunas: ['codigo', 'nome', 'cargo', 'departamento_id', 'nivel'],
      linhas: [[novo.codigo, novo.nome, novo.cargo, novo.departamento_id, 1]],
      mensagem: 'Disfarce criado com código ' + novo.codigo + ', nível 1' +
        (clone ? ' (clone de colaborador existente — duplicidade é pista para os Hackers!)' : '') +
        '. Para abrir o cofre: suba para nível 5 com UPDATE em permissoes WHERE funcionario_codigo = ' + novo.codigo + '.',
    };
  }

  if (verbo === 'update') {
    p.next();
    const tabela = p.espera('id').v.toLowerCase();
    if (!['permissoes', 'funcionarios'].includes(tabela)) throw new Error('UPDATE só em permissoes ou funcionarios.');
    p.espera('id', 'set');
    const atribuicoes = {};
    while (true) {
      const col = colunaReal(tabela, p.espera('id').v);
      p.espera('op', '=');
      atribuicoes[col] = valorDe(p.next());
      if (p.peek() && p.peek().t === ',') { p.next(); continue; }
      break;
    }
    if (!p.aceitaPalavra('where')) throw new Error('UPDATE sem WHERE é proibido: você alteraria a empresa inteira. Mire num código: WHERE funcionario_codigo = ...');
    const testar = lerCondicoes(p, tabela);
    p.fim();
    const alvos = estadoAlvo.funcionarios.filter(f => testar({
      codigo: f.codigo, funcionario_codigo: f.codigo, nome: f.nome, cargo: f.cargo,
      departamento_id: f.departamento_id, nivel: f.nivel,
    }));
    if (alvos.length === 0) return { colunas: [], linhas: [], mensagem: 'Nenhum funcionário encontrado com esse filtro. Confira o código.' };
    if (alvos.length > 1) throw new Error('O filtro atingiu ' + alvos.length + ' funcionários. Mire num único código.');

    const alvo = alvos[0];
    if (tabela === 'permissoes') {
      const novoNivel = Number(atribuicoes.nivel);
      if (!Number.isInteger(novoNivel) || novoNivel < 1 || novoNivel > 5) throw new Error('nivel deve ser um número de 1 a 5.');
      if (equipe === 'cracker') {
        if (!alvo.disfarce || alvo.dono !== eu.id) {
          if (!aquecimento && estadoAlvo.fase === 'rodada') gerarAlerta(eu.id, 'tentativa de alterar permissão alheia', alvo.departamento_id);
          throw new Error('Você só pode alterar a permissão do seu próprio disfarce.');
        }
        alvo.nivel = novoNivel;
        return { colunas: [], linhas: [], mensagem: 'Permissão do seu disfarce agora é nível ' + novoNivel + '.' + (novoNivel >= 5 ? ' Nível 5 chama atenção: abra o cofre rápido, no departamento certo!' : '') };
      }
      if (equipe === 'hacker') {
        if (novoNivel >= alvo.nivel) throw new Error('Hacker nunca sobe permissão: isso ajudaria o invasor. Você só rebaixa.');
        if (!alvo.disfarce) { // punição errada
          if (!aquecimento && estadoAlvo.fase === 'rodada') {
            evento(eu.id + ' rebaixou um inocente (' + alvo.nome + '). Punição errada!', 'punicao_errada');
            perderVida(eu, 'punição errada');
          }
          return { colunas: [], linhas: [], mensagem: '⚠ ' + alvo.nome + ' é colaborador verdadeiro da Candrix! A permissão foi restaurada e você perdeu 1 vida. Ninguém ganha no chute, só com prova.' };
        }
        alvo.nivel = novoNivel;
        if (!aquecimento) evento(eu.id + ' rebaixou o disfarce "' + alvo.nome + '" para nível ' + novoNivel + '.', 'defesa');
        return { colunas: [], linhas: [], mensagem: 'Disfarce "' + alvo.nome + '" rebaixado para nível ' + novoNivel + '. Boa defesa!' };
      }
      throw new Error('Apenas alunos executam comandos no jogo.');
    }
    // UPDATE funcionarios (alterar cadastro)
    if (equipe === 'hacker') {
      if (!alvo.disfarce) {
        if (!aquecimento && estadoAlvo.fase === 'rodada') {
          evento(eu.id + ' alterou o cadastro de um inocente (' + alvo.nome + '). Punição errada!', 'punicao_errada');
          perderVida(eu, 'punição errada');
        }
        return { colunas: [], linhas: [], mensagem: '⚠ ' + alvo.nome + ' é colaborador verdadeiro! Cadastro restaurado e você perdeu 1 vida.' };
      }
      for (const [col, v] of Object.entries(atribuicoes)) {
        if (['nome', 'cargo'].includes(col)) alvo[col] = String(v);
        if (col === 'departamento_id') alvo.departamento_id = Number(v);
      }
      return { colunas: [], linhas: [], mensagem: 'Cadastro do disfarce alterado.' };
    }
    throw new Error('Cracker não altera cadastro de funcionário. Seu caminho: INSERT do disfarce e UPDATE da permissão dele.');
  }

  if (verbo === 'delete') {
    p.next(); p.espera('id', 'from');
    const tabela = p.espera('id').v.toLowerCase();
    if (tabela !== 'funcionarios') throw new Error('DELETE só em funcionarios (apagar disfarce).');
    if (equipe !== 'hacker') throw new Error('Só Hackers apagam disfarce com DELETE.');
    if (!p.aceitaPalavra('where')) throw new Error('DELETE sem WHERE é proibido: apagaria a empresa inteira. Mire num código: WHERE codigo = ...');
    const testar = lerCondicoes(p, tabela);
    p.fim();
    const alvos = estadoAlvo.funcionarios.filter(f => testar({
      codigo: f.codigo, nome: f.nome, cargo: f.cargo,
      departamento_id: f.departamento_id, nivel: f.nivel,
    }));
    if (alvos.length === 0) return { colunas: [], linhas: [], mensagem: 'Nenhum funcionário encontrado com esse filtro. Confira o código.' };
    if (alvos.length > 1) {
      // apagar pelo nome duplicado atinge inocente + clone: punição errada
      if (!aquecimento && estadoAlvo.fase === 'rodada') {
        evento(eu.id + ' tentou apagar pelo nome e atingiu um inocente. Punição errada!', 'punicao_errada');
        perderVida(eu, 'punição errada');
      }
      return { colunas: [], linhas: [], mensagem: '⚠ Esse filtro atinge ' + alvos.length + ' funcionários, incluindo colaborador verdadeiro! Ninguém foi apagado, o inocente foi restaurado e você perdeu 1 vida. Mire no código exato do disfarce.' };
    }
    const alvo = alvos[0];
    if (!alvo.disfarce) {
      if (!aquecimento && estadoAlvo.fase === 'rodada') {
        evento(eu.id + ' apagou um inocente (' + alvo.nome + '). Punição errada!', 'punicao_errada');
        perderVida(eu, 'punição errada');
      }
      return { colunas: [], linhas: [], mensagem: '⚠ ' + alvo.nome + ' é colaborador verdadeiro da Candrix! Ele foi restaurado na empresa e você perdeu 1 vida. Na segunda errada, você está fora.' };
    }
    estadoAlvo.funcionarios = estadoAlvo.funcionarios.filter(f => f !== alvo);
    const dono = jogador(alvo.dono);
    if (!aquecimento && estadoAlvo.fase === 'rodada') {
      evento(eu.id + ' apagou o disfarce "' + alvo.nome + '" de ' + alvo.dono + '.', 'defesa');
      perderVida(dono, 'disfarce descoberto e apagado');
    }
    return { colunas: [], linhas: [], mensagem: 'Disfarce "' + alvo.nome + '" apagado. O Cracker ' + alvo.dono + ' foi pego e perdeu 1 vida.' };
  }

  throw new Error('Comando não reconhecido. Use SELECT, INSERT, UPDATE ou DELETE.');
}

// ---------- estado público por papel ----------
function estadoPublico(sessao) {
  checarTempo();
  const papel = sessao ? sessao.papel : 'telespectador';
  const eu = sessao && sessao.jogadorId ? jogador(sessao.jogadorId) : null;
  const equipe = eu ? eu.equipe : null;
  const veCofre = papel === 'professor' || equipe === 'hacker' || estado.fase === 'encerrada';
  const placar = eq => {
    const js = estado.jogadores.filter(j => j.equipe === eq);
    return { vivos: js.filter(j => j.vivo).length, vidas: js.reduce((s, j) => s + j.vidas, 0), total: js.length };
  };
  const alertasPorDept = {};
  for (const a of estado.alertas) if (!a.punido) alertasPorDept[a.departamento_id] = (alertasPorDept[a.departamento_id] || 0) + 1;
  return {
    papel, eu: eu ? { id: eu.id, equipe: eu.equipe, lider: eu.lider, vidas: eu.vidas, vivo: eu.vivo } : null,
    fase: estado.fase, vencedor: estado.vencedor, motivoFim: estado.motivoFim,
    cofreDepartamentoId: veCofre ? estado.cofreDepartamentoId : null,
    cofreDefinido: estado.cofreDepartamentoId !== null,
    tempoRestanteSegundos: estado.fase === 'rodada' && estado.inicioRodada
      ? Math.max(0, Math.round(estado.duracaoSegundos - (Date.now() - estado.inicioRodada) / 1000))
      : estado.duracaoSegundos,
    departamentos: DEPARTAMENTOS,
    organograma: estado.funcionarios.filter(f => !f.disfarce)
      .map(f => ({ codigo: f.codigo, nome: f.nome, cargo: f.cargo, departamento_id: f.departamento_id, nivel: f.nivel })),
    funcionariosEditaveis: papel === 'professor'
      ? estado.funcionarios.filter(f => !f.disfarce).map(f => ({ ...f, dono: undefined, disfarce: undefined }))
      : undefined,
    placar: { hacker: placar('hacker'), cracker: placar('cracker') },
    jogadores: estado.jogadores.map(j => ({ id: j.id, equipe: j.equipe, lider: j.lider, vidas: j.vidas, vivo: j.vivo })),
    alertas: (papel === 'professor' || equipe === 'hacker')
      ? estado.alertas.slice(0, 30).map(a => ({ ...a }))
      : estado.alertas.slice(0, 10).map(a => ({ horario: a.horario, departamento_id: a.departamento_id, motivo: a.motivo, punido: a.punido })),
    alertasPorDept,
    eliminacoes: estado.eliminacoes.slice(0, 15),
    eventos: estado.eventos.slice(0, 25),
  };
}

// ---------- HTTP ----------
function json(res, status, obj) {
  const corpo = JSON.stringify(obj);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(corpo);
}
function lerCorpo(req) {
  return new Promise(resolve => {
    let dados = '';
    req.on('data', c => { dados += c; if (dados.length > 200000) req.destroy(); });
    req.on('end', () => { try { resolve(JSON.parse(dados || '{}')); } catch (e) { resolve({}); } });
  });
}
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };

const servidor = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const rota = url.pathname;
  try {
    if (req.method === 'GET' && (rota === '/' || rota === '/index.html')) {
      const arquivo = path.join(PUBLIC_DIR, 'index.html');
      res.writeHead(200, { 'Content-Type': MIME['.html'] });
      return res.end(fs.readFileSync(arquivo));
    }
    if (req.method === 'GET' && rota.startsWith('/public/')) {
      const arquivo = path.join(PUBLIC_DIR, path.basename(rota));
      if (!fs.existsSync(arquivo)) { res.writeHead(404); return res.end('não encontrado'); }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(arquivo)] || 'text/plain' });
      return res.end(fs.readFileSync(arquivo));
    }
    if (req.method === 'POST' && rota === '/api/login') {
      const corpo = await lerCorpo(req);
      if (corpo.papel === 'professor') {
        if (corpo.senha !== PROFESSOR_PASSWORD) return json(res, 401, { erro: 'Senha do professor incorreta.' });
        return json(res, 200, { token: criarSessao('professor'), papel: 'professor' });
      }
      const id = String(corpo.jogadorId || '').toLowerCase().trim();
      const j = jogador(id);
      if (!j) return json(res, 400, { erro: 'Login inválido. Use hacker01–hacker15 ou cracker01–cracker15.' });
      if (corpo.senha !== CLASS_PASSWORD) return json(res, 401, { erro: 'Senha da turma incorreta.' });
      return json(res, 200, { token: criarSessao('aluno', id), papel: 'aluno', jogadorId: id, equipe: j.equipe, lider: j.lider });
    }
    if (req.method === 'GET' && rota === '/api/state') {
      return json(res, 200, estadoPublico(sessaoDe(req)));
    }
    // rotas autenticadas
    const sessao = sessaoDe(req);
    if (rota.startsWith('/api/professor/')) {
      if (!sessao || sessao.papel !== 'professor') return json(res, 403, { erro: 'Apenas o professor acessa este painel.' });
      const corpo = await lerCorpo(req);
      checarTempo();
      if (rota === '/api/professor/esconder-cofre') {
        const dept = Number(corpo.departamento_id);
        if (!DEPARTAMENTOS.some(d => d.id === dept)) return json(res, 400, { erro: 'Departamento inválido.' });
        if (estado.fase === 'rodada') return json(res, 400, { erro: 'Rodada em andamento: resete antes de mudar o cofre.' });
        estado.cofreDepartamentoId = dept; gerarAcessos();
        return json(res, 200, { ok: true, mensagem: 'Cofre escondido em ' + nomeDept(dept) + ' (segredo dos Crackers).' });
      }
      if (rota === '/api/professor/iniciar') {
        if (!estado.cofreDepartamentoId) return json(res, 400, { erro: 'Esconda o cofre num departamento antes de iniciar.' });
        if (corpo.duracaoSegundos) estado.duracaoSegundos = Math.max(3, Number(corpo.duracaoSegundos));
        else if (corpo.duracaoMinutos) estado.duracaoSegundos = Math.max(1, Number(corpo.duracaoMinutos)) * 60;
        estado.fase = 'rodada'; estado.vencedor = null; estado.motivoFim = null;
        estado.inicioRodada = Date.now(); gerarAcessos();
        evento('Rodada iniciada! Crackers investigando, Hackers vigiando.', 'inicio');
        return json(res, 200, { ok: true });
      }
      if (rota === '/api/professor/reset') {
        estado.funcionarios = estado.funcionarios.filter(f => !f.disfarce);
        estado.jogadores = jogadoresPadrao();
        estado.alertas = []; estado.eliminacoes = []; estado.eventos = [];
        estado.fase = 'preparacao'; estado.vencedor = null; estado.motivoFim = null;
        estado.inicioRodada = null;
        if (corpo.departamento_id) estado.cofreDepartamentoId = Number(corpo.departamento_id);
        if (estado.cofreDepartamentoId) gerarAcessos();
        evento('Jogo resetado para a próxima rodada. Disfarces removidos, vidas restauradas.', 'info');
        return json(res, 200, { ok: true });
      }
      if (rota === '/api/professor/funcionarios') {
        if (estado.fase === 'rodada') return json(res, 400, { erro: 'Edição bloqueada com rodada em andamento.' });
        if (corpo.restaurarPadrao) {
          estado.funcionarios = funcionariosPadrao({ funcionarios: [] });
          const vistos = new Set();
          for (const f of estado.funcionarios) { while (vistos.has(f.codigo)) f.codigo = novoCodigo(estado); vistos.add(f.codigo); }
          persistir(); if (estado.cofreDepartamentoId) gerarAcessos();
          return json(res, 200, { ok: true, mensagem: '15 funcionários padrão restaurados.' });
        }
        if (!Array.isArray(corpo.funcionarios) || corpo.funcionarios.length === 0) {
          return json(res, 400, { erro: 'Envie a lista de funcionários.' });
        }
        const codigos = new Set();
        const novos = [];
        for (const f of corpo.funcionarios) {
          if (!f.nome || !f.cargo || !DEPARTAMENTOS.some(d => d.id === Number(f.departamento_id))) {
            return json(res, 400, { erro: 'Funcionário inválido: ' + JSON.stringify(f) });
          }
          let codigo = Number(f.codigo) || 0;
          if (!codigo || codigos.has(codigo)) { do { codigo = 100 + Math.floor(Math.random() * 900); } while (codigos.has(codigo)); }
          codigos.add(codigo);
          novos.push({
            codigo, nome: String(f.nome), cargo: String(f.cargo),
            departamento_id: Number(f.departamento_id),
            nivel: Math.min(5, Math.max(1, Number(f.nivel) || 1)),
            disfarce: false, dono: null,
          });
        }
        estado.funcionarios = novos; persistir();
        if (estado.cofreDepartamentoId) gerarAcessos();
        return json(res, 200, { ok: true, mensagem: novos.length + ' funcionários salvos.' });
      }
      return json(res, 404, { erro: 'Rota não encontrada.' });
    }
    if (req.method === 'POST' && rota === '/api/sql') {
      if (!sessao || sessao.papel !== 'aluno') return json(res, 403, { erro: 'Entre como aluno para usar o terminal.' });
      const corpo = await lerCorpo(req);
      checarTempo();
      const eu = jogador(sessao.jogadorId);
      const aquecimento = !!corpo.aquecimento;
      if (!aquecimento) {
        if (estado.fase !== 'rodada') return json(res, 400, { erro: 'A rodada não está em andamento. Use o aquecimento guiado enquanto espera.' });
        if (!eu.vivo) return json(res, 400, { erro: 'Você foi eliminado nesta rodada e virou telespectador até o reset.' });
      }
      try {
        const alvo = aquecimento ? JSON.parse(JSON.stringify(estado)) : estado;
        const resultado = executarSQL(corpo.sql, sessao, alvo, aquecimento);
        return json(res, 200, { ok: true, aquecimento, ...resultado });
      } catch (e) {
        // erro de sintaxe de Cracker em rodada gera alerta (sem tirar vida)
        if (!aquecimento && estado.fase === 'rodada' && eu.equipe === 'cracker') {
          const disfarce = estado.funcionarios.find(f => f.disfarce && f.dono === eu.id);
          gerarAlerta(eu.id, 'erro de sintaxe no terminal', disfarce ? disfarce.departamento_id : 6);
        }
        return json(res, 200, { ok: false, erro: e.message, mensagem: 'Erro: ' + e.message + (eu.equipe === 'cracker' && !aquecimento ? ' (erro de sintaxe gera alerta, mas não tira vida)' : '') });
      }
    }
    if (req.method === 'POST' && rota === '/api/punir-alerta') {
      if (!sessao || sessao.papel !== 'aluno') return json(res, 403, { erro: 'Entre como aluno.' });
      const eu = jogador(sessao.jogadorId);
      if (eu.equipe !== 'hacker') return json(res, 403, { erro: 'Só Hackers aplicam punição.' });
      if (!eu.vivo) return json(res, 400, { erro: 'Você foi eliminado nesta rodada.' });
      checarTempo();
      if (estado.fase !== 'rodada') return json(res, 400, { erro: 'A rodada não está em andamento.' });
      const corpo = await lerCorpo(req);
      const alerta = estado.alertas.find(a => a.id === Number(corpo.alertaId));
      if (!alerta) return json(res, 404, { erro: 'Alerta não encontrado.' });
      if (alerta.punido) return json(res, 400, { erro: 'Esse alerta já foi punido.' });
      alerta.punido = true; alerta.punidoPor = eu.id;
      const alvo = jogador(alerta.jogador);
      evento(eu.id + ' enxergou o alerta e puniu ' + alvo.id + '.', 'punicao');
      perderVida(alvo, 'pego no flagra por ' + eu.id);
      return json(res, 200, { ok: true, mensagem: alvo.id + ' punido e perdeu 1 vida.' });
    }
    return json(res, 404, { erro: 'Rota não encontrada.' });
  } catch (e) {
    return json(res, 500, { erro: 'Erro interno: ' + e.message });
  }
});

if (require.main === module) {
  servidor.listen(PORT, () => {
    console.log('Hacker x Cracker: O Cofre Digital rodando na porta ' + PORT);
    if (!process.env.PROFESSOR_PASSWORD) console.log('AVISO: PROFESSOR_PASSWORD não definida; usando senha padrão de teste local. Defina a variável antes de publicar!');
  });
}
module.exports = servidor;
