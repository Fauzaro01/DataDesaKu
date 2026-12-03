# Deployment Guide

Panduan lengkap untuk deploy DataDesaKu ke berbagai platform.

## 📋 Table of Contents

- [Pre-deployment Checklist](#pre-deployment-checklist)
- [Environment Variables](#environment-variables)
- [Docker Deployment](#docker-deployment)
- [Railway Deployment](#railway-deployment)
- [Render Deployment](#render-deployment)
- [VPS Deployment (Ubuntu)](#vps-deployment-ubuntu)
- [Post-deployment Steps](#post-deployment-steps)

---

## Pre-deployment Checklist

- [ ] Generate strong `SESSION_SECRET` dan `IOT_API_KEY`
- [ ] Setup production database (MySQL 8.0+)
- [ ] Configure environment variables
- [ ] Test locally with production env
- [ ] Run database migrations
- [ ] Build Tailwind CSS (minified)
- [ ] Review security settings
- [ ] Setup HTTPS/SSL certificate
- [ ] Configure domain/subdomain
- [ ] Setup monitoring & logging

---

## Environment Variables

Required environment variables untuk production:

```bash
# Server
NODE_ENV=production
PORT=3000

# Database
DATABASE_URL="mysql://username:password@host:3306/database"

# Security
SESSION_SECRET="generate-with: node -e console.log(require('crypto').randomBytes(32).toString('hex'))"
IOT_API_KEY="generate-with: node -e console.log(require('crypto').randomBytes(24).toString('hex'))"
```

---

## Docker Deployment

### Method 1: Docker Compose (Recommended)

```bash
# Clone repository
git clone https://github.com/fauzaro01/DataDesaKu.git
cd DataDesaKu

# Copy & configure .env
cp .env.example .env
nano .env  # Edit environment variables

# Start services
docker-compose up -d

# Check logs
docker-compose logs -f app

# Stop services
docker-compose down
```

### Method 2: Manual Docker

```bash
# Build image
docker build -t datadesaku:latest .

# Create network
docker network create datadesaku-network

# Run MySQL
docker run -d \
  --name datadesaku-mysql \
  --network datadesaku-network \
  -e MYSQL_ROOT_PASSWORD=rootpassword \
  -e MYSQL_DATABASE=datadesaku \
  -e MYSQL_USER=datadesaku \
  -e MYSQL_PASSWORD=datadesaku123 \
  -v mysql_data:/var/lib/mysql \
  mysql:8.0

# Run application
docker run -d \
  --name datadesaku-app \
  --network datadesaku-network \
  -p 3000:3000 \
  -e NODE_ENV=production \
  -e DATABASE_URL="mysql://datadesaku:datadesaku123@datadesaku-mysql:3306/datadesaku" \
  -e SESSION_SECRET="your-secret-here" \
  -e IOT_API_KEY="your-api-key-here" \
  datadesaku:latest
```

---

## Railway Deployment

Railway adalah platform hosting modern dengan free tier.

### Steps:

1. **Install Railway CLI:**
   ```bash
   npm install -g @railway/cli
   ```

2. **Login:**
   ```bash
   railway login
   ```

3. **Initialize Project:**
   ```bash
   railway init
   ```

4. **Add MySQL Database:**
   - Go to Railway dashboard
   - Click "New" → "Database" → "MySQL"
   - Copy `DATABASE_URL` connection string

5. **Set Environment Variables:**
   ```bash
   railway variables set NODE_ENV=production
   railway variables set SESSION_SECRET="your-secret"
   railway variables set IOT_API_KEY="your-api-key"
   # DATABASE_URL auto-set by Railway
   ```

6. **Deploy:**
   ```bash
   railway up
   ```

7. **Generate Domain:**
   - Go to Settings → Generate Domain
   - Your app will be live at: `your-app.up.railway.app`

---

## Render Deployment

Render offers free hosting dengan auto-deploys dari Git.

### Steps:

1. **Push to GitHub:**
   ```bash
   git push origin main
   ```

2. **Create Render Account:**
   - Go to https://render.com
   - Sign up dengan GitHub

3. **Create Web Service:**
   - Click "New" → "Web Service"
   - Connect GitHub repository
   - Settings:
     - **Name:** datadesaku
     - **Environment:** Node
     - **Build Command:** `npm install && npx prisma generate && npx tailwindcss -i ./public/input.css -o ./public/tailwind.css --minify`
     - **Start Command:** `node index.js`

4. **Add Environment Variables:**
   - `NODE_ENV`: `production`
   - `DATABASE_URL`: (from MySQL add-on)
   - `SESSION_SECRET`: (generate random string)
   - `IOT_API_KEY`: (generate random string)

5. **Add MySQL Database:**
   - Click "New" → "MySQL"
   - Link to your web service
   - Copy connection string to `DATABASE_URL`

6. **Deploy:**
   - Render will auto-deploy on every Git push

---

## VPS Deployment (Ubuntu)

Deploy ke VPS seperti DigitalOcean, Linode, atau AWS EC2.

### Prerequisites:
- Ubuntu 20.04+ server
- Root or sudo access
- Domain pointing to server IP

### Step-by-Step:

#### 1. Initial Server Setup

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install MySQL 8
sudo apt install -y mysql-server
sudo mysql_secure_installation

# Install Nginx
sudo apt install -y nginx

# Install PM2 (process manager)
sudo npm install -g pm2
```

#### 2. Setup MySQL Database

```bash
# Login to MySQL
sudo mysql -u root -p

# Create database & user
CREATE DATABASE datadesaku;
CREATE USER 'datadesaku'@'localhost' IDENTIFIED BY 'strong_password_here';
GRANT ALL PRIVILEGES ON datadesaku.* TO 'datadesaku'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

#### 3. Clone & Setup Application

```bash
# Create app directory
sudo mkdir -p /var/www/datadesaku
cd /var/www/datadesaku

# Clone repository
sudo git clone https://github.com/fauzaro01/DataDesaKu.git .

# Install dependencies
sudo npm ci --only=production

# Create .env file
sudo nano .env
# Paste your environment variables

# Generate Prisma client
sudo npx prisma generate

# Run migrations
sudo npx prisma migrate deploy

# Build Tailwind CSS
sudo npx tailwindcss -i ./public/input.css -o ./public/tailwind.css --minify

# Set correct permissions
sudo chown -R www-data:www-data /var/www/datadesaku
```

#### 4. Setup PM2

```bash
# Start application
pm2 start index.js --name datadesaku

# Save PM2 config
pm2 save

# Setup PM2 auto-start on boot
pm2 startup systemd
# Run the command PM2 outputs

# Check status
pm2 status
pm2 logs datadesaku
```

#### 5. Setup Nginx Reverse Proxy

```bash
# Create Nginx config
sudo nano /etc/nginx/sites-available/datadesaku
```

Paste this configuration:

```nginx
server {
    listen 80;
    server_name your-domain.com www.your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # WebSocket support for Socket.IO
    location /socket.io/ {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

Enable site:

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/datadesaku /etc/nginx/sites-enabled/

# Test Nginx config
sudo nginx -t

# Restart Nginx
sudo systemctl restart nginx
```

#### 6. Setup SSL with Let's Encrypt

```bash
# Install Certbot
sudo apt install -y certbot python3-certbot-nginx

# Get SSL certificate
sudo certbot --nginx -d your-domain.com -d www.your-domain.com

# Auto-renewal test
sudo certbot renew --dry-run
```

---

## Post-deployment Steps

### 1. Verify Deployment

```bash
# Check application health
curl https://your-domain.com

# Check database connection
# Login to admin panel and verify data
```

### 2. Setup Monitoring

**PM2 Monitoring (VPS):**
```bash
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 7
```

**Health Check:**
- Setup UptimeRobot or similar service
- Monitor endpoint: `https://your-domain.com`

### 3. Setup Backups

**Database Backup Script:**

Create `/opt/backup-datadesaku.sh`:

```bash
#!/bin/bash
BACKUP_DIR="/var/backups/datadesaku"
DATE=$(date +%Y%m%d_%H%M%S)
mkdir -p $BACKUP_DIR

# Backup database
mysqldump -u datadesaku -p'your-password' datadesaku > $BACKUP_DIR/db_$DATE.sql

# Backup uploads folder
tar -czf $BACKUP_DIR/uploads_$DATE.tar.gz /var/www/datadesaku/uploads

# Keep only last 7 days
find $BACKUP_DIR -name "*.sql" -mtime +7 -delete
find $BACKUP_DIR -name "*.tar.gz" -mtime +7 -delete
```

Setup cron:

```bash
sudo chmod +x /opt/backup-datadesaku.sh
sudo crontab -e
# Add this line:
0 2 * * * /opt/backup-datadesaku.sh
```

### 4. Security Hardening

```bash
# Setup firewall
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable

# Install fail2ban
sudo apt install -y fail2ban
sudo systemctl enable fail2ban
sudo systemctl start fail2ban
```

---

## Troubleshooting

### Application won't start

```bash
# Check logs
pm2 logs datadesaku

# Check environment variables
cat .env

# Test database connection
mysql -u datadesaku -p
```

### Database connection error

- Verify `DATABASE_URL` format
- Check MySQL is running: `sudo systemctl status mysql`
- Test connection: `mysql -h host -u user -p database`

### Nginx 502 Bad Gateway

```bash
# Check if app is running
pm2 status

# Check app is listening on correct port
sudo netstat -tulpn | grep 3000

# Check Nginx logs
sudo tail -f /var/log/nginx/error.log
```

---

## Rollback Deployment

```bash
# VPS with PM2
cd /var/www/datadesaku
git pull origin main  # or specific commit
pm2 restart datadesaku

# Docker
docker-compose down
docker-compose pull
docker-compose up -d

# Railway/Render
# Use dashboard to rollback to previous deployment
```

---

For more help, see [README.md](../README.md) or create an [issue](https://github.com/fauzaro01/DataDesaKu/issues).
