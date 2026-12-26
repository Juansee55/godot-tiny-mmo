#!/bin/bash
cd /app/game
godot --headless --import || true
godot --headless --path . --mode=master-server &
sleep 5
godot --headless --path . --mode=world-server &
sleep 5
godot --headless --path . --mode=gateway-server &
python3 -m http.server ${PORT:-10000}
