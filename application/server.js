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

app.get("/api/products", async (req, res) => {
    try {
        const database = await getDatabase();

        const result = await database.request().query(`
            SELECT ProductId, ProductName, Price
            FROM dbo.Products
            ORDER BY ProductId
        `);

        res.json({
            instance: os.hostname(),
            products: result.recordset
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