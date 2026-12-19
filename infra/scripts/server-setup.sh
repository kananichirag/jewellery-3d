#!/usr/bin/env bash
# One-time hardening + setup for a fresh Ubuntu 24.04 server (MASTER_PLAN §9.1, Phase 0).
# Run as root:  DOMAIN=yourdomain.com EMAIL=you@yourdomain.com ADMIN_USER=deploy bash server-setup.sh
set -euo pipefail
: "${DOMAIN:?set DOMAIN}" "${EMAIL:?set EMAIL}" "${ADMIN_USER:=deploy}"

apt-get update && apt-get -y upgrade
apt-get install -y ca-certificates curl gnupg ufw fail2ban unattended-upgrades certbot

# ── Admin user with SSH key only ─────────────────────────────────────
id "$ADMIN_USER" &>/dev/null || adduser --disabled-password --gecos "" "$ADMIN_USER"
usermod -aG sudo "$ADMIN_USER"
mkdir -p /home/$ADMIN_USER/.ssh && cp -n /root/.ssh/authorized_keys /home/$ADMIN_USER/.ssh/ 2>/dev/null || true
chown -R $ADMIN_USER:$ADMIN_USER /home/$ADMIN_USER/.ssh && chmod 700 /home/$ADMIN_USER/.ssh

# ── SSH: keys only, no root login ───────────────────────────────────
cat > /etc/ssh/sshd_config.d/90-hardening.conf <<CONF
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
PubkeyAuthentication yes
MaxAuthTries 3
CONF
systemctl reload ssh

# ── Firewall ────────────────────────────────────────────────────────
ufw default deny incoming
ufw default allow outgoing
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

# ── Fail2ban + automatic security updates ───────────────────────────
systemctl enable --now fail2ban
dpkg-reconfigure -f noninteractive unattended-upgrades

# ── Docker ──────────────────────────────────────────────────────────
install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo $VERSION_CODENAME) stable" > /etc/apt/sources.list.d/docker.list
apt-get update && apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
usermod -aG docker "$ADMIN_USER"
# Docker bypasses ufw for published ports; we publish only 80/443 (nginx), so that's intended.

# ── TLS certificates (Let's Encrypt) ────────────────────────────────
mkdir -p /var/www/certbot
certbot certonly --standalone --non-interactive --agree-tos -m "$EMAIL" \
  -d "$DOMAIN" -d "app.$DOMAIN" -d "api.$DOMAIN" -d "v.$DOMAIN"
# Renew through the running nginx (webroot) and reload it
cat > /etc/cron.d/certbot-renew <<CRON
0 3 * * * root certbot renew --webroot -w /var/www/certbot --quiet --deploy-hook "docker exec j3d-nginx-1 nginx -s reload"
CRON

echo "✔ Server ready. Next: clone the private repo as $ADMIN_USER, create .env, then"
echo "  docker compose -f infra/docker-compose.yml --env-file .env up -d --build"
