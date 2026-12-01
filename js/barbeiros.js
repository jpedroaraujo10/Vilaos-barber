const usuarioLogado = typeof obterUsuarioLogado === "function" ? obterUsuarioLogado() : null;
const ehAdmin = usuarioLogado && (usuarioLogado.tipo === "admin" || usuarioLogado.perfil === "admin");

if (!ehAdmin) {
  window.location.href = usuarioLogado ? "index.html" : "login.html";
}

const CHAVE_BARBEIROS = "vilaos_barbeiros_v1";

function obterListaBarbeiros() {
  let lista = [];
  try {
    lista = JSON.parse(localStorage.getItem(CHAVE_BARBEIROS)) || [];
  } catch (e) {
    lista = [];
  }

  if (lista.length === 0) {
    lista = [
      { id: 1, nome: "Barbeiro Marcos", telefone: "(62) 99911-1111", especialidade: "Corte Clássico e Barba", status: "Ativo" },
      { id: 2, nome: "Barbeiro Lucas", telefone: "(62) 99922-2222", especialidade: "Degradê e Navalhado", status: "Ativo" },
      { id: 3, nome: "Barbeiro Rafael", telefone: "(62) 99933-3333", especialidade: "Cortes Modernos e Pigmentação", status: "Ativo" }
    ];
    localStorage.setItem(CHAVE_BARBEIROS, JSON.stringify(lista));
  }
  return lista;
}

function salvarListaBarbeiros(lista) {
  localStorage.setItem(CHAVE_BARBEIROS, JSON.stringify(lista));
}

function inicializarPaginaBarbeiros() {
  const tbody = document.querySelector("#corpo-tabela-barbeiros");
  const inputBusca = document.querySelector("#filtro-busca-barbeiro");
  const msgVazia = document.querySelector("#mensagem-barbeiros-vazia");

  const btnToggle = document.querySelector("#btn-toggle-novo-barbeiro");
  const painel = document.querySelector("#painel-novo-barbeiro");
  const tituloForm = document.querySelector("#titulo-form-barbeiro");
  const form = document.querySelector("#form-barbeiro");
  const btnSalvar = document.querySelector("#btn-salvar-barbeiro");
  const btnCancelarEdicao = document.querySelector("#btn-cancelar-edicao-barbeiro");
  const feedback = document.querySelector("#feedback-barbeiro");

  const inputNome = document.querySelector("#barbeiro-nome");
  const inputTelefone = document.querySelector("#barbeiro-telefone");
  const inputEspecialidade = document.querySelector("#barbeiro-especialidade");
  const selectStatus = document.querySelector("#barbeiro-status");

  let barbeiroEmEdicaoId = null;

  function resetarFormulario() {
    barbeiroEmEdicaoId = null;
    form.reset();
    feedback.textContent = "";
    tituloForm.textContent = "Cadastrar Novo Barbeiro";
    btnSalvar.textContent = "Salvar Barbeiro";
    btnCancelarEdicao.classList.add("oculto");
  }

  function abrirEdicao(barbeiro) {
    barbeiroEmEdicaoId = barbeiro.id;
    inputNome.value = barbeiro.nome;
    inputTelefone.value = barbeiro.telefone || "";
    if (typeof formatarTelefoneMaximo11Digitos === "function" && inputTelefone.value) {
      inputTelefone.value = formatarTelefoneMaximo11Digitos(inputTelefone.value);
    }
    inputEspecialidade.value = barbeiro.especialidade || "";
    selectStatus.value = barbeiro.status || "Ativo";

    feedback.textContent = "";
    tituloForm.textContent = `Editar Barbeiro: ${barbeiro.nome}`;
    btnSalvar.textContent = "Salvar Alterações";
    btnCancelarEdicao.classList.remove("oculto");

    painel.classList.remove("oculto");
    btnToggle.textContent = "Fechar Formulário";
  }

  btnToggle.addEventListener("click", function () {
    const oculto = painel.classList.toggle("oculto");
    if (oculto) {
      resetarFormulario();
      btnToggle.textContent = "+ Novo Barbeiro";
    } else {
      btnToggle.textContent = "Fechar Formulário";
    }
  });

  btnCancelarEdicao.addEventListener("click", function () {
    resetarFormulario();
    painel.classList.add("oculto");
    btnToggle.textContent = "+ Novo Barbeiro";
  });

  form.addEventListener("submit", function (evento) {
    evento.preventDefault();

    const nome = inputNome.value.trim();
    const telefone = inputTelefone.value.trim();
    const especialidade = inputEspecialidade.value.trim() || "Geral";
    const status = selectStatus.value;
    const digitos = telefone.replace(/\D/g, "");

    if (!nome || digitos.length < 10 || digitos.length > 11) {
      feedback.style.color = "#dc2626";
      feedback.textContent = "Informe o nome e um telefone válido com DDD (10 ou 11 dígitos).";
      return;
    }

    const lista = obterListaBarbeiros();

    if (barbeiroEmEdicaoId !== null) {
      const idx = lista.findIndex(b => Number(b.id) === Number(barbeiroEmEdicaoId));
      if (idx !== -1) {
        lista[idx] = { id: barbeiroEmEdicaoId, nome, telefone, especialidade, status };
      }
    } else {
      const duplicado = lista.some(b => b.nome.toLowerCase() === nome.toLowerCase());
      if (duplicado) {
        feedback.style.color = "#dc2626";
        feedback.textContent = "Já existe um barbeiro cadastrado com esse nome.";
        return;
      }
      lista.push({ id: Date.now(), nome, telefone, especialidade, status });
    }

    salvarListaBarbeiros(lista);
    resetarFormulario();
    painel.classList.add("oculto");
    btnToggle.textContent = "+ Novo Barbeiro";
    renderizarTabela();
  });

  function excluirBarbeiro(id) {
    const lista = obterListaBarbeiros().filter(b => Number(b.id) !== Number(id));
    salvarListaBarbeiros(lista);
    renderizarTabela();
  }

  function renderizarTabela() {
    const lista = obterListaBarbeiros();
    const termo = inputBusca ? inputBusca.value.trim().toLowerCase() : "";

    tbody.replaceChildren();
    let exibidos = 0;

    lista.forEach(function (b) {
      if (termo) {
        const texto = `${b.nome} ${b.telefone} ${b.especialidade}`.toLowerCase();
        if (!texto.includes(termo)) return;
      }

      exibidos++;
      const tr = document.createElement("tr");
      const badgeClass = b.status === "Ativo" ? "status-concluido" : "status-cancelado";

      tr.innerHTML = `
        <td><strong>${b.nome}</strong></td>
        <td>${b.telefone || "—"}</td>
        <td>${b.especialidade || "Geral"}</td>
        <td><span class="status-badge ${badgeClass}">${b.status}</span></td>
        <td class="celula-acoes"></td>
      `;

      const celulaAcoes = tr.querySelector(".celula-acoes");

      const btnEditar = document.createElement("button");
      btnEditar.type = "button";
      btnEditar.textContent = "Editar";
      btnEditar.classList.add("btn-acao", "btn-primario");
      btnEditar.style.padding = "0.35rem 0.65rem";
      btnEditar.style.fontSize = "0.8rem";
      btnEditar.addEventListener("click", () => abrirEdicao(b));

      const btnExcluir = document.createElement("button");
      btnExcluir.type = "button";
      btnExcluir.textContent = "Excluir";
      btnExcluir.classList.add("btn-acao", "btn-cancelar");
      btnExcluir.addEventListener("click", () => excluirBarbeiro(b.id));

      celulaAcoes.appendChild(btnEditar);
      celulaAcoes.appendChild(btnExcluir);
      tbody.appendChild(tr);
    });

    msgVazia.classList.toggle("oculto", exibidos > 0);
  }

  if (inputBusca) inputBusca.addEventListener("input", renderizarTabela);
  renderizarTabela();
}

document.addEventListener("DOMContentLoaded", function () {
  if (typeof inicializarTema === "function") inicializarTema();
  inicializarPaginaBarbeiros();
});