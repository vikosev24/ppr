/* ============================================================
   admin.js — manage products via the API (add, edit, delete, status)
   ============================================================ */

const form = document.getElementById("product-form");
const formTitle = document.getElementById("form-title");
const submitBtn = document.getElementById("submit-btn");
const cancelBtn = document.getElementById("cancel-btn");
const idField = document.getElementById("product-id");
const adminList = document.getElementById("admin-list");
const adminSearch = document.getElementById("admin-search");
const resetBtn = document.getElementById("reset-btn");

const modal = document.getElementById("confirm-modal");
const confirmText = document.getElementById("confirm-text");
const confirmOk = document.getElementById("confirm-ok");
const confirmCancel = document.getElementById("confirm-cancel");

let products = [];
let pendingDeleteId = null;

/* ---------- Load + render ---------- */
async function load() {
  try {
    products = await getProducts();
  } catch (e) {
    serverError(e);
    adminList.innerHTML = serverDownHtml();
    return;
  }
  renderList();
}

function renderList() {
  const q = adminSearch.value.trim().toLowerCase();
  const list = q ? products.filter((p) => p.name.toLowerCase().includes(q)) : products;

  if (list.length === 0) {
    adminList.innerHTML = `
      <div class="empty">
        <div class="empty__emoji">📦</div>
        <h3>No products</h3>
        <p>Add one using the form, or reset the demo data.</p>
      </div>`;
    return;
  }

  adminList.innerHTML = list
    .map(
      (p) => `
      <div class="admin-item">
        <div class="admin-item__icon" style="background:${p.gradient}">${p.emoji}</div>
        <div class="admin-item__meta">
          <strong>${escapeHtml(p.name)}</strong>
          <small>${money(p.price)} · ${escapeHtml(p.category)} · ${Number(p.rating).toFixed(1)}★</small><br />
          <span class="pill ${p.inStock ? "pill--ok" : "pill--off"}">
            ${p.inStock ? "Available" : "Unavailable"}
          </span>
        </div>
        <div class="admin-item__actions">
          <button class="btn btn--ghost btn--sm" data-toggle="${p.id}">
            ${p.inStock ? "Mark sold out" : "Mark available"}
          </button>
          <button class="btn btn--ghost btn--sm" data-edit="${p.id}">Edit</button>
          <button class="btn btn--danger btn--sm" data-del="${p.id}">Delete</button>
        </div>
      </div>`
    )
    .join("");

  adminList.querySelectorAll("[data-edit]").forEach((b) =>
    b.addEventListener("click", () => startEdit(b.dataset.edit))
  );
  adminList.querySelectorAll("[data-del]").forEach((b) =>
    b.addEventListener("click", () => askDelete(b.dataset.del))
  );
  adminList.querySelectorAll("[data-toggle]").forEach((b) =>
    b.addEventListener("click", () => toggleStock(b.dataset.toggle))
  );
}

/* ---------- Validation ---------- */
function showError(id, msg) {
  const group = document.getElementById(id).closest(".field-group");
  group.classList.add("has-error");
  group.querySelector(".field-error").textContent = msg;
}
function clearError(id) {
  const group = document.getElementById(id).closest(".field-group");
  group.classList.remove("has-error");
  group.querySelector(".field-error").textContent = "";
}

function validate(data) {
  let ok = true;
  ["p-name", "p-price", "p-category", "p-emoji", "p-rating", "p-desc"].forEach(clearError);

  if (data.name.length < 3) { showError("p-name", "Name must be at least 3 characters."); ok = false; }
  if (isNaN(data.price) || data.price <= 0) { showError("p-price", "Enter a price greater than 0."); ok = false; }
  if (!data.category) { showError("p-category", "Please choose a category."); ok = false; }
  if (!data.emoji) { showError("p-emoji", "Add an emoji icon."); ok = false; }
  if (isNaN(data.rating) || data.rating < 0 || data.rating > 5) { showError("p-rating", "Rating must be between 0 and 5."); ok = false; }
  if (data.description.length < 10) { showError("p-desc", "Description must be at least 10 characters."); ok = false; }
  return ok;
}

/* ---------- Add / update ---------- */
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = {
    name: document.getElementById("p-name").value.trim(),
    price: parseFloat(document.getElementById("p-price").value),
    category: document.getElementById("p-category").value,
    emoji: document.getElementById("p-emoji").value.trim(),
    rating: parseFloat(document.getElementById("p-rating").value),
    description: document.getElementById("p-desc").value.trim(),
    inStock: document.getElementById("p-stock").checked,
  };

  if (!validate(data)) {
    toast("Please fix the highlighted fields.", "error");
    return;
  }

  const editingId = idField.value;
  submitBtn.disabled = true;
  try {
    if (editingId) {
      await updateProduct(editingId, data);
      toast(`Updated “${data.name}”.`, "success");
    } else {
      await createProduct(data);
      toast(`Added “${data.name}” to the catalogue.`, "success");
    }
    resetForm();
    await load();
  } catch (err) {
    serverError(err);
  } finally {
    submitBtn.disabled = false;
  }
});

/* ---------- Edit ---------- */
function startEdit(id) {
  const p = products.find((x) => x.id === id);
  if (!p) return;
  idField.value = p.id;
  document.getElementById("p-name").value = p.name;
  document.getElementById("p-price").value = p.price;
  document.getElementById("p-category").value = p.category;
  document.getElementById("p-emoji").value = p.emoji;
  document.getElementById("p-rating").value = p.rating;
  document.getElementById("p-desc").value = p.description;
  document.getElementById("p-stock").checked = p.inStock;

  formTitle.textContent = "Edit product";
  submitBtn.textContent = "Save changes";
  cancelBtn.hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

cancelBtn.addEventListener("click", resetForm);

function resetForm() {
  form.reset();
  idField.value = "";
  document.getElementById("p-stock").checked = true;
  formTitle.textContent = "Add a new product";
  submitBtn.textContent = "Add product";
  cancelBtn.hidden = true;
  ["p-name", "p-price", "p-category", "p-emoji", "p-rating", "p-desc"].forEach(clearError);
}

/* ---------- Toggle availability ---------- */
async function toggleStock(id) {
  const p = products.find((x) => x.id === id);
  if (!p) return;
  try {
    await updateProduct(id, { inStock: !p.inStock });
    toast(`“${p.name}” is now ${!p.inStock ? "available" : "sold out"}.`, "info");
    await load();
  } catch (e) {
    serverError(e);
  }
}

/* ---------- Delete with confirmation modal ---------- */
function askDelete(id) {
  const p = products.find((x) => x.id === id);
  pendingDeleteId = id;
  confirmText.textContent = `Delete “${p ? p.name : "this product"}”? This cannot be undone.`;
  modal.classList.add("is-open");
}

function closeModal() {
  modal.classList.remove("is-open");
  pendingDeleteId = null;
}

confirmCancel.addEventListener("click", closeModal);
modal.addEventListener("click", (e) => {
  if (e.target === modal) closeModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && modal.classList.contains("is-open")) closeModal();
});

confirmOk.addEventListener("click", async () => {
  if (!pendingDeleteId) return;
  const id = pendingDeleteId;
  closeModal();
  try {
    await deleteProduct(id);
    toast("Product deleted.", "success");
    await load();
    await updateCartBadge();
  } catch (e) {
    serverError(e);
  }
});

/* ---------- Reset demo data ---------- */
resetBtn.addEventListener("click", async () => {
  try {
    await resetData();
    resetForm();
    await load();
    await updateCartBadge();
    toast("Demo catalogue restored.", "info");
  } catch (e) {
    serverError(e);
  }
});

/* ---------- Events / init ---------- */
adminSearch.addEventListener("input", renderList);
["p-name", "p-price", "p-category", "p-emoji", "p-rating", "p-desc"].forEach((id) =>
  document.getElementById(id).addEventListener("input", () => clearError(id))
);

load();
