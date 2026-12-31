/* ============================================================
   CHECKOUT — valida os dados, monta a mensagem e abre o WhatsApp.
   ============================================================ */
const numeroWhatsApp = () => String(CONFIG.whatsapp || "").replace(/\D/g, "");

/* Ajusta a dica do campo de telefone conforme a opção "sem DDD" */
function atualizarTelefone() {
  const semDdd = $("f-sem-ddd").checked;
  $("f-tel").placeholder = semDdd ? "Número sem DDD" : "DDD + número";
}

function iniciarCheckout() {
  $("form-pedido").addEventListener("submit", enviarPedido);
  $("f-sem-ddd").addEventListener("change", atualizarTelefone);
  document.querySelectorAll('input[name="tipo"]').forEach((r) => r.addEventListener("change", atualizarTipo));
}

function abrirCheckout() {
  if (!carrinho.itens.length) {
    mostrarAviso("Adicione produtos ao pedido antes de finalizar.");
    return;
  }
  fecharCarrinho();
  $("f-pag").innerHTML =
    `<option value="">Selecione</option>` + CONFIG.formasPagamento.map((f) => `<option>${esc(f)}</option>`).join("");
  $("form-erro").className = "msg";
  $("form-erro").textContent = "";
  atualizarTipo();
  $("modal-checkout").hidden = false;
}

/* Mostra o endereço só para entrega e recalcula o resumo com a taxa */
function atualizarTipo() {
  const entrega = document.querySelector('input[name="tipo"]:checked').value === "entrega";
  $("campo-endereco").hidden = !entrega;
  $("resumo-checkout").innerHTML = htmlResumo(entrega);
}

/* Aceita o número com ou sem o +55 e, se a caixa "sem o DDD" estiver marcada, com ou sem o DDD.
   Remove o código do país (55) só quando o tamanho confirma que ele foi digitado. */
function normalizarTelefone(bruto, semDdd) {
  let d = bruto.replace(/\D/g, "");
  if (semDdd && (d.length === 10 || d.length === 11) && d.startsWith("55")) d = d.slice(2);
  if (!semDdd && (d.length === 12 || d.length === 13) && d.startsWith("55")) d = d.slice(2);
  return d;
}

function lerFormulario() {
  return {
    nome: $("f-nome").value.trim(),
    telefone: normalizarTelefone($("f-tel").value, $("f-sem-ddd").checked),
    semDdd: $("f-sem-ddd").checked,
    tipo: document.querySelector('input[name="tipo"]:checked').value,
    endereco: $("f-end").value.trim(),
    pagamento: $("f-pag").value,
    obs: $("f-obs").value.trim(),
  };
}

/* Retorna a primeira mensagem de erro encontrada, ou "" se estiver tudo certo */
function validarPedido(d) {
  if (!carrinho.itens.length) return "Seu carrinho está vazio.";
  if (carrinho.itens.some((i) => !podeAdicionar(getProduto(i.productId)))) {
    return "Há produtos indisponíveis no pedido. Remova-os para continuar.";
  }
  if (d.nome.length < 2) return "Informe seu nome.";
  if (d.semDdd) {
    if (d.telefone.length < 8 || d.telefone.length > 9) return "Informe o número sem DDD, com 8 ou 9 dígitos.";
  } else if (d.telefone.length < 10 || d.telefone.length > 11) {
    return "Informe o telefone com DDD, com 10 ou 11 dígitos.";
  }
  if (d.tipo === "entrega" && d.endereco.length < 5) return "Informe o endereço para entrega.";
  if (!d.pagamento) return "Escolha a forma de pagamento.";
  if (numeroWhatsApp().length < 10) {
    console.warn("Configure o número do WhatsApp em CONFIG.whatsapp (js/main.js).");
    return "Não foi possível enviar o pedido agora. Tente novamente em instantes.";
  }
  return "";
}

/* Monta o texto do pedido no formato do WhatsApp (*negrito*) */
function montarMensagem(d) {
  const entrega = d.tipo === "entrega";
  const t = totais(entrega);
  const linhas = [
    `*${CONFIG.nomeLoja}*`,
    "*Novo pedido*",
    "",
    `*Cliente:* ${d.nome}`,
    `*Telefone:* ${d.telefone}${d.semDdd ? " (sem DDD)" : ""}`,
    `*Tipo:* ${entrega ? "Entrega" : "Retirada no local"}`,
  ];
  if (entrega) linhas.push(`*Endereço:* ${d.endereco}`);

  linhas.push("", "*Itens:*");
  carrinho.itens.forEach((item) => {
    const p = getProduto(item.productId);
    linhas.push(`${item.qty}x ${p.name} - ${moeda(precoUnitario(item) * item.qty)}`);
    const extras = item.adicionais.map(getAdicional).filter(adicionalValido);
    if (extras.length) linhas.push(`   Adicionais: ${extras.map((a) => a.name).join(", ")}`);
    if (item.obs) linhas.push(`   Obs.: ${item.obs}`);
  });

  linhas.push("", `Subtotal: ${moeda(t.subtotal)}`);
  if (entrega) {
    linhas.push(`Taxa de entrega: ${typeof CONFIG.taxaEntrega === "number" ? moeda(CONFIG.taxaEntrega) : "a consultar"}`);
  }
  linhas.push(`*Total: ${moeda(t.total)}*`, "", `*Pagamento:* ${d.pagamento}`);
  if (d.obs) linhas.push(`*Observações:* ${d.obs}`);
  return linhas.join("\n");
}

function enviarPedido(e) {
  e.preventDefault();
  const aviso = $("form-erro");
  const dados = lerFormulario();
  const erro = validarPedido(dados);
  if (erro) {
    aviso.className = "msg erro";
    aviso.textContent = erro;
    return;
  }
  const url = `https://wa.me/${numeroWhatsApp()}?text=${encodeURIComponent(montarMensagem(dados))}`;
  window.open(url, "_blank", "noopener");
  aviso.className = "msg ok";
  aviso.textContent = "Pedido aberto no WhatsApp. Confira e envie por lá.";
}
