#!/bin/bash
# SocialCMS Production Startup Script
set -e

APP_DIR="/root/socialcms"
BACKEND_DIR="$APP_DIR/backend"
LOG_DIR="/var/log/socialcms"

echo "🚀 Starting SocialCMS..."

# Ensure PostgreSQL is running
pg_isready -q || {
  echo "⚡ Starting PostgreSQL..."
  pg_ctlcluster 16 main start 2>/dev/null || true
  sleep 2
}

mkdir -p "$LOG_DIR"

# Fix permissions for nginx to read the frontend build
chmod 755 /root
chmod -R 755 "$APP_DIR/frontend/build"

# Initialize database
cd "$BACKEND_DIR"
python3 -c "
import sys
sys.path.insert(0, '.')
from app import create_app, init_db
app = create_app('production')
init_db(app)
print('✅ DB initialized')
"

# Kill any existing gunicorn
pkill -f "gunicorn.*socialcms" 2>/dev/null || true
sleep 1

# Start backend with gunicorn
echo "🔧 Starting backend (gunicorn)..."
cd "$BACKEND_DIR"
gunicorn wsgi:application \
  --bind 127.0.0.1:5000 \
  --workers 2 \
  --timeout 30 \
  --access-logfile "$LOG_DIR/access.log" \
  --error-logfile "$LOG_DIR/error.log" \
  --pid /tmp/socialcms.pid \
  --daemon

sleep 2
echo "✅ Backend started (PID: $(cat /tmp/socialcms.pid 2>/dev/null || echo 'unknown'))"

echo "✅ SocialCMS is running!"
echo "   Backend:  http://127.0.0.1:5000"
echo "   Public:   http://68.183.191.208:8080"
