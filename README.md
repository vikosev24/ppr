# Voltix — Online Shop Demo ⚡

> Project topic **#3 — Online Shop Demo** for the 9th-grade Front-End project
> (HTML, CSS & JavaScript).

## Description
**Voltix** is a demo online electronics store. Visitors can browse a product
catalogue, search/filter/sort, add items to a cart, adjust quantities and
"place" a demo order. An admin page lets you add, edit, delete and toggle the
availability of products. Everything runs in the browser — no backend.

## Technologies used
- **HTML5** — semantic structure (`header`, `nav`, `main`, `section`, `article`, `footer`)
- **CSS3** — design system, Flexbox + CSS Grid, responsive layout, hover/transition animations, dark/light theme
- **Vanilla JavaScript** — all interactivity (front-end talks to the API with `fetch`)
- **Node.js backend** (zero dependencies) — a small `server.js` that stores **all data in real `.json` files**
- **JSON files** — `data/products.json`, `data/cart.json`, `data/settings.json`
- **Google Fonts** (Poppins)

## Features (10+ JavaScript functionalities)
1. **Add product** via a validated form (admin page)
2. **Edit product** — update an existing item
3. **Delete product** — with a confirmation modal
4. **Toggle status** — mark items available / sold out
5. **Search** products by name / description / category
6. **Filter** by category
7. **Sort** by price, rating or name
8. **Cart** — add items, change quantity, remove items
9. **Live price calculation** — subtotal, shipping and total
10. **Form validation** — name, email, address, price, rating… with clear messages
11. **JSON-file persistence** — all data saved to real `.json` files on the server, survives restarts
12. **Dark / light mode** — remembered between visits
13. **Toast notifications** + empty states + responsive mobile menu

## Project structure
```
project-root/
├── server.js           # Node.js backend: static files + JSON REST API
├── package.json        # npm start → node server.js (no dependencies)
├── index.html          # Home + product catalogue
├── pages/
│   ├── cart.html       # Cart & checkout (user space)
│   ├── admin.html      # Admin space — manage products (separate top bar)
│   └── about.html      # Project info & team
├── css/
│   ├── base.css        # Shared shell: tokens, header, footer, buttons, forms
│   ├── home.css        # Home page: hero, product grid, cards
│   ├── cart.css        # Cart page: items, quantity, summary
│   ├── admin.css       # Admin page: admin bar, list, modal
│   └── about.css       # About page: team, tech list
├── js/
│   ├── store.js        # API client + shared helpers (fetch, theme, toast)
│   ├── shop.js         # Catalogue: search / filter / sort
│   ├── cart.js         # Cart logic + checkout validation
│   └── admin.js        # CRUD for products
├── data/
│   ├── products.json   # Live product catalogue (read/written by the server)
│   ├── cart.json       # Live cart ({} when empty; wiped on checkout)
│   └── settings.json   # UI settings (theme)
└── README.md
```

## Running the project
This version uses a small Node.js backend so that all data is stored in real
`.json` files. **Node.js 16+** is required (no `npm install` needed — zero deps).

```bash
node server.js
```
Then open **http://localhost:3000** in your browser.
(Or run `npm start`.)

> Opening the HTML files directly with `file://` will **not** work, because the
> pages talk to the server's API. Always start `node server.js` first.

## REST API
| Method | Endpoint | Purpose |
| ------ | -------- | ------- |
| GET    | `/api/products`        | list products |
| POST   | `/api/products`        | add a product |
| PUT    | `/api/products/:id`    | update a product |
| DELETE | `/api/products/:id`    | delete a product |
| GET    | `/api/cart`            | get the cart |
| POST   | `/api/cart`            | add item (increment qty) |
| PUT    | `/api/cart`            | set item quantity |
| DELETE | `/api/cart/:id`        | remove an item |
| POST   | `/api/checkout`        | wipe the cart to `{}` |
| GET/PUT| `/api/settings`        | read / save the theme |
| POST   | `/api/reset`           | restore the demo catalogue |

## Managing visible products
Open the **Admin** page (footer → *Admin*, or `http://localhost:3000/pages/admin.html`).
Add, edit, delete or toggle availability there — every change is written straight
to `data/products.json`. You can also edit that JSON file by hand and reload.

## Note on GitHub Pages
GitHub Pages only serves static files, so it **cannot run `server.js`**. This
backend version is meant to run locally (or on any Node host). If you need a
GitHub Pages deployment for the assignment, that variant must use `localStorage`
instead of a server — ask and it can be provided.

## Team
| Member | Role |
| ------ | ---- |
| _Name_ | Team Leader / Scrum Master & documentation |
| _Name_ | HTML Developer — structure |
| _Name_ | CSS Developer — design & responsive |
| _Name_ | JavaScript Developer — interactivity |

## Use of artificial intelligence
This starter scaffold was generated with the help of an AI assistant (Claude)
and was reviewed, adapted and extended by the team. Edit this section to state
exactly which tool was used, by whom and for which part of the project.
