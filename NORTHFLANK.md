# Godot Tiny MMO → Northflank (migración preparada)

## Qué cambió respecto de Render
- Ninguna URL queda escrita en el código: el cliente web usa el mismo dominio
  que lo sirve y el world server lee `PUBLIC_WORLD_URL` del entorno.
- Upstream fijado al commit probado `f4ed04f20963c3285117e58b1149fa1117658d3c`.
- Los parches van en `patches/apply_patches.py` y el build falla si alguno
  no aplica (antes eran `sed` silenciosos).
- `start.sh` espera a que cada servidor abra su puerto (8062/8064, 8087,
  8088) en vez de dormir 5 segundos, y si un proceso muere, el contenedor
  cae para que Northflank lo reinicie.
- El proxy expone `GET /health` (200 solo si world y gateway responden).
- Puerto público: **10000** (el 8080 lo usa el dashboard interno del master).

Probado localmente simulando el contenedor: los 3 servidores levantan,
`/health` devuelve `{"ok":true,"world":true,"gateway":true}` y el handshake
del gateway responde `{"ok":true}`. RAM en reposo: ~559 MB entre los 3
servidores, por eso hace falta el plan de 1 GB y no uno de 512 MB.

## Pasos para desplegar
1. Juan crea la cuenta en northflank.com (plan Sandbox, gratis) y registra
   el método de pago que pide para prevenir abuso.
2. Muse sube estos archivos al repo `Juansee55/godot-tiny-mmo`
   (Dockerfile, start.sh, proxy.js, patches/, este archivo; se puede borrar
   render.yaml recién cuando Northflank esté verificado).
3. En Northflank: proyecto nuevo → servicio combinado (combined service)
   desde GitHub, repo `Juansee55/godot-tiny-mmo`, rama `main`, build con
   Dockerfile.
4. Compute: **nf-compute-50 (0,5 vCPU / 1 GB)**. Cuesta USD 12/mes de
   recursos y entra en el cupo gratuito Sandbox de USD 20/mes.
5. Puerto del servicio: **10000**, público, health check HTTP en `/health`.
6. Primer despliegue: Northflank asigna el dominio público (code.run).
   Con ese dominio, cargar la variable de entorno:
   `PUBLIC_WORLD_URL=wss://<dominio-asignado>/world`
   y reiniciar/replegar el servicio. Sin esto, el cliente llega al gateway
   pero no puede entrar al mundo.
7. Verificación real antes de darlo por bueno: abrir la URL, entrar como
   invitado, crear personaje, moverse, y repetir desde el celular en
   horizontal (teclado, joystick). Recién después apagar el servicio de
   Render.

## A tener en cuenta
- La base de datos SQLite vive dentro del contenedor
  (`source/server/world/data/classic.db`): cuentas y personajes se pierden
  si el contenedor se recrea, igual que pasaba en Render. Persistencia con
  volumen queda como paso siguiente si el juego queda fijo acá.
- El build descarga Godot 4.6 + plantillas y exporta el cliente web: la
  primera compilación puede tardar varios minutos.
