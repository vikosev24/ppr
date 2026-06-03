/* ============================================================
   store.js — front-end API client for the Voltix Node backend.
   All data lives in JSON files on the server (data/*.json).
   No localStorage or sessionStorage is used anywhere.
   ============================================================ */

/* ---------- Low-level fetch helpers ---------- */
async function apiGet(path) {
  const res = await fetch(path, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`GET ${path} → ${res.status}`);
  return res.json();
}

async function apiSend(method, path, body) {
  const res = await fetch(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status}`);
  return res.json();
}

/* ---------- Products ---------- */
const getProducts = () => apiGet("/api/products");
const createProduct = (product) => apiSend("POST", "/api/products", product);
const updateProduct = (id, changes) => apiSend("PUT", `/api/products/${id}`, changes);
const deleteProduct = (id) => apiSend("DELETE", `/api/products/${id}`);
const resetData = () => apiSend("POST", "/api/reset");

/* ---------- Cart ---------- */
const getCart = () => apiGet("/api/cart");
const addToCart = (id, qty = 1) => apiSend("POST", "/api/cart", { id, qty });
const setCartQty = (id, qty) => apiSend("PUT", "/api/cart", { id, qty });
const removeFromCart = (id) => apiSend("DELETE", `/api/cart/${id}`);
const checkout = () => apiSend("POST", "/api/checkout");

/* ---------- Settings (theme) ---------- */
const saveTheme = (theme) => apiSend("PUT", "/api/settings", { theme });

/* ---------- Cart badge ---------- */
function cartCountFrom(cart) {
  return Object.values(cart).reduce((sum, q) => sum + q, 0);
}

async function updateCartBadge() {
  let count = 0;
  try {
    count = cartCountFrom(await getCart());
  } catch (e) {
    /* server down — leave badge at 0 */
  }
  document.querySelectorAll("[data-cart-badge]").forEach((badge) => {
    badge.textContent = count;
    badge.classList.toggle("is-empty", count === 0);
  });
}

/* ---------- Formatting helpers ---------- */
const money = (n) => "$" + Number(n).toFixed(2);

const stars = (rating) => {
  const full = Math.round(rating);
  return "★".repeat(full) + "☆".repeat(5 - full);
};

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/* A friendly message shown when the API can't be reached. */
function serverDownHtml() {
  return `
    <div class="empty" style="grid-column:1/-1">
      <div class="empty__emoji">🔌</div>
      <h3>Can't reach the server</h3>
      <p>Start the backend in a terminal, then reload:</p>
      <p><code>node server.js</code> &nbsp;→&nbsp; open <code>http://localhost:3000</code></p>
    </div>`;
}

function serverError(e) {
  console.error(e);
  toast("Cannot reach the server. Run: node server.js", "error");
}

/* ---------- Toast notifications ---------- */
function toast(message, type = "success") {
  let host = document.querySelector(".toast-host");
  if (!host) {
    host = document.createElement("div");
    host.className = "toast-host";
    document.body.appendChild(host);
  }
  const el = document.createElement("div");
  el.className = "toast toast--" + type;
  el.textContent = message;
  host.appendChild(el);
  requestAnimationFrame(() => el.classList.add("toast--show"));
  setTimeout(() => {
    el.classList.remove("toast--show");
    setTimeout(() => el.remove(), 300);
  }, 2600);
}

/* ---------- Theme ----------
   The server injects the saved theme into <html data-theme="…">, so the
   first paint is already correct. Toggling updates the DOM and the file. */
function syncThemeButtons(theme) {
  document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    btn.textContent = theme === "dark" ? "☀️" : "🌙";
    btn.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
  });
}

async function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme") || "light";
  const next = current === "light" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", next);
  syncThemeButtons(next);
  try {
    await saveTheme(next);
  } catch (e) {
    toast("Couldn't save theme to the server.", "error");
  }
}

/* ---------- Shared shell init ---------- */
function initShell() {
  syncThemeButtons(document.documentElement.getAttribute("data-theme") || "light");

  document.querySelectorAll("[data-theme-toggle]").forEach((btn) =>
    btn.addEventListener("click", toggleTheme)
  );

  const toggle = document.querySelector("[data-nav-toggle]");
  const links = document.querySelector("[data-nav-links]");
  if (toggle && links) {
    toggle.addEventListener("click", () => links.classList.toggle("is-open"));
  }

  updateCartBadge();
}

document.addEventListener("DOMContentLoaded", initShell);
