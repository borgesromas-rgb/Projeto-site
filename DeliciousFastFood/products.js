/* ============================================================
   PRODUTOS — cadastre o cardápio aqui.
   name: nome | description: descrição
   price: valor em reais (ex.: 25.9). null = "Preço a consultar"
   image: caminho da foto (ex.: "assets/images/x-burguer.jpg"). "" = placeholder
   category: um dos ids de CATEGORIAS
   available: true para vender | popular: true para "Mais pedidos"
   ============================================================ */
const CATEGORIAS = [
  { id: "hamburgueres", label: "Hambúrgueres" },
  { id: "big-hot-dog", label: "Big hot dog" },
  { id: "fritas-recheadas", label: "Fritas recheadas" },
  { id: "pao-arabe", label: "Pão árabe" },
  { id: "macarroes", label: "Macarrões" },
  { id: "jantar", label: "Jantar" },
  { id: "Bebidas", label: "Bebidas" },
];

const produtos = [
  { id: 1, name: "hamburguer", description: "burguer top", price: 40, image: "", category: "hamburgueres", available: true, popular: false },
  { id: 2, name: "", description: "", price: null, image: "", category: "hamburgueres", available: false, popular: false },
  /* { id: 3, name: "", description: "", price: null, image: "", category: "big-hot-dog", available: false, popular: false },
  { id: 4, name: "", description: "", price: null, image: "", category: "big-hot-dog", available: false, popular: false },
  { id: 5, name: "", description: "", price: null, image: "", category: "fritas-recheadas", available: false, popular: false },
  { id: 6, name: "", description: "", price: null, image: "", category: "fritas-recheadas", available: false, popular: false },
  { id: 7, name: "", description: "", price: null, image: "", category: "pao-arabe", available: false, popular: false },
  { id: 8, name: "", description: "", price: null, image: "", category: "pao-arabe", available: false, popular: false },
  { id: 9, name: "", description: "", price: null, image: "", category: "macarroes", available: false, popular: false },
  { id: 10, name: "", description: "", price: null, image: "", category: "macarroes", available: false, popular: false },
  { id: 11, name: "", description: "", price: null, image: "", category: "jantar", available: false, popular: false },
  { id: 12, name: "", description: "", price: null, image: "", category: "jantar", available: false, popular: false },
  { id: 13, name: "", description: "", price: null, image: "", category: "Bebidas", available: false, popular: false },
  { id: 14, name: "", description: "", price: null, image: "", category: "Bebidas", available: false, popular: false }, */
];

/* ADICIONAIS — valem para todos os produtos.
   Ex.: { id: 1, name: "Nome do adicional", price: 3, available: true } */
const adicionais = [
  { id: 1, name: "", price: null, available: false },
  { id: 2, name: "", price: null, available: false },
];

/* Funções de apoio: só aceitam itens com nome, preço válido e disponíveis */
const getProduto = (id) => produtos.find((p) => p.id === id);
const getAdicional = (id) => adicionais.find((a) => a.id === id);
const podeAdicionar = (p) => Boolean(p && p.available && p.name.trim() && typeof p.price === "number" && p.price >= 0);
const adicionalValido = (a) => Boolean(a && a.available && a.name.trim() && typeof a.price === "number" && a.price >= 0);
