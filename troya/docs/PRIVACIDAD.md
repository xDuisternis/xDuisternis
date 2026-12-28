# Privacidad y almacenamiento

| Dato | Dónde | ¿Sale del teléfono? |
|---|---|---|
| Entrenamientos, medidas, comidas, objetivos, pasos | SQLite en el almacenamiento privado de la app | No |
| Fotos | Carpeta privada, sin EXIF ni ubicación. No aparecen en la galería | No |
| Clave de Hevy y código de la IA | Almacén de claves de Android (cifrado) | Solo al servicio correspondiente |
| Copias que exportas (ZIP, JSON, CSV) | Donde tú las guardes. **No van cifradas** | Solo si las compartes |
| Copias automáticas | Carpeta privada de la app, sin fotos: las diez últimas | No |

La app no incluye analítica, publicidad, informes de errores ni cuentas.

**Conexiones posibles, todas a petición tuya:** Open Food Facts (texto o código buscado), Hevy (lectura con tu clave) y tu propio servidor de IA (resumen sin fotos ni notas, tras aceptar un aviso). El tráfico sin cifrar está bloqueado.

**Permisos:** cámara (al hacer una foto), notificaciones y alarmas exactas (temporizador y recordatorios), vibración, internet y leer pasos de Health Connect (solo si los conectas). No pide ubicación, micrófono, contactos ni acceso general a tus fotos.

**Protección de fotos:** huella o PIN opcional, y bloqueo de capturas de pantalla activado de serie. El almacenamiento privado depende del bloqueo y cifrado de Android; la base de datos no añade un cifrado propio.

**Copia automática de Android:** desactivada, para que nada llegue a Google Drive sin que lo sepas.

**Borrado:** *Perfil → Privacidad → Borrar todos mis datos* elimina base de datos, fotos, copias automáticas y claves. Desinstalar la app también.

**Repositorio público:** tu perfil (`config/perfil.local.json`), la firma (`credentials/`), los `.env` y los APK están excluidos de Git. El APK sí lleva dentro tu perfil inicial: no lo publiques.
