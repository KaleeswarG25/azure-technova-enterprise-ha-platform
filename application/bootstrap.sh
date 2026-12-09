#!/bin/bash

set -euxo pipefail

apt-get update

apt-get install -y \
    curl \
    ca-certificates \
    git

curl -fsSL https://deb.nodesource.com/setup_20.x | bash -

apt-get install -y nodejs

rm -rf /opt/technova
mkdir -p /opt/technova

git clone --depth 1 \
    https://github.com/KaleeswarG25/azure-technova-enterprise-ha-platform.git \
    /opt/technova

cd /opt/technova/application

npm install --omit=dev

cat > /etc/systemd/system/technova.service <<'EOF'
[Unit]
Description=TechNova Application
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
WorkingDirectory=/opt/technova/application
Environment=KEYVAULT_URL=https://kv-tn-ha-2390.vault.azure.net/
ExecStart=/usr/bin/node /opt/technova/application/server.js
Restart=always
RestartSec=5
User=root

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload

systemctl enable technova

systemctl start technova