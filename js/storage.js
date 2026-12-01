const CHAVE_AGENDAMENTOS = "vilaos_barber_agendamentos";
const CHAVE_TEMA = "vilaos_barber_tema";

// Persistência com localStorage, JSON.parse e tratamento de exceções try/catch
function carregar(chave, padrao) {
  try {
    const texto = localStorage.getItem(chave);
    return texto === null ? padrao : JSON.parse(texto);
  } catch (e) {
    console.log("Dados corrompidos em", chave);
    return padrao;
  }
}

// Serialização com JSON.stringify e gravação no localStorage
function salvar(chave, valor) {
  try {
    const texto = JSON.stringify(valor);
    localStorage.setItem(chave, texto);
  } catch (e) {
    console.log("Erro ao salvar em", chave, e.message);
  }
}

// GESTÃO DE USUÁRIOS E SESSÃO (CLIENTES E ADMINISTRADOR)

const CHAVE_USUARIOS = "vilaos_barber_usuarios";
const CHAVE_SESSAO = "vilaos_barber_sessao";

const CLIENTE_PADRAO = {
  nome: "Cliente Padrão",
  email: "cliente@vilaos.com",
  senha: "123456",
  tipo: "cliente",
  perfil: "cliente"
};

// Lista todos os clientes cadastrados no localStorage e garante o Cliente Padrão
function listarUsuarios() {
  const dados = localStorage.getItem(CHAVE_USUARIOS);
  const usuarios = dados ? JSON.parse(dados) : [];

  const existeClientePadrao = usuarios.some(function (u) {
    return u.email === CLIENTE_PADRAO.email;
  });

  if (!existeClientePadrao) {
    usuarios.push(CLIENTE_PADRAO);
    localStorage.setItem(CHAVE_USUARIOS, JSON.stringify(usuarios));
  }

  return usuarios;
}

// Salva um novo cliente na lista
function salvarUsuario(novoUsuario) {
  const usuarios = listarUsuarios();
  usuarios.push(novoUsuario);
  localStorage.setItem(CHAVE_USUARIOS, JSON.stringify(usuarios));
}

// Grava o usuário que acabou de fazer login (Admin ou Cliente)
function definirUsuarioLogado(usuario) {
  localStorage.setItem(CHAVE_SESSAO, JSON.stringify(usuario));
}

// Retorna o objeto do usuário logado ou null se não houver ninguém
function obterUsuarioLogado() {
  const dados = localStorage.getItem(CHAVE_SESSAO);
  return dados ? JSON.parse(dados) : null;
}

// Encerra a sessão (Logout)
function sairUsuario() {
  localStorage.removeItem(CHAVE_SESSAO);
}

// Alias de compatibilidade
function sair() {
  sairUsuario();
}