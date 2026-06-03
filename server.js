/* ============================================================
   server.js — Voltix backend
   A tiny zero-dependency Node.js server that:
     • serves the static site (HTML / CSS / JS)
     • injects the saved theme into every HTML page (no flash)
     • exposes a JSON REST API that reads/writes real .json files
       in the data/ folder (products, cart, settings)
   Run with:  node server.js   →   http://localhost:3000
   ============================================================ */

const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const DATA = path.join(ROOT, "data");
const PRODUCTS_FILE = path.join(DATA, "products.json");
const CART_FILE = path.join(DATA, "cart.json");
const SETTINGS_FILE = path.join(DATA, "settings.json");
const PORT = process.env.PORT || 3000;

/* Seed catalogue used to (re)create products.json. */
const SEED_PRODUCTS = [
  { id: "p-headphones", name: "Aurora Wireless Headphones", category: "Audio",       price: 199.99, emoji: "🎧", gradient: "linear-gradient(135deg,#6d5efc,#46b1ff)", rating: 4.8, description: "Active noise cancelling over-ear headphones with 40h battery life and plush memory-foam cushions.", inStock: true,  featured: true  },
  { id: "p-watch",      name: "Pulse Smart Watch",          category: "Wearables",   price: 149.0,  emoji: "⌚", gradient: "linear-gradient(135deg,#ff7eb3,#ff758c)", rating: 4.6, description: "Track heart rate, sleep and workouts on a vivid always-on AMOLED display.", inStock: true,  featured: true  },
  { id: "p-laptop",     name: "Nimbus Ultrabook 14\"",      category: "Computing",   price: 1099.0, emoji: "💻", gradient: "linear-gradient(135deg,#43e97b,#38f9d7)", rating: 4.9, description: "Featherweight aluminium laptop with a 14-inch 2.8K screen and all-day battery.", inStock: true,  featured: true  },
  { id: "p-speaker",    name: "Boom Portable Speaker",      category: "Audio",       price: 79.5,   emoji: "🔊", gradient: "linear-gradient(135deg,#fa709a,#fee140)", rating: 4.4, description: "Waterproof Bluetooth speaker with deep bass and 24h of music on a single charge.", inStock: true,  featured: false },
  { id: "p-phone",      name: "Zen Phone X",                category: "Computing",   price: 899.0,  emoji: "📱", gradient: "linear-gradient(135deg,#30cfd0,#330867)", rating: 4.7, description: "Edge-to-edge 6.5\" display, triple camera system and 5G in a slim ceramic body.", inStock: true,  featured: true  },
  { id: "p-bulb",       name: "Lumi Smart Bulb Pack",       category: "Smart Home",  price: 39.99,  emoji: "💡", gradient: "linear-gradient(135deg,#f6d365,#fda085)", rating: 4.3, description: "Set of 3 colour-changing Wi-Fi bulbs controllable from your phone or voice assistant.", inStock: true,  featured: false },
  { id: "p-controller", name: "Vortex Game Controller",     category: "Gaming",      price: 59.0,   emoji: "🎮", gradient: "linear-gradient(135deg,#667eea,#764ba2)", rating: 4.5, description: "Low-latency wireless controller with haptic triggers and a 30h rechargeable battery.", inStock: false, featured: false },
  { id: "p-camera",     name: "Snap Mirrorless Camera",     category: "Accessories", price: 649.0,  emoji: "📷", gradient: "linear-gradient(135deg,#c471f5,#fa71cd)", rating: 4.8, description: "24MP mirrorless camera with 4K video and a flip-out touchscreen for creators.", inStock: true,  featured: false },
  { id: "p-keyboard",   name: "Click Mechanical Keyboard",  category: "Accessories", price: 89.99,  emoji: "⌨️", gradient: "linear-gradient(135deg,#0ba360,#3cba92)", rating: 4.6, description: "Hot-swappable mechanical keyboard with per-key RGB and satisfying tactile switches.", inStock: true,  featured: false },
  { id: "p-drone",      name: "SkyHawk Mini Drone",         category: "Gaming",      price: 129.0,  emoji: "🚁", gradient: "linear-gradient(135deg,#4facfe,#00f2fe)", rating: 4.2, description: "Compact foldable drone with a stabilised HD camera and 18 minutes of flight time.", inStock: true,  featured: false },
];

const GRADIENTS = [
  "linear-gradient(135deg,#6d5efc,#46b1ff)",
  "linear-gradient(135deg,#ff7eb3,#ff758c)",
  "linear-gradient(135deg,#43e97b,#38f9d7)",
  "linear-gradient(135deg,#fa709a,#fee140)",
  "linear-gradient(135deg,#667eea,#764ba2)",
  "linear-gradient(135deg,#4facfe,#00f2fe)",
  "linear-gradient(135deg,#c471f5,#fa71cd)",
];

/* ---------- JSON file helpers ---------- */
function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (e) {
    return fallback;
  }
}

function writeJson(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

function ensureData() {
  if (!fs.existsSync(DATA)) fs.mkdirSync(DATA, { recursive: true });
  if (!fs.existsSync(PRODUCTS_FILE)) writeJson(PRODUCTS_FILE, SEED_PRODUCTS);
  if (!fs.existsSync(CART_FILE)) writeJson(CART_FILE, {});
  if (!fs.existsSync(SETTINGS_FILE)) writeJson(SETTINGS_FILE, { theme: "light" });
}

function genId(name) {
  const slug = String(name || "item")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  return "p-" + slug + "-" + Math.random().toString(36).slice(2, 6);
}

/* ---------- HTTP helpers ---------- */
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ico": "image/x-icon",
};

function send(res, status, body, type = "text/plain; charset=utf-8") {
  res.writeHead(status, { "Content-Type": type });
  res.end(body);
}

function sendJson(res, status, obj) {
  send(res, status, JSON.stringify(obj), "application/json; charset=utf-8");
}

function readBody(req) {
  return new Promise((resolve) => {
    let raw = "";
    req.on("data", (chunk) => (raw += chunk));
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) {
        resolve({});
      }
    });
  });
}

/* ---------- API ---------- */
async function handleApi(req, res, urlPath) {
  const parts = urlPath.split("/").filter(Boolean); // ["api", resource, id?]
  const resource = parts[1];
  const id = parts[2] ? decodeURIComponent(parts[2]) : null;
  const method = req.method;

  /* ----- Products (CRUD) ----- */
  if (resource === "products") {
    if (method === "GET" && !id) {
      return sendJson(res, 200, readJson(PRODUCTS_FILE, []));
    }
    if (method === "POST" && !id) {
      const body = await readBody(req);
      const products = readJson(PRODUCTS_FILE, []);
      const product = {
        featured: false,
        gradient: GRADIENTS[Math.floor(Math.random() * GRADIENTS.length)],
        ...body,
        id: genId(body.name),
      };
      products.unshift(product);
      writeJson(PRODUCTS_FILE, products);
      return sendJson(res, 201, product);
    }
    if (method === "PUT" && id) {
      const body = await readBody(req);
      const products = readJson(PRODUCTS_FILE, []);
      const idx = products.findIndex((p) => p.id === id);
      if (idx === -1) return sendJson(res, 404, { error: "Product not found" });
      products[idx] = { ...products[idx], ...body, id };
      writeJson(PRODUCTS_FILE, products);
      return sendJson(res, 200, products[idx]);
    }
    if (method === "DELETE" && id) {
      const products = readJson(PRODUCTS_FILE, []).filter((p) => p.id !== id);
      writeJson(PRODUCTS_FILE, products);
      const cart = readJson(CART_FILE, {});
      if (cart[id]) {
        delete cart[id];
        writeJson(CART_FILE, cart);
      }
      return sendJson(res, 200, { ok: true });
    }
  }

  /* ----- Cart ----- */
  if (resource === "cart") {
    if (method === "GET" && !id) {
      return sendJson(res, 200, readJson(CART_FILE, {}));
    }
    if (method === "POST" && !id) {
      // increment quantity
      const body = await readBody(req);
      const cart = readJson(CART_FILE, {});
      const qty = Number(body.qty) || 1;
      cart[body.id] = (cart[body.id] || 0) + qty;
      writeJson(CART_FILE, cart);
      return sendJson(res, 200, cart);
    }
    if (method === "PUT" && !id) {
      // set absolute quantity
      const body = await readBody(req);
      const cart = readJson(CART_FILE, {});
      const qty = Number(body.qty) || 0;
      if (qty <= 0) delete cart[body.id];
      else cart[body.id] = qty;
      writeJson(CART_FILE, cart);
      return sendJson(res, 200, cart);
    }
    if (method === "DELETE" && id) {
      const cart = readJson(CART_FILE, {});
      delete cart[id];
      writeJson(CART_FILE, cart);
      return sendJson(res, 200, cart);
    }
    if (method === "DELETE" && !id) {
      writeJson(CART_FILE, {});
      return sendJson(res, 200, {});
    }
  }

  /* ----- Checkout: wipe the cart file back to {} ----- */
  if (resource === "checkout" && method === "POST") {
    writeJson(CART_FILE, {});
    return sendJson(res, 200, { ok: true, cart: {} });
  }

  /* ----- Settings (theme) ----- */
  if (resource === "settings") {
    if (method === "GET") {
      return sendJson(res, 200, readJson(SETTINGS_FILE, { theme: "light" }));
    }
    if (method === "PUT") {
      const body = await readBody(req);
      const settings = readJson(SETTINGS_FILE, { theme: "light" });
      if (body.theme === "light" || body.theme === "dark") {
        settings.theme = body.theme;
      }
      writeJson(SETTINGS_FILE, settings);
      return sendJson(res, 200, settings);
    }
  }

  /* ----- Reset demo data ----- */
  if (resource === "reset" && method === "POST") {
    writeJson(PRODUCTS_FILE, SEED_PRODUCTS);
    writeJson(CART_FILE, {});
    return sendJson(res, 200, { ok: true });
  }

  return sendJson(res, 404, { error: "Unknown API endpoint" });
}

/* ---------- Static files (with theme injection for HTML) ---------- */
function serveStatic(req, res, urlPath) {
  let rel = decodeURIComponent(urlPath.split("?")[0]);
  if (rel === "/") rel = "/index.html";

  const filePath = path.normalize(path.join(ROOT, rel));
  if (!filePath.startsWith(ROOT)) {
    return send(res, 403, "Forbidden");
  }

  fs.readFile(filePath, (err, data) => {
    if (err) return send(res, 404, "404 — Not found");
    const ext = path.extname(filePath).toLowerCase();
    const type = TYPES[ext] || "application/octet-stream";

    if (ext === ".html") {
      const theme = readJson(SETTINGS_FILE, { theme: "light" }).theme || "light";
      const html = data
        .toString("utf8")
        .replace(/data-theme="[^"]*"/, `data-theme="${theme}"`);
      return send(res, 200, html, type);
    }
    send(res, 200, data, type);
  });
}

/* ---------- Boot ---------- */
ensureData();

const server = http.createServer((req, res) => {
  const urlPath = req.url.split("?")[0];
  if (urlPath.startsWith("/api/")) {
    handleApi(req, res, urlPath).catch((e) => {
      console.error(e);
      sendJson(res, 500, { error: "Server error" });
    });
  } else {
    serveStatic(req, res, req.url);
  }
});

server.listen(PORT, () => {
  console.log(`\n  ⚡ Voltix is running → http://localhost:${PORT}\n`);
  console.log("  Data files: data/products.json · data/cart.json · data/settings.json");
  console.log("  Press Ctrl+C to stop.\n");
});
