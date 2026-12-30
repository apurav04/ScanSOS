#!/usr/bin/env bash
# ScanSOS one-shot server setup for Ubuntu (Oracle Cloud ARM VM).
# Run from the repo root:  bash deploy/setup.sh
set -euo pipefail
cd "$(dirname "$0")/.."

echo "==> Checking Docker"
if ! command -v docker >/dev/null 2>&1; then
    echo "==> Installing Docker"
    sudo apt-get update -qq
    sudo apt-get install -y -qq ca-certificates curl gnupg
    sudo install -m 0755 -d /etc/apt/keyrings
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
    sudo chmod a+r /etc/apt/keyrings/docker.gpg
    echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
        | sudo tee /etc/apt/sources.list.d/docker.list >/dev/null
    sudo apt-get update -qq
    sudo apt-get install -y -qq docker-ce docker-ce-cli containerd.io docker-compose-plugin
    sudo usermod -aG docker "$USER"
    echo "NOTE: log out and back in (or run 'newgrp docker') before the next step if docker says permission denied."
fi

echo "==> Checking memory (adding swap if under 3GB)"
MEM_KB=$(awk '/MemTotal/ {print $2}' /proc/meminfo)
if [ "$MEM_KB" -lt 3000000 ]; then
    if ! swapon --show | grep -q .; then
        echo "==> Creating 4GB swap file"
        sudo fallocate -l 4G /swapfile
        sudo chmod 600 /swapfile
        sudo mkswap /swapfile
        sudo swapon /swapfile
        echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
    fi
fi

echo "==> Setting up deploy/.env"
if [ ! -f deploy/.env ]; then
    cp deploy/.env.example deploy/.env
fi

read_env() {
    # Prints the current value of KEY from deploy/.env
    grep -E "^$1=" deploy/.env | head -1 | cut -d= -f2- || true
}
set_env() {
    # Sets KEY=value in deploy/.env, replacing any existing line
    if grep -qE "^$1=" deploy/.env; then
        sed -i "s|^$1=.*|$1=$2|" deploy/.env
    else
        echo "$1=$2" >> deploy/.env
    fi
}

ask() {
    local key="$1" label="$2" current
    current="$(read_env "$key")"
    if [ -n "$current" ]; then
        read -r -p "$label (current value kept, press Enter to keep): " answer
        [ -n "$answer" ] && set_env "$key" "$answer"
    else
        read -r -p "$label: " answer
        [ -n "$answer" ] && set_env "$key" "$answer"
    fi
}

ask DOMAIN "Public domain for HTTPS (e.g. scansos.duckdns.org)"
ask APP_FRONTEND_URL "Site URL with https:// (e.g. https://scansos.duckdns.org)"
ask SCANSOS_DATABASE_URL "Neon Postgres URL (postgresql://...)"
ask SPRING_DATA_REDIS_URL "Upstash Redis URL (rediss://...)"
ask BREVO_API_KEY "Brevo API key (Enter to skip = demo codes)"
ask BREVO_SENDER_EMAIL "Brevo sender email"
ask RAZORPAY_KEY_ID "Razorpay TEST key ID (Enter to unlock for free)"
ask RAZORPAY_KEY_SECRET "Razorpay TEST key secret"

echo "==> Building and starting containers (first build takes several minutes)"
cd deploy
docker compose up -d --build

echo ""
echo "Done. Check status with:  docker compose ps"
echo "Logs with:               docker compose logs -f app"
echo ""
echo "Point your domain's DNS A record at this server's public IP, then visit https://$DOMAIN"
