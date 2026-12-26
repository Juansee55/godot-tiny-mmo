#!/usr/bin/env python3
"""Apply Juan's deployment patches to a pinned checkout of godot-tiny-mmo.

Run from the game root. Every patch must match exactly once; if upstream
changes, the build fails loudly instead of silently shipping a broken game.
"""
import pathlib
import sys

ROOT = pathlib.Path.cwd()


def patch(rel_path: str, old: str, new: str) -> None:
    path = ROOT / rel_path
    text = path.read_text(encoding="utf-8")
    count = text.count(old)
    if count != 1:
        sys.exit(f"PATCH FAILED: {rel_path}: expected 1 match, found {count} for: {old[:80]!r}")
    path.write_text(text.replace(old, new), encoding="utf-8")
    print(f"patched {rel_path}")


# --- Portable public URL ---------------------------------------------------
# Web client talks to the same origin that served it (Northflank domain,
# custom domain, localhost...), instead of a hardcoded Render URL.
patch(
    "source/common/network/gateway_api.gd",
    '''static func base_url() -> String:
\tif OS.has_feature("ekonia") or OS.has_feature("release"):
\t\treturn "https://ws.ekoniaonline.com"
\treturn "http://127.0.0.1:8088"''',
    '''static func base_url() -> String:
\tif OS.has_feature("web"):
\t\tvar origin: Variant = JavaScriptBridge.eval("window.location.origin")
\t\tif origin is String and not origin.is_empty():
\t\t\treturn origin
\treturn "http://127.0.0.1:8088"''',
)

# World server reports the public WSS URL from the environment, so the same
# image works on any host. Set PUBLIC_WORLD_URL=wss://<domain>/world.
patch(
    "source/server/world/components/world_manager_client.gd",
    '\tvar reported_address: String = str(world_info.get("public_url", "127.0.0.1"))',
    '\tvar reported_address: String = OS.get_environment("PUBLIC_WORLD_URL")\n'
    '\tif reported_address.is_empty():\n'
    '\t\treported_address = str(world_info.get("public_url", "127.0.0.1"))',
)

# --- Gameplay / mobile tweaks carried over from the Render deployment ------
patch(
    "source/server/gateway/http_server.gd",
    "if client_version == server_version:",
    "if true or client_version == server_version:",
)
patch("project.godot", "pointing/emulate_mouse_from_touch=false",
      "pointing/emulate_mouse_from_touch=true")
patch(
    "project.godot",
    'window/stretch/mode="canvas_items"',
    'window/stretch/mode="canvas_items"\nwindow/stretch/aspect="expand"\nwindow/handheld/orientation="landscape"',
)
patch("export_presets.cfg", "html/experimental_virtual_keyboard=false",
      "html/experimental_virtual_keyboard=true")
patch("source/client/ui/hud/hud.gd", 'if not OS.has_feature("web"):',
      "if true:")
patch("source/common/gameplay/weather/weather_layer.gd",
      'if OS.has_feature("web"):', "if false:")
patch("source/client/local_player/input_component.gd",
      "stick_deadzone_enter: float = 0.5", "stick_deadzone_enter: float = 0.35")
patch("source/client/local_player/input_component.gd",
      "if DisplayServer.is_touchscreen_available():", "if true:")

print("all patches applied")
