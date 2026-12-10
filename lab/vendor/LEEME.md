# lab/vendor · lo que el laboratorio toma de fuera

El intérprete del laboratorio (`lab/c/`) lee el C con [tree-sitter](https://tree-sitter.github.io/).
Estos archivos se copian tal cual, sin cambios, con sus licencias:

| Archivo | De dónde sale | Versión | Licencia |
|---|---|---|---|
| `web-tree-sitter.mjs`, `web-tree-sitter.wasm` | paquete npm `web-tree-sitter` (el `.js` del paquete, con extensión `.mjs` para que Node lo cargue como módulo) | 0.27.2 | MIT (`LICENSE-web-tree-sitter`) |
| `tree-sitter-c.wasm` | paquete npm `tree-sitter-c` | 0.24.1 | MIT (`LICENSE-tree-sitter-c`) |

Son las mismas piezas que usa el laboratorio del libro de Julia. Para cambiar de versión: copiar los
archivos nuevos, ejecutar `npm run conformidad` y comprobar que no cambia nada.
