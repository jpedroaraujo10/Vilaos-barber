function formatarMoeda(valor) {
  return Number(valor || 0).toFixed(2).replace(".", ",");
}

function formatarTelefoneMaximo11Digitos(valor) {
  const apenasNumeros = (valor || "").replace(/\D/g, "").slice(0, 11);

  if (apenasNumeros.length === 0) return "";
  if (apenasNumeros.length <= 2) return `(${apenasNumeros}`;
  if (apenasNumeros.length <= 6) {
    return `(${apenasNumeros.slice(0, 2)}) ${apenasNumeros.slice(2)}`;
  }
  if (apenasNumeros.length <= 10) {
    return `(${apenasNumeros.slice(0, 2)}) ${apenasNumeros.slice(2, 6)}-${apenasNumeros.slice(6)}`;
  }
  return `(${apenasNumeros.slice(0, 2)}) ${apenasNumeros.slice(2, 7)}-${apenasNumeros.slice(7, 11)}`;
}

function aplicarBloqueioTelefoneGlobal() {
  const camposTelefone = document.querySelectorAll(
    'input[type="tel"], input[id*="telefone"], input[name*="telefone"], input[placeholder*="9999"]'
  );

  camposTelefone.forEach(function (campo) {
    campo.setAttribute("maxlength", "15");
    campo.setAttribute("inputmode", "numeric");

    if (campo.value) {
      campo.value = formatarTelefoneMaximo11Digitos(campo.value);
    }

    campo.addEventListener("input", function () {
      campo.value = formatarTelefoneMaximo11Digitos(campo.value);
    });
  });
}

function destacarAsteriscosObrigatorios() {
  const labels = document.querySelectorAll("label");
  labels.forEach(function (label) {
    if (label.querySelector(".asterisco-obrigatorio")) return;
    if (label.textContent.includes("*")) {
      label.innerHTML = label.innerHTML.replace(
        /\*/g,
        '<span class="asterisco-obrigatorio">*</span>'
      );
    }
  });
}

function preencherSelectsBarbeirosDinamicos() {
  const selectsBarbeiro = document.querySelectorAll(
    "#filtro-barbeiro, #admin-profissional, #select-profissional"
  );
  if (selectsBarbeiro.length === 0) return;

  let barbeiros = [];
  try {
    barbeiros = JSON.parse(localStorage.getItem("vilaos_barbeiros_v1")) || [];
  } catch (e) {
    barbeiros = [];
  }

  if (barbeiros.length === 0) {
    barbeiros = [
      { id: 1, nome: "Barbeiro Marcos", status: "Ativo" },
      { id: 2, nome: "Barbeiro Lucas", status: "Ativo" },
      { id: 3, nome: "Barbeiro Rafael", status: "Ativo" }
    ];
  }

  selectsBarbeiro.forEach(function (select) {
    const ehFiltro = select.id === "filtro-barbeiro";
    const ehTelaCliente = select.id === "select-profissional";
    const valorAtual = select.value;

    select.replaceChildren();

    if (ehFiltro) {
      const optTodos = document.createElement("option");
      optTodos.value = "todos";
      optTodos.textContent = "Todos os barbeiros";
      select.appendChild(optTodos);
    } else if (ehTelaCliente) {
      const optPlaceholder = document.createElement("option");
      optPlaceholder.value = "";
      optPlaceholder.textContent = "Selecione um barbeiro";
      select.appendChild(optPlaceholder);
    }

    barbeiros.forEach(function (b) {
      if (!ehFiltro && b.status === "Inativo") return;
      const opt = document.createElement("option");
      opt.value = b.nome;
      opt.textContent = b.nome;
      select.appendChild(opt);
    });

    if (valorAtual && Array.from(select.options).some(o => o.value === valorAtual)) {
      select.value = valorAtual;
    }
  });
}

function obterHorariosOcupadosBarbeiro(barbeiro, dataISO) {
  if (!barbeiro || !dataISO) return [];

  let agendamentos = [];
  try {
    const chave = typeof CHAVE_AGENDAMENTOS !== "undefined" ? CHAVE_AGENDAMENTOS : "vilaos_agendamentos_v1";
    agendamentos = JSON.parse(localStorage.getItem(chave)) || [];
  } catch (e) {
    agendamentos = [];
  }

  return agendamentos
    .filter(function (ag) {
      const nomeProf = String(ag.barbeiro || ag.profissional || "").trim().toLowerCase();
      return (
        ag.status !== "Cancelado" &&
        nomeProf === String(barbeiro).trim().toLowerCase() &&
        String(ag.data || "").trim() === String(dataISO).trim()
      );
    })
    .map(function (ag) {
      return String(ag.hora || "").trim();
    });
}

function atualizarOpcoesHorarioDisponiveis(selectBarbeiro, inputData, selectHora) {
  if (!selectBarbeiro || !inputData || !selectHora) return;

  const ocupados = obterHorariosOcupadosBarbeiro(selectBarbeiro.value, inputData.value);

  Array.from(selectHora.options).forEach(function (opt) {
    if (!opt.value) return;

    const horaBase = opt.dataset.horaOriginal || opt.value;
    opt.dataset.horaOriginal = horaBase;

    if (ocupados.includes(horaBase)) {
      opt.disabled = true;
      opt.textContent = `${horaBase} (Ocupado)`;
      if (selectHora.value === horaBase) {
        selectHora.value = "";
      }
    } else {
      opt.disabled = false;
      opt.textContent = horaBase;
    }
  });
}

function sincronizarBloqueioHorariosDinamico() {
  // 1. Vincula os campos da tela do Administrador (agendamentos.html)
  const adminBarbeiro = document.querySelector("#admin-profissional");
  const adminData = document.querySelector("#admin-data");
  const adminHora = document.querySelector("#admin-hora");

  if (adminBarbeiro && adminData && adminHora) {
    const atualizarAdmin = () => atualizarOpcoesHorarioDisponiveis(adminBarbeiro, adminData, adminHora);
    adminBarbeiro.addEventListener("change", atualizarAdmin);
    adminData.addEventListener("change", atualizarAdmin);
    atualizarAdmin();
  }

  // 2. Vincula os campos da tela do Cliente (agendar.html)
  const clienteBarbeiro = document.querySelector("#select-profissional");
  const clienteData = document.querySelector("#data-agendamento");
  const clienteHora = document.querySelector("#hora-agendamento");

  if (clienteBarbeiro && clienteData && clienteHora) {
    const atualizarCliente = () => atualizarOpcoesHorarioDisponiveis(clienteBarbeiro, clienteData, clienteHora);
    clienteBarbeiro.addEventListener("change", atualizarCliente);
    clienteData.addEventListener("change", atualizarCliente);
    atualizarCliente();
  }
}

function inicializarTema() {
  const botao = document.querySelector("#btn-tema");
  const linkAuth = document.getElementById("link-auth");
  const usuario = typeof obterUsuarioLogado === "function" ? obterUsuarioLogado() : null;
  const ehAdmin = usuario && (usuario.perfil === "admin" || usuario.tipo === "admin");

  if (ehAdmin) {
    const listaMenu = document.querySelector("nav.menu ul") || document.querySelector("nav ul");
    const linkServicos = listaMenu ? listaMenu.querySelector('a[href="servicos.html"]') : null;

    if (linkServicos && linkServicos.parentElement && !linkServicos.parentElement.querySelector(".submenu-lateral")) {
      const pathAtual = window.location.pathname;
      const naPaginaServicos = pathAtual.endsWith("servicos.html");
      const naAbaCategorias = naPaginaServicos && window.location.hash === "#categorias";
      const naPaginaBarbeiros = pathAtual.endsWith("barbeiros.html");
      const naPaginaUsuarios = pathAtual.endsWith("usuarios.html") || pathAtual.endsWith("clientes.html");
      const grupoAtivo = naPaginaServicos || naPaginaBarbeiros || naPaginaUsuarios;

      linkServicos.classList.remove("ativo");
      linkServicos.style.display = "flex";
      linkServicos.style.justifyContent = "space-between";
      linkServicos.style.alignItems = "center";

      const spanTexto = document.createElement("span");
      spanTexto.textContent = "Cadastros";

      const spanSeta = document.createElement("span");
      spanSeta.textContent = grupoAtivo ? "▾" : "▸";
      spanSeta.style.fontSize = "0.85rem";

      linkServicos.replaceChildren(spanTexto, spanSeta);

      const subUl = document.createElement("ul");
      subUl.classList.add("submenu-lateral");
      subUl.style.display = grupoAtivo ? "flex" : "none";

      const subitens = [
        { texto: "Catálogo de Serviços", href: "servicos.html", ativo: naPaginaServicos && !naAbaCategorias },
        { texto: "Categorias de Serviços", href: "servicos.html#categorias", ativo: naAbaCategorias },
        { texto: "Barbeiros", href: "barbeiros.html", ativo: naPaginaBarbeiros },
        { texto: "Usuários (Adm/Clientes)", href: "usuarios.html", ativo: naPaginaUsuarios }
      ];

      subitens.forEach(function (item) {
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = item.href;
        a.textContent = item.texto;
        if (item.ativo) a.classList.add("ativo");
        li.appendChild(a);
        subUl.appendChild(li);
      });

      linkServicos.parentElement.appendChild(subUl);

      linkServicos.addEventListener("click", function (evento) {
        evento.preventDefault();
        const estaAberto = subUl.style.display === "flex";
        subUl.style.display = estaAberto ? "none" : "flex";
        spanSeta.textContent = estaAberto ? "▸" : "▾";
      });
    }

    // Remove links avulsos antigos do menu principal se existirem no HTML
    if (listaMenu) {
      ['a[href="clientes.html"]', 'a[href="usuarios.html"]', 'a[href="barbeiros.html"]'].forEach(function (seletor) {
        const linkSolto = listaMenu.querySelector(`:scope > li > ${seletor}`);
        if (linkSolto && linkSolto.parentElement) {
          linkSolto.parentElement.remove();
        }
      });
    }

    // coloca o link de relatorios no menu, só pro admin
    // assim nao precisa mexer no menu de todas as paginas
    // o if de baixo evita duplicar o link na propria tela de relatorios que ja tem ele no html
    if (listaMenu && !listaMenu.querySelector('a[href="relatorios.html"]')) {
      const itemRelatorios = document.createElement("li");
      const linkRelatorios = document.createElement("a");
      linkRelatorios.href = "relatorios.html";
      linkRelatorios.textContent = "Relatórios";
      // coloca antes do link de sair pra ficar no mesmo lugar em todas as telas
      const linkSair = listaMenu.querySelector("#link-auth");
      itemRelatorios.appendChild(linkRelatorios);
      listaMenu.insertBefore(itemRelatorios, linkSair ? linkSair.closest("li") : null);
    }
  }

  const linksMenu = document.querySelectorAll("nav a");
  linksMenu.forEach(function (link) {
    const destino = link.getAttribute("href");
    const itemLista = link.closest("li");
    // relatorios entrou aqui pra cliente e visitante nao verem o link
    const rotasAdmin = ["servicos.html", "clientes.html", "usuarios.html", "barbeiros.html", "relatorios.html"];

    if (!usuario) {
      if (rotasAdmin.includes(destino) || destino === "agendar.html" || destino === "agendamentos.html") {
        if (itemLista) itemLista.style.display = "none";
        else link.style.display = "none";
      }
    } else if (!ehAdmin) {
      if (rotasAdmin.includes(destino)) {
        if (itemLista) itemLista.style.display = "none";
        else link.style.display = "none";
      }
    } else {
      if (destino === "agendar.html") {
        if (itemLista) itemLista.style.display = "none";
        else link.style.display = "none";
      }
      if (destino === "agendamentos.html") {
        link.textContent = "Agendamentos";
      }
    }
  });

  if (linkAuth && usuario) {
    linkAuth.textContent = `Sair (${usuario.nome.split(" ")[0]})`;
    linkAuth.href = "#";
    linkAuth.addEventListener("click", function (evento) {
      evento.preventDefault();
      if (typeof sairUsuario === "function") sairUsuario();
      else if (typeof sair === "function") sair();
      window.location.href = "login.html";
    });
  }

  function atualizarTextoBotao(escuroAtivo) {
    if (!botao) return;
    botao.textContent = escuroAtivo ? "☀️ Claro" : "🌙 Escuro";
  }

  const temaSalvo = typeof CHAVE_TEMA !== "undefined" ? localStorage.getItem(CHAVE_TEMA) : localStorage.getItem("vilaos_tema");
  const comecaEscuro = temaSalvo === "escuro";

  if (comecaEscuro) document.body.classList.add("escuro");
  atualizarTextoBotao(comecaEscuro);

  if (botao) {
    botao.addEventListener("click", function () {
      document.body.classList.toggle("escuro");
      const ativo = document.body.classList.contains("escuro");
      const chave = typeof CHAVE_TEMA !== "undefined" ? CHAVE_TEMA : "vilaos_tema";
      localStorage.setItem(chave, ativo ? "escuro" : "claro");
      atualizarTextoBotao(ativo);
    });
  }

  preencherSelectsBarbeirosDinamicos();
  sincronizarBloqueioHorariosDinamico();
  aplicarBloqueioTelefoneGlobal();
  destacarAsteriscosObrigatorios();
}
