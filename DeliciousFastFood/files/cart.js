/* ============================================================
   CARRINHO — itens, totais e painel lateral.
   Os itens ficam salvos no navegador (localStorage).
   ============================================================ */
const CHAVE_CARRINHO = "delicious_carrinho_v1";
const carrinho = { itens: [] };

function carregarCarrinho() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_CARRINHO));
    if (salvo && Array.isArray(salvo.itens)) carrinho.itens = salvo.itens;
  } catch (e) {
    /* dados inválidos: começa com carrinho vazio */
  }
  // Descarta itens de produtos que ficaram indisponíveis ou sem preço
  carrinho.itens = carrinho.itens.filter((i) => podeAdicionar(getProduto(i.productId)));
  salvarCarrinho();
}

function salvarCarrinho() {
  try {
    localStorage.setItem(CHAVE_CARRINHO, JSON.stringify(carrinho));
  } catch (e) {
    /* armazenamento bloqueado: o carrinho continua funcionando nesta sessão */
  }
}

/* Preço de uma unidade: produto + adicionais válidos */
function precoUnitario(item) {
  const p = getProduto(item.productId);
  if (!podeAdicionar(p)) return 0;
  const extras = item.adicionais.map(getAdicional).filter(adicionalValido).reduce((s, a) => s + a.price, 0);
  return p.price + extras;
}

const subtotal = () => carrinho.itens.reduce((s, i) => s + precoUnitario(i) * i.qty, 0);
const quantidadeTotal = () => carrinho.itens.reduce((s, i) => s + i.qty, 0);

/* Valores do pedido. A taxa de entrega só entra quando o pedido é para entrega */
function totais(entrega = false) {
  const sub = subtotal();
  const taxa = entrega && typeof CONFIG.taxaEntrega === "number" ? CONFIG.taxaEntrega : 0;
  return { subtotal: sub, total: sub + taxa };
}

function adicionarAoCarrinho({ productId, qty = 1, adicionais: extras = [], obs = "" }) {
  if (!podeAdicionar(getProduto(productId))) {
    mostrarAviso("Este produto não está disponível.");
    return false;
  }
  carrinho.itens.push({
    uid: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    productId,
    qty: Math.min(Math.max(parseInt(qty, 10) || 1, 1), CONFIG.quantidadeMaxima),
    adicionais: extras.filter((id) => adicionalValido(getAdicional(id))),
    obs: String(obs).slice(0, 200),
  });
  salvarCarrinho();
  atualizarCarrinho();
  return true;
}

function alterarQtd(uid, delta) {
  const item = carrinho.itens.find((i) => i.uid === uid);
  if (!item) return;
  item.qty = Math.min(Math.max(item.qty + delta, 1), CONFIG.quantidadeMaxima);
  salvarCarrinho();
  atualizarCarrinho();
}

function removerItem(uid) {
  carrinho.itens = carrinho.itens.filter((i) => i.uid !== uid);
  salvarCarrinho();
  atualizarCarrinho();
}

/* Atualiza contador, botão de finalizar, lista e resumo */
function atualizarCarrinho() {
  $("contador").textContent = quantidadeTotal();
  $("ir-checkout").disabled = carrinho.itens.length === 0;
  renderItens();
  $("resumo").innerHTML = htmlResumo(false);
}

function renderItens() {
  if (!carrinho.itens.length) {
    $("carrinho-itens").innerHTML = `<p class="vazio-msg">Seu carrinho está vazio.<br>Escolha um produto no cardápio.</p>`;
    return;
  }
  $("carrinho-itens").innerHTML = carrinho.itens
    .map((item) => {
      const p = getProduto(item.productId);
      const extras = item.adicionais.map(getAdicional).filter(adicionalValido);
      return `
        <div class="item">
          <div>
            <h3>${esc(p.name)}</h3>
            ${extras.length ? `<small>+ ${extras.map((a) => esc(a.name)).join(", ")}</small>` : ""}
            ${item.obs ? `<small>Obs.: ${esc(item.obs)}</small>` : ""}
          </div>
          <strong>${moeda(precoUnitario(item) * item.qty)}</strong>
          <div class="item-acoes">
            <div class="stepper">
              <button type="button" data-acao="menos" data-uid="${item.uid}" aria-label="Diminuir quantidade">−</button>
              <output>${item.qty}</output>
              <button type="button" data-acao="mais" data-uid="${item.uid}" aria-label="Aumentar quantidade">+</button>
            </div>
            <button type="button" class="remover" data-acao="remover" data-uid="${item.uid}">Remover</button>
          </div>
        </div>`;
    })
    .join("");
}

/* Linhas de valores usadas no carrinho e no checkout */
function htmlResumo(entrega = false) {
  const t = totais(entrega);
  const taxa = typeof CONFIG.taxaEntrega === "number" ? moeda(CONFIG.taxaEntrega) : "A consultar";
  return `
    <div><span>Subtotal</span><span>${moeda(t.subtotal)}</span></div>
    ${entrega ? `<div><span>Taxa de entrega</span><span>${taxa}</span></div>` : ""}
    <div class="total"><span>Total</span><span>${moeda(t.total)}</span></div>`;
}

function abrirCarrinho() {
  atualizarCarrinho();
  $("carrinho").classList.add("aberto");
  $("fundo").classList.add("aberto");
}

function fecharCarrinho() {
  $("carrinho").classList.remove("aberto");
  $("fundo").classList.remove("aberto");
}

function iniciarCarrinho() {
  $("abrir-carrinho").addEventListener("click", abrirCarrinho);
  $("ir-checkout").addEventListener("click", abrirCheckout);
  $("carrinho-itens").addEventListener("click", (e) => {
    const b = e.target.closest("[data-acao]");
    if (!b) return;
    if (b.dataset.acao === "mais") alterarQtd(b.dataset.uid, 1);
    if (b.dataset.acao === "menos") alterarQtd(b.dataset.uid, -1);
    if (b.dataset.acao === "remover") removerItem(b.dataset.uid);
  });
}
