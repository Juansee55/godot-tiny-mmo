FROM ubuntu:24.04
RUN apt-get update && apt-get install -y curl unzip git python3 libfontconfig1 ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
RUN git clone --depth 1 https://github.com/SlayHorizon/godot-tiny-mmo.git game
COPY start.sh /app/start.sh
RUN curl -sL -o /tmp/godot.zip https://github.com/godotengine/godot/releases/download/4.5.1-stable/Godot_v4.5.1-stable_linux.x86_64.zip && unzip /tmp/godot.zip -d /usr/local/bin && mv /usr/local/bin/Godot_v4.5.1-stable_linux.x86_64 /usr/local/bin/godot && chmod +x /usr/local/bin/godot
RUN cd /app/game && godot --headless --import || true
CMD ["bash","start.sh"]
