/* ============================================================
   CONFIGURAÇÕES DA LOJA — preencha aqui.
   Enquanto um campo estiver vazio, ele não aparece para o cliente.
   ============================================================ */
const CONFIG = {
  nomeLoja: "Delicious Fast Food",
  // Número do WhatsApp da loja, somente números, com 55 + DDD + número
  whatsapp: "5588981833831",
  // Taxa de entrega em reais (ex.: 5). null = "A consultar"
  taxaEntrega: null,
  // Quantidade máxima por item
  quantidadeMaxima: 20,
  // Formas de pagamento oferecidas no checkout. Ajuste ao que a loja aceita.
  formasPagamento: ["Dinheiro", "Pix", "Cartão de débito", "Cartão de crédito"],
  // Horários: preencha dias e horário. Ex.: { dias: "", horario: "" }
  horarios: [],
  instagram: { usuario: "@delicious.fast_food", url: "https://www.instagram.com/delicious.fast_food/" },
  mapa: {
    link: "https://www.google.com/maps/place/Delicious+Fast+Food/@-4.56183,-38.9235169,17z/",
    embed: "https://www.google.com/maps?q=-4.56183,-38.9235169&z=17&output=embed",
  },
};

/* Utilitários */
const $ = (id) => document.getElementById(id);
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const moeda = (v) => Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const fotoHTML = (p) => (p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy">` : `<span class="sem-foto">Foto em breve</span>`);

let timerAviso;
function mostrarAviso(texto) {
  const a = $("aviso");
  a.textContent = texto;
  a.classList.add("ativo");
  clearTimeout(timerAviso);
  timerAviso = setTimeout(() => a.classList.remove("ativo"), 2600);
}

/* ---------- Cardápio ---------- */
let categoriaAtiva = "todas";

function cardHTML(p) {
  const cadastrado = Boolean(p.name.trim());
  const pode = podeAdicionar(p);
  const preco = typeof p.price === "number"
    ? `<span class="preco">${moeda(p.price)}</span>`
    : `<span class="preco consultar">Preço a consultar</span>`;
  const rotulo = !cadastrado ? "Em breve" : pode ? "Adicionar" : "Indisponível";
  const desativado = cadastrado ? "" : "disabled";
  return `
    <article class="card${cadastrado ? "" : " em-breve"}">
      <button class="card-foto" type="button" data-abrir="${p.id}" ${desativado} aria-label="Ver detalhes">${fotoHTML(p)}</button>
      <div class="card-corpo">
        <h3>${cadastrado ? esc(p.name) : "Produto em breve"}</h3>
        <p>${cadastrado ? esc(p.description) : "Descrição em breve"}</p>
        <div class="card-rodape">
          ${preco}
          <button class="btn btn-primario btn-pequeno" type="button" data-abrir="${p.id}" ${desativado}>${rotulo}</button>
        </div>
      </div>
    </article>`;
}

function renderFiltros() {
  $("filtros").innerHTML = [{ id: "todas", label: "Todas" }, ...CATEGORIAS]
    .map((c) => `<button class="filtro" type="button" data-cat="${c.id}" aria-pressed="${c.id === categoriaAtiva}">${c.label}</button>`)
    .join("");
}

function renderCardapio() {
  const lista = produtos.filter((p) => categoriaAtiva === "todas" || p.category === categoriaAtiva);
  $("grade-cardapio").innerHTML = lista.map(cardHTML).join("");
}

function renderPopulares() {
  const lista = produtos.filter((p) => p.popular && p.name.trim());
  $("populares").innerHTML = lista.length
    ? lista.map(cardHTML).join("")
    : `<p class="vazio-bloco">Os destaques aparecem aqui assim que forem cadastrados.</p>`;
}

function renderLoja() {
  const horas = CONFIG.horarios.filter((h) => h.dias || h.horario);
  $("horarios").innerHTML = horas.length
    ? horas.map((h) => `<li><strong>${esc(h.dias)}</strong> ${esc(h.horario)}</li>`).join("")
    : `<li>Horário ainda não cadastrado.</li>`;
  document.querySelectorAll("[data-ig]").forEach((a) => (a.href = CONFIG.instagram.url));
  document.querySelectorAll("[data-ig-usuario]").forEach((el) => (el.textContent = CONFIG.instagram.usuario));
  document.querySelectorAll("[data-maps]").forEach((a) => (a.href = CONFIG.mapa.link));
  $("mapa").src = CONFIG.mapa.embed;
}

/* ---------- Modal do produto ---------- */
let edicao = null; // produto aberto no modal: { id, qtd, extras }

function abrirProduto(id) {
  const p = getProduto(id);
  if (!p || !p.name.trim()) return;
  edicao = { id, qtd: 1, extras: new Set() };
  $("m-foto").innerHTML = fotoHTML(p);
  $("m-nome").textContent = p.name;
  $("m-desc").textContent = p.description;
  $("m-preco").textContent = typeof p.price === "number" ? moeda(p.price) : "Preço a consultar";
  const lista = adicionais.filter(adicionalValido);
  $("m-adicionais").innerHTML = lista.length
    ? lista.map((a) => `<label class="opcao"><span>${esc(a.name)} <small class="muted">+ ${moeda(a.price)}</small></span><input type="checkbox" value="${a.id}"></label>`).join("")
    : `<p class="muted">Nenhum adicional disponível.</p>`;
  $("m-obs").value = "";
  atualizarModal();
  $("modal-produto").hidden = false;
}

function atualizarModal() {
  const p = getProduto(edicao.id);
  const pode = podeAdicionar(p);
  const extra = [...edicao.extras].map(getAdicional).filter(adicionalValido).reduce((s, a) => s + a.price, 0);
  $("m-qtd").textContent = edicao.qtd;
  $("m-add").disabled = !pode;
  $("m-add").textContent = pode ? `Adicionar · ${moeda((p.price + extra) * edicao.qtd)}` : "Indisponível no momento";
}

function fecharAlvo(alvo) {
  if (alvo === "carrinho") return fecharCarrinho();
  $(alvo).hidden = true;
}

function iniciarModal() {
  // Cliques gerais: abrir produto, filtrar, fechar janelas
  document.addEventListener("click", (e) => {
    const abrir = e.target.closest("[data-abrir]");
    if (abrir && !abrir.disabled) return abrirProduto(Number(abrir.dataset.abrir));

    const filtro = e.target.closest("[data-cat]");
    if (filtro) {
      categoriaAtiva = filtro.dataset.cat;
      renderFiltros();
      renderCardapio();
      return;
    }

    const fechar = e.target.closest("[data-fechar]");
    if (fechar) return fecharAlvo(fechar.dataset.fechar);
    if (e.target.classList.contains("modal")) fecharAlvo(e.target.id);
    if (e.target.id === "fundo") fecharCarrinho();
  });

  // Tecla Esc fecha qualquer janela aberta
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    fecharCarrinho();
    document.querySelectorAll(".modal:not([hidden])").forEach((m) => (m.hidden = true));
  });

  // Quantidade, adicionais e botão de adicionar dentro do modal
  $("modal-produto").addEventListener("click", (e) => {
    const q = e.target.closest("[data-qtd]");
    if (!q) return;
    edicao.qtd = Math.min(Math.max(edicao.qtd + Number(q.dataset.qtd), 1), CONFIG.quantidadeMaxima);
    atualizarModal();
  });

  $("m-adicionais").addEventListener("change", (e) => {
    const id = Number(e.target.value);
    if (e.target.checked) edicao.extras.add(id);
    else edicao.extras.delete(id);
    atualizarModal();
  });

  $("m-add").addEventListener("click", () => {
    const p = getProduto(edicao.id);
    const ok = adicionarAoCarrinho({
      productId: p.id,
      qty: edicao.qtd,
      adicionais: [...edicao.extras],
      obs: $("m-obs").value.trim(),
    });
    if (ok) {
      $("modal-produto").hidden = true;
      mostrarAviso(`${p.name} foi adicionado ao pedido.`);
    }
  });
}

/* ---------- Inicialização ---------- */
function iniciar() {
  carregarCarrinho();
  renderFiltros();
  renderCardapio();
  renderPopulares();
  renderLoja();
  $("ano").textContent = new Date().getFullYear();
  iniciarCarrinho();
  iniciarCheckout();
  iniciarModal();
  atualizarCarrinho();
}

document.addEventListener("DOMContentLoaded", iniciar);
