# Conector de CreatorPulse

Un solo archivo (`worker.js`) para el plan gratuito de Cloudflare Workers. Guarda tus permisos en el servidor y le da a la app las cifras de YouTube, Instagram, TikTok y Facebook. Solo lee.

No escribas ninguna clave en este repositorio ni en un chat: van como **secretos** en Cloudflare.

## 1. Crear el conector

1. En [dash.cloudflare.com](https://dash.cloudflare.com) crea un Worker, pulsa **Editar código**, borra lo que haya y pega `worker.js`.
2. Crea un almacén **KV** y enlázalo al Worker con el nombre `DATOS`.
3. En **Variables y secretos** añade `PASS`, una contraseña nueva de 8 caracteres o más.
4. Añade los secretos de las redes que uses. Las que falten salen como «Falta configurarla».
5. En la app, **Datos → Datos reales → Las cuatro redes a la vez**, pega la dirección del Worker y la contraseña.

## 2. Secretos de cada red

| Red | Secretos | De dónde salen | Hace falta |
|---|---|---|---|
| YouTube | `YT_KEY`, `YT_CHANNEL` | Google Cloud: activa YouTube Data API v3 y crea una clave de API. El canal, como `@nombre`. Aquí la clave no puede ir limitada a sitios web, porque la usa el servidor | Nada más |
| Instagram | `IG_TOKEN` | developers.facebook.com: crea una app, entra en Instagram, configuración de la API con inicio de sesión de Instagram, y pulsa **Generar token** | Cuenta de creador o de empresa |
| Facebook | `FB_TOKEN`, `FB_PAGE` (opcional) | Explorador de la API Graph con `pages_show_list`, `pages_read_engagement` y `read_insights`. Alárgalo en el Depurador de tokens | Una página: los perfiles personales no dan datos |
| TikTok | `TT_KEY`, `TT_SECRET` | developers.tiktok.com: crea una app con un Sandbox, añade tu cuenta como usuario de prueba y activa Login Kit con `user.info.basic`, `user.info.stats` y `video.list` | Poner como dirección de vuelta `https://TU-WORKER.workers.dev/tiktok/vuelta` y pulsar **Entrar en TikTok** en la app |

El token de Instagram dura 60 días y el conector lo renueva cada semana. El de TikTok caduca cada día y también se renueva solo. El de Facebook dura unos 60 días si es de usuario: cuando caduque, la app lo dirá.

## 3. Qué lee

| | Seguidores | Vistas | Likes | Comentarios | Guardados | Compartidos |
|---|---|---|---|---|---|---|
| YouTube | sí | sí | sí | sí | no | no |
| Instagram | sí | sí | sí | sí | sí | sí |
| TikTok | sí | sí | sí | sí | no | sí |
| Facebook | sí | sí | sí | sí | no | sí |

La app pregunta una vez por minuto mientras está abierta. Al volver a abrirla, reparte lo ganado entre las horas que ha estado cerrada. Cada red actualiza sus contadores a su ritmo: Instagram puede tardar hasta 48 horas en algunas estadísticas.
