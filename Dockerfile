# Godot Tiny MMO for Northflank (portable: no host URL baked in).
# Client uses its own origin; world URL comes from PUBLIC_WORLD_URL at runtime.
FROM ubuntu:24.04

RUN apt-get update \
 && apt-get install -y --no-install-recommends curl unzip git nodejs python3 libfontconfig1 ca-certificates \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Pinned upstream commit (the one measured/tested locally, 2026-12-26).
ARG UPSTREAM_COMMIT=f4ed04f20963c3285117e58b1149fa1117658d3c
RUN git clone https://github.com/SlayHorizon/godot-tiny-mmo.git game \
 && cd game && git checkout "$UPSTREAM_COMMIT"

COPY start.sh proxy.js /app/
COPY patches/apply_patches.py /app/patches/
RUN cd /app/game && python3 /app/patches/apply_patches.py

# Godot 4.6 editor binary: builds the web client and runs the 3 servers.
RUN curl -sL -o /tmp/godot.zip https://github.com/godotengine/godot/releases/download/4.6-stable/Godot_v4.6-stable_linux.x86_64.zip \
 && unzip /tmp/godot.zip -d /usr/local/bin \
 && mv /usr/local/bin/Godot_v4.6-stable_linux.x86_64 /usr/local/bin/godot \
 && chmod +x /usr/local/bin/godot && rm /tmp/godot.zip

RUN mkdir -p ~/.local/share/godot/export_templates/4.6.stable \
 && curl -sL -o /tmp/t.tpz https://github.com/godotengine/godot/releases/download/4.6-stable/Godot_v4.6-stable_export_templates.tpz \
 && unzip -o -j /tmp/t.tpz 'templates/web_nothreads_*.zip' 'templates/linux_release.x86_64' 'templates/version.txt' -d ~/.local/share/godot/export_templates/4.6.stable \
 && rm /tmp/t.tpz

RUN cd /app/game && godot --headless --import || true
RUN cd /app/game && mkdir -p build/web \
 && godot --headless --export-release Web build/web/index.html \
 && test -f build/web/index.html \
 && ls -lh build/web \
 && rm -rf ~/.local/share/godot/export_templates

ENV PORT=10000
EXPOSE 10000
CMD ["bash", "start.sh"]
