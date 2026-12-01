const CHAVE_AGENDAMENTOS = "vilaos_barber_agendamentos";
const CHAVE_TEMA = "vilaos_barber_tema";
const CHAVE_USUARIOS = "vilaos_barber_usuarios";
const CHAVE_SESSAO = "vilaos_barber_sessao";

function carregar(chave, padrao) {
  try {
    const texto = localStorage.getItem(chave);
    return texto === null ? padrao : JSON.parse(texto);
  } catch (e) {
    return padrao;
  }
}

function salvar(chave, valor) {
  try {
    localStorage.setItem(chave, JSON.stringify(valor));
  } catch (e) {
    console.log("Erro ao salvar em", chave, e.message);
  }
}

function obterListaAgendamentos() {
  const padrao = typeof AGENDAMENTOS !== "undefined" && Array.isArray(AGENDAMENTOS) ? AGENDAMENTOS : [];
  const lista = carregar(CHAVE_AGENDAMENTOS, null);
  return Array.isArray(lista) ? lista : padrao;
}

function salvarListaAgendamentos(lista) {
  salvar(CHAVE_AGENDAMENTOS, lista);
}

function obterListaServicos() {
  const chave = typeof CHAVE_SERVICOS !== "undefined" ? CHAVE_SERVICOS : "vilaos_barber_servicos";
  const padrao = typeof SERVICOS !== "undefined" && Array.isArray(SERVICOS) ? SERVICOS : [];
  const lista = carregar(chave, null);
  return Array.isArray(lista) ? lista : padrao;
}

function salvarListaServicos(lista) {
  const chave = typeof CHAVE_SERVICOS !== "undefined" ? CHAVE_SERVICOS : "vilaos_barber_servicos";
  salvar(chave, lista);
}

function obterListaCategorias() {
  const chave = typeof CHAVE_CATEGORIAS !== "undefined" ? CHAVE_CATEGORIAS : "vilaos_barber_categorias";
  const padrao = typeof CATEGORIAS !== "undefined" && Array.isArray(CATEGORIAS)
    ? CATEGORIAS
    : ["Cabelo", "Barba", "Combo", "Sobrancelha", "Tratamento"];
  const lista = carregar(chave, null);
  return Array.isArray(lista) && lista.length > 0 ? lista : padrao;
}

function salvarListaCategorias(lista) {
  const chave = typeof CHAVE_CATEGORIAS !== "undefined" ? CHAVE_CATEGORIAS : "vilaos_barber_categorias";
  salvar(chave, lista);
}

function listarUsuarios() {
  return carregar(CHAVE_USUARIOS, []);
}

function salvarUsuario(novoUsuario) {
  const usuarios = listarUsuarios();
  usuarios.push(novoUsuario);
  salvar(CHAVE_USUARIOS, usuarios);
}

function definirUsuarioLogado(usuario) {
  if (!usuario) return;
  const papel = usuario.tipo || usuario.perfil || "cliente";
  salvar(CHAVE_SESSAO, { ...usuario, tipo: papel, perfil: papel });
}

function obterUsuarioLogado() {
  return carregar(CHAVE_SESSAO, null);
}

function sairUsuario() {
  localStorage.removeItem(CHAVE_SESSAO);
}

function sair() {
  sairUsuario();
}