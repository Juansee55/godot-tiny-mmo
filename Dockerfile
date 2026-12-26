FROM ubuntu:24.04
RUN apt-get update && apt-get install -y curl unzip git nodejs libfontconfig1 ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
RUN git clone --depth 1 https://github.com/SlayHorizon/godot-tiny-mmo.git game
COPY start.sh proxy.js /app/
RUN curl -sL -o /tmp/godot.zip https://github.com/godotengine/godot/releases/download/4.5.1-stable/Godot_v4.5.1-stable_linux.x86_64.zip && unzip /tmp/godot.zip -d /usr/local/bin && mv /usr/local/bin/Godot_v4.5.1-stable_linux.x86_64 /usr/local/bin/godot && chmod +x /usr/local/bin/godot
RUN mkdir -p ~/.local/share/godot/export_templates/4.5.1.stable && curl -sL -o /tmp/t.tpz https://github.com/godotengine/godot/releases/download/4.5.1-stable/Godot_v4.5.1-stable_export_templates.tpz && unzip -o -j /tmp/t.tpz 'templates/web_nothreads_*.zip' 'templates/version.txt' -d ~/.local/share/godot/export_templates/4.5.1.stable && rm /tmp/t.tpz
RUN cd /app/game && sed -i 's|https://ws.ekoniaonline.com|https://godot-tiny-mmo.onrender.com|' source/common/network/gateway_api.gd && sed -i 's|if client_version == server_version:|if true or client_version == server_version:|' source/server/gateway/http_server.gd && sed -i 's|public_url="127.0.0.1"|public_url="wss://godot-tiny-mmo.onrender.com/world"|' data/config/world_config.cfg && sed -i 's|pointing/emulate_mouse_from_touch=false|pointing/emulate_mouse_from_touch=true|' project.godot && sed -i 's|window/stretch/mode="canvas_items"|window/stretch/mode="canvas_items"\nwindow/stretch/aspect="expand"\nwindow/handheld/orientation="landscape"|' project.godot && sed -i 's|html/experimental_virtual_keyboard=false|html/experimental_virtual_keyboard=true|' export_presets.cfg && godot --headless --import || true
RUN cd /app/game && mkdir -p build/web && godot --headless --export-release Web build/web/index.html || true; ls -lh build/web
CMD ["bash","start.sh"]
