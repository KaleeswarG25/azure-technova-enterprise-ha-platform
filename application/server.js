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
    res.send(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>TechNova E-Commerce</title>
          <style>
            body {
              font-family: Arial;
              background: #f3f4f6;
              padding: 60px;
            }
            .container {
              background: white;
              padding: 35px;
              border-radius: 12px;
              max-width: 650px;
              margin: auto;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>TechNova E-Commerce</h1>
            <p>Azure Enterprise HA Platform</p>
            <p>Application Status: Running</p>
            <p>Instance: ${os.hostname()}</p>
            <a href="/api/products">View Products</a>
          </div>
        </body>
        </html>
    `);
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

        const productCards = products.map((product) => `
            <article class="product-card">
              <div class="product-icon" aria-hidden="true">TN</div>
              <span class="product-id">Product #${escapeHtml(product.ProductId)}</span>
              <h2>${escapeHtml(product.ProductName)}</h2>
              <div class="price">
                <span>INR</span>
                ${new Intl.NumberFormat("en-IN").format(product.Price)}
              </div>
            </article>
        `).join("");

        res.send(`
            <!DOCTYPE html>
            <html lang="en">
            <head>
              <meta charset="UTF-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <title>TechNova Products</title>
              <style>
                :root {
                  color-scheme: light;
                  --navy: #071a33;
                  --blue: #176b87;
                  --cyan: #64ccc5;
                  --cream: #f4f7fb;
                  --white: #ffffff;
                }
                * { box-sizing: border-box; }
                body {
                  margin: 0;
                  min-height: 100vh;
                  font-family: Inter, "Segoe UI", Arial, sans-serif;
                  color: var(--navy);
                  background:
                    radial-gradient(circle at top right, rgba(100, 204, 197, 0.25), transparent 28rem),
                    var(--cream);
                }
                header {
                  background: var(--navy);
                  color: var(--white);
                  padding: 28px clamp(20px, 6vw, 72px);
                  display: flex;
                  align-items: center;
                  justify-content: space-between;
                  gap: 20px;
                  box-shadow: 0 8px 30px rgba(7, 26, 51, 0.16);
                }
                .brand { display: flex; align-items: center; gap: 14px; }
                .logo {
                  width: 46px; height: 46px; border-radius: 14px;
                  display: grid; place-items: center;
                  background: linear-gradient(135deg, var(--cyan), #dafbff);
                  color: var(--navy); font-weight: 800;
                }
                h1 { margin: 0; font-size: clamp(22px, 3vw, 32px); }
                .status {
                  border: 1px solid rgba(255,255,255,.18);
                  border-radius: 999px;
                  padding: 9px 14px;
                  color: #d9f7f4;
                  background: rgba(255,255,255,.08);
                  font-size: 14px;
                  white-space: nowrap;
                }
                main {
                  max-width: 1180px;
                  margin: 0 auto;
                  padding: 48px clamp(20px, 5vw, 64px) 64px;
                }
                .heading { margin-bottom: 28px; }
                .heading p { color: #64748b; margin: 8px 0 0; }
                .grid {
                  display: grid;
                  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
                  gap: 22px;
                }
                .product-card {
                  min-height: 220px;
                  background: var(--white);
                  border: 1px solid #e5ebf2;
                  border-radius: 18px;
                  padding: 24px;
                  box-shadow: 0 12px 35px rgba(28, 63, 94, 0.08);
                  transition: transform .2s ease, box-shadow .2s ease;
                }
                .product-card:hover {
                  transform: translateY(-4px);
                  box-shadow: 0 18px 38px rgba(28, 63, 94, 0.13);
                }
                .product-icon {
                  width: 58px; height: 58px; border-radius: 16px;
                  display: grid; place-items: center;
                  background: #edfafa;
                  color: var(--blue);
                  font-weight: 800;
                  letter-spacing: 1px;
                  margin-bottom: 22px;
                }
                .product-id {
                  color: #7a8ba0;
                  font-size: 12px;
                  font-weight: 700;
                  text-transform: uppercase;
                }
                .product-card h2 {
                  min-height: 48px;
                  margin: 8px 0 18px;
                  font-size: 18px;
                  line-height: 1.35;
                }
                .price { color: var(--blue); font-size: 24px; font-weight: 800; }
                .price span { font-size: 12px; vertical-align: middle; margin-right: 5px; }
                footer {
                  display: flex;
                  justify-content: space-between;
                  flex-wrap: wrap;
                  gap: 10px;
                  color: #7a8ba0;
                  font-size: 13px;
                  margin-top: 34px;
                }
                footer a { color: var(--blue); text-decoration: none; font-weight: 700; }
                @media (max-width: 600px) {
                  header { align-items: flex-start; }
                  .status { font-size: 12px; }
                  main { padding-top: 34px; }
                }
              </style>
            </head>
            <body>
              <header>
                <div class="brand">
                  <div class="logo">TN</div>
                  <h1>TechNova</h1>
                </div>
                <div class="status">Healthy on ${escapeHtml(os.hostname())}</div>
              </header>
              <main>
                <div class="heading">
                  <h1>Product Catalogue</h1>
                  <p>${products.length} products available from Azure SQL Database</p>
                </div>
                <section class="grid">${productCards}</section>
                <footer>
                  <span>Azure Enterprise HA Platform</span>
                  <a href="/api/products.json">View JSON</a>
                </footer>
              </main>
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