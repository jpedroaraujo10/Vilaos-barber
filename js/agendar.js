const usuarioSessao = typeof obterUsuarioLogado === "function" ? obterUsuarioLogado() : null;
if (!usuarioSessao) {
  window.location.href = "login.html";
}

class ErroDeValidacao extends Error {
  constructor(campo, mensagem) {
    super(mensagem);
    this.name = "ErroDeValidacao";
    this.campo = campo;
  }
}

function validarNome(valor) {
  return valor.trim().length >= 3 ? "" : "Mínimo de 3 letras.";
}

function validarTelefone(valor) {
  const digitos = valor.replace(/\D/g, "");
  return digitos.length >= 10 && digitos.length <= 11
    ? ""
    : "Telefone inválido. Ex: (62) 99999-9999";
}

function validarObrigatorio(valor) {
  return valor !== "" ? "" : "Selecione uma opção.";
}

function validarData(valor, hojeISO) {
  if (valor === "") return "Escolha uma data.";
  if (valor < hojeISO) return "A data não pode ser anterior a hoje.";
  return "";
}

function mostrarErro(campo, mensagem, idErroCustomizado) {
  const seletorErro = idErroCustomizado ? `#${idErroCustomizado}` : `#erro-${campo.id}`;
  const elErro = document.querySelector(seletorErro);
  if (elErro) elErro.textContent = mensagem;
  if (campo) {
    campo.classList.toggle("invalido", mensagem !== "");
    campo.classList.toggle("valido", mensagem === "");
  }
  return mensagem;
}

function carregarServicosDisponiveis() {
  if (typeof obterListaServicos === "function") {
    const lista = obterListaServicos();
    if (Array.isArray(lista) && lista.length > 0) return lista;
  }

  // Varre o localStorage em busca da lista salva pelo catálogo
  for (let i = 0; i < localStorage.length; i++) {
    const chave = localStorage.key(i);
    if (chave && chave.toLowerCase().includes("servico")) {
      try {
        const dados = JSON.parse(localStorage.getItem(chave));
        if (Array.isArray(dados) && dados.length > 0 && dados[0].nome && dados[0].preco !== undefined) {
          return dados;
        }
      } catch (e) {}
    }
  }

  if (typeof SERVICOS !== "undefined" && Array.isArray(SERVICOS) && SERVICOS.length > 0) {
    return SERVICOS;
  }

  return [
    { id: 1, nome: "Corte Clássico / Social", preco: 45, duracao: 40 },
    { id: 2, nome: "Corte Degradê / Navalhado", preco: 55, duracao: 50 },
    { id: 3, nome: "Barba Completa com Toalha Quente", preco: 40, duracao: 35 },
    { id: 4, nome: "Sobrancelha na Navalha", preco: 20, duracao: 15 }
  ];
}

function formatarMoedaSegura(valor) {
  if (typeof formatarMoeda === "function") return formatarMoeda(valor);
  return Number(valor || 0).toFixed(2).replace(".", ",");
}

function inicializarFormulario() {
  const form = document.querySelector("#form-agendamento");
  const inputNome = document.querySelector("#cliente-nome");
  const inputTelefone = document.querySelector("#cliente-telefone");
  const btnMultiServicos = document.querySelector("#btn-multi-servicos");
  const dropdownMultiServicos = document.querySelector("#dropdown-multi-servicos");
  const textoMultiServicos = document.querySelector("#texto-multi-servicos");
  const selectProfissional = document.querySelector("#select-profissional");
  const inputData = document.querySelector("#data-agendamento");
  const selectHora = document.querySelector("#hora-agendamento");
  const checkFidelidade = document.querySelector("#cliente-fidelidade");
  const feedback = document.querySelector("#feedback-formulario");

  const usuarioLogado = typeof obterUsuarioLogado === "function" ? obterUsuarioLogado() : null;
  if (usuarioLogado && usuarioLogado.tipo === "cliente") {
    inputNome.value = usuarioLogado.nome;
    if (usuarioLogado.telefone && typeof formatarTelefoneMaximo11Digitos === "function") {
      inputTelefone.value = formatarTelefoneMaximo11Digitos(usuarioLogado.telefone);
    }
  }

  const listaServicos = carregarServicosDisponiveis();

  // Monta as opções com checkboxes dentro do dropdown
  dropdownMultiServicos.replaceChildren();
  listaServicos.forEach(function (s) {
    const label = document.createElement("label");
    label.style.justifyContent = "space-between";

    const esquerda = document.createElement("span");
    esquerda.style.display = "flex";
    esquerda.style.alignItems = "center";
    esquerda.style.gap = "8px";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.name = "servicos-escolhidos";
    checkbox.value = s.id;
    checkbox.dataset.nome = s.nome;
    checkbox.dataset.preco = s.preco;
    checkbox.dataset.duracao = s.duracao || 30;

    const spanNome = document.createElement("span");
    spanNome.textContent = s.nome;

    esquerda.appendChild(checkbox);
    esquerda.appendChild(spanNome);

    const spanPreco = document.createElement("strong");
    spanPreco.textContent = `R$ ${formatarMoedaSegura(s.preco)}`;

    label.appendChild(esquerda);
    label.appendChild(spanPreco);
    dropdownMultiServicos.appendChild(label);
  });

  function obterServicosSelecionados() {
    const marcados = Array.from(
      dropdownMultiServicos.querySelectorAll('input[type="checkbox"]:checked')
    );
    return marcados.map(cb => ({
      id: cb.value,
      nome: cb.dataset.nome,
      preco: Number(cb.dataset.preco || 0),
      duracao: Number(cb.dataset.duracao || 30)
    }));
  }

  function atualizarResumo() {
    const selecionados = obterServicosSelecionados();
    const elNome = document.querySelector("#resumo-nome-servico");
    const elDuracao = document.querySelector("#resumo-duracao");
    const elSub = document.querySelector("#resumo-subtotal");
    const elDesc = document.querySelector("#resumo-desconto");
    const elTotal = document.querySelector("#resumo-total");

    if (selecionados.length === 0) {
      textoMultiServicos.textContent = "Selecione um ou mais serviços";
      elNome.textContent = "Selecione um serviço";
      elDuracao.textContent = "-";
      elSub.textContent = "0,00";
      elDesc.textContent = "0,00";
      elTotal.textContent = "0,00";
      return;
    }

    const nomes = selecionados.map(s => s.nome).join(" + ");
    const subtotal = selecionados.reduce((acc, s) => acc + s.preco, 0);
    const duracaoTotal = selecionados.reduce((acc, s) => acc + s.duracao, 0);
    const desconto = checkFidelidade.checked ? subtotal * 0.15 : 0;
    const total = subtotal - desconto;

    textoMultiServicos.textContent =
      selecionados.length === 1
        ? selecionados[0].nome
        : `${selecionados.length} serviços selecionados`;

    elNome.textContent = nomes;
    elDuracao.textContent = `${duracaoTotal} minutos`;
    elSub.textContent = formatarMoedaSegura(subtotal);
    elDesc.textContent = formatarMoedaSegura(desconto);
    elTotal.textContent = formatarMoedaSegura(total);
  }

  // Abre/fecha o dropdown de serviços
  btnMultiServicos.addEventListener("click", function (e) {
    e.stopPropagation();
    const aberto = dropdownMultiServicos.style.display === "flex";
    dropdownMultiServicos.style.display = aberto ? "none" : "flex";
  });

  dropdownMultiServicos.addEventListener("click", function (e) {
    e.stopPropagation();
  });

  document.addEventListener("click", function () {
    dropdownMultiServicos.style.display = "none";
  });

  dropdownMultiServicos.addEventListener("change", function () {
    atualizarResumo();
    const msg = obterServicosSelecionados().length > 0 ? "" : "Selecione pelo menos um serviço.";
    mostrarErro(btnMultiServicos, msg, "erro-multi-servicos");
  });

  checkFidelidade.addEventListener("change", atualizarResumo);

  const hoje = new Date();
  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, "0");
  const dia = String(hoje.getDate()).padStart(2, "0");
  const hojeISO = `${ano}-${mes}-${dia}`;
  inputData.min = hojeISO;

  inputNome.addEventListener("blur", () => mostrarErro(inputNome, validarNome(inputNome.value)));
  inputNome.addEventListener("input", () => mostrarErro(inputNome, validarNome(inputNome.value)));
  inputTelefone.addEventListener("blur", () => mostrarErro(inputTelefone, validarTelefone(inputTelefone.value)));
  selectProfissional.addEventListener("change", () => mostrarErro(selectProfissional, validarObrigatorio(selectProfissional.value)));
  inputData.addEventListener("change", () => mostrarErro(inputData, validarData(inputData.value, hojeISO)));
  selectHora.addEventListener("change", () => mostrarErro(selectHora, validarObrigatorio(selectHora.value)));

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    feedback.textContent = "";
    feedback.className = "feedback";

    try {
      const selecionados = obterServicosSelecionados();
      const erroServicos = selecionados.length > 0 ? "" : "Selecione pelo menos um serviço.";

      const campos = [inputNome, inputTelefone, btnMultiServicos, selectProfissional, inputData, selectHora];
      const erros = [
        mostrarErro(inputNome, validarNome(inputNome.value)),
        mostrarErro(inputTelefone, validarTelefone(inputTelefone.value)),
        mostrarErro(btnMultiServicos, erroServicos, "erro-multi-servicos"),
        mostrarErro(selectProfissional, validarObrigatorio(selectProfissional.value)),
        mostrarErro(inputData, validarData(inputData.value, hojeISO)),
        mostrarErro(selectHora, validarObrigatorio(selectHora.value))
      ];

      for (let i = 0; i < erros.length; i++) {
        if (erros[i] !== "") {
          throw new ErroDeValidacao(campos[i], "Corrija os campos destacados.");
        }
      }

      const chaveAg = typeof CHAVE_AGENDAMENTOS !== "undefined" ? CHAVE_AGENDAMENTOS : "vilaos_agendamentos_v1";
      const listaAtual = typeof carregar === "function"
        ? carregar(chaveAg, [])
        : JSON.parse(localStorage.getItem(chaveAg) || "[]");

      const barbeiroEscolhido = selectProfissional.value.trim().toLowerCase();

      for (let i = 0; i < listaAtual.length; i++) {
        const item = listaAtual[i];
        const barbeiroItem = String(item.profissional || item.barbeiro || "").trim().toLowerCase();
        if (
          item.status !== "Cancelado" &&
          barbeiroItem === barbeiroEscolhido &&
          item.data === inputData.value &&
          item.hora === selectHora.value
        ) {
          throw new ErroDeValidacao(
            selectHora,
            "Este barbeiro já possui agendamento neste dia e horário."
          );
        }
      }

      const subtotal = selecionados.reduce((acc, s) => acc + s.preco, 0);
      const desconto = checkFidelidade.checked ? subtotal * 0.15 : 0;
      const total = subtotal - desconto;
      const nomesServicos = selecionados.map(s => s.nome).join(" + ");
      const usuarioAtual = typeof obterUsuarioLogado === "function" ? obterUsuarioLogado() : null;

      const novoAgendamento = {
        id: Date.now(),
        cliente: inputNome.value.trim(),
        clienteEmail: usuarioAtual ? usuarioAtual.email : "",
        usuarioEmail: usuarioAtual ? usuarioAtual.email : "",
        telefone: inputTelefone.value.trim(),
        servico: nomesServicos,
        servicoNome: nomesServicos,
        barbeiro: selectProfissional.value,
        profissional: selectProfissional.value,
        data: inputData.value,
        hora: selectHora.value,
        valorTotal: total,
        status: "Pendente"
      };

      listaAtual.push(novoAgendamento);
      if (typeof salvar === "function") {
        salvar(chaveAg, listaAtual);
      } else {
        localStorage.setItem(chaveAg, JSON.stringify(listaAtual));
      }

      feedback.textContent = "Agendamento confirmado com sucesso!";
      feedback.classList.add("sucesso");
      form.reset();

      dropdownMultiServicos
        .querySelectorAll('input[type="checkbox"]')
        .forEach(cb => (cb.checked = false));

      if (usuarioAtual && usuarioAtual.tipo === "cliente") {
        inputNome.value = usuarioAtual.nome;
      }

      for (let i = 0; i < campos.length; i++) {
        campos[i].classList.remove("valido", "invalido");
      }
      atualizarResumo();

      if (typeof sincronizarBloqueioHorariosDinamico === "function") {
        sincronizarBloqueioHorariosDinamico();
      }
    } catch (err) {
      feedback.textContent = err.message;
      feedback.classList.add("falha");
      if (err instanceof ErroDeValidacao && err.campo) {
        err.campo.focus();
      }
    }
  });
}

document.addEventListener("DOMContentLoaded", function () {
  if (typeof inicializarTema === "function") inicializarTema();
  inicializarFormulario();
});