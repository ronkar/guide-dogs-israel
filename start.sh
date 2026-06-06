#!/bin/bash
# ═══════════════════════════════════════════════════
#  מרכז ישראלי לכלבי נחייה — Startup Script
# ═══════════════════════════════════════════════════

set -e

FRONTEND_DIR="/workspace/frontend"
BACKEND_DIR="/workspace/backend"

echo "🐕 מרכז ישראלי לכלבי נחייה — מאתחל שרתים..."

# ── 1. Kill existing processes on ports 5000 & 8080 ──
echo "🔴 מכבה תהליכים קיימים..."
fuser -k 5000/tcp 2>/dev/null || true
fuser -k 8080/tcp 2>/dev/null || true

# Kill any lingering vite or node processes
for pid in $(ls /proc | grep '^[0-9]' 2>/dev/null); do
  cmdline=$(cat /proc/$pid/cmdline 2>/dev/null | tr '\0' ' ')
  if echo "$cmdline" | grep -qE "vite|server\.js"; then
    kill -9 "$pid" 2>/dev/null || true
  fi
done

sleep 2

# ── 2. Build React frontend → /backend/dist ──────────
echo "⚙️  בונה את הפרונט..."
cd "$FRONTEND_DIR"
node_modules/.bin/vite build
echo "✅ Build הושלם!"

# ── 3. Start Node.js backend on port 8080 ────────────
echo "🚀 מפעיל Backend (port 8080)..."
node "$BACKEND_DIR/server.js" &
BACKEND_PID=$!
sleep 2

# ── 4. Start Vite dev server on port 5000 ────────────
echo "🚀 מפעיל Frontend dev server (port 5000)..."
cd "$FRONTEND_DIR"
node_modules/.bin/vite --port 5000 --host 0.0.0.0 &
FRONTEND_PID=$!
sleep 3

# ── 5. Health checks ─────────────────────────────────
BACKEND_STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:8080/ || echo "000")
FRONTEND_STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:5000/ || echo "000")

echo ""
echo "════════════════════════════════════════"
if [ "$BACKEND_STATUS" = "200" ]; then
  echo "  ✅ Backend  → http://localhost:8080  (HTTP $BACKEND_STATUS)"
else
  echo "  ❌ Backend  → HTTP $BACKEND_STATUS"
fi
if [ "$FRONTEND_STATUS" = "200" ]; then
  echo "  ✅ Frontend → http://localhost:5000  (HTTP $FRONTEND_STATUS)"
else
  echo "  ❌ Frontend → HTTP $FRONTEND_STATUS"
fi
echo "  🌐 ציבורי  → https://irondome.flashai.store"
echo "════════════════════════════════════════"
echo ""
echo "Backend PID:  $BACKEND_PID"
echo "Frontend PID: $FRONTEND_PID"
echo ""
echo "לעצירה: kill $BACKEND_PID $FRONTEND_PID"
