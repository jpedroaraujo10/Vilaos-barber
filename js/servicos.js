const usuarioLogado = obterUsuarioLogado();
const ehAdmin = usuarioLogado && (usuarioLogado.tipo === "admin" || usuarioLogado.perfil === "admin");

if (!ehAdmin) {
  window.location.href = usuarioLogado ? "index.html" : "login.html";
}

function processarImagemServico(arquivo, callback) {
  if (!arquivo) {
    callback("");
    return;
  }

  const leitor = new FileReader();
  leitor.onload = function (evento) {
    const img = new Image();
    img.onload = function () {
      const canvas = document.createElement("canvas");
      const larguraMax = 450;
      const escala = img.width > larguraMax ? larguraMax / img.width : 1;

      canvas.width = img.width * escala;
      canvas.height = img.height * escala;

      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      const base64Compacto = canvas.toDataURL("image/jpeg", 0.8);
      callback(base64Compacto);
    };
    img.src = evento.target.result;
  };
  leitor.readAsDataURL(arquivo);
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
  const tituloForm = document.querySelector("#titulo-form-servico");
  const btnSalvar = document.querySelector("#btn-salvar-servico");
  const feedback = document.querySelector("#feedback-novo-servico");

  const btnEscolherImagem = document.querySelector("#btn-escolher-imagem-servico");
  const btnRemoverImagem = document.querySelector("#btn-remover-imagem-servico");
  const inputArquivo = document.querySelector("#servico-imagem-arquivo");
  const inputBase64 = document.querySelector("#servico-imagem-base64");
  const textoNomeArquivo = document.querySelector("#nome-arquivo-imagem-servico");
  const imgPreview = document.querySelector("#preview-servico-imagem");
  const checkDestaque = document.querySelector("#servico-destaque");

  let idEmEdicao = null;

  if (!btnToggle || !painel || !form) return null;

  btnToggle.classList.remove("oculto");

  function exibirPreviaImagem(src, nomeTexto) {
    if (inputBase64) inputBase64.value = src;
    if (textoNomeArquivo) textoNomeArquivo.textContent = nomeTexto;
    if (btnRemoverImagem) {
      btnRemoverImagem.classList.remove("oculto");
      btnRemoverImagem.style.display = "inline-block";
    }
    if (imgPreview) {
      imgPreview.src = src;
      imgPreview.classList.remove("oculto");
      imgPreview.style.display = "block";
    }
  }

  function limparImagemSelecionada() {
    if (inputArquivo) inputArquivo.value = "";
    if (inputBase64) inputBase64.value = "";
    if (textoNomeArquivo) textoNomeArquivo.textContent = "Nenhuma imagem selecionada";
    if (btnRemoverImagem) {
      btnRemoverImagem.classList.add("oculto");
      btnRemoverImagem.style.display = "none";
    }
    if (imgPreview) {
      imgPreview.src = "";
      imgPreview.classList.add("oculto");
      imgPreview.style.display = "none";
    }
  }

  function resetarModoCadastro() {
    idEmEdicao = null;
    form.reset();
    limparImagemSelecionada();
    if (checkDestaque) checkDestaque.checked = true;
    if (feedback) feedback.textContent = "";
    if (tituloForm) tituloForm.textContent = "Cadastrar Novo Serviço";
    if (btnSalvar) btnSalvar.textContent = "Salvar Serviço";
  }

  function abrirEdicaoServico(servico) {
    idEmEdicao = servico.id;
    if (feedback) feedback.textContent = "";
    if (tituloForm) tituloForm.textContent = `Editar Serviço: ${servico.nome}`;
    if (btnSalvar) btnSalvar.textContent = "Salvar Alterações";

    document.querySelector("#servico-nome").value = servico.nome || "";
    const selectCat = document.querySelector("#servico-categoria");
    if (selectCat) {
      if (!Array.from(selectCat.options).some(o => o.value === servico.categoria) && servico.categoria) {
        const opt = document.createElement("option");
        opt.value = servico.categoria;
        opt.textContent = servico.categoria;
        selectCat.appendChild(opt);
      }
      selectCat.value = servico.categoria || "";
    }
    document.querySelector("#servico-preco").value = formatarMoeda(servico.preco);
    document.querySelector("#servico-duracao").value = servico.duracao || "";
    document.querySelector("#servico-descricao").value = servico.descricao || "";
    if (checkDestaque) checkDestaque.checked = servico.destaque !== false;

    if (servico.imagem) {
      exibirPreviaImagem(servico.imagem, "Imagem atual carregada");
    } else {
      limparImagemSelecionada();
    }

    painel.classList.remove("oculto");
    btnToggle.textContent = "Cancelar Edição";
    painel.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  if (btnEscolherImagem && inputArquivo) {
    btnEscolherImagem.addEventListener("click", function () {
      inputArquivo.click();
    });

    inputArquivo.addEventListener("change", function () {
      const arquivo = inputArquivo.files[0];
      if (!arquivo) return;

      processarImagemServico(arquivo, function (base64) {
        if (base64) {
          exibirPreviaImagem(base64, arquivo.name);
        }
      });
    });
  }

  if (btnRemoverImagem) {
    btnRemoverImagem.addEventListener("click", limparImagemSelecionada);
  }

  btnToggle.addEventListener("click", function () {
    const estaOculto = painel.classList.contains("oculto");
    if (estaOculto) {
      resetarModoCadastro();
      painel.classList.remove("oculto");
      btnToggle.textContent = "Fechar Formulário";
    } else {
      resetarModoCadastro();
      painel.classList.add("oculto");
      btnToggle.textContent = "+ Novo Serviço";
    }
  });

  form.addEventListener("submit", function (evento) {
    evento.preventDefault();

    const nome = document.querySelector("#servico-nome").value.trim();
    const categoria = document.querySelector("#servico-categoria").value;
    const precoTexto = document.querySelector("#servico-preco").value.trim().replace(",", ".");
    const duracaoTexto = document.querySelector("#servico-duracao").value.trim();
    const descricao = document.querySelector("#servico-descricao").value.trim();
    const imagem = inputBase64 ? inputBase64.value : "";
    const destaque = checkDestaque ? checkDestaque.checked : true;

    const preco = parseFloat(precoTexto);
    const duracao = parseInt(duracaoTexto, 10);

    if (!nome || isNaN(preco) || preco <= 0 || isNaN(duracao) || duracao <= 0) {
      feedback.style.color = "#dc2626";
      feedback.textContent = "Informe um valor e uma duração válidos (ex.: 50,00 e 40).";
      return;
    }

    const listaAtual = obterListaServicos();

    if (idEmEdicao !== null) {
      const indice = listaAtual.findIndex(function (s) {
        return Number(s.id) === Number(idEmEdicao);
      });

      if (indice !== -1) {
        listaAtual[indice] = {
          ...listaAtual[indice],
          nome: nome,
          categoria: categoria,
          preco: preco,
          duracao: duracao,
          descricao: descricao,
          imagem: imagem,
          destaque: destaque
        };
      }
    } else {
      const novoServico = {
        id: Date.now(),
        nome: nome,
        categoria: categoria,
        preco: preco,
        duracao: duracao,
        descricao: descricao,
        imagem: imagem,
        destaque: destaque
      };
      listaAtual.push(novoServico);
    }

    salvarListaServicos(listaAtual);

    resetarModoCadastro();
    painel.classList.add("oculto");
    btnToggle.textContent = "+ Novo Serviço";
    renderizarServicos();
    if (renderizarTabelaCategorias) renderizarTabelaCategorias();
  });

  return abrirEdicaoServico;
}

function inicializarPaginaServicos() {
  const containerCards = document.querySelector("#lista-servicos");
  const inputBusca = document.querySelector("#filtro-busca-servico");
  const selectCategoria = document.querySelector("#filtro-categoria-servico");
  const msgVazia = document.querySelector("#mensagem-servicos-vazia");

  preencherSelectsCategorias();

  let renderizarTabelaCategorias = null;
  let abrirEdicaoServico = null;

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

      const blocoImagem = s.imagem
        ? `<img src="${s.imagem}" alt="${s.nome}" class="card-servico-img">`
        : "";

      card.innerHTML = `
        <div>
          ${blocoImagem}
          <span class="badge-categoria">${s.categoria}</span>
          <h3>${s.nome}</h3>
          <p style="color: var(--cor-texto-suave); margin-top: 0.4rem;">${s.descricao}</p>
        </div>
        <div style="margin-top: 1rem;">
          <p class="preco-card">R$ ${formatarMoeda(s.preco)} <small style="font-weight: normal; font-size: 0.85rem;">• ${s.duracao} min</small></p>
          <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            <button type="button" class="btn-acao btn-concluir" data-editar="${s.id}">Editar</button>
            <button type="button" class="btn-acao btn-cancelar" data-excluir="${s.id}">Excluir</button>
          </div>
        </div>
      `;

      const btnEditar = card.querySelector("button[data-editar]");
      btnEditar.addEventListener("click", function () {
        if (abrirEdicaoServico) abrirEdicaoServico(s);
      });

      const btnExcluir = card.querySelector("button[data-excluir]");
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
  abrirEdicaoServico = inicializarCadastroServico(renderizarServicos, renderizarTabelaCategorias);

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