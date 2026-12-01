const usuarioLogado = obterUsuarioLogado();
const ehAdmin = usuarioLogado && (usuarioLogado.tipo === "admin" || usuarioLogado.perfil === "admin");

if (!ehAdmin) {
  window.location.href = usuarioLogado ? "index.html" : "login.html";
}

const CHAVE_CLIENTES_MANUAIS = "vilaos_clientes_v1";
const CHAVE_USUARIOS_FALLBACK = typeof CHAVE_USUARIOS !== "undefined" ? CHAVE_USUARIOS : "vilaos_usuarios_v1";

function formatarValorBRL(valor) {
  if (typeof formatarMoeda === "function") {
    return formatarMoeda(valor);
  }
  return Number(valor || 0).toFixed(2).replace(".", ",");
}

function normalizarTelefone(tel) {
  return String(tel || "").replace(/\D/g, "");
}

function descobrirChaveUsuariosStorage() {
  if (typeof CHAVE_USUARIOS !== "undefined") {
    return CHAVE_USUARIOS;
  }
  for (let i = 0; i < localStorage.length; i++) {
    const chave = localStorage.key(i);
    if (chave && chave.toLowerCase().includes("usuario")) {
      try {
        const dado = JSON.parse(localStorage.getItem(chave));
        if (Array.isArray(dado)) return chave;
      } catch (e) {
        // ignora
      }
    }
  }
  return CHAVE_USUARIOS_FALLBACK;
}

function obterBaseUsuarios() {
  const chaveUsuarios = descobrirChaveUsuariosStorage();
  let lista = [];

  try {
    const salvo = JSON.parse(localStorage.getItem(chaveUsuarios));
    if (Array.isArray(salvo)) {
      lista = salvo;
    }
  } catch (e) {
    lista = [];
  }

  // Se USUARIOS_PADRAO existir no storage.js e ainda não tiver sido persistido, sincroniza
  if (typeof USUARIOS_PADRAO !== "undefined" && Array.isArray(USUARIOS_PADRAO)) {
    let alterou = false;
    USUARIOS_PADRAO.forEach(function (uPadrao) {
      const existe = lista.some(function (u) {
        return String(u.email || "").toLowerCase() === String(uPadrao.email || "").toLowerCase();
      });
      if (!existe) {
        lista.push(Object.assign({}, uPadrao));
        alterou = true;
      }
    });
    if (alterou) {
      localStorage.setItem(chaveUsuarios, JSON.stringify(lista));
    }
  }

  // Garante o cliente de exemplo caso não haja nenhum cliente cadastrado ainda
  const temAlgumCliente = lista.some(function (u) {
    return u && u.tipo !== "admin" && u.perfil !== "admin";
  });

  if (!temAlgumCliente) {
    lista.push({
      id: "cliente-exemplo",
      nome: "Cliente Exemplo",
      telefone: "(62) 99999-0000",
      email: "cliente@vilaos.com",
      senha: "123",
      tipo: "cliente",
      perfil: "cliente"
    });
    localStorage.setItem(chaveUsuarios, JSON.stringify(lista));
  }

  return lista;
}

function salvarBaseUsuarios(lista) {
  const chaveUsuarios = descobrirChaveUsuariosStorage();
  localStorage.setItem(chaveUsuarios, JSON.stringify(lista));
}

function obterClientesCadastrados() {
  const baseUsuarios = obterBaseUsuarios();
  const manuaisStorage = typeof carregar === "function" ? carregar(CHAVE_CLIENTES_MANUAIS, []) : [];

  const resultado = [];
  const chavesVistas = new Set();

  baseUsuarios.forEach(function (u) {
    if (!u || typeof u !== "object") return;
    if (u.tipo === "admin" || u.perfil === "admin") return;

    const emailNorm = String(u.email || "").trim().toLowerCase();
    const nomeNorm = String(u.nome || "Cliente").trim();
    const chaveUnica = emailNorm || nomeNorm.toLowerCase();

    if (chavesVistas.has(chaveUnica)) return;
    chavesVistas.add(chaveUnica);

    resultado.push({
      id: u.id || emailNorm || Date.now(),
      fonte: "usuario",
      nome: nomeNorm,
      telefone: u.telefone || "—",
      email: u.email || "",
      senha: u.senha || "",
      origem: "cadastrado",
      excluivel: false
    });
  });

  manuaisStorage.forEach(function (m) {
    const emailNorm = String(m.email || "").trim().toLowerCase();
    if (emailNorm && chavesVistas.has(emailNorm)) return;
    if (emailNorm) chavesVistas.add(emailNorm);

    resultado.push({
      id: m.id,
      fonte: "manual",
      nome: m.nome,
      telefone: m.telefone || "—",
      email: m.email || "",
      senha: m.senha || "",
      origem: "cadastrado",
      excluivel: true
    });
  });

  return resultado;
}

function consolidarClientes() {
  const cadastrados = obterClientesCadastrados();
  const agendamentos = typeof CHAVE_AGENDAMENTOS !== "undefined" && typeof carregar === "function"
    ? carregar(CHAVE_AGENDAMENTOS, [])
    : [];
  const mapa = new Map();

  cadastrados.forEach(function (c) {
    const chave = c.email
      ? `email:${c.email.toLowerCase()}`
      : `nome:${c.nome.trim().toLowerCase()}|${normalizarTelefone(c.telefone)}`;

    mapa.set(chave, {
      id: c.id,
      fonte: c.fonte,
      nome: c.nome,
      telefone: c.telefone,
      email: c.email,
      senha: c.senha,
      origem: "cadastrado",
      excluivel: c.excluivel,
      totalAgendamentos: 0,
      concluidos: 0,
      totalGasto: 0
    });
  });

  agendamentos.forEach(function (ag) {
    const emailAg = String(ag.clienteEmail || "").trim().toLowerCase();
    const nomeAg = String(ag.cliente || "Cliente").trim();
    const telAg = String(ag.telefone || "").trim();

    let registro = null;

    for (const item of mapa.values()) {
      const mesmoEmail = emailAg && item.email && item.email.toLowerCase() === emailAg;
      const mesmoNome = item.nome.trim().toLowerCase() === nomeAg.toLowerCase();
      const mesmoTel = normalizarTelefone(telAg) && normalizarTelefone(item.telefone) === normalizarTelefone(telAg);

      if (mesmoEmail || (mesmoNome && (mesmoTel || !telAg || item.telefone === "—"))) {
        registro = item;
        break;
      }
    }

    if (!registro) {
      const chaveAvulso = emailAg
        ? `email:${emailAg}`
        : `nome:${nomeAg.toLowerCase()}|${normalizarTelefone(telAg)}`;

      registro = {
        id: null,
        fonte: "avulso",
        nome: nomeAg,
        telefone: telAg || "—",
        email: ag.clienteEmail || "",
        senha: "",
        origem: "avulso",
        excluivel: false,
        totalAgendamentos: 0,
        concluidos: 0,
        totalGasto: 0
      };
      mapa.set(chaveAvulso, registro);
    }

    if (registro.telefone === "—" && telAg) {
      registro.telefone = telAg;
    }

    if (ag.status !== "Cancelado") {
      registro.totalAgendamentos++;
    }

    if (ag.status === "Concluído") {
      registro.concluidos++;
      registro.totalGasto += Number(ag.valorTotal || 0);
    }
  });

  return Array.from(mapa.values());
}

function inicializarPaginaClientes() {
  const tbody = document.querySelector("#corpo-tabela-clientes");
  const inputBusca = document.querySelector("#filtro-busca-cliente");
  const selectOrigem = document.querySelector("#filtro-origem-cliente");
  const btnLimpar = document.querySelector("#btn-limpar-filtros-cliente");
  const msgVazia = document.querySelector("#mensagem-clientes-vazia");

  const btnToggle = document.querySelector("#btn-toggle-novo-cliente");
  const painel = document.querySelector("#painel-novo-cliente");
  const tituloForm = document.querySelector("#titulo-form-cliente");
  const form = document.querySelector("#form-novo-cliente");
  const btnSalvar = document.querySelector("#btn-salvar-cliente");
  const btnCancelarEdicao = document.querySelector("#btn-cancelar-edicao-cliente");
  const feedback = document.querySelector("#feedback-novo-cliente");

  const inputNome = document.querySelector("#cliente-nome");
  const inputTelefone = document.querySelector("#cliente-telefone");
  const inputEmail = document.querySelector("#cliente-email");
  const inputSenha = document.querySelector("#cliente-senha");

  const elTotal = document.querySelector("#resumo-total-clientes");
  const elCadastrados = document.querySelector("#resumo-clientes-cadastrados");
  const elAtendimentos = document.querySelector("#resumo-atendimentos-clientes");

  let clienteEmEdicao = null;

  function resetarFormularioModoCadastro() {
    clienteEmEdicao = null;
    form.reset();
    feedback.textContent = "";
    if (tituloForm) tituloForm.textContent = "Cadastrar Novo Cliente";
    if (btnSalvar) btnSalvar.textContent = "Salvar Cliente";
    if (btnCancelarEdicao) btnCancelarEdicao.classList.add("oculto");
  }

  function abrirFormularioParaEdicao(cliente) {
    clienteEmEdicao = {
      id: cliente.id,
      fonte: cliente.fonte,
      emailAnterior: cliente.email || "",
      nomeAnterior: cliente.nome || "",
      telefoneAnterior: cliente.telefone || ""
    };

    inputNome.value = cliente.nome || "";
    inputTelefone.value = cliente.telefone && cliente.telefone !== "—" ? cliente.telefone : "";
    if (typeof formatarTelefoneMaximo11Digitos === "function" && inputTelefone.value) {
      inputTelefone.value = formatarTelefoneMaximo11Digitos(inputTelefone.value);
    }
    inputEmail.value = cliente.email || "";
    inputSenha.value = cliente.senha || "";

    feedback.textContent = "";
    if (tituloForm) tituloForm.textContent = `Editar Cliente: ${cliente.nome}`;
    if (btnSalvar) btnSalvar.textContent = "Salvar Alterações";
    if (btnCancelarEdicao) btnCancelarEdicao.classList.remove("oculto");

    painel.classList.remove("oculto");
    btnToggle.textContent = "Fechar Formulário";
    painel.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function atualizarAgendamentosDoCliente(dadosAntigos, dadosNovos) {
    if (typeof CHAVE_AGENDAMENTOS === "undefined" || typeof carregar !== "function") return;
    const agendamentos = carregar(CHAVE_AGENDAMENTOS, []);
    let alterou = false;

    agendamentos.forEach(function (ag) {
      const mesmoEmail = dadosAntigos.emailAnterior && ag.clienteEmail &&
        ag.clienteEmail.toLowerCase() === dadosAntigos.emailAnterior.toLowerCase();
      const mesmoNome = String(ag.cliente || "").trim().toLowerCase() === dadosAntigos.nomeAnterior.trim().toLowerCase();

      if (mesmoEmail || mesmoNome) {
        ag.cliente = dadosNovos.nome;
        ag.telefone = dadosNovos.telefone;
        if (dadosNovos.email) {
          ag.clienteEmail = dadosNovos.email;
        }
        alterou = true;
      }
    });

    if (alterou && typeof salvar === "function") {
      salvar(CHAVE_AGENDAMENTOS, agendamentos);
    }
  }

  if (btnToggle) {
    btnToggle.addEventListener("click", function () {
      const estaOculto = painel.classList.toggle("oculto");
      if (estaOculto) {
        resetarFormularioModoCadastro();
        btnToggle.textContent = "+ Novo Cliente";
      } else {
        btnToggle.textContent = "Fechar Formulário";
      }
    });
  }

  if (btnCancelarEdicao) {
    btnCancelarEdicao.addEventListener("click", function () {
      resetarFormularioModoCadastro();
      painel.classList.add("oculto");
      btnToggle.textContent = "+ Novo Cliente";
    });
  }

  if (form) {
    form.addEventListener("submit", function (evento) {
      evento.preventDefault();

      const nome = inputNome.value.trim();
      const telefone = inputTelefone.value.trim();
      const email = inputEmail.value.trim();
      const senha = inputSenha.value.trim();
      const digitosTelefone = normalizarTelefone(telefone);

      if (!nome || digitosTelefone.length < 10 || digitosTelefone.length > 11) {
        feedback.style.color = "#dc2626";
        feedback.textContent = "Informe o nome e um telefone válido com DDD (10 ou 11 dígitos).";
        return;
      }

      if ((email && !senha) || (!email && senha)) {
        feedback.style.color = "#dc2626";
        feedback.textContent = "Para habilitar o login do cliente, preencha tanto o E-mail quanto a Senha.";
        return;
      }

      // MODO EDIÇÃO
      if (clienteEmEdicao) {
        const baseUsuarios = obterBaseUsuarios();
        let atualizadoEmUsuarios = false;

        for (let i = 0; i < baseUsuarios.length; i++) {
          const u = baseUsuarios[i];
          if (u.tipo === "admin" || u.perfil === "admin") continue;

          const bateId = clienteEmEdicao.id && String(u.id) === String(clienteEmEdicao.id);
          const bateEmail = clienteEmEdicao.emailAnterior &&
            String(u.email || "").toLowerCase() === clienteEmEdicao.emailAnterior.toLowerCase();
          const bateNome = String(u.nome || "").trim().toLowerCase() === clienteEmEdicao.nomeAnterior.trim().toLowerCase();

          if (bateId || bateEmail || bateNome) {
            u.nome = nome;
            u.telefone = telefone;
            if (email) {
              u.email = email;
              u.senha = senha;
            }
            atualizadoEmUsuarios = true;
            break;
          }
        }

        // Se era manual ou avulso e agora recebeu e-mail + senha, promove para usuário de login
        if (!atualizadoEmUsuarios && email && senha) {
          baseUsuarios.push({
            id: clienteEmEdicao.id || Date.now(),
            nome: nome,
            telefone: telefone,
            email: email,
            senha: senha,
            tipo: "cliente",
            perfil: "cliente"
          });
          atualizadoEmUsuarios = true;
        }

        if (atualizadoEmUsuarios) {
          salvarBaseUsuarios(baseUsuarios);
        }

        // Atualiza também na lista manual caso exista lá
        const listaManuais = carregar(CHAVE_CLIENTES_MANUAIS, []);
        const idxManual = listaManuais.findIndex(function (m) {
          return String(m.id) === String(clienteEmEdicao.id) ||
            (clienteEmEdicao.emailAnterior && String(m.email || "").toLowerCase() === clienteEmEdicao.emailAnterior.toLowerCase());
        });

        if (idxManual !== -1) {
          if (atualizadoEmUsuarios) {
            listaManuais.splice(idxManual, 1);
          } else {
            listaManuais[idxManual].nome = nome;
            listaManuais[idxManual].telefone = telefone;
            listaManuais[idxManual].email = email;
            listaManuais[idxManual].senha = senha;
          }
          salvar(CHAVE_CLIENTES_MANUAIS, listaManuais);
        }

        atualizarAgendamentosDoCliente(clienteEmEdicao, { nome, telefone, email });

        resetarFormularioModoCadastro();
        painel.classList.add("oculto");
        btnToggle.textContent = "+ Novo Cliente";
        renderizarTabela();
        return;
      }

      // MODO NOVO CADASTRO
      const existentes = consolidarClientes();
      const duplicado = existentes.some(function (c) {
        const mesmoTel = normalizarTelefone(c.telefone) === digitosTelefone;
        const mesmoEmail = email && c.email && c.email.toLowerCase() === email.toLowerCase();
        return mesmoTel || mesmoEmail;
      });

      if (duplicado) {
        feedback.style.color = "#dc2626";
        feedback.textContent = "Já existe um cliente cadastrado com este telefone ou e-mail.";
        return;
      }

      if (email && senha) {
        const baseUsuarios = obterBaseUsuarios();
        baseUsuarios.push({
          id: Date.now(),
          nome: nome,
          telefone: telefone,
          email: email,
          senha: senha,
          tipo: "cliente",
          perfil: "cliente"
        });
        salvarBaseUsuarios(baseUsuarios);
      } else {
        const listaManuais = carregar(CHAVE_CLIENTES_MANUAIS, []);
        listaManuais.push({
          id: Date.now(),
          nome: nome,
          telefone: telefone,
          email: email,
          senha: senha
        });
        salvar(CHAVE_CLIENTES_MANUAIS, listaManuais);
      }

      resetarFormularioModoCadastro();
      painel.classList.add("oculto");
      btnToggle.textContent = "+ Novo Cliente";
      renderizarTabela();
    });
  }

  function removerClienteManual(id) {
    const lista = carregar(CHAVE_CLIENTES_MANUAIS, []);
    const atualizada = lista.filter(function (c) {
      return Number(c.id) !== Number(id);
    });
    salvar(CHAVE_CLIENTES_MANUAIS, atualizada);
    renderizarTabela();
  }

  function renderizarTabela() {
    const clientes = consolidarClientes();
    const termo = inputBusca ? inputBusca.value.trim().toLowerCase() : "";
    const origemFiltro = selectOrigem ? selectOrigem.value : "todos";

    if (elTotal) elTotal.textContent = clientes.length;
    if (elCadastrados) {
      elCadastrados.textContent = clientes.filter(function (c) {
        return c.origem === "cadastrado";
      }).length;
    }
    if (elAtendimentos) {
      elAtendimentos.textContent = clientes.reduce(function (soma, c) {
        return soma + c.concluidos;
      }, 0);
    }

    tbody.replaceChildren();
    let exibidos = 0;

    clientes.forEach(function (c) {
      if (origemFiltro !== "todos" && c.origem !== origemFiltro) {
        return;
      }

      if (termo) {
        const texto = `${c.nome} ${c.telefone} ${c.email}`.toLowerCase();
        if (!texto.includes(termo)) {
          return;
        }
      }

      exibidos++;
      const tr = document.createElement("tr");

      const badgeTipo = c.origem === "cadastrado"
        ? '<span class="status-badge status-concluido">Cadastrado</span>'
        : '<span class="status-badge status-pendente">Agendamento</span>';

      tr.innerHTML = `
        <td><strong>${c.nome}</strong></td>
        <td>${c.telefone}${c.email ? `<br><small>${c.email}</small>` : ""}</td>
        <td>${c.senha ? `<code>${c.senha}</code>` : "—"}</td>
        <td>${badgeTipo}</td>
        <td>${c.totalAgendamentos} (${c.concluidos} concluído(s))</td>
        <td>R$ ${formatarValorBRL(c.totalGasto)}</td>
        <td class="celula-acoes"></td>
      `;

      const celulaAcoes = tr.querySelector(".celula-acoes");

      const btnEditar = document.createElement("button");
      btnEditar.type = "button";
      btnEditar.textContent = "Editar";
      btnEditar.classList.add("btn-acao", "btn-primario");
      btnEditar.style.padding = "0.35rem 0.65rem";
      btnEditar.style.fontSize = "0.8rem";
      btnEditar.addEventListener("click", function () {
        abrirFormularioParaEdicao(c);
      });
      celulaAcoes.appendChild(btnEditar);

      if (c.excluivel) {
        const btnExcluir = document.createElement("button");
        btnExcluir.type = "button";
        btnExcluir.textContent = "Excluir";
        btnExcluir.classList.add("btn-acao", "btn-cancelar");
        btnExcluir.addEventListener("click", function () {
          removerClienteManual(c.id);
        });
        celulaAcoes.appendChild(btnExcluir);
      }

      tbody.appendChild(tr);
    });

    if (exibidos === 0) {
      msgVazia.classList.remove("oculto");
    } else {
      msgVazia.classList.add("oculto");
    }
  }

  if (inputBusca) inputBusca.addEventListener("input", renderizarTabela);
  if (selectOrigem) selectOrigem.addEventListener("change", renderizarTabela);

  if (btnLimpar) {
    btnLimpar.addEventListener("click", function () {
      if (inputBusca) inputBusca.value = "";
      if (selectOrigem) selectOrigem.value = "todos";
      renderizarTabela();
    });
  }

  renderizarTabela();
}

document.addEventListener("DOMContentLoaded", function () {
  inicializarTema();
  inicializarPaginaClientes();
});