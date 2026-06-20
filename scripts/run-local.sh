#!/bin/bash
set -e

echo "=== Installing dependencies ==="
for service in user-service order-service notification-service; do
  echo "Installing $service..."
  (cd services/$service && npm install --silent)
done

echo ""
echo "=== Starting services ==="
cd services/user-service && node src/index.js &
PID1=$!
cd ../order-service && node src/index.js &
PID2=$!
cd ../notification-service && node src/index.js &
PID3=$!

echo "user-service      → http://localhost:3001"
echo "order-service     → http://localhost:3002"
echo "notification-svc  → http://localhost:3003"
echo ""
echo "Press Ctrl+C to stop all services"

trap "kill $PID1 $PID2 $PID3 2>/dev/null; exit" INT TERM
wait
