function criarCardServico(servico) {
  const card = document.createElement("article");
  card.classList.add("card");
  card.style.display = "flex";
  card.style.flexDirection = "column";
  card.style.justifyContent = "space-between";

  const blocoImagem = servico.imagem
    ? `<img src="${servico.imagem}" alt="${servico.nome}" class="card-servico-img">`
    : "";

  card.innerHTML = `
    <div>
      ${blocoImagem}
      <span class="badge-categoria">${servico.categoria}</span>
      <h3>${servico.nome}</h3>
      <p style="color: var(--cor-texto-suave); margin-top: 0.4rem;">${servico.descricao}</p>
    </div>
    <div style="margin-top: 1rem;">
      <p class="preco-card">R$ ${formatarMoeda(servico.preco)} <small style="font-weight: normal; font-size: 0.85rem;">• ${servico.duracao} min</small></p>
      <a href="agendar.html?servico=${servico.id}" class="btn-outline">Agendar</a>
    </div>
  `;

  return card;
}

function obterDataHojeISO() {
  const agora = new Date();
  const ano = agora.getFullYear();
  const mes = String(agora.getMonth() + 1).padStart(2, "0");
  const dia = String(agora.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

function normalizarDataParaISO(dataStr) {
  if (!dataStr) return "";
  const limpo = String(dataStr).trim().split("T")[0];
  if (/^\d{4}-\d{2}-\d{2}$/.test(limpo)) {
    return limpo;
  }
  const br = limpo.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (br) {
    return `${br[3]}-${br[2]}-${br[1]}`;
  }
  return limpo;
}

function atualizarMenuLateral(usuario, ehAdmin) {
  const linkAuth = document.querySelector("#link-auth");
  const linkClientes = document.querySelector("#link-clientes");

  if (linkClientes) {
    linkClientes.parentElement.style.display = ehAdmin ? "" : "none";
  }

  if (linkAuth && usuario) {
    const rotuloPerfil = ehAdmin ? "Administrador" : (usuario.nome || "Cliente");
    linkAuth.textContent = `Sair (${rotuloPerfil})`;
    linkAuth.href = "#";
    linkAuth.addEventListener("click", function (e) {
      e.preventDefault();
      if (typeof sairUsuario === "function") {
        sairUsuario();
      } else {
        localStorage.removeItem("vilaos_barber_sessao");
      }
      window.location.href = "login.html";
    });
  }
}

function inicializarHome() {
  const usuario = typeof obterUsuarioLogado === "function" ? obterUsuarioLogado() : null;
  const ehAdmin = Boolean(
    usuario && (
      usuario.tipo === "admin" ||
      usuario.perfil === "admin" ||
      String(usuario.email || "").toLowerCase() === "admin@vilaos.com"
    )
  );

  atualizarMenuLateral(usuario, ehAdmin);

  const elTotal = document.querySelector("#total-agendamentos");
  const elPendentes = document.querySelector("#total-pendentes");
  const elConcluidos = document.querySelector("#total-concluidos");
  const secaoResumo = elTotal ? elTotal.closest("section") : null;
  const subtituloHero = document.querySelector(".hero p");
  const acoesHero = document.querySelector(".acoes-hero");

  if (!ehAdmin) {
    if (secaoResumo) {
      secaoResumo.classList.add("oculto");
    }

    if (subtituloHero) {
      subtituloHero.textContent = "Escolha seu corte ou barba, selecione seu barbeiro preferido e agende seu horário.";
    }

    if (acoesHero) {
      acoesHero.innerHTML = `
        <a href="agendar.html" class="btn-primario">Agendar Horário</a>
        <a href="agendamentos.html" class="btn-outline">Meus Agendamentos</a>
      `;
    }
  } else {
    if (secaoResumo) {
      secaoResumo.classList.remove("oculto");
    }

    const hojeISO = obterDataHojeISO();
    const todosAgendamentos = typeof obterListaAgendamentos === "function"
      ? obterListaAgendamentos()
      : (typeof AGENDAMENTOS !== "undefined" ? AGENDAMENTOS : []);

    const normalizar = function (texto) {
      return String(texto || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim()
        .toLowerCase();
    };

    const agendamentosHoje = todosAgendamentos.filter(function (a) {
      const dataAg = normalizarDataParaISO(a.data || a.dataAgendamento);
      return dataAg === hojeISO && normalizar(a.status) !== "cancelado";
    });

    const total = agendamentosHoje.length;
    const pendentes = agendamentosHoje.filter(function (a) {
      const st = normalizar(a.status);
      return st === "pendente" || st === "agendado" || st === "confirmado" || st === "";
    }).length;
    const concluidos = agendamentosHoje.filter(function (a) {
      const st = normalizar(a.status);
      return st === "concluido" || st === "finalizado";
    }).length;

    if (elTotal) elTotal.textContent = total;
    if (elPendentes) elPendentes.textContent = pendentes;
    if (elConcluidos) elConcluidos.textContent = concluidos;
  }

  const container = document.querySelector("#lista-destaques");
  if (!container) return;
  container.replaceChildren();

  const listaServicos = typeof obterListaServicos === "function" ? obterListaServicos() : SERVICOS;
  const destaques = listaServicos.filter(function (servico) {
    return servico.destaque !== false;
  });

  const paraExibir = destaques.length > 0 ? destaques : listaServicos;

  for (const servico of paraExibir) {
    container.appendChild(criarCardServico(servico));
  }
}

document.addEventListener("DOMContentLoaded", function () {
  if (typeof inicializarTema === "function") {
    inicializarTema();
  }
  inicializarHome();
});