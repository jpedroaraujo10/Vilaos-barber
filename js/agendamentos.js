const usuarioLogado = typeof obterUsuarioLogado === "function" ? obterUsuarioLogado() : null;
const ehAdmin = usuarioLogado && (usuarioLogado.tipo === "admin" || usuarioLogado.perfil === "admin");

if (!usuarioLogado) {
  window.location.href = "login.html";
}

function formatarValorBRL(valor) {
  if (typeof formatarMoeda === "function") {
    return formatarMoeda(valor);
  }
  return Number(valor || 0).toFixed(2).replace(".", ",");
}

function formatarDataBR(dataISO) {
  if (!dataISO) return "—";
  const partes = String(dataISO).split("-");
  if (partes.length !== 3) return dataISO;
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

function inicializarPaginaAgendamentos() {
  const tituloPagina = document.querySelector("#titulo-pagina-agenda");
  const btnToggle = document.querySelector("#btn-toggle-novo-agendamento");
  const painelNovo = document.querySelector("#painel-agendar-admin");
  const formNovo = document.querySelector("#form-agendar-admin");
  const selectServicoAdmin = document.querySelector("#admin-servico");
  const selectProfAdmin = document.querySelector("#admin-profissional");
  const inputDataAdmin = document.querySelector("#admin-data");
  const selectHoraAdmin = document.querySelector("#admin-hora");
  const feedbackAdmin = document.querySelector("#feedback-admin-agendar");

  if (ehAdmin && tituloPagina) {
    tituloPagina.textContent = "Gestão de Agendamentos";
  }

  function atualizarHorariosAdmin() {
    if (typeof atualizarOpcoesHorarioDisponiveis === "function") {
      atualizarOpcoesHorarioDisponiveis(selectProfAdmin, inputDataAdmin, selectHoraAdmin);
    }
  }

  if (btnToggle && painelNovo) {
    if (!ehAdmin) {
      btnToggle.classList.add("oculto");
    } else {
      btnToggle.classList.remove("oculto");
      btnToggle.addEventListener("click", function () {
        const estaOculto = painelNovo.classList.toggle("oculto");
        btnToggle.textContent = estaOculto ? "+ Novo Agendamento" : "Fechar Formulário";
        if (!estaOculto) {
          if (feedbackAdmin) feedbackAdmin.textContent = "";
          atualizarHorariosAdmin();
        }
      });
    }
  }

  if (selectServicoAdmin) {
    const listaServicos = typeof obterListaServicos === "function"
      ? obterListaServicos()
      : (typeof SERVICOS !== "undefined" ? SERVICOS : []);

    selectServicoAdmin.replaceChildren();
    listaServicos.forEach(function (s) {
      const opt = document.createElement("option");
      opt.value = s.id;
      opt.textContent = `${s.nome} - R$ ${formatarValorBRL(s.preco)}`;
      opt.dataset.nome = s.nome;
      opt.dataset.preco = s.preco;
      selectServicoAdmin.appendChild(opt);
    });
  }

  const tbody = document.querySelector("#corpo-tabela-agendamentos");
  const inputBusca = document.querySelector("#filtro-busca");
  const selectBarbeiro = document.querySelector("#filtro-barbeiro");
  const inputData = document.querySelector("#filtro-data");
  const btnLimpar = document.querySelector("#btn-limpar-filtros");
  const msgVazia = document.querySelector("#mensagem-vazia");

  const btnMultiStatus = document.querySelector("#btn-multi-status");
  const dropdownMultiStatus = document.querySelector("#dropdown-multi-status");
  const textoMultiStatus = document.querySelector("#texto-multi-status");
  const checkboxesStatus = dropdownMultiStatus
    ? Array.from(dropdownMultiStatus.querySelectorAll('input[type="checkbox"]'))
    : [];

  function obterStatusSelecionados() {
    if (checkboxesStatus.length === 0) return ["Pendente", "Concluído", "Cancelado"];
    return checkboxesStatus.filter(cb => cb.checked).map(cb => cb.value);
  }

  function atualizarTextoMultiStatus() {
    if (!textoMultiStatus) return;
    const selecionados = obterStatusSelecionados();
    if (selecionados.length === 0) {
      textoMultiStatus.textContent = "Status: Nenhum";
    } else if (selecionados.length === checkboxesStatus.length) {
      textoMultiStatus.textContent = "Status: Todos";
    } else {
      const rotulos = selecionados.map(s => (s === "Pendente" ? "Pendentes" : s === "Concluído" ? "Concluídos" : "Cancelados"));
      textoMultiStatus.textContent = `Status: ${rotulos.join(", ")}`;
    }
  }

  if (btnMultiStatus && dropdownMultiStatus) {
    btnMultiStatus.addEventListener("click", function (e) {
      e.stopPropagation();
      const aberto = dropdownMultiStatus.style.display === "flex";
      dropdownMultiStatus.style.display = aberto ? "none" : "flex";
    });

    dropdownMultiStatus.addEventListener("click", function (e) {
      e.stopPropagation();
    });

    document.addEventListener("click", function () {
      dropdownMultiStatus.style.display = "none";
    });

    checkboxesStatus.forEach(function (cb) {
      cb.addEventListener("change", function () {
        atualizarTextoMultiStatus();
        renderizarTabela();
      });
    });
  }

  function obterListaAgendamentos() {
    if (typeof CHAVE_AGENDAMENTOS !== "undefined" && typeof carregar === "function") {
      return carregar(CHAVE_AGENDAMENTOS, []);
    }
    try {
      return JSON.parse(localStorage.getItem("vilaos_agendamentos_v1")) || [];
    } catch (e) {
      return [];
    }
  }

  function salvarListaAgendamentos(lista) {
    if (typeof CHAVE_AGENDAMENTOS !== "undefined" && typeof salvar === "function") {
      salvar(CHAVE_AGENDAMENTOS, lista);
    } else {
      localStorage.setItem("vilaos_agendamentos_v1", JSON.stringify(lista));
    }
  }

  function alterarStatus(id, novoStatus) {
    const lista = obterListaAgendamentos();
    const item = lista.find(ag => Number(ag.id) === Number(id));
    if (item) {
      item.status = novoStatus;
      salvarListaAgendamentos(lista);
      renderizarTabela();
      atualizarHorariosAdmin();
    }
  }

  function renderizarTabela() {
    if (!tbody) return;
    let lista = obterListaAgendamentos();

    if (!ehAdmin && usuarioLogado) {
      lista = lista.filter(ag =>
        (ag.clienteEmail && ag.clienteEmail.toLowerCase() === String(usuarioLogado.email || "").toLowerCase()) ||
        (ag.cliente && ag.cliente.toLowerCase() === String(usuarioLogado.nome || "").toLowerCase())
      );
    }

    const termo = inputBusca ? inputBusca.value.trim().toLowerCase() : "";
    const barbeiro = selectBarbeiro ? selectBarbeiro.value : "todos";
    const dataFiltro = inputData ? inputData.value : "";
    const statusPermitidos = obterStatusSelecionados();

    tbody.replaceChildren();
    let exibidos = 0;

    lista.forEach(function (ag) {
      if (!statusPermitidos.includes(ag.status)) return;
      if (barbeiro !== "todos" && ag.barbeiro !== barbeiro) return;
      if (dataFiltro && ag.data !== dataFiltro) return;

      if (termo) {
        const texto = `${ag.cliente || ""} ${ag.telefone || ""} ${ag.servico || ""}`.toLowerCase();
        if (!texto.includes(termo)) return;
      }

      exibidos++;
      const tr = document.createElement("tr");

      const classeStatus = ag.status === "Concluído"
        ? "status-concluido"
        : ag.status === "Cancelado"
          ? "status-cancelado"
          : "status-pendente";

      tr.innerHTML = `
        <td><strong>${ag.cliente || "Cliente"}</strong>${ag.telefone ? `<br><small>${ag.telefone}</small>` : ""}</td>
        <td>${ag.servico || "—"}</td>
        <td>${ag.barbeiro || "—"}</td>
        <td>${formatarDataBR(ag.data)} às ${ag.hora || "—"}</td>
        <td>R$ ${formatarValorBRL(ag.valorTotal)}</td>
        <td><span class="status-badge ${classeStatus}">${ag.status}</span></td>
        <td class="celula-acoes"></td>
      `;

      const celulaAcoes = tr.querySelector(".celula-acoes");

      if (ag.status === "Pendente") {
        if (ehAdmin) {
          const btnConcluir = document.createElement("button");
          btnConcluir.type = "button";
          btnConcluir.textContent = "Concluir";
          btnConcluir.classList.add("btn-acao", "btn-concluir");
          btnConcluir.addEventListener("click", () => alterarStatus(ag.id, "Concluído"));
          celulaAcoes.appendChild(btnConcluir);
        }

        const btnCancelar = document.createElement("button");
        btnCancelar.type = "button";
        btnCancelar.textContent = "Cancelar";
        btnCancelar.classList.add("btn-acao", "btn-cancelar");
        btnCancelar.addEventListener("click", () => alterarStatus(ag.id, "Cancelado"));
        celulaAcoes.appendChild(btnCancelar);
      } else {
        celulaAcoes.textContent = "—";
      }

      tbody.appendChild(tr);
    });

    if (msgVazia) {
      msgVazia.classList.toggle("oculto", exibidos > 0);
    }
  }

  if (formNovo) {
    formNovo.addEventListener("submit", function (evento) {
      evento.preventDefault();

      const cliente = document.querySelector("#admin-cliente").value.trim();
      const telefone = document.querySelector("#admin-telefone").value.trim();
      const digitos = telefone.replace(/\D/g, "");
      const optionServico = selectServicoAdmin.options[selectServicoAdmin.selectedIndex];
      const barbeiro = selectProfAdmin.value;
      const data = inputDataAdmin.value;
      const hora = selectHoraAdmin.value;

      if (!cliente || digitos.length < 10 || digitos.length > 11 || !optionServico || !data || !hora) {
        if (feedbackAdmin) {
          feedbackAdmin.style.color = "#dc2626";
          feedbackAdmin.textContent = "Preencha todos os campos obrigatórios e selecione um horário disponível.";
        }
        return;
      }

      const listaAtual = obterListaAgendamentos();
      const conflito = listaAtual.some(function (ag) {
        return (
          ag.status !== "Cancelado" &&
          String(ag.barbeiro || "").trim().toLowerCase() === barbeiro.toLowerCase() &&
          ag.data === data &&
          ag.hora === hora
        );
      });

      if (conflito) {
        if (feedbackAdmin) {
          feedbackAdmin.style.color = "#dc2626";
          feedbackAdmin.textContent = `O profissional ${barbeiro} já possui um agendamento às ${hora} nesta data.`;
        }
        atualizarHorariosAdmin();
        return;
      }

      listaAtual.push({
        id: Date.now(),
        cliente: cliente,
        telefone: telefone,
        servico: optionServico.dataset.nome || optionServico.textContent,
        barbeiro: barbeiro,
        data: data,
        hora: hora,
        valorTotal: Number(optionServico.dataset.preco || 0),
        status: "Pendente"
      });

      salvarListaAgendamentos(listaAtual);
      formNovo.reset();
      if (feedbackAdmin) feedbackAdmin.textContent = "";
      if (painelNovo) painelNovo.classList.add("oculto");
      if (btnToggle) btnToggle.textContent = "+ Novo Agendamento";
      atualizarHorariosAdmin();
      renderizarTabela();
    });
  }

  if (inputBusca) inputBusca.addEventListener("input", renderizarTabela);
  if (selectBarbeiro) selectBarbeiro.addEventListener("change", renderizarTabela);
  if (inputData) inputData.addEventListener("change", renderizarTabela);

  if (btnLimpar) {
    btnLimpar.addEventListener("click", function () {
      if (inputBusca) inputBusca.value = "";
      if (selectBarbeiro) selectBarbeiro.value = "todos";
      if (inputData) inputData.value = "";
      checkboxesStatus.forEach(cb => {
        cb.checked = cb.value !== "Cancelado";
      });
      atualizarTextoMultiStatus();
      renderizarTabela();
    });
  }

  atualizarTextoMultiStatus();
  renderizarTabela();
}

document.addEventListener("DOMContentLoaded", function () {
  if (typeof inicializarTema === "function") {
    inicializarTema();
  }
  inicializarPaginaAgendamentos();
});