/* ============================================================
   shop.js — home catalogue: load from API, search, filter, sort
   ============================================================ */

const grid = document.getElementById("product-grid");
const searchInput = document.getElementById("search");
const categorySelect = document.getElementById("category");
const sortSelect = document.getElementById("sort");
const resultCount = document.querySelector("[data-result-count]");
const statCount = document.querySelector('[data-stat="count"]');

let allProducts = [];
const state = { search: "", category: "all", sort: "featured" };

/* Build the category dropdown from the loaded products. */
function populateCategories() {
  const cats = [...new Set(allProducts.map((p) => p.category))].sort();
  categorySelect.length = 1; // keep the "All categories" option
  cats.forEach((cat) => {
    const opt = document.createElement("option");
    opt.value = cat;
    opt.textContent = cat;
    categorySelect.appendChild(opt);
  });
}

/* Apply search + filter + sort to the in-memory product list. */
function getVisibleProducts() {
  let list = [...allProducts];
  const q = state.search.trim().toLowerCase();

  if (q) {
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }

  if (state.category !== "all") {
    list = list.filter((p) => p.category === state.category);
  }

  switch (state.sort) {
    case "price-asc":  list.sort((a, b) => a.price - b.price); break;
    case "price-desc": list.sort((a, b) => b.price - a.price); break;
    case "rating":     list.sort((a, b) => b.rating - a.rating); break;
    case "name":       list.sort((a, b) => a.name.localeCompare(b.name)); break;
    default:           list.sort((a, b) => (b.featured === true) - (a.featured === true));
  }
  return list;
}

function cardTemplate(p) {
  const outBadge = p.inStock ? "" : `<span class="card__out">Sold out</span>`;
  const btn = p.inStock
    ? `<button class="btn btn--primary btn--sm" data-add="${p.id}">Add to cart</button>`
    : `<button class="btn btn--ghost btn--sm" disabled>Unavailable</button>`;

  return `
    <article class="card">
      <div class="card__media" style="background:${p.gradient}">
        <span class="card__cat">${escapeHtml(p.category)}</span>
        ${outBadge}
        <span>${p.emoji}</span>
      </div>
      <div class="card__body">
        <h3 class="card__name">${escapeHtml(p.name)}</h3>
        <div class="card__rating">${stars(p.rating)}<span>${Number(p.rating).toFixed(1)}</span></div>
        <p class="card__desc">${escapeHtml(p.description)}</p>
        <div class="card__foot">
          <span class="card__price">${money(p.price)}</span>
          ${btn}
        </div>
      </div>
    </article>`;
}

function render() {
  const list = getVisibleProducts();

  if (list.length === 0) {
    grid.innerHTML = `
      <div class="empty" style="grid-column:1/-1">
        <div class="empty__emoji">🛒</div>
        <h3>No products found</h3>
        <p>Try a different search term or category.</p>
      </div>`;
  } else {
    grid.innerHTML = list.map(cardTemplate).join("");
  }

  resultCount.textContent = `Showing ${list.length} of ${allProducts.length} products`;

  grid.querySelectorAll("[data-add]").forEach((btn) =>
    btn.addEventListener("click", async () => {
      btn.disabled = true;
      try {
        await addToCart(btn.dataset.add, 1);
        await updateCartBadge();
        const p = allProducts.find((x) => x.id === btn.dataset.add);
        toast(`Added “${p ? p.name : "item"}” to cart`, "success");
      } catch (e) {
        serverError(e);
      } finally {
        btn.disabled = false;
      }
    })
  );
}

/* ---------- Events ---------- */
searchInput.addEventListener("input", (e) => {
  state.search = e.target.value;
  render();
});
categorySelect.addEventListener("change", (e) => {
  state.category = e.target.value;
  render();
});
sortSelect.addEventListener("change", (e) => {
  state.sort = e.target.value;
  render();
});

/* ---------- Init ---------- */
async function load() {
  try {
    allProducts = await getProducts();
  } catch (e) {
    serverError(e);
    grid.innerHTML = serverDownHtml();
    resultCount.textContent = "Server offline";
    return;
  }
  populateCategories();
  if (statCount) statCount.textContent = allProducts.length;
  render();
}

load();
