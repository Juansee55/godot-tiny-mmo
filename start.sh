#!/bin/bash
cd /app/game
godot --headless --path . --mode=master-server &
sleep 5
godot --headless --path . --mode=world-server &
sleep 5
godot --headless --path . --mode=gateway-server &
node /app/proxy.js
