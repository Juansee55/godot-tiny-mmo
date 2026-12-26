#!/bin/bash
cd /app/game
./build/server.x86_64 --headless --main-pack build/server.pck --mode=master-server &
sleep 5
./build/server.x86_64 --headless --main-pack build/server.pck --mode=world-server &
sleep 5
./build/server.x86_64 --headless --main-pack build/server.pck --mode=gateway-server &
node /app/proxy.js
