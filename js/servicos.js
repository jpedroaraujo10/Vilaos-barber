const usuarioLogado = obterUsuarioLogado();
const ehAdmin = usuarioLogado && (usuarioLogado.tipo === "admin" || usuarioLogado.perfil === "admin");

if (!ehAdmin) {
  window.location.href = usuarioLogado ? "index.html" : "login.html";
}

function preencherSelectsCategorias() {
  const categorias = obterListaCategorias();
  const filtroCategoria = document.querySelector("#filtro-categoria-servico");
  const selectCadastro = document.querySelector("#servico-categoria");

  if (filtroCategoria) {
    const valorAtual = filtroCategoria.value || "todas";
    filtroCategoria.replaceChildren();

    const optTodas = document.createElement("option");
    optTodas.value = "todas";
    optTodas.textContent = "Todas as categorias";
    filtroCategoria.appendChild(optTodas);

    categorias.forEach(function (cat) {
      const opt = document.createElement("option");
      opt.value = cat;
      opt.textContent = cat;
      filtroCategoria.appendChild(opt);
    });

    filtroCategoria.value = categorias.includes(valorAtual) ? valorAtual : "todas";
  }

  if (selectCadastro) {
    selectCadastro.replaceChildren();
    categorias.forEach(function (cat) {
      const opt = document.createElement("option");
      opt.value = cat;
      opt.textContent = cat;
      selectCadastro.appendChild(opt);
    });
  }
}

function atualizarVisaoSubmenu() {
  const secaoCatalogo = document.querySelector("#secao-catalogo-servicos");
  const secaoCategorias = document.querySelector("#secao-categorias-servicos");
  const linkCatalogo = document.querySelector('.submenu-lateral a[href="servicos.html"]');
  const linkCategorias = document.querySelector('.submenu-lateral a[href="servicos.html#categorias"]');
  const mostrarCategorias = window.location.hash === "#categorias";

  if (secaoCatalogo && secaoCategorias) {
    secaoCatalogo.classList.toggle("oculto", mostrarCategorias);
    secaoCategorias.classList.toggle("oculto", !mostrarCategorias);
  }

  if (linkCatalogo && linkCategorias) {
    linkCatalogo.classList.toggle("ativo", !mostrarCategorias);
    linkCategorias.classList.toggle("ativo", mostrarCategorias);
  }
}

function inicializarCategorias(renderizarServicos) {
  const formCategoria = document.querySelector("#form-nova-categoria");
  const inputCategoria = document.querySelector("#input-nova-categoria");
  const tbodyCategorias = document.querySelector("#corpo-tabela-categorias");
  const feedback = document.querySelector("#feedback-categoria");

  function renderizarTabelaCategorias() {
    const categorias = obterListaCategorias();
    const servicos = obterListaServicos();
    tbodyCategorias.replaceChildren();

    categorias.forEach(function (cat) {
      const qtdServicos = servicos.filter(function (s) {
        return s.categoria === cat;
      }).length;

      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td><strong>${cat}</strong></td>
        <td>${qtdServicos} serviço(s)</td>
        <td class="celula-acoes"></td>
      `;

      const celulaAcoes = tr.querySelector(".celula-acoes");

      if (qtdServicos > 0) {
        celulaAcoes.textContent = "Em uso";
      } else {
        const btnExcluir = document.createElement("button");
        btnExcluir.type = "button";
        btnExcluir.textContent = "Excluir";
        btnExcluir.classList.add("btn-acao", "btn-cancelar");
        btnExcluir.addEventListener("click", function () {
          const atualizadas = obterListaCategorias().filter(function (item) {
            return item !== cat;
          });
          salvarListaCategorias(atualizadas);
          preencherSelectsCategorias();
          renderizarTabelaCategorias();
          renderizarServicos();
        });
        celulaAcoes.appendChild(btnExcluir);
      }

      tbodyCategorias.appendChild(tr);
    });
  }

  if (formCategoria) {
    formCategoria.addEventListener("submit", function (evento) {
      evento.preventDefault();
      const nome = inputCategoria.value.trim();
      if (!nome) return;

      const categorias = obterListaCategorias();
      const jaExiste = categorias.some(function (c) {
        return c.toLowerCase() === nome.toLowerCase();
      });

      if (jaExiste) {
        feedback.style.color = "#dc2626";
        feedback.textContent = `A categoria "${nome}" já está cadastrada.`;
        return;
      }

      categorias.push(nome);
      salvarListaCategorias(categorias);
      inputCategoria.value = "";
      feedback.style.color = "#16a34a";
      feedback.textContent = `Categoria "${nome}" adicionada com sucesso!`;

      preencherSelectsCategorias();
      renderizarTabelaCategorias();
    });
  }

  renderizarTabelaCategorias();
  return renderizarTabelaCategorias;
}

function inicializarCadastroServico(renderizarServicos, renderizarTabelaCategorias) {
  const btnToggle = document.querySelector("#btn-toggle-novo-servico");
  const painel = document.querySelector("#painel-novo-servico");
  const form = document.querySelector("#form-novo-servico");
  const feedback = document.querySelector("#feedback-novo-servico");

  if (!btnToggle || !painel || !form) return;

  btnToggle.classList.remove("oculto");

  btnToggle.addEventListener("click", function () {
    const estaOculto = painel.classList.toggle("oculto");
    btnToggle.textContent = estaOculto ? "+ Novo Serviço" : "Fechar Formulário";
    if (!estaOculto && feedback) {
      feedback.textContent = "";
    }
  });

  form.addEventListener("submit", function (evento) {
    evento.preventDefault();

    const nome = document.querySelector("#servico-nome").value.trim();
    const categoria = document.querySelector("#servico-categoria").value;
    const precoTexto = document.querySelector("#servico-preco").value.trim().replace(",", ".");
    const duracaoTexto = document.querySelector("#servico-duracao").value.trim();
    const descricao = document.querySelector("#servico-descricao").value.trim();

    const preco = parseFloat(precoTexto);
    const duracao = parseInt(duracaoTexto, 10);

    if (!nome || isNaN(preco) || preco <= 0 || isNaN(duracao) || duracao <= 0) {
      feedback.style.color = "#dc2626";
      feedback.textContent = "Informe um valor e uma duração válidos (ex.: 50,00 e 40).";
      return;
    }

    const listaAtual = obterListaServicos();
    const novoServico = {
      id: Date.now(),
      nome: nome,
      categoria: categoria,
      preco: preco,
      duracao: duracao,
      descricao: descricao
    };

    listaAtual.push(novoServico);
    salvarListaServicos(listaAtual);

    form.reset();
    feedback.textContent = "";
    painel.classList.add("oculto");
    btnToggle.textContent = "+ Novo Serviço";
    renderizarServicos();
    if (renderizarTabelaCategorias) renderizarTabelaCategorias();
  });
}

function inicializarPaginaServicos() {
  const containerCards = document.querySelector("#lista-servicos");
  const inputBusca = document.querySelector("#filtro-busca-servico");
  const selectCategoria = document.querySelector("#filtro-categoria-servico");
  const msgVazia = document.querySelector("#mensagem-servicos-vazia");

  preencherSelectsCategorias();

  let renderizarTabelaCategorias = null;

  function removerServico(id) {
    const listaAtual = obterListaServicos();
    const filtrada = listaAtual.filter(function (s) {
      return Number(s.id) !== Number(id);
    });
    salvarListaServicos(filtrada);
    renderizarServicos();
    if (renderizarTabelaCategorias) renderizarTabelaCategorias();
  }

  function renderizarServicos() {
    const lista = obterListaServicos();
    const termo = inputBusca ? inputBusca.value.trim().toLowerCase() : "";
    const categoria = selectCategoria ? selectCategoria.value : "todas";
    let exibidos = 0;

    containerCards.replaceChildren();

    for (let i = 0; i < lista.length; i++) {
      const s = lista[i];

      if (categoria !== "todas" && s.categoria !== categoria) {
        continue;
      }

      if (termo) {
        const texto = `${s.nome} ${s.descricao} ${s.categoria}`.toLowerCase();
        if (!texto.includes(termo)) {
          continue;
        }
      }

      exibidos++;
      const card = document.createElement("article");
      card.classList.add("card");
      card.style.display = "flex";
      card.style.flexDirection = "column";
      card.style.justifyContent = "space-between";

      card.innerHTML = `
        <div>
          <span class="badge-categoria">${s.categoria}</span>
          <h3>${s.nome}</h3>
          <p style="color: var(--cor-texto-suave); margin-top: 0.4rem;">${s.descricao}</p>
        </div>
        <div style="margin-top: 1rem;">
          <p class="preco-card">R$ ${formatarMoeda(s.preco)} <small style="font-weight: normal; font-size: 0.85rem;">• ${s.duracao} min</small></p>
          <button type="button" class="btn-acao btn-cancelar" data-id="${s.id}">Excluir Serviço</button>
        </div>
      `;

      const btnExcluir = card.querySelector("button[data-id]");
      btnExcluir.addEventListener("click", function () {
        removerServico(s.id);
      });

      containerCards.appendChild(card);
    }

    if (exibidos === 0) {
      msgVazia.classList.remove("oculto");
    } else {
      msgVazia.classList.add("oculto");
    }
  }

  renderizarTabelaCategorias = inicializarCategorias(renderizarServicos);
  inicializarCadastroServico(renderizarServicos, renderizarTabelaCategorias);

  if (inputBusca) inputBusca.addEventListener("input", renderizarServicos);
  if (selectCategoria) selectCategoria.addEventListener("change", renderizarServicos);

  window.addEventListener("hashchange", atualizarVisaoSubmenu);
  atualizarVisaoSubmenu();
  renderizarServicos();
}

document.addEventListener("DOMContentLoaded", function () {
  inicializarTema();
  inicializarPaginaServicos();
});