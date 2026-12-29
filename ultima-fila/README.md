# Última fila

Cuaderno de crítica de cine que corrige y enseña. Web estática, sin dependencias ni compilación.

- **Buscador de películas:** al elegir una se rellena la ficha con cartel, equipo y duración, en directo desde Wikidata y Wikipedia.
- **Cuaderno:** tus críticas, con búsqueda, estrellas, evolución y los errores que más repites.
- **Mesa de escritura:** apuntes, guía por formato (breve, clásica, ensayo), corrector con explicación y modo «luces apagadas».
- **Escuela:** diez lecciones con ejercicio y una crítica comentada párrafo a párrafo.
- **Vocabulario** de cine y alternativas a los adjetivos huecos.
- **Lectura:** versión limpia, tarjeta para redes y descarga en Markdown.

| Archivo | Función |
|---|---|
| `corrector.js` | Reglas de lengua, estilo y oficio. Funciona sin red |
| `contenidos.js` | Lecciones, vocabulario y propuestas |
| `cine.js` | Buscador de películas. Sin claves |
| `app.js` | Vistas, guardado y editor con Claude |
| `android/` | La app de Android: ver [su README](android/README.md) |
| `pruebas.mjs` | `node ultima-fila/pruebas.mjs` |

Abriendo `index.html` en un navegador funciona todo menos el editor, y las críticas se guardan en ese navegador.
Publicada como artifact en Claude se añaden el editor (lectura completa, preguntas, comprobación de datos, adaptaciones)
y el guardado en la cuenta, pero no el buscador: allí la página no puede consultar otras webs. Capacidades que declara: `db`, `user`, `sample` con `webSearch`, `downloads` y `ui`.

Para añadir una regla al corrector: `regla(id, tipo, título, porqué, patrón, arreglo)` en `corrector.js`, y un caso en `pruebas.mjs`.
