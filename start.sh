#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PIDS=()

cleanup() {
  for pid in "${PIDS[@]}"; do
    kill "$pid" 2>/dev/null || true
  done
}

print_urls() {
  echo
  echo "Tela do bingo local: http://localhost:3000/"
  echo "Controle local: http://localhost:3001/"

  local ips
  ips="$(hostname -I 2>/dev/null || true)"

  for ip in $ips; do
    [[ "$ip" == 127.* ]] && continue
    [[ "$ip" == *:* ]] && continue

    echo "Tela do bingo na rede: http://${ip}:3000/"
    echo "Controle no celular: http://${ip}:3001/"
  done

  echo
  echo "Use Ctrl+C neste terminal para parar tudo."
}

trap cleanup EXIT INT TERM

echo "Iniciando servidor WebSocket..."
(cd "$ROOT_DIR/websocket-server" && node server.js) &
PIDS+=("$!")

sleep 2

echo "Iniciando tela do bingo..."
(cd "$ROOT_DIR/bingolar" && npm run dev -- -H 0.0.0.0 -p 3000) &
PIDS+=("$!")

echo "Iniciando controle..."
(cd "$ROOT_DIR/app-sender" && npm run dev -- -H 0.0.0.0 -p 3001) &
PIDS+=("$!")

sleep 5
print_urls

if command -v xdg-open >/dev/null 2>&1; then
  xdg-open http://localhost:3000/ >/dev/null 2>&1 || true
fi

wait -n "${PIDS[@]}"
