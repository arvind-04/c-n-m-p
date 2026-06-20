#!/bin/bash
set -e

echo "=== Running all tests ==="
for service in user-service order-service notification-service; do
  echo ""
  echo "--- $service ---"
  (cd services/$service && npm test)
done

echo ""
echo "=== All tests passed ==="
