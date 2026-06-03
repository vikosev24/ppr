/* ============================================================
   cart.js — cart page: load from API, change qty, totals, checkout
   ============================================================ */

const cartList = document.getElementById("cart-list");
const subtitle = document.querySelector("[data-cart-subtitle]");
const subtotalEl = document.querySelector("[data-subtotal]");
const totalEl = document.querySelector("[data-total]");
const shippingEl = document.querySelector("[data-shipping]");
const checkoutForm = document.getElementById("checkout-form");
const checkoutBtn = document.querySelector("[data-checkout-btn]");

let cartData = {};
let productMap = {};

function rowTemplate(p, qty) {
  return `
    <div class="cart-item" data-id="${p.id}">
      <div class="cart-item__icon" style="background:${p.gradient}">${p.emoji}</div>
      <div class="cart-item__name">
        <strong>${escapeHtml(p.name)}</strong>
        <small>${money(p.price)} · ${escapeHtml(p.category)}</small>
      </div>
      <div class="qty">
        <button data-dec="${p.id}" aria-label="Decrease quantity">−</button>
        <span>${qty}</span>
        <button data-inc="${p.id}" aria-label="Increase quantity">+</button>
      </div>
      <div style="text-align:right;min-width:90px">
        <strong>${money(p.price * qty)}</strong><br />
        <button class="btn btn--ghost btn--sm" data-remove="${p.id}" style="margin-top:6px">Remove</button>
      </div>
    </div>`;
}

async function render() {
  let cart, products;
  try {
    [cart, products] = await Promise.all([getCart(), getProducts()]);
  } catch (e) {
    serverError(e);
    cartList.innerHTML = serverDownHtml();
    return;
  }

  productMap = Object.fromEntries(products.map((p) => [p.id, p]));
  // Ignore any cart entries whose product no longer exists.
  cartData = {};
  Object.entries(cart).forEach(([id, qty]) => {
    if (productMap[id]) cartData[id] = qty;
  });

  const entries = Object.entries(cartData);

  if (entries.length === 0) {
    cartList.innerHTML = `
      <div class="empty">
        <div class="empty__emoji">🛍️</div>
        <h3>Your cart is empty</h3>
        <p>Looks like you haven't added anything yet.</p>
        <a href="../index.html#products" class="btn btn--primary" style="margin-top:14px">Start shopping</a>
      </div>`;
    subtitle.textContent = "Your cart is empty.";
  } else {
    cartList.innerHTML = entries
      .map(([id, qty]) => rowTemplate(productMap[id], qty))
      .join("");
    const count = entries.reduce((s, [, q]) => s + q, 0);
    subtitle.textContent = `You have ${count} item${count === 1 ? "" : "s"} in your cart.`;
  }

  // Totals (calculation feature)
  const subtotal = entries.reduce((s, [id, qty]) => s + productMap[id].price * qty, 0);
  const shipping = subtotal > 0 && subtotal < 50 ? 5.99 : 0;
  subtotalEl.textContent = money(subtotal);
  shippingEl.textContent = shipping === 0 ? "Free" : money(shipping);
  totalEl.textContent = money(subtotal + shipping);

  if (checkoutBtn) checkoutBtn.disabled = entries.length === 0;
  bindRowEvents();
  updateCartBadge();
}

function bindRowEvents() {
  cartList.querySelectorAll("[data-inc]").forEach((b) =>
    b.addEventListener("click", () => change(() => setCartQty(b.dataset.inc, (cartData[b.dataset.inc] || 0) + 1)))
  );
  cartList.querySelectorAll("[data-dec]").forEach((b) =>
    b.addEventListener("click", () => change(() => setCartQty(b.dataset.dec, (cartData[b.dataset.dec] || 0) - 1)))
  );
  cartList.querySelectorAll("[data-remove]").forEach((b) =>
    b.addEventListener("click", () =>
      change(async () => {
        const p = productMap[b.dataset.remove];
        await removeFromCart(b.dataset.remove);
        toast(`Removed “${p ? p.name : "item"}” from cart`, "info");
      })
    )
  );
}

async function change(action) {
  try {
    await action();
    await render();
  } catch (e) {
    serverError(e);
  }
}

/* ---------- Checkout form validation ---------- */
function showError(field, message) {
  const group = checkoutForm.querySelector(`#${field}`).closest(".field-group");
  group.classList.add("has-error");
  group.querySelector(".field-error").textContent = message;
}

function clearError(field) {
  const group = checkoutForm.querySelector(`#${field}`).closest(".field-group");
  group.classList.remove("has-error");
  group.querySelector(".field-error").textContent = "";
}

function validateCheckout() {
  let valid = true;
  const name = checkoutForm.name.value.trim();
  const email = checkoutForm.email.value.trim();
  const address = checkoutForm.address.value.trim();

  ["name", "email", "address"].forEach(clearError);

  if (name.length < 2) {
    showError("name", "Please enter your full name.");
    valid = false;
  }
  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRe.test(email)) {
    showError("email", "Please enter a valid email address.");
    valid = false;
  }
  if (address.length < 5) {
    showError("address", "Please enter a complete address.");
    valid = false;
  }
  return valid;
}

checkoutForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (Object.keys(cartData).length === 0) {
    toast("Your cart is empty.", "error");
    return;
  }
  if (!validateCheckout()) {
    toast("Please fix the errors in the form.", "error");
    return;
  }
  const name = checkoutForm.name.value.trim();
  try {
    await checkout(); // wipes data/cart.json back to {}
    checkoutForm.reset();
    await render();
    toast(`Thank you, ${name}! Your demo order is placed. 🎉`, "success");
  } catch (err) {
    serverError(err);
  }
});

["name", "email", "address"].forEach((f) =>
  checkoutForm.querySelector(`#${f}`).addEventListener("input", () => clearError(f))
);

render();
