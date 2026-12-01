// Intercepta cliques em qualquer botão/link de agendamento antes mesmo do navegador navegar
document.addEventListener("click", function (evento) {
  const usuario = typeof obterUsuarioLogado === "function" ? obterUsuarioLogado() : null;
  if (usuario) return; // Se estiver logado, mantém o comportamento normal

  const alvo = evento.target.closest("a, button");
  if (!alvo) return;

  const texto = alvo.textContent.trim().toLowerCase();
  const href = (alvo.getAttribute("href") || "").toLowerCase();
  const onclickAttr = (alvo.getAttribute("onclick") || "").toLowerCase();

  if (
    texto.includes("agendar") ||
    href.includes("agendar") ||
    onclickAttr.includes("agendar")
  ) {
    evento.preventDefault();
    evento.stopImmediatePropagation();
    window.location.href = "login.html";
  }
}, true);

// Atualiza o link do menu lateral conforme o usuário logado
function atualizarMenuAuth() {
  const linkAuth = document.querySelector("#link-auth");
  if (!linkAuth) return;

  const usuario = obterUsuarioLogado();
  if (usuario) {
    const primeiroNome = usuario.nome.split(" ")[0];
    linkAuth.textContent = `Sair (${primeiroNome})`;
    linkAuth.href = "#";
    linkAuth.addEventListener("click", function (evento) {
      evento.preventDefault();
      if (typeof sairUsuario === "function") {
        sairUsuario();
      } else if (typeof sair === "function") {
        sair();
      }
      window.location.href = "login.html";
    });
  } else {
    linkAuth.textContent = "Entrar";
    linkAuth.href = "login.html";
  }
}

// Criação dinâmica de elementos no DOM com createElement
function criarCardServico(servico) {
  const usuario = obterUsuarioLogado();
  const destino = usuario ? "agendar.html" : "login.html";

  const card = document.createElement("article");
  card.classList.add("card");

  card.innerHTML = `
    <span class="badge-categoria">${servico.categoria}</span>
    <h3>${servico.nome}</h3>
    <p>${servico.descricao}</p>
    <p class="preco-card">R$ ${formatarMoeda(servico.preco)} (${servico.duracao} min)</p>
    <a href="${destino}" class="btn-primario">Agendar</a>
  `;

  return card;
}

function inicializarHome() {
  const usuario = obterUsuarioLogado();
  const ehAdmin = usuario && (usuario.perfil === "admin" || usuario.tipo === "admin");

  // Oculta o botão "Ver Serviços" do banner para visitantes sem login e clientes
  if (!ehAdmin) {
    const btnVerServicos = document.querySelector('.acoes-hero a[href="servicos.html"]');
    if (btnVerServicos) {
      btnVerServicos.style.display = "none";
    }
  }

  // Ajusta o atributo href dos links de agendamento na tela inicial se não estiver logado
  if (!usuario) {
    const linksAgendar = document.querySelectorAll('a[href="agendar.html"]');
    linksAgendar.forEach(function (link) {
      link.setAttribute("href", "login.html");
    });
  }

  // Obtém a data atual no formato local YYYY-MM-DD
  const hoje = new Date();
  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, "0");
  const dia = String(hoje.getDate()).padStart(2, "0");
  const hojeISO = `${ano}-${mes}-${dia}`;

  const todosAgendamentos = carregar(CHAVE_AGENDAMENTOS, []);
  const elTotal = document.querySelector("#total-agendamentos");
  const elPendentes = document.querySelector("#total-pendentes");
  const elConcluidos = document.querySelector("#total-concluidos");

  if (ehAdmin) {
    // Administrador: exibe todos os agendamentos e mantém os 3 cards (Total, Pendentes, Concluídos)
    let pendentes = 0;
    let concluidos = 0;

    for (let i = 0; i < todosAgendamentos.length; i++) {
      if (todosAgendamentos[i].status === "Pendente") {
        pendentes++;
      } else if (todosAgendamentos[i].status === "Concluído") {
        concluidos++;
      }
    }

    elTotal.textContent = todosAgendamentos.length;
    elPendentes.textContent = pendentes;
    elConcluidos.textContent = concluidos;
  } else {
    // Sem login ou Cliente: mostra apenas quantos cortes estão marcados na barbearia hoje
    let marcadosHoje = 0;
    for (let i = 0; i < todosAgendamentos.length; i++) {
      const item = todosAgendamentos[i];
      if (item.data === hojeISO && item.status !== "Cancelado") {
        marcadosHoje++;
      }
    }

    const cardTotal = elTotal.closest(".card");
    const tituloCard = cardTotal.querySelector("h3");
    if (tituloCard) {
      tituloCard.textContent = "Marcados Hoje";
    }
    elTotal.textContent = marcadosHoje;

    // Oculta os cards de Pendentes e Concluídos
    if (elPendentes) elPendentes.closest(".card").style.display = "none";
    if (elConcluidos) elConcluidos.closest(".card").style.display = "none";
  }

  const container = document.querySelector("#lista-destaques");
  container.replaceChildren();

  for (const servico of SERVICOS) {
    if (servico.destaque) {
      container.appendChild(criarCardServico(servico));
    }
  }
}

document.addEventListener("DOMContentLoaded", function () {
  inicializarTema();
  atualizarMenuAuth();
  inicializarHome();
});