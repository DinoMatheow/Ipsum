# IPSUM

Tablero de fútbol 7, básquet y vóley con alineaciones compartidas en Supabase. Inicia el entorno de desarrollo con `pnpm dev`. Usa `pnpm exec tsc --noEmit` para revisar tipos y `pnpm build` para compilar.

- `modules/teamboard` compone el tablero, la navegación deportiva y el resumen.
- `modules/players` contiene el plantel, el banquillo, el perfil y la edición. La vista de la tarjeta está en `modules/players/components/player-card.tsx`.
- `modules/lineups` agrupa las configuraciones, las canchas y las operaciones de alineación. TanStack Query consulta las alineaciones y conserva la última versión confirmada de cada deporte.

## Problemas pendientes

| Problema                                                                                           | Dónde revisarlo                                                                            |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Las tarjetas pueden superponerse en algunas formaciones o anchos de pantalla.                      | Coordenadas de cada deporte y tamaños de `PlayerCard`.                                     |
| Los identificadores tácticos usan códigos de roles.                                                | `TacticalSlot` y las claves de asignación.                                                 |
| Las posiciones dibujadas y el resumen pueden comunicar roles distintos al cambiar la distribución. | La cancha usa las coordenadas de la formación y el resumen usa los nombres del orden base. |
| Algunas fotografías quedan mal encuadradas.                                                        | Tamaños y `object-position` de `PlayerCard`.                                               |
| La selección del banquillo carece del mismo resaltado que la cancha.                               | `PlayerBench` y `useLineupSelection`.                                                      |
| Las colisiones del modo libre se estiman con márgenes alrededor del centro de la tarjeta.          | `placePlayer` en `modules/lineups/operations.ts`.                                          |
| Un clic diferido, un doble clic y el inicio de un arrastre pueden competir.                        | Coordinación de clics en `TeamBoard` y sensores en `useLineupDnd`.                         |

La duplicación del marcado durante el arrastre se resolvió reutilizando `PlayerCard` en el overlay. Los elementos arrastrables registran su identificador en `DraggablePlayerCard`.

## Fotografías privadas

En Supabase Storage, configura el bucket existente `players` como **privado**, con límite de **2 MiB** y tipo permitido **image/webp**. La aplicación acepta PNG, JPEG y WebP y almacena la conversión a WebP. Revisa `supabase/review/players-avatar.sql` antes de ejecutarlo manualmente. La política impide que `anon` y `authenticated` operen directamente sobre ese bucket y deja los demás buckets fuera de su alcance. Revisa también las políticas de `public.players` para confirmar que esos roles carecen de escritura efectiva sobre `avatar_path`. PostgreSQL guarda solo `<uuid-jugador>/<uuid-imagen>.webp`.

Configura `SUPABASE_SECRET_KEY` solo en el servidor y para el mismo proyecto que `NEXT_PUBLIC_SUPABASE_URL`. El servidor firma URLs después de verificar la membresía o el modo local. El código compartido da acceso al tablero y a las alineaciones. La edición del perfil continúa en el administrador local. Una autorización de fotografía existente y específica por jugador usa `app_metadata.teamboard_avatar_editor_ids`, que el ingreso por código no asigna. Las URLs firmadas duran cinco minutos y se renuevan cada cuatro minutos mientras el tablero está activo.

Si una escritura tiene un resultado incierto, revisa los logs y confirma en PostgreSQL que el objeto no tiene referencias antes de retirarlo mediante la API de Storage.

### Administración local de fotografías y edición

Añade estas variables a `.env.development.local` y conserva las claves de Supabase del entorno local:

```dotenv
TEAMBOARD_LOCAL_TEST_MODE=true
TEAMBOARD_LOCAL_ADMIN_MODE=true
```

Detén primero cualquier `pnpm dev` abierto en este repositorio. Inicia `pnpm dev` y abre **http://127.0.0.1:3000** o **http://localhost:3000**. Si usas otro puerto, inicia con `PORT=3001 pnpm dev` y abre la URL correspondiente. El comando fija la escucha a loopback. Utilízalo en el equipo de desarrollo sin túneles, reenvío de puertos ni proxies que publiquen localhost. El modo se desactiva en producción, en Vercel y cuando falta la opción `TEAMBOARD_LOCAL_TEST_MODE=true`.

Con ambas opciones en `true`, puedes subir fotos y guardar los campos editables de cualquier jugador. Puedes eliminar `TEAMBOARD_LOCAL_TEST_PLAYER_ID`, ya que el modo administrativo no lo usa. Si prefieres limitar la edición a un perfil, quita `TEAMBOARD_LOCAL_ADMIN_MODE` y configura `TEAMBOARD_LOCAL_TEST_PLAYER_ID` con su UUID. Abre el perfil con doble clic, pulsa **Editar perfil** y usa **Subir fotografía**. Repite con otra imagen para comprobar el reemplazo. Usa **Guardar perfil** para probar los campos de texto, nombre visible y posiciones preferidas. El modo usa el Supabase real configurado y el reemplazo elimina la foto anterior cuando deja de estar referenciada. Usa un perfil dedicado a pruebas para verificar reemplazos. Retira las opciones del modo local al terminar.

Si el editor devuelve un error de permisos de `service_role`, revisa y ejecuta manualmente `supabase/review/players-avatar-service-grants.sql`. El script concede lectura y actualización solo sobre las columnas necesarias al rol de servidor. Las políticas RLS, los permisos de visitantes y la privacidad del bucket siguen vigentes.

## Alineaciones compartidas

`GET /api/lineups` devuelve las tres alineaciones. `PATCH /api/lineups/[sport]` recibe la versión base, el modo, la formación y un arreglo de posiciones. Cada posición tiene `playerId`, `slotId` y, si hay un punto libre guardado, `x` e `y` en el rango 0–100. El RPC valida el plantel y actualiza por deporte y versión en una sola transacción. El trigger de la tabla incrementa la versión y actualiza la fecha. Un conflicto devuelve 409 con la fila vigente. La edición optimista se descarta si el guardado falla o si aparece una versión posterior.

Las alineaciones antiguas de LocalStorage se ignoran. Para recuperar alguna, copia su contenido como referencia, revisa los jugadores y la versión compartida vigente, y reconstruye la alineación desde el tablero con el permiso del equipo.

## Habilitar el acceso por código

### Supabase Dashboard y SQL

1. Abre el proyecto que coincide con `NEXT_PUBLIC_SUPABASE_URL`. En **SQL Editor**, ejecuta [la auditoría de solo lectura](supabase/review/teamboard-inspect.sql). Confirma que `teamboard_save_lineup(text,integer,jsonb)` y el trigger de versión ya funcionan, y que el bucket `players` está privado. Revisa las políticas que se aplican a visitas sin sesión.
2. En **Storage → Buckets → players → Edit bucket**, confirma **Private**, límite de **2 MiB** y **image/webp**. Revisa y ejecuta [la protección del bucket](supabase/review/players-avatar.sql) si falta.
3. En **SQL Editor**, ejecuta [el limitador persistente](supabase/review/ipsum-login-rate.sql). Autoriza su RPC solo a `service_role`.
4. En **SQL Editor**, ejecuta [la protección del plantel y las alineaciones](supabase/review/ipsum-member-access.sql) cuando el código de la aplicación esté listo. El script retira la lectura pública y concede a miembros solo las columnas necesarias para leer. El servidor conserva sus grants y el RPC de guardado instalado conserva su definición.
5. En **SQL Editor**, ejecuta [Broadcast privado](supabase/review/teamboard-realtime.sql). En **Realtime → Settings**, confirma que Realtime esté habilitado. Si este proyecto se usa exclusivamente para IPSUM, desactiva **Allow public access to channels** para que Realtime exija canales privados. La aplicación ya solicita el canal privado `teamboard:changes`. Los triggers emiten deporte y versión, o un aviso vacío para cambios de plantel. Vuelve a ejecutar la auditoría para confirmar ambos triggers y las políticas.
6. En **Authentication → Sign In / Providers**, habilita **Allow anonymous sign-ins** y guarda. En **Authentication → Rate Limits**, verifica el límite de ingresos anónimos. El limitador de IPSUM protege el canje del código. El límite de Auth se aplica al endpoint de Auth, incluidas solicitudes directas que no adquieren membresía. Si el proyecto exige CAPTCHA para Anonymous Auth, completa esa integración antes de activar el ingreso por código.
7. Configura `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` e `IPSUM_ACCESS_CODE` en el entorno correspondiente. Genera un código aleatorio largo. En Vercel marca la clave secreta y el código como sensibles. Usa HTTPS en Preview y Production y omite las banderas de administración local.

### Cómo funciona el acceso

El servidor limita intentos antes de comparar el código. PostgreSQL reserva como máximo ocho intentos por origen y 60 en total por ventana de quince minutos. En Vercel el origen se deriva de la IP de confianza del proxy. En local se comparte un contador de origen. PostgreSQL conserva solo el identificador HMAC y el contador, con limpieza de ventanas antiguas.

El código válido crea una sesión anónima independiente, concede `app_metadata.teamboard_member = true` desde el servidor y renueva el JWT antes de abrir el tablero. Las cookies SSR conservan la sesión y el navegador usa el JWT renovado para el canal privado. **Salir** revoca la sesión actual. La membresía autoriza leer el plantel y escribir alineaciones a través de la API con concurrencia por versión.

### Probar ingreso y administración local

- **Ingreso definitivo.** Configura `IPSUM_ACCESS_CODE` y pon `TEAMBOARD_LOCAL_TEST_MODE=false` y `TEAMBOARD_LOCAL_ADMIN_MODE=false` en `.env.development.local`. Reinicia `pnpm dev`. Abre dos perfiles Chromium independientes. Comprueba la redirección a `/login`, un código incorrecto, el ingreso correcto y la recarga. Ambos perfiles deben mostrar **En vivo**. En DevTools, comprueba un solo WebSocket de Supabase por sesión.
- **Alineaciones.** Guarda cambios en A mientras B permanece visible, sin cambiar el foco ni recargar. Verifica altas, movimientos, banquillo y conflictos 409 con la misma versión. Desconecta B, cambia el estado desde A y verifica la recuperación al reconectar B. Correlaciona el deporte y la versión en los eventos de desarrollo `lineups.confirmed`, `lineups.broadcast` y `lineups.render` de `[teamboard:perf]`.
- **Administración local.** Activa las dos banderas y reinicia el lanzador. Usa loopback para editar un perfil de prueba y sustituir una foto. Para editar alineaciones y recibir sus cambios en vivo, entra por `/login` en el mismo origen y comprueba que el tablero muestre **En vivo**. También puedes iniciar un servidor separado para el administrador y mantener las sesiones del equipo en otro entorno. Restaura los datos de prueba al terminar.
- **Acceso denegado.** En un perfil limpio con modo local desactivado, verifica el rechazo del plantel y las alineaciones vía API y de la lectura directa con la clave publicable. Prueba que el acceso directo al objeto del bucket requiera una URL firmada. Cierra sesión y comprueba que volver al tablero solicita el código.

### Cambiar el código y revocar acceso

Cambia `IPSUM_ACCESS_CODE` y vuelve a desplegar o reinicia el servidor. El código nuevo rige los ingresos futuros. Para revocar una sesión del equipo, identifica su usuario anónimo en **Authentication → Users**, en el proyecto correcto, y elimínalo después de confirmar que pertenece a IPSUM. Para conservar al usuario, retira `teamboard_member` de sus metadatos administrativos y revoca su sesión. Las APIs verifican la membresía vigente mediante Auth. Un JWT ya emitido puede seguir sirviendo para RLS o Realtime hasta vencer o actualizarse. Las URLs firmadas ya emitidas también conservan su vencimiento. Para revocar a todo el equipo, rota el código y revoca cada sesión anónima autorizada.
