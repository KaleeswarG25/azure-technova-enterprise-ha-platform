const express = require("express");
const os = require("os");

const { DefaultAzureCredential } = require("@azure/identity");
const { SecretClient } = require("@azure/keyvault-secrets");

const sql = require("mssql");

const app = express();
const port = 80;

const keyVaultUrl = process.env.KEYVAULT_URL;

if (!keyVaultUrl) {
    throw new Error("KEYVAULT_URL is not configured");
}

const credential = new DefaultAzureCredential();

const secretClient = new SecretClient(
    keyVaultUrl,
    credential
);

let poolPromise;

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function getProductArt(name) {
    const product = String(name).toLowerCase();

    if (product.includes("laptop")) {
        return {
            className: "art-laptop",
            illustration: `<svg viewBox="0 0 300 210" role="img" aria-label="Laptop illustration">
              <ellipse cx="151" cy="177" rx="113" ry="12" fill="#12110f" opacity=".14"/>
              <rect x="76" y="34" width="148" height="106" rx="9" fill="#232b30"/>
              <rect x="83" y="41" width="134" height="91" rx="4" fill="url(#screen)"/>
              <path d="M66 144h168l18 19c2 3 0 7-5 7H53c-5 0-7-4-5-7l18-19Z" fill="#b9b8b2"/>
              <path d="M132 147h36l5 8h-46l5-8Z" fill="#8d8d89"/>
              <path d="M91 115c18-28 40-30 61-5 17-28 37-29 56-9v31H91v-17Z" fill="#f3d9bd" opacity=".78"/>
              <defs><linearGradient id="screen" x1="83" y1="41" x2="217" y2="132" gradientUnits="userSpaceOnUse"><stop stop-color="#b3d0c8"/><stop offset="1" stop-color="#ecd1ac"/></linearGradient></defs>
            </svg>`
        };
    }

    if (product.includes("mouse")) {
        return {
            className: "art-mouse",
            illustration: `<svg viewBox="0 0 300 210" role="img" aria-label="Wireless mouse illustration">
              <ellipse cx="151" cy="174" rx="71" ry="13" fill="#12110f" opacity=".12"/>
              <path d="M150 40c-35 0-58 26-58 65v23c0 34 24 56 58 56s58-22 58-56v-23c0-39-23-65-58-65Z" fill="url(#mouse)"/>
              <path d="M150 41v56m-58 0h116" stroke="#7e7167" stroke-width="2" opacity=".65"/>
              <rect x="145" y="58" width="10" height="22" rx="5" fill="#947a5c"/>
              <path d="M108 121c17 10 66 10 84 0" stroke="#fff" stroke-width="3" opacity=".5"/>
              <defs><linearGradient id="mouse" x1="93" y1="40" x2="212" y2="178" gradientUnits="userSpaceOnUse"><stop stop-color="#f8f3e9"/><stop offset="1" stop-color="#b3aaa0"/></linearGradient></defs>
            </svg>`
        };
    }

    if (product.includes("keyboard")) {
        return {
            className: "art-keyboard",
            illustration: `<svg viewBox="0 0 300 210" role="img" aria-label="Mechanical keyboard illustration">
              <ellipse cx="151" cy="160" rx="111" ry="15" fill="#12110f" opacity=".14"/>
              <g transform="rotate(-7 150 105)">
                <rect x="42" y="63" width="216" height="84" rx="13" fill="#343039"/>
                <rect x="50" y="70" width="200" height="70" rx="8" fill="#49434a"/>
                <g fill="#e1c89d">
                  <rect x="59" y="80" width="20" height="13" rx="3"/><rect x="85" y="80" width="20" height="13" rx="3"/><rect x="111" y="80" width="20" height="13" rx="3"/><rect x="137" y="80" width="20" height="13" rx="3"/><rect x="163" y="80" width="20" height="13" rx="3"/><rect x="189" y="80" width="20" height="13" rx="3"/><rect x="215" y="80" width="24" height="13" rx="3"/>
                  <rect x="62" y="101" width="24" height="13" rx="3"/><rect x="92" y="101" width="20" height="13" rx="3"/><rect x="118" y="101" width="20" height="13" rx="3"/><rect x="144" y="101" width="20" height="13" rx="3"/><rect x="170" y="101" width="20" height="13" rx="3"/><rect x="196" y="101" width="38" height="13" rx="3"/>
                  <rect x="70" y="122" width="26" height="11" rx="3"/><rect x="101" y="122" width="26" height="11" rx="3"/><rect x="132" y="122" width="55" height="11" rx="3"/><rect x="192" y="122" width="40" height="11" rx="3"/>
                </g>
              </g>
            </svg>`
        };
    }

    if (product.includes("monitor")) {
        return {
            className: "art-monitor",
            illustration: `<svg viewBox="0 0 300 210" role="img" aria-label="Monitor illustration">
              <ellipse cx="150" cy="177" rx="77" ry="10" fill="#12110f" opacity=".13"/>
              <rect x="53" y="37" width="194" height="117" rx="10" fill="#292d30"/>
              <rect x="61" y="45" width="178" height="101" rx="5" fill="url(#display)"/>
              <path d="M86 132c20-48 54-62 78-29 18-33 42-38 75-14v57H61v-14h25Z" fill="#f3e5cb" opacity=".78"/>
              <path d="M144 154h12v17h-12z" fill="#8c8981"/>
              <path d="M119 172h62c9 0 13 8 13 8h-88s4-8 13-8Z" fill="#b9b6ae"/>
              <defs><linearGradient id="display" x1="61" y1="45" x2="239" y2="146" gradientUnits="userSpaceOnUse"><stop stop-color="#8ba9a6"/><stop offset="1" stop-color="#d7bb91"/></linearGradient></defs>
            </svg>`
        };
    }

    return {
        className: "art-headphones",
        illustration: `<svg viewBox="0 0 300 210" role="img" aria-label="Headphones illustration">
          <ellipse cx="150" cy="176" rx="83" ry="12" fill="#12110f" opacity=".12"/>
          <path d="M83 117V96c0-42 30-70 67-70s67 28 67 70v21" fill="none" stroke="#4b3935" stroke-width="15" stroke-linecap="round"/>
          <rect x="69" y="104" width="39" height="66" rx="17" fill="url(#earcup)"/>
          <rect x="192" y="104" width="39" height="66" rx="17" fill="url(#earcup)"/>
          <rect x="78" y="113" width="20" height="48" rx="10" fill="#292323"/>
          <rect x="202" y="113" width="20" height="48" rx="10" fill="#292323"/>
          <path d="M105 105c6-29 23-45 45-45s39 16 45 45" fill="none" stroke="#dbc8a7" stroke-width="3" opacity=".8"/>
          <defs><linearGradient id="earcup" x1="69" y1="104" x2="108" y2="170" gradientUnits="userSpaceOnUse"><stop stop-color="#c9ae83"/><stop offset="1" stop-color="#77614c"/></linearGradient></defs>
        </svg>`
    };
}

async function getDatabase() {
    if (!poolPromise) {
        poolPromise = (async () => {
            const secret = await secretClient.getSecret(
                "SqlConnectionString"
            );

            return sql.connect(secret.value);
        })();
    }

    return poolPromise;
}

app.get("/", (req, res) => {
    res.redirect("/api/products");
});

app.get("/health", (req, res) => {
    res.status(200).json({
        status: "healthy",
        instance: os.hostname(),
        timestamp: new Date().toISOString()
    });
});

async function getProducts() {
    const database = await getDatabase();
    const result = await database.request().query(`
        SELECT ProductId, ProductName, Price
        FROM dbo.Products
        ORDER BY ProductId
    `);

    return result.recordset;
}

app.get("/api/products", async (req, res) => {
    try {
        const products = await getProducts();
        const acceptsJson = req.headers.accept &&
            req.headers.accept.includes("application/json") &&
            !req.headers.accept.includes("text/html");

        if (req.query.format === "json" || acceptsJson) {
            res.json({
                instance: os.hostname(),
                products
            });
            return;
        }

        const productCards = products.map((product, index) => {
            const art = getProductArt(product.ProductName);
            return `
                <article class="product-card">
                  <a class="product-visual ${art.className}" href="#product-${escapeHtml(product.ProductId)}" aria-label="Discover ${escapeHtml(product.ProductName)}">
                    <span class="edition">NO. ${String(index + 1).padStart(2, "0")}</span>
                    <span class="visual-glow"></span>
                    ${art.illustration}
                    <span class="quick-view">DISCOVER <span aria-hidden="true">↗</span></span>
                  </a>
                  <div class="product-info" id="product-${escapeHtml(product.ProductId)}">
                    <div class="product-meta"><span>TECHNOVA EDITION</span><span class="selection">CURATED</span></div>
                    <h2>${escapeHtml(product.ProductName)}</h2>
                    <div class="product-bottom">
                      <span class="price"><span>₹</span>${new Intl.NumberFormat("en-IN").format(product.Price)}</span>
                      <a class="add-link" href="#product-${escapeHtml(product.ProductId)}">VIEW PIECE <span aria-hidden="true">→</span></a>
                    </div>
                  </div>
                </article>
            `;
        }).join("");

        res.send(`
            <!DOCTYPE html>
            <html lang="en">
            <head>
              <meta charset="UTF-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <meta name="theme-color" content="#090909">
              <meta name="description" content="Discover the TechNova edit: a considered collection of beautifully designed technology.">
              <title>The Collection | TechNova</title>
              <link rel="preconnect" href="https://fonts.googleapis.com">
              <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
              <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Playfair+Display:wght@400;500;600&display=swap" rel="stylesheet">
              <style>
                :root {
                  color-scheme: dark;
                  --ink: #090909;
                  --panel: #11100f;
                  --gold: #c9ab72;
                  --gold-light: #ead9b4;
                  --muted: #89847a;
                  --paper: #f2eee6;
                }
                * { box-sizing: border-box; }
                html { scroll-behavior: smooth; }
                body {
                  margin: 0;
                  min-width: 320px;
                  min-height: 100vh;
                  color: var(--paper);
                  background: var(--ink);
                  font-family: "DM Sans", "Segoe UI", sans-serif;
                }
                a { color: inherit; }
                .announcement {
                  min-height: 29px;
                  padding: 7px 16px;
                  background: #c8a96d;
                  color: #14120e;
                  text-align: center;
                  font-size: 9px;
                  letter-spacing: 1.8px;
                  text-transform: uppercase;
                }
                .site-header {
                  position: relative;
                  z-index: 1;
                  min-height: 68px;
                  padding: 0 clamp(22px, 6vw, 90px);
                  background: rgba(9, 9, 9, .98);
                  display: flex;
                  align-items: center;
                  justify-content: space-between;
                  border-bottom: 1px solid rgba(201, 171, 114, .15);
                }
                .wordmark {
                  text-decoration: none;
                  font-family: "Playfair Display", Georgia, serif;
                  font-size: 20px;
                  letter-spacing: 4px;
                  white-space: nowrap;
                }
                .wordmark span { color: var(--gold); }
                nav { display: flex; align-items: center; gap: clamp(17px, 3vw, 42px); }
                nav a, .header-action {
                  color: #aaa59a;
                  text-decoration: none;
                  font-size: 9px;
                  letter-spacing: 1.7px;
                  text-transform: uppercase;
                  transition: color .2s ease;
                }
                nav a:hover, .header-action:hover { color: var(--gold-light); }
                .header-action { border-left: 1px solid #37332c; padding-left: 23px; }
                .hero {
                  position: relative;
                  overflow: hidden;
                  padding: 53px 20px 34px;
                  text-align: center;
                  background: radial-gradient(ellipse at 50% 105%, rgba(116, 87, 44, .17), transparent 55%);
                }
                .eyebrow {
                  color: var(--gold);
                  font-size: 9px;
                  letter-spacing: 3px;
                  text-transform: uppercase;
                }
                .hero h1 {
                  margin: 13px 0 10px;
                  color: #e9e1d3;
                  font-family: "Playfair Display", Georgia, serif;
                  font-size: clamp(37px, 5vw, 59px);
                  font-weight: 400;
                  letter-spacing: -.8px;
                  line-height: 1.08;
                }
                .hero p {
                  margin: 0 auto;
                  color: #938d82;
                  font-size: 12px;
                  letter-spacing: .5px;
                  line-height: 1.8;
                }
                .collection {
                  max-width: 1370px;
                  margin: 0 auto;
                  padding: 0 clamp(22px, 5.3vw, 78px) 38px;
                }
                .collection-topline {
                  display: flex;
                  justify-content: space-between;
                  align-items: center;
                  padding: 0 0 14px;
                  border-bottom: 1px solid #27241f;
                  color: #777168;
                  font-size: 9px;
                  letter-spacing: 1.7px;
                  text-transform: uppercase;
                }
                .product-grid {
                  display: grid;
                  grid-template-columns: repeat(4, minmax(0, 1fr));
                  gap: 17px;
                  padding-top: 20px;
                }
                .product-card {
                  min-width: 0;
                  padding: 8px 8px 15px;
                  background: linear-gradient(160deg, #121110, #0d0d0c);
                  border: 1px solid #211f1b;
                  transition: border-color .25s ease, transform .25s ease;
                }
                .product-card:hover { transform: translateY(-4px); border-color: #796643; }
                .product-visual {
                  position: relative;
                  display: flex;
                  height: clamp(175px, 20vw, 255px);
                  overflow: hidden;
                  align-items: center;
                  justify-content: center;
                  text-decoration: none;
                  isolation: isolate;
                }
                .art-laptop { background: linear-gradient(145deg, #b2c4bc, #e1d4bf 55%, #c3b39c); }
                .art-mouse { background: linear-gradient(145deg, #e7d8c6, #c9b8a8 52%, #ad9c8b); }
                .art-keyboard { background: linear-gradient(145deg, #b8a69e, #d9c8b1 52%, #af9683); }
                .art-monitor { background: linear-gradient(145deg, #b7c8c0, #e2d4be 53%, #c1ae95); }
                .art-headphones { background: linear-gradient(145deg, #d9c3aa, #eddfca 51%, #bda68b); }
                .product-visual svg {
                  position: relative;
                  z-index: 1;
                  display: block;
                  width: 100%;
                  height: 88%;
                  filter: drop-shadow(0 13px 10px rgba(20, 15, 11, .13));
                }
                .edition {
                  position: absolute;
                  z-index: 2;
                  top: 12px;
                  left: 12px;
                  color: rgba(31, 26, 20, .66);
                  font-size: 8px;
                  letter-spacing: 1.5px;
                }
                .quick-view {
                  position: absolute;
                  z-index: 2;
                  right: 0;
                  bottom: 0;
                  left: 0;
                  padding: 13px;
                  color: #fff;
                  background: rgba(13, 12, 10, .82);
                  font-size: 8px;
                  letter-spacing: 2px;
                  text-align: center;
                  opacity: 0;
                  transform: translateY(5px);
                  transition: opacity .2s ease, transform .2s ease;
                }
                .quick-view span { color: var(--gold-light); margin-left: 6px; }
                .product-visual:hover .quick-view, .product-visual:focus-visible .quick-view {
                  opacity: 1;
                  transform: translateY(0);
                }
                .product-info { padding: 16px 8px 0; }
                .product-meta, .product-bottom {
                  display: flex;
                  justify-content: space-between;
                  align-items: center;
                }
                .product-meta {
                  color: #827c70;
                  font-size: 7px;
                  letter-spacing: 1.4px;
                }
                .selection { color: var(--gold); font-size: 7px; letter-spacing: 1px; white-space: nowrap; }
                .product-info h2 {
                  min-height: 42px;
                  margin: 9px 0 13px;
                  color: #e9e2d8;
                  font-family: "Playfair Display", Georgia, serif;
                  font-size: clamp(15px, 1.5vw, 19px);
                  font-weight: 400;
                  line-height: 1.35;
                }
                .product-bottom {
                  min-height: 33px;
                  border-top: 1px solid #29251f;
                  padding-top: 11px;
                }
                .price { color: #ddd2bd; font-size: 14px; letter-spacing: .3px; }
                .price span { color: var(--gold); font-size: 12px; margin-right: 2px; }
                .add-link {
                  color: var(--gold);
                  font-size: 7px;
                  letter-spacing: 1.3px;
                  text-decoration: none;
                  white-space: nowrap;
                }
                .add-link span { padding-left: 4px; }
                .view-all {
                  display: table;
                  margin: 25px auto 0;
                  padding: 12px 25px;
                  border: 1px solid #514735;
                  color: #d4c8b1;
                  font-size: 8px;
                  letter-spacing: 1.8px;
                  text-decoration: none;
                  transition: background .2s ease, border-color .2s ease;
                }
                .view-all:hover { background: #201b12; border-color: var(--gold); }
                .site-footer {
                  display: flex;
                  justify-content: space-between;
                  gap: 16px;
                  padding: 18px clamp(22px, 6vw, 90px);
                  border-top: 1px solid #211f1b;
                  color: #777168;
                  font-size: 9px;
                  letter-spacing: 1px;
                }
                .site-footer a { color: var(--gold); text-decoration: none; }
                @media (max-width: 850px) {
                  .product-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 13px; }
                  .product-visual { height: clamp(175px, 34vw, 260px); }
                }
                @media (max-width: 580px) {
                  .site-header { min-height: 62px; padding: 0 17px; }
                  .wordmark { font-size: 17px; letter-spacing: 3px; }
                  nav { gap: 13px; }
                  nav a { font-size: 8px; letter-spacing: .7px; }
                  nav a:nth-child(2), nav a:nth-child(3) { display: none; }
                  .header-action { padding-left: 12px; font-size: 8px; }
                  .hero { padding: 47px 18px 28px; }
                  .hero p { max-width: 310px; }
                  .collection { padding-right: 15px; padding-left: 15px; }
                  .product-grid { gap: 9px; padding-top: 13px; }
                  .product-card { padding: 5px 5px 12px; }
                  .product-visual { height: 158px; }
                  .product-info { padding: 12px 5px 0; }
                  .product-meta { font-size: 6px; letter-spacing: .8px; }
                  .selection { font-size: 6px; letter-spacing: .5px; }
                  .product-info h2 { min-height: 40px; font-size: 15px; }
                  .price { font-size: 12px; }
                  .add-link { font-size: 6px; letter-spacing: .7px; }
                }
                @media (prefers-reduced-motion: reduce) {
                  *, *::before, *::after { scroll-behavior: auto !important; transition-duration: .01ms !important; }
                }
              </style>
            </head>
            <body>
              <div class="announcement">A considered collection of everyday essentials</div>
              <header class="site-header">
                <a class="wordmark" href="/" aria-label="TechNova home">TECH<span>N</span>OVA</a>
                <nav aria-label="Main navigation">
                  <a href="/">Home</a>
                  <a href="#collection">The edit</a>
                  <a href="#story">Our story</a>
                </nav>
                <a class="header-action" href="/api/products.json">Catalogue data ↗</a>
              </header>
              <main>
                <section class="hero" id="story">
                  <div class="eyebrow">The TechNova edit &nbsp;·&nbsp; No. 01</div>
                  <h1>Technology, considered.</h1>
                  <p>Thoughtful design. Everyday icons.<br>Discover our curated collection of essentials.</p>
                </section>
                <section class="collection" id="collection" aria-label="Featured products">
                  <div class="collection-topline">
                    <span>Objects of everyday excellence</span>
                    <span>${products.length} considered pieces</span>
                  </div>
                  <div class="product-grid">${productCards}</div>
                  <a class="view-all" href="#collection">EXPLORE THE COLLECTION &nbsp; ↓</a>
                </section>
              </main>
              <footer class="site-footer">
                <span>TECHNOVA &nbsp;·&nbsp; AZURE ENTERPRISE COLLECTION</span>
                <span>Thoughtfully selected. <a href="/health">System status ↗</a></span>
              </footer>
            </body>
            </html>
        `);

    } catch (error) {
        console.error("Database request failed:", error.message);

        res.status(503).json({
            error: "Database temporarily unavailable"
        });
    }
});

app.get("/api/products.json", async (req, res) => {
    try {
        const products = await getProducts();
        res.json({
            instance: os.hostname(),
            products
        });
    } catch (error) {
        console.error("Database request failed:", error.message);
        res.status(503).json({
            error: "Database temporarily unavailable"
        });
    }
});

app.listen(port, "0.0.0.0", () => {
    console.log(`TechNova running on port ${port}`);
});