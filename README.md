# TechNova Azure High-Availability Product Catalogue

A Node.js and Express product catalogue deployed on Microsoft Azure. The app
reads product data from Azure SQL, retrieves its SQL connection string from
Azure Key Vault, and serves the catalogue through an Azure Application Gateway
and a two-instance Virtual Machine Scale Set.

<p align="center">
  <img src="screenshots/technova-storefront.png" alt="TechNova dark and gold storefront with five product cards" width="100%">
</p>

**Live demo:** [https://20.219.169.253/](https://20.219.169.253/)

> The demo currently uses an IP address rather than a DNS hostname. Depending
> on the browser and the deployed certificate, HTTPS may show a certificate
> warning.

## Contents

- [What is implemented](#what-is-implemented)
- [Architecture](#architecture)
- [Application routes](#application-routes)
- [Azure deployment](#azure-deployment)
- [Run locally](#run-locally)
- [Deploy an application update](#deploy-an-application-update)
- [Security and limitations](#security-and-limitations)
- [Repository layout](#repository-layout)

## What is implemented

- Responsive, dark-and-gold product catalogue with custom inline SVG
  illustrations and mobile-friendly layouts.
- Live product names and prices queried from the Azure SQL
  `dbo.Products` table.
- Azure Key Vault integration using `DefaultAzureCredential`. The app reads
  the `SqlConnectionString` secret when it first needs the database.
- Instance name in the health response and storefront, useful for observing
  requests served by different VM Scale Set instances.
- A Linux bootstrap script that installs Node.js 20, creates a systemd
  service, and starts the app.

The storefront is a read-only catalogue demo. It does not currently implement
shopping cart, checkout, customer accounts, product images from a media
service, or order management. The product illustrations are inline SVGs, not
photographs.

## Architecture

```mermaid
flowchart LR
    Visitor -->|HTTPS| Gateway["Application Gateway WAF v2"]
    Gateway -->|HTTP, port 80| VMSS["Linux VM Scale Set<br/>2 application instances"]
    VMSS -->|T-SQL| SQL["Azure SQL Database<br/>dbo.Products"]
    VMSS -->|Managed identity via DefaultAzureCredential| Vault["Azure Key Vault<br/>SqlConnectionString"]
    Vault -->|SQL connection string| VMSS
```

The application listens on port `80`. The Azure environment also has a storage
account provisioned, but the current application does not use Blob Storage.
Azure resources are managed in the Azure environment; this repository does not
currently include Bicep, Terraform, or ARM templates.

## Application routes

| Method | Route | Response |
| --- | --- | --- |
| `GET` | `/` | Redirects to `/api/products`. |
| `GET` | `/api/products` | HTML storefront in a browser. Returns JSON when the request accepts `application/json`, or when `?format=json` is specified. |
| `GET` | `/api/products.json` | JSON product data. |
| `GET` | `/health` | JSON process health, instance name, and timestamp. This does not check database availability. |

Example JSON response:

```json
{
  "instance": "vmss-instance-name",
  "products": [
    {
      "ProductId": 1,
      "ProductName": "Laptop",
      "Price": 65000
    }
  ]
}
```

The products endpoints return HTTP `503` with
`{"error":"Database temporarily unavailable"}` if Key Vault or the database
cannot be reached.

## Azure deployment

The demo is deployed in Azure with:

- Application Gateway WAF v2 as the public entry point.
- A Linux Virtual Machine Scale Set with two application instances.
- Azure SQL Database for the product catalogue.
- Azure Key Vault for the SQL connection string.
- Managed identity authentication through Azure Identity.

Current endpoints:

- Storefront: [https://20.219.169.253/](https://20.219.169.253/)
- Health: [https://20.219.169.253/health](https://20.219.169.253/health)
- Products JSON: [https://20.219.169.253/api/products.json](https://20.219.169.253/api/products.json)

### Required configuration

| Setting | Purpose |
| --- | --- |
| `KEYVAULT_URL` | Full URL of the Azure Key Vault, for example `https://<vault-name>.vault.azure.net/`. Required at startup. |
| Key Vault secret `SqlConnectionString` | Connection string used to connect to Azure SQL. The app retrieves it at runtime. |

The identity used by the app must be allowed to read the `SqlConnectionString`
secret. The app host must also be able to reach Key Vault and Azure SQL.

## Run locally

Requirements: Node.js 20+, npm, Azure CLI, access to the Key Vault secret, and
permission to bind to port `80`.

1. Sign in with an identity that can read the Key Vault secret:

   ```sh
   az login
   ```

2. Set the Key Vault URL and install dependencies:

   ```sh
   export KEYVAULT_URL="https://<vault-name>.vault.azure.net/"
   cd application
   npm install
   ```

   In PowerShell, set the variable with:

   ```powershell
   $env:KEYVAULT_URL = "https://<vault-name>.vault.azure.net/"
   ```

3. Start the server in a process with permission to listen on port `80`:

   ```sh
   npm start
   ```

Open `http://localhost/`. On a hosted Azure VM, configure a managed identity
with permission to read the secret and set `KEYVAULT_URL` in the service
environment.

## Deploy an application update

`application/bootstrap.sh` is intended for a **new Ubuntu Linux VM**. It
installs Node.js 20 and the production dependencies, clones this repository to
`/opt/technova`, and creates/enables the `technova` systemd service.

For an existing VM, update the checkout and restart the service on each
instance (or use your VM Scale Set rollout process):

```sh
cd /opt/technova
git pull --ff-only origin main
cd application
npm install --omit=dev
sudo systemctl restart technova
```

Before reusing the bootstrap script for another environment, update its
repository and Key Vault URL to match that environment.

## Security and limitations

- Do not commit credentials or SQL connection strings. Keep the SQL connection
  string in Key Vault.
- The product and health endpoints are currently public and do not require
  user authentication.
- The API is read-only and currently has no pagination or product-detail
  endpoint.
- The bootstrap script removes `/opt/technova` before cloning. Use it only
  when provisioning a new VM, not to update an existing instance.
- The systemd unit created by the bootstrap script currently runs as `root`.
  For a production deployment, use a dedicated service account and review the
  VM, Key Vault, SQL, network, and TLS configuration.

## Repository layout

```text
.
├── application/
│   ├── bootstrap.sh       # Linux VM bootstrap and systemd service setup
│   ├── package.json       # Node.js dependencies and start script
│   └── server.js          # Express routes, Azure clients, and storefront
├── docs/
│   └── 10-validation.md   # Recorded Azure endpoint validation
├── screenshots/
│   └── technova-storefront.png
└── README.md
```
