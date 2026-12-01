const usuarioLogado = typeof obterUsuarioLogado === "function" ? obterUsuarioLogado() : null;
const ehAdmin = usuarioLogado && (usuarioLogado.tipo === "admin" || usuarioLogado.perfil === "admin");

if (!ehAdmin) {
  window.location.href = usuarioLogado ? "index.html" : "login.html";
}

function descobrirChaveUsuarios() {
  if (typeof CHAVE_USUARIOS !== "undefined") return CHAVE_USUARIOS;
  for (let i = 0; i < localStorage.length; i++) {
    const chave = localStorage.key(i);
    if (chave && chave.toLowerCase().includes("usuario") && !chave.toLowerCase().includes("logado")) {
      try {
        const dado = JSON.parse(localStorage.getItem(chave));
        if (Array.isArray(dado)) return chave;
      } catch (e) {}
    }
  }
  return "vilaos_usuarios_v1";
}

function obterUsuariosBaseDoSistema() {
  const candidatos = [
    typeof USUARIOS_PADRAO !== "undefined" ? USUARIOS_PADRAO : null,
    typeof USUARIOS_SISTEMA !== "undefined" ? USUARIOS_SISTEMA : null,
    typeof USUARIOS !== "undefined" ? USUARIOS : null
  ];

  for (const c of candidatos) {
    if (Array.isArray(c) && c.length > 0) return c;
  }

  return [
    {
      id: 1,
      nome: "Administrador",
      telefone: "(62) 99900-0000",
      email: "admin@vilaos.com",
      senha: "123",
      tipo: "admin",
      perfil: "admin"
    },
    {
      id: 2,
      nome: "Cliente",
      telefone: "(62) 99999-0000",
      email: "cliente@vilaos.com",
      senha: "123",
      tipo: "cliente",
      perfil: "cliente"
    }
  ];
}

function obterTodosUsuarios() {
  const chave = descobrirChaveUsuarios();
  let lista = [];
  try {
    lista = JSON.parse(localStorage.getItem(chave)) || [];
  } catch (e) {
    lista = [];
  }

  let alterou = false;

  // 1. Garante que todos os usuários base (incluindo o Admin padrão) existam na lista
  const base = obterUsuariosBaseDoSistema();
  base.forEach(function (padrao) {
    const emailPadrao = String(padrao.email || "").trim().toLowerCase();
    if (!emailPadrao) return;

    const existe = lista.some(u => String(u.email || "").trim().toLowerCase() === emailPadrao);
    if (!existe) {
      const perfil = padrao.tipo === "admin" || padrao.perfil === "admin" ? "admin" : "cliente";
      lista.push({
        id: padrao.id || Date.now() + Math.floor(Math.random() * 1000),
        nome: padrao.nome || (perfil === "admin" ? "Administrador" : "Cliente"),
        telefone: padrao.telefone || "(62) 99900-0000",
        email: padrao.email,
        senha: padrao.senha || "123",
        tipo: perfil,
        perfil: perfil
      });
      alterou = true;
    }
  });

  // 2. Garante que o próprio usuário logado no momento também esteja na lista
  if (usuarioLogado && usuarioLogado.email) {
    const emailLogado = String(usuarioLogado.email).trim().toLowerCase();
    const existeLogado = lista.some(u => String(u.email || "").trim().toLowerCase() === emailLogado);
    if (!existeLogado) {
      lista.unshift({
        id: usuarioLogado.id || Date.now(),
        nome: usuarioLogado.nome || "Administrador",
        telefone: usuarioLogado.telefone || "(62) 99900-0000",
        email: usuarioLogado.email,
        senha: usuarioLogado.senha || "123",
        tipo: "admin",
        perfil: "admin"
      });
      alterou = true;
    }
  }

  if (alterou) {
    localStorage.setItem(chave, JSON.stringify(lista));
  }

  return lista;
}

function salvarTodosUsuarios(lista) {
  const chave = descobrirChaveUsuarios();
  localStorage.setItem(chave, JSON.stringify(lista));
}

function inicializarPaginaUsuarios() {
  const tbody = document.querySelector("#corpo-tabela-usuarios");
  const inputBusca = document.querySelector("#filtro-busca-usuario");
  const selectPerfilFiltro = document.querySelector("#filtro-perfil-usuario");
  const btnLimpar = document.querySelector("#btn-limpar-filtros-usuario");
  const msgVazia = document.querySelector("#mensagem-usuarios-vazia");

  const btnToggle = document.querySelector("#btn-toggle-novo-usuario");
  const painel = document.querySelector("#painel-novo-usuario");
  const tituloForm = document.querySelector("#titulo-form-usuario");
  const form = document.querySelector("#form-usuario");
  const btnSalvar = document.querySelector("#btn-salvar-usuario");
  const btnCancelarEdicao = document.querySelector("#btn-cancelar-edicao-usuario");
  const feedback = document.querySelector("#feedback-usuario");

  const inputNome = document.querySelector("#usuario-nome");
  const selectPerfil = document.querySelector("#usuario-perfil");
  const inputTelefone = document.querySelector("#usuario-telefone");
  const inputEmail = document.querySelector("#usuario-email");
  const inputSenha = document.querySelector("#usuario-senha");

  const elTotal = document.querySelector("#resumo-total-usuarios");
  const elAdmins = document.querySelector("#resumo-total-admins");
  const elClientes = document.querySelector("#resumo-total-clientes");

  let emailEmEdicao = null;

  function resetarFormulario() {
    emailEmEdicao = null;
    form.reset();
    feedback.textContent = "";
    tituloForm.textContent = "Cadastrar Novo Usuário";
    btnSalvar.textContent = "Salvar Usuário";
    btnCancelarEdicao.classList.add("oculto");
  }

  function abrirEdicao(u) {
    emailEmEdicao = String(u.email || "").toLowerCase();
    inputNome.value = u.nome || "";
    selectPerfil.value = (u.tipo === "admin" || u.perfil === "admin") ? "admin" : "cliente";
    inputTelefone.value = u.telefone || "";
    if (typeof formatarTelefoneMaximo11Digitos === "function" && inputTelefone.value) {
      inputTelefone.value = formatarTelefoneMaximo11Digitos(inputTelefone.value);
    }
    inputEmail.value = u.email || "";
    inputSenha.value = u.senha || "";

    feedback.textContent = "";
    tituloForm.textContent = `Editar Usuário: ${u.nome}`;
    btnSalvar.textContent = "Salvar Alterações";
    btnCancelarEdicao.classList.remove("oculto");

    painel.classList.remove("oculto");
    btnToggle.textContent = "Fechar Formulário";
  }

  btnToggle.addEventListener("click", function () {
    const oculto = painel.classList.toggle("oculto");
    if (oculto) {
      resetarFormulario();
      btnToggle.textContent = "+ Novo Usuário";
    } else {
      btnToggle.textContent = "Fechar Formulário";
    }
  });

  btnCancelarEdicao.addEventListener("click", function () {
    resetarFormulario();
    painel.classList.add("oculto");
    btnToggle.textContent = "+ Novo Usuário";
  });

  form.addEventListener("submit", function (evento) {
    evento.preventDefault();

    const nome = inputNome.value.trim();
    const perfil = selectPerfil.value;
    const telefone = inputTelefone.value.trim();
    const email = inputEmail.value.trim();
    const senha = inputSenha.value.trim();
    const digitos = telefone.replace(/\D/g, "");

    if (!nome || !email || !senha || digitos.length < 10 || digitos.length > 11) {
      feedback.style.color = "#dc2626";
      feedback.textContent = "Preencha todos os campos obrigatórios e informe um telefone com DDD (10 ou 11 dígitos).";
      return;
    }

    const lista = obterTodosUsuarios();

    if (emailEmEdicao) {
      const conflito = lista.some(u =>
        String(u.email || "").toLowerCase() === email.toLowerCase() &&
        String(u.email || "").toLowerCase() !== emailEmEdicao
      );
      if (conflito) {
        feedback.style.color = "#dc2626";
        feedback.textContent = "Já existe outro usuário utilizando este e-mail.";
        return;
      }

      const idx = lista.findIndex(u => String(u.email || "").toLowerCase() === emailEmEdicao);
      if (idx !== -1) {
        lista[idx] = {
          id: lista[idx].id || Date.now(),
          nome,
          telefone,
          email,
          senha,
          tipo: perfil,
          perfil: perfil
        };
      }
    } else {
      const existe = lista.some(u => String(u.email || "").toLowerCase() === email.toLowerCase());
      if (existe) {
        feedback.style.color = "#dc2626";
        feedback.textContent = "Já existe um usuário cadastrado com este e-mail.";
        return;
      }

      lista.push({
        id: Date.now(),
        nome,
        telefone,
        email,
        senha,
        tipo: perfil,
        perfil: perfil
      });
    }

    salvarTodosUsuarios(lista);
    resetarFormulario();
    painel.classList.add("oculto");
    btnToggle.textContent = "+ Novo Usuário";
    renderizarTabela();
  });

  function excluirUsuario(email) {
    if (String(email).toLowerCase() === String(usuarioLogado.email || "").toLowerCase()) {
      alert("Você não pode excluir o próprio usuário administrador que está logado.");
      return;
    }
    const lista = obterTodosUsuarios().filter(u => String(u.email || "").toLowerCase() !== String(email).toLowerCase());
    salvarTodosUsuarios(lista);
    renderizarTabela();
  }

  function renderizarTabela() {
    const lista = obterTodosUsuarios();
    const termo = inputBusca ? inputBusca.value.trim().toLowerCase() : "";
    const perfilFiltro = selectPerfilFiltro ? selectPerfilFiltro.value : "todos";

    const totalAdmins = lista.filter(u => u.tipo === "admin" || u.perfil === "admin").length;
    const totalClientes = lista.length - totalAdmins;

    if (elTotal) elTotal.textContent = lista.length;
    if (elAdmins) elAdmins.textContent = totalAdmins;
    if (elClientes) elClientes.textContent = totalClientes;

    tbody.replaceChildren();
    let exibidos = 0;

    lista.forEach(function (u) {
      const ehUserAdmin = u.tipo === "admin" || u.perfil === "admin";
      const perfilAtual = ehUserAdmin ? "admin" : "cliente";

      if (perfilFiltro !== "todos" && perfilAtual !== perfilFiltro) return;

      if (termo) {
        const texto = `${u.nome} ${u.telefone} ${u.email}`.toLowerCase();
        if (!texto.includes(termo)) return;
      }

      exibidos++;
      const tr = document.createElement("tr");
      const badgeHtml = ehUserAdmin
        ? '<span class="status-badge status-pendente">Administrador</span>'
        : '<span class="status-badge status-concluido">Cliente</span>';

      tr.innerHTML = `
        <td><strong>${u.nome}</strong></td>
        <td>${badgeHtml}</td>
        <td>${u.telefone || "—"}</td>
        <td>${u.email}</td>
        <td><code>${u.senha || "—"}</code></td>
        <td class="celula-acoes"></td>
      `;

      const celulaAcoes = tr.querySelector(".celula-acoes");

      const btnEditar = document.createElement("button");
      btnEditar.type = "button";
      btnEditar.textContent = "Editar";
      btnEditar.classList.add("btn-acao", "btn-primario");
      btnEditar.style.padding = "0.35rem 0.65rem";
      btnEditar.style.fontSize = "0.8rem";
      btnEditar.addEventListener("click", () => abrirEdicao(u));
      celulaAcoes.appendChild(btnEditar);

      const ehProprioLogado = String(u.email || "").toLowerCase() === String(usuarioLogado.email || "").toLowerCase();
      if (!ehProprioLogado) {
        const btnExcluir = document.createElement("button");
        btnExcluir.type = "button";
        btnExcluir.textContent = "Excluir";
        btnExcluir.classList.add("btn-acao", "btn-cancelar");
        btnExcluir.addEventListener("click", () => excluirUsuario(u.email));
        celulaAcoes.appendChild(btnExcluir);
      }

      tbody.appendChild(tr);
    });

    msgVazia.classList.toggle("oculto", exibidos > 0);
  }

  if (inputBusca) inputBusca.addEventListener("input", renderizarTabela);
  if (selectPerfilFiltro) selectPerfilFiltro.addEventListener("change", renderizarTabela);
  if (btnLimpar) {
    btnLimpar.addEventListener("click", function () {
      inputBusca.value = "";
      selectPerfilFiltro.value = "todos";
      renderizarTabela();
    });
  }

  renderizarTabela();
}

document.addEventListener("DOMContentLoaded", function () {
  if (typeof inicializarTema === "function") inicializarTema();
  inicializarPaginaUsuarios();
});