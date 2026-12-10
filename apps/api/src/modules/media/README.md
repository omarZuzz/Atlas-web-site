# Módulo `media`

**Responsabilidad:** Biblioteca de archivos (HU-CRU-50): subir imágenes y PDF una sola vez, validarlos por contenido, guardarlos en el almacenamiento y reutilizarlos desde cualquier formulario. Impide borrar archivos en uso.

**Tablas propias:** `media_files`

**Depende de (solo vía servicios públicos exportados):** audit

**Estado:** HU-CRU-50 implementada (API y selector `MediaPicker` en la web).

- Endpoints (`catalogs.manage`, D-20; listar y subir también con `packages.create` o `packages.edit`, D-48): `POST /admin/media` (multipart: `file`, `profile`, `altText`), `GET /admin/media?search=&profile=&page=&pageSize=`, `PATCH /admin/media/:id` (`altText`), `DELETE /admin/media/:id` (409 si está en uso).
- Público: `GET /media/files/AAAA/MM/<uuid>.<ext>` sirve solo archivos registrados, con `nosniff`, caché inmutable y CSP restrictiva para SVG.
- Perfiles (`MEDIA_PROFILES` de `@atlas/shared`): `logo`, `photo`, `map`, `square`, `pdf`. Tipo real por contenido (D-23), extensión coherente, peso, dimensiones con `image-size` y SVG saneado con `sanitize-html` (lista blanca).
- Almacenamiento: `LocalDiskStorage` en `MEDIA_STORAGE_DIR` (puerto `StorageAdapter`; S3/R2 queda abierto).
- Servicios públicos: `MediaLookupService` (archivos por id, para las vistas de otros módulos), `checkMediaFiles` (que los archivos elegidos existan y sean del perfil correcto) y `MediaUsageRegistry`. `catalogs` y `packages` registran al iniciar un proveedor que dice dónde usan cada archivo, consultando solo sus tablas.
- Acciones auditadas: `media.upload`, `media.update`, `media.delete`.
- Pendiente: WEBP y tamaños por ancho (P-04).
