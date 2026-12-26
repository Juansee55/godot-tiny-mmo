#!/bin/bash
# Start master -> world -> gateway, waiting for each port, then the proxy.
set -u
APP_DIR="${APP_DIR:-/app}"
cd "$APP_DIR/game"

PIDS=()
cleanup() {
  kill "${PIDS[@]}" 2>/dev/null
  exit 0
}
trap cleanup SIGTERM SIGINT

wait_port() {
  local port=$1 name=$2
  for _ in $(seq 1 60); do
    if (exec 3<>"/dev/tcp/127.0.0.1/$port") 2>/dev/null; then
      exec 3>&- 3<&-
      echo "$name listening on $port"
      return 0
    fi
    sleep 1
  done
  echo "ERROR: $name did not open port $port in 60s" >&2
  return 1
}

"${GODOT_BIN:-godot}" --headless --path . --mode=master-server &
PIDS+=($!)
wait_port 8062 master-world-manager && wait_port 8064 master-gateway-manager || cleanup

"${GODOT_BIN:-godot}" --headless --path . --mode=world-server &
PIDS+=($!)
wait_port 8087 world || cleanup

"${GODOT_BIN:-godot}" --headless --path . --mode=gateway-server &
PIDS+=($!)
wait_port 8088 gateway || cleanup

node "$APP_DIR/proxy.js" &
PIDS+=($!)

# If any process dies, bring the container down so Northflank restarts it.
wait -n "${PIDS[@]}"
echo "a server process exited; shutting down" >&2
cleanup
