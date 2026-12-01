// tela de relatorios: só o admin pode entrar aqui
// pega quem ta logado (vem do storage.js) e ve se é admin
const usuarioLogado = typeof obterUsuarioLogado === "function" ? obterUsuarioLogado() : null;
const ehAdmin = usuarioLogado && (usuarioLogado.tipo === "admin" || usuarioLogado.perfil === "admin");

// se nao for admin manda embora: cliente volta pro inicio e quem nao logou vai pro login
if (!ehAdmin) {
  window.location.href = usuarioLogado ? "index.html" : "login.html";
}

// chave onde os filtros ficam guardados no sessionStorage
const CHAVE_FILTROS_RELATORIO = "vilaos_relatorio_filtros";
// mesma chave que a tela de barbeiros usa no localStorage
const CHAVE_BARBEIROS_RELATORIO = "vilaos_barbeiros_v1";

// transforma uma data do js no formato AAAA-MM-DD, que é o formato que o agendamento salva
// o padStart coloca o zero na frente (ex: 3 vira 03)
function converterParaISO(data) {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, "0"); // getMonth comeca do 0, por isso o +1
  const dia = String(data.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

// aqui usa o switch (aula 2): cada periodo do select vira uma data de inicio e uma de fim
// se vier um periodo que nao existe da um throw (aula 5) e o erro aparece na tela
function calcularIntervalo(periodo) {
  const hoje = new Date();

  switch (periodo) {
    case "hoje":
      // inicio e fim sao o mesmo dia
      return { inicio: converterParaISO(hoje), fim: converterParaISO(hoje) };
    case "semana": {
      // volta 6 dias pra contar 7 dias junto com hoje
      const seteDiasAtras = new Date(hoje);
      seteDiasAtras.setDate(hoje.getDate() - 6);
      return { inicio: converterParaISO(seteDiasAtras), fim: converterParaISO(hoje) };
    }
    case "mes": {
      // do dia 1 até o ultimo dia do mes
      // dia 0 do mes seguinte = ultimo dia do mes atual
      const primeiroDia = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
      const ultimoDia = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0);
      return { inicio: converterParaISO(primeiroDia), fim: converterParaISO(ultimoDia) };
    }
    case "todos":
      // vazio = sem limite nenhum
      return { inicio: "", fim: "" };
    default:
      throw new Error(`Período inválido: ${periodo}`);
  }
}

// ve se a data do agendamento ta dentro do intervalo
// da pra comparar texto direto porque no formato AAAA-MM-DD a ordem alfabetica é a mesma da data
function estaNoIntervalo(dataISO, intervalo) {
  if (!dataISO) return false;
  if (intervalo.inicio && dataISO < intervalo.inicio) return false;
  if (intervalo.fim && dataISO > intervalo.fim) return false;
  return true;
}

// sessionStorage (aula 13): guarda os filtros só enquanto a aba ta aberta
// fechou a aba, apagou. diferente do localStorage que fica pra sempre
function carregarFiltrosSessao() {
  try {
    const texto = sessionStorage.getItem(CHAVE_FILTROS_RELATORIO);
    return texto ? JSON.parse(texto) : null;
  } catch (e) {
    // se o json tiver estragado ignora e começa com os filtros padrao
    return null;
  }
}

// salva os filtros escolhidos (JSON.stringify transforma o objeto em texto)
function salvarFiltrosSessao(filtros) {
  sessionStorage.setItem(CHAVE_FILTROS_RELATORIO, JSON.stringify(filtros));
}

// soma os valores dos agendamentos do periodo separando por status
// concluido = dinheiro que ja entrou, pendente = o que ainda vai entrar
function calcularResumo(agendamentos) {
  const resumo = { faturamento: 0, previsto: 0, concluidos: 0, cancelados: 0, total: agendamentos.length };

  agendamentos.forEach(function (ag) {
    // Number(...) || 0 evita dar NaN se algum agendamento vier sem valor
    const valor = Number(ag.valorTotal) || 0;
    if (ag.status === "Concluído") {
      resumo.faturamento += valor;
      resumo.concluidos++;
    } else if (ag.status === "Pendente") {
      resumo.previsto += valor;
    } else if (ag.status === "Cancelado") {
      resumo.cancelados++;
    }
  });

  return resumo;
}

// monta o ranking: junta os atendimentos concluidos de cada barbeiro
// e ordena do que mais faturou pro que menos faturou
function montarRanking(agendamentos, barbeiroFiltro) {
  // objeto usando o nome do barbeiro como chave, ex: { "Barbeiro Lucas": {...} }
  const porBarbeiro = {};

  // primeiro coloca todos os barbeiros ativos com zero, assim quem nao atendeu tambem aparece
  carregar(CHAVE_BARBEIROS_RELATORIO, []).forEach(function (b) {
    if (b.status === "Ativo") {
      porBarbeiro[b.nome] = { nome: b.nome, atendimentos: 0, faturamento: 0 };
    }
  });

  // depois vai somando cada atendimento concluido no barbeiro certo
  agendamentos.forEach(function (ag) {
    if (ag.status !== "Concluído") return; // pendente e cancelado nao entram no ranking
    const nome = ag.barbeiro || ag.profissional || "Sem barbeiro";
    // se o barbeiro foi apagado do cadastro mas tem atendimento, cria ele aqui mesmo
    if (!porBarbeiro[nome]) {
      porBarbeiro[nome] = { nome, atendimentos: 0, faturamento: 0 };
    }
    porBarbeiro[nome].atendimentos++;
    porBarbeiro[nome].faturamento += Number(ag.valorTotal) || 0;
  });

  // Object.values transforma o objeto em array, o filter respeita o filtro de barbeiro
  // e o sort ordena (b - a = do maior pro menor)
  return Object.values(porBarbeiro)
    .filter(item => barbeiroFiltro === "todos" || item.nome === barbeiroFiltro)
    .sort((a, b) => b.faturamento - a.faturamento);
}

// conta quantas vezes cada servico do catalogo foi feito
// compara pelo nome do catalogo (dados.js) porque um agendamento pode ter varios servicos juntos,
// tipo "Corte Clássico / Social + Barba Completa + Toalha Quente"
// nao da pra separar pelo " + " porque tem servico que tem + no proprio nome
function contarServicos(agendamentos) {
  const catalogo = obterListaServicos();
  const contagem = [];

  catalogo.forEach(function (servico) {
    let quantidade = 0;
    agendamentos.forEach(function (ag) {
      // só conta se foi concluido e se o nome do servico aparece no agendamento
      if (ag.status === "Concluído" && String(ag.servico || "").includes(servico.nome)) {
        quantidade++;
      }
    });
    // servico que ninguem fez nao entra na tabela
    if (quantidade > 0) {
      contagem.push({ nome: servico.nome, quantidade });
    }
  });

  // o mais feito fica em cima
  return contagem.sort((a, b) => b.quantidade - a.quantidade);
}

// cria uma celula da tabela (aula 11, DOM)
// usa textContent e nao innerHTML pra nao deixar ninguem colocar html no nome e quebrar a pagina
function criarCelula(texto) {
  const td = document.createElement("td");
  td.textContent = texto;
  return td;
}

// funcao principal da tela, chamada quando a pagina termina de carregar
function inicializarPaginaRelatorios() {
  // filtros do topo
  const selectPeriodo = document.querySelector("#filtro-periodo");
  const selectBarbeiro = document.querySelector("#filtro-barbeiro"); // a lista de barbeiros o tema.js ja preenche sozinho
  const btnLimpar = document.querySelector("#btn-limpar-filtros");
  const feedback = document.querySelector("#feedback-relatorio");

  // os 4 cards do resumo
  const elFaturamento = document.querySelector("#valor-faturamento");
  const elPrevisto = document.querySelector("#valor-previsto");
  const elTicket = document.querySelector("#valor-ticket");
  const elCancelamentos = document.querySelector("#valor-cancelamentos");

  // as duas tabelas e as mensagens de quando nao tem nada
  const tbody = document.querySelector("#corpo-tabela-ranking");
  const msgVazia = document.querySelector("#mensagem-ranking-vazia");
  const tbodyServicos = document.querySelector("#corpo-tabela-servicos");
  const msgServicosVazia = document.querySelector("#mensagem-servicos-vazia");
  const textoAtualizado = document.querySelector("#texto-atualizado");

  // se ja tinha filtro salvo nessa aba, volta ele pros selects
  const filtrosSalvos = carregarFiltrosSessao();
  if (filtrosSalvos) {
    selectPeriodo.value = filtrosSalvos.periodo || "mes";
    selectBarbeiro.value = filtrosSalvos.barbeiro || "todos";
  }

  // desenha a tabela do ranking
  function renderizarRanking(ranking) {
    tbody.replaceChildren(); // limpa a tabela antes de desenhar de novo

    // var (aula 1): declaracao antiga, o escopo dela é a funcao inteira
    var medalhas = ["🥇", "🥈", "🥉"];

    // while (aula 3): vai de posicao em posicao até acabar o ranking
    let posicao = 0;
    while (posicao < ranking.length) {
      const item = ranking[posicao];
      // ticket medio = quanto o barbeiro faturou dividido pelos atendimentos (ternario evita dividir por zero)
      const ticket = item.atendimentos > 0 ? item.faturamento / item.atendimentos : 0;
      // os 3 primeiros ganham medalha, o resto fica 4º, 5º...
      const textoPosicao = item.atendimentos > 0 && posicao < 3 ? medalhas[posicao] : `${posicao + 1}º`;

      // monta a linha da tabela celula por celula
      const tr = document.createElement("tr");
      tr.appendChild(criarCelula(textoPosicao));
      tr.appendChild(criarCelula(item.nome));
      tr.appendChild(criarCelula(item.atendimentos));
      tr.appendChild(criarCelula(`R$ ${formatarMoeda(item.faturamento)}`)); // formatarMoeda ta no tema.js
      tr.appendChild(criarCelula(`R$ ${formatarMoeda(ticket)}`));
      tbody.appendChild(tr);

      posicao++; // sem isso o while nunca para
    }

    // só mostra a mensagem de vazio se nenhum barbeiro atendeu no periodo
    const temAtendimento = ranking.some(item => item.atendimentos > 0);
    msgVazia.classList.toggle("oculto", temAtendimento);
  }

  // desenha a tabela dos servicos mais feitos
  function renderizarServicos(servicos) {
    tbodyServicos.replaceChildren();
    // reduce soma todas as quantidades pra calcular a porcentagem de cada um
    const totalRealizados = servicos.reduce((soma, s) => soma + s.quantidade, 0);

    for (const servico of servicos) {
      const participacao = (servico.quantidade / totalRealizados) * 100;
      const tr = document.createElement("tr");
      tr.appendChild(criarCelula(servico.nome));
      tr.appendChild(criarCelula(servico.quantidade));
      tr.appendChild(criarCelula(`${participacao.toFixed(0)}%`)); // toFixed(0) tira as casas decimais
      tbodyServicos.appendChild(tr);
    }

    msgServicosVazia.classList.toggle("oculto", servicos.length > 0);
  }

  // junta tudo: filtra os agendamentos, calcula e desenha a tela
  // roda quando a pagina abre e toda vez que muda um filtro
  function gerarRelatorio() {
    // limpa a mensagem de erro anterior
    feedback.textContent = "";
    feedback.className = "feedback";

    // try/catch/finally (aula 5)
    try {
      const intervalo = calcularIntervalo(selectPeriodo.value); // pode dar throw
      const barbeiro = selectBarbeiro.value;

      // pega todos os agendamentos do localStorage e deixa só os do periodo e do barbeiro escolhido
      const doPeriodo = carregar(CHAVE_AGENDAMENTOS, []).filter(function (ag) {
        const nomeBarbeiro = ag.barbeiro || ag.profissional;
        return estaNoIntervalo(ag.data, intervalo) && (barbeiro === "todos" || nomeBarbeiro === barbeiro);
      });

      const resumo = calcularResumo(doPeriodo);
      // ternario de novo pra nao dividir por zero
      const ticketMedio = resumo.concluidos > 0 ? resumo.faturamento / resumo.concluidos : 0;
      const taxaCancelamento = resumo.total > 0 ? (resumo.cancelados / resumo.total) * 100 : 0;

      // coloca os valores nos cards
      elFaturamento.textContent = `R$ ${formatarMoeda(resumo.faturamento)}`;
      elPrevisto.textContent = `R$ ${formatarMoeda(resumo.previsto)}`;
      elTicket.textContent = `R$ ${formatarMoeda(ticketMedio)}`;
      elCancelamentos.textContent = `${resumo.cancelados} (${taxaCancelamento.toFixed(0)}%)`;

      renderizarRanking(montarRanking(doPeriodo, barbeiro));
      renderizarServicos(contarServicos(doPeriodo));

      // deu tudo certo, salva os filtros na sessao
      salvarFiltrosSessao({ periodo: selectPeriodo.value, barbeiro });
    } catch (erro) {
      // se der erro mostra a mensagem em vermelho
      feedback.textContent = erro.message;
      feedback.classList.add("falha");
    } finally {
      // o finally roda sempre, dando erro ou nao
      // aqui ele atualiza a hora da ultima atualizacao
      const agora = new Date();
      textoAtualizado.textContent = `Atualizado às ${agora.toLocaleTimeString("pt-BR")}`;
    }
  }

  // eventos (aula 12): mudou o filtro, gera de novo
  selectPeriodo.addEventListener("change", gerarRelatorio);
  selectBarbeiro.addEventListener("change", gerarRelatorio);

  // botao limpar volta tudo pro padrao e apaga o filtro salvo
  btnLimpar.addEventListener("click", function () {
    selectPeriodo.value = "mes";
    selectBarbeiro.value = "todos";
    sessionStorage.removeItem(CHAVE_FILTROS_RELATORIO);
    gerarRelatorio();
  });

  // gera a primeira vez quando abre a tela
  gerarRelatorio();
}

// espera o html carregar inteiro antes de mexer nos elementos
// mesmo padrao das outras telas: primeiro o tema/menu, depois a tela
document.addEventListener("DOMContentLoaded", function () {
  if (typeof inicializarTema === "function") inicializarTema();
  inicializarPaginaRelatorios();
});
