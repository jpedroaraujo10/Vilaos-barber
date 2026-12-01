const CHAVE_SERVICOS = "vilaos_servicos_v1";
const CHAVE_CATEGORIAS = "vilaos_categorias_v1";

const CATEGORIAS_PADRAO = [
  "Cabelo",
  "Barba",
  "Combo",
  "Acabamento",
  "Tratamento"
];

const SERVICOS_PADRAO = [
  {
    id: 1,
    nome: "Corte Clássico / Social",
    categoria: "Cabelo",
    preco: 45.0,
    duracao: 30,
    descricao: "Corte tradicional na tesoura e máquina com acabamento na navalha."
  },
  {
    id: 2,
    nome: "Degradê / Fade Navalhado",
    categoria: "Cabelo",
    preco: 55.0,
    duracao: 45,
    descricao: "Transição limpa com navalha ou shaver e finalização com pomada."
  },
  {
    id: 3,
    nome: "Barba Completa + Toalha Quente",
    categoria: "Barba",
    preco: 40.0,
    duracao: 30,
    descricao: "Alinhamento com navalha, vapor/toalha quente e óleo hidratante."
  },
  {
    id: 4,
    nome: "Combo Vilão (Corte + Barba)",
    categoria: "Combo",
    preco: 80.0,
    duracao: 60,
    descricao: "Pacote completo com corte à escolha, barba na toalha quente e sobrancelha."
  },
  {
    id: 5,
    nome: "Sobrancelha na Navalha",
    categoria: "Acabamento",
    preco: 15.0,
    duracao: 15,
    descricao: "Limpeza e alinhamento natural dos fios."
  },
  {
    id: 6,
    nome: "Hidratação Capilar Masculina",
    categoria: "Tratamento",
    preco: 35.0,
    duracao: 25,
    descricao: "Tratamento nutritivo para fortalecimento e brilho dos fios."
  }
];

function obterListaCategorias() {
  try {
    const salvas = localStorage.getItem(CHAVE_CATEGORIAS);
    if (salvas) {
      const parsed = JSON.parse(salvas);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn("Erro ao ler categorias do storage:", e);
  }
  localStorage.setItem(CHAVE_CATEGORIAS, JSON.stringify(CATEGORIAS_PADRAO));
  return CATEGORIAS_PADRAO.slice();
}

function salvarListaCategorias(lista) {
  localStorage.setItem(CHAVE_CATEGORIAS, JSON.stringify(lista));
}

function obterListaServicos() {
  try {
    const salvos = localStorage.getItem(CHAVE_SERVICOS);
    if (salvos) {
      const parsed = JSON.parse(salvos);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn("Erro ao ler serviços do storage:", e);
  }
  localStorage.setItem(CHAVE_SERVICOS, JSON.stringify(SERVICOS_PADRAO));
  return SERVICOS_PADRAO.slice();
}

function salvarListaServicos(lista) {
  localStorage.setItem(CHAVE_SERVICOS, JSON.stringify(lista));
  SERVICOS.length = 0;
  for (let i = 0; i < lista.length; i++) {
    SERVICOS.push(lista[i]);
  }
}

const SERVICOS = obterListaServicos();