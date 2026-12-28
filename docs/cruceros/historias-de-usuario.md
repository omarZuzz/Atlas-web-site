# Historias de usuario v2 — Módulo administrador: Paquetes de cruceros

Dec 9, 2026 · @Tendencia Pixel

## Contexto y alcance

El módulo administrador de Atlas permite crear, editar, aprobar, publicar, duplicar y eliminar paquetes de cruceros con toda la información de las fichas PDF actuales. Cada paquete se apaga solo al llegar a su fecha límite o al quedarse sin salidas activas. La vista del cliente lee todos sus datos de estos registros.

Esta versión 2 reemplaza a la v1 del 9 de diciembre de 2026. Cada historia queda ligada a las tablas del modelo entidad-relación de la base `atlas` (script `atlas_modulo_cruceros.sql`, 45 tablas: 8 de acceso existentes y 37 nuevas).

**Cambios frente a la v1**

- Criterios de aceptación en formato Dado / Cuando / Entonces, verificables uno a uno.
- Cada historia indica prioridad, puntos, tablas y dependencias.
- Historias nuevas para cubrir vacíos: HU-CRU-09 Regiones y eventos, HU-CRU-29 Flujo de aprobación, HU-CRU-34 Vista previa, HU-CRU-35 Purga de la papelera, HU-CRU-50 Archivos, HU-CRU-51 Permisos, HU-CRU-52 Historial del paquete, HU-CRU-53 Avisos del panel.
- Requerimientos no funcionales y plan de sprints por módulo.

**Fuera de alcance de este documento:** la vista pública del cliente (solo se indica qué datos consume), reservas, cotizaciones y pagos.

### Stack del sistema

| Capa          | Decisión                                                                                                                                          |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Arquitectura  | Monolito modular en un solo repositorio: la web (`apps/web`) consume la API (`apps/api`) por HTTP                                                 |
| Front         | Next.js con TypeScript (App Router): sitio público y panel `/admin`                                                                               |
| Back          | API REST en NestJS con TypeScript, bajo `/api/v1`                                                                                                 |
| ORM           | Prisma                                                                                                                                            |
| Base de datos | MySQL 8.0 (compatible con MariaDB 10.6+), base `atlas`, utf8mb4\_unicode\_ci                                                                      |
| Autenticación | Propia, ya construida: `users`, `roles`, `permissions`, `sessions`, `login_attempts`, `audit_logs`. El 2FA está planificado y aún no se construye |
| Hosting       | cPanel (aplicación Node.js) con la base MySQL del mismo hosting                                                                                   |

### Roles

| Rol                        | Puede                                                                                                                        |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Administrador              | Todo: catálogos, paquetes, aprobar y publicar, despublicar, papelera y borrado definitivo, configuración                     |
| Agente / editor            | Crear y editar paquetes en borrador, duplicar, enviarlos a aprobación; consultar catálogos y crear ítems desde el formulario |
| Sistema (tarea programada) | Apagar paquetes y salidas vencidas, actualizar el tipo de cambio, enviar avisos, purgar la papelera                          |

Los permisos concretos de cada rol están en HU-CRU-51. En el sistema, Administrador es el rol `ADMIN` y Agente / editor es `AGENTE`. El rol `VENDEDOR` también existe; sus permisos en este módulo se definirán más adelante y, mientras tanto, no tiene ninguno.

### Supuestos

- Los precios se cargan en USD; el precio publicado es por persona en ocupación doble.
- El agente envía y un administrador publica (flujo de Tu Destino).
- Zona horaria del negocio: America/Santiago. La base guarda fechas y horas en UTC.
- El valor en CLP siempre se calcula; nunca se escribe ni se guarda por paquete.

### Formato de las historias

- **Historia:** Como… quiero… para…
- **Prioridad (MoSCoW):** Debe, Debería, Podría.
- **Puntos:** escala Fibonacci (1, 2, 3, 5, 8, 13). Referencia: 3 puntos = un CRUD simple con su pantalla y pruebas.
- **Tablas:** dónde se guarda cada dato.
- **Criterios de aceptación (CA):** Dado / Cuando / Entonces.
- **Campos:** nombre en pantalla, columna en la base y validación.

## Requerimientos no funcionales

Estos requerimientos aplican a todas las historias y forman parte de su definición de terminado.

| ID         | Categoría          | Requerimiento                                                                                                                                                                                                | Cómo se verifica                             |
| ---------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------- |
| RNF-CRU-01 | Seguridad          | Toda ruta del administrador y de la API exige sesión válida (`sessions`) y el permiso de la acción (HU-CRU-51). Sin sesión: 401; sin permiso: 403.                                                           | Pruebas de API por rol                       |
| RNF-CRU-02 | Seguridad          | Toda entrada se valida en el servidor con un esquema (DTO con class-validator en la API), aunque ya se valide en el front.                                                                                   | Pruebas con datos inválidos                  |
| RNF-CRU-03 | Seguridad          | El texto enriquecido (descripciones, condiciones) se sanea en el servidor contra XSS con una lista blanca de etiquetas.                                                                                      | Prueba con `<script>` y `onerror`            |
| RNF-CRU-04 | Seguridad          | Subida de archivos: se valida el tipo real por contenido (no por extensión), tamaño máximo y dimensiones; los SVG se sanean.                                                                                 | Prueba con archivo renombrado                |
| RNF-CRU-05 | Seguridad          | Las mutaciones usan protección CSRF (cookie SameSite=Lax o Strict y token o verificación de origen).                                                                                                         | Prueba desde otro origen                     |
| RNF-CRU-06 | Seguridad          | Los secretos (base de datos, API del dólar, token de tareas programadas) viven en variables de entorno, nunca en el código.                                                                                  | Revisión de código                           |
| RNF-CRU-07 | Auditoría          | Toda creación, edición, cambio de estado y borrado deja registro en `audit_logs` con usuario, antes, después, IP y agente.                                                                                   | Consulta de `audit_logs` tras cada acción    |
| RNF-CRU-08 | Rendimiento        | El listado de paquetes responde en menos de 500 ms con 1.000 paquetes, paginado a 20 por página.                                                                                                             | Prueba de carga con datos semilla            |
| RNF-CRU-09 | Rendimiento        | La ficha pública y la tarjeta leen el precio "desde" y la próxima salida de `packages.min_price_usd` y `packages.next_departure_date`, sin recalcular en cada visita.                                        | Revisión de consultas                        |
| RNF-CRU-10 | Rendimiento        | Las imágenes se sirven optimizadas (WEBP, tamaños por ancho) y con carga diferida. La conversión a WEBP está pendiente porque el hosting no admite `sharp` (ver `decisiones.md`).                            | Lighthouse                                   |
| RNF-CRU-11 | Fecha y hora       | La base guarda en UTC; la pantalla muestra y recibe en America/Santiago. Las horas de vuelo se guardan en hora local del aeropuerto, sin conversión.                                                         | Prueba en el cambio de horario de Chile      |
| RNF-CRU-12 | Moneda             | Los montos se calculan con decimales exactos (Decimal), nunca con coma flotante.                                                                                                                             | Prueba 457 + 342 = 799,00                    |
| RNF-CRU-13 | Tareas programadas | En cPanel, las tareas corren como Cron Jobs que llaman a un endpoint interno protegido con un token secreto. Cada tarea es idempotente y registra su ejecución.                                              | Ejecutar dos veces seguidas: mismo resultado |
| RNF-CRU-14 | Consistencia       | Guardar un paquete con sus hijos ocurre en una sola transacción: o se guarda todo o nada.                                                                                                                    | Prueba con un hijo inválido                  |
| RNF-CRU-15 | Concurrencia       | Si dos personas editan el mismo paquete, la segunda en guardar recibe un aviso de conflicto (control por `updated_at`).                                                                                      | Prueba con dos sesiones                      |
| RNF-CRU-16 | SEO                | Los paquetes publicados tienen URL amigable, meta título y descripción, aparecen en el sitemap y salen de él al vencer. Un slug cambiado redirige con 301.                                                   | Revisión del sitemap y cabeceras             |
| RNF-CRU-17 | Accesibilidad      | El administrador cumple WCAG 2.1 AA: navegable con teclado, etiquetas en los campos, contraste suficiente, mensajes de error leídos por lectores de pantalla.                                                | Auditoría de accesibilidad                   |
| RNF-CRU-18 | Usabilidad         | El formulario avisa antes de salir con cambios sin guardar y guarda borrador sin exigir los campos obligatorios de publicación.                                                                              | Prueba manual                                |
| RNF-CRU-19 | Compatibilidad     | Últimas dos versiones de Chrome, Edge, Safari y Firefox. El administrador se usa en escritorio (desde 1280 px); el listado debe ser usable en tablet.                                                        | Pruebas en navegadores                       |
| RNF-CRU-20 | Respaldo           | Respaldo diario de la base desde cPanel con 7 días de retención; los archivos subidos se incluyen en el respaldo.                                                                                            | Restaurar un respaldo de prueba              |
| RNF-CRU-21 | Calidad            | Cada historia tiene pruebas automáticas de sus reglas de negocio (unitarias) y de sus endpoints (e2e con repositorios falsos; las pruebas contra una base de pruebas están pendientes, ver `decisiones.md`). | Reporte de pruebas en verde                  |

## Épica EP-CRU-00 — Transversal

Estas cuatro historias son la base de las demás: sin archivos, permisos e historial no se puede construir ningún catálogo ni paquete.

### HU-CRU-50 Subir y reutilizar archivos

Como administrador o agente, quiero subir imágenes y PDF una sola vez y elegirlos desde cualquier formulario, para no repetir cargas y controlar tamaño y formato.

Prioridad: Debe · Puntos: 8 · Tablas: `media_files` · Depende de: ninguna

**Campos**

| Campo             | Columna                               | Validación                                                    |
| ----------------- | ------------------------------------- | ------------------------------------------------------------- |
| Archivo           | `url`, `storage_key`, `original_name` | Obligatorio                                                   |
| Tipo              | `mime_type`                           | Imagen: JPG, PNG, WEBP, SVG. Documento: PDF                   |
| Tamaño            | `size_bytes`                          | Según el uso: logo 2 MB, fotos y mapas 8 MB, PDF 10 MB        |
| Dimensiones       | `width`, `height`                     | Se leen del archivo al subirlo                                |
| Texto alternativo | `alt_text`                            | Opcional, máx. 255 caracteres; se pide para imágenes públicas |
| Subido por        | `uploaded_by_id`                      | Automático                                                    |

**Criterios de aceptación**

1. Dado un archivo válido, cuando lo subo, entonces se guarda en el almacenamiento, se crea un registro en `media_files` con tipo, tamaño y dimensiones, y veo su miniatura.
2. Dado un archivo que supera el tamaño del uso, cuando lo subo, entonces se rechaza con el mensaje "El archivo pesa X MB; el máximo es Y MB".
3. Dado un archivo con extensión .jpg que en realidad es otro tipo, cuando lo subo, entonces se rechaza (el tipo se lee del contenido).
4. Dado un SVG, cuando lo subo, entonces se eliminan scripts y atributos de eventos antes de guardarlo.
5. Dado un archivo usado por algún registro, cuando intento borrarlo, entonces el sistema lo impide e indica dónde se usa.
6. Dado un formulario con un campo de imagen, cuando lo abro, entonces puedo subir uno nuevo o elegir uno ya subido desde una biblioteca con buscador.

### HU-CRU-51 Permisos del módulo por rol

Como administrador, quiero asignar los permisos del módulo a cada rol, para que cada persona haga solo lo que le corresponde.

Prioridad: Debe · Puntos: 3 · Tablas: `permissions`, `role_permissions`, `roles`, `user_roles` · Depende de: autenticación existente

**Permisos del módulo (cargados por el script)**

| Permiso             | Administrador | Agente                                               |
| ------------------- | ------------- | ---------------------------------------------------- |
| `catalogs.manage`   | Sí            | No (solo crea ítems desde el paquete, HU-CRU-07 CA3) |
| `packages.view`     | Sí            | Sí                                                   |
| `packages.create`   | Sí            | Sí                                                   |
| `packages.edit`     | Sí            | Sí                                                   |
| `packages.submit`   | Sí            | Sí                                                   |
| `packages.approve`  | Sí            | No                                                   |
| `packages.publish`  | Sí            | No                                                   |
| `packages.trash`    | Sí            | No                                                   |
| `packages.purge`    | Sí            | No                                                   |
| `settings.exchange` | Sí            | No                                                   |
| `settings.packages` | Sí            | No                                                   |

**Criterios de aceptación**

1. Dado un usuario sin un permiso, cuando llama al endpoint de esa acción, entonces recibe 403 y la acción no ocurre.
2. Dado un usuario sin un permiso, cuando abre el administrador, entonces no ve los botones ni menús de esa acción.
3. Dado que cambio los permisos de un rol, cuando el usuario hace su siguiente petición, entonces se aplican sin cerrar sesión.
4. Dado cualquier cambio de permisos, cuando se guarda, entonces queda en `audit_logs`.

### HU-CRU-52 Consultar el historial de un paquete

Como administrador o agente, quiero ver quién cambió qué y cuándo en un paquete, para entender su evolución y resolver dudas.

Prioridad: Debe · Puntos: 5 · Tablas: `audit_logs`, `package_status_changes` · Depende de: HU-CRU-10

**Criterios de aceptación**

1. Dado un paquete, cuando abro la pestaña Historial, entonces veo en orden de más reciente a más antiguo: fecha y hora, persona o "Sistema", acción, sección y motivo.
2. Dado un cambio de una sección, cuando lo abro, entonces veo los valores antes y después de los campos que cambiaron.
3. Dado un cambio de estado hecho por la tarea programada, cuando lo veo, entonces dice "Sistema" y el motivo (ej. "Fecha límite cumplida").
4. Dado que guardo un paquete, cuando se registra en `audit_logs`, entonces `entity` = `package`, `entity_id` = id del paquete y `action` indica la sección (ej. `package.fares.update`).

### HU-CRU-53 Avisos en el panel

Como administrador o agente, quiero una bandeja de avisos, para enterarme de lo que requiere mi acción sin revisar paquete por paquete.

Prioridad: Debería · Puntos: 3 · Tablas: `notifications` · Depende de: HU-CRU-29, HU-CRU-32

**Criterios de aceptación**

1. Dado que tengo avisos sin leer, cuando entro al administrador, entonces veo una campana con el número de avisos sin leer.
2. Dado un aviso, cuando lo abro, entonces se marca como leído (`read_at`) y me lleva al paquete.
3. Dado que el mismo aviso ya se generó para mí, cuando la tarea corre otra vez, entonces no se duplica (`dedupe_key`).
4. Dado un aviso con correo activado, cuando se envía el correo, entonces se guarda `emailed_at`.

Tipos de aviso: paquete enviado a aprobación (a administradores), aprobado o rechazado (al agente), por vencer y vencido (HU-CRU-32), tipo de cambio desactualizado (HU-CRU-40).

## Épica EP-CRU-01 — Catálogos

Los catálogos se cargan una vez y se reutilizan en todos los paquetes. Regla común a todos: un registro usado no se elimina, solo se desactiva (`is_active` = 0), y un registro inactivo no aparece en los selectores de registros nuevos.

### HU-CRU-01 Gestionar navieras

Como administrador, quiero registrar navieras con su logo y sus políticas habituales, para que cada paquete muestre la marca correcta y precargue sus condiciones.

Prioridad: Debe · Puntos: 5 · Tablas: `cruise_lines`, `condition_templates`, `cancellation_policies`, `cancellation_policy_tiers`, `cruise_line_inclusion_defaults` · Depende de: HU-CRU-50

| Campo                           | Columna                                    | Validación                                          |
| ------------------------------- | ------------------------------------------ | --------------------------------------------------- |
| Nombre                          | `cruise_lines.name`                        | Obligatorio, único, máx. 120                        |
| Logo                            | `cruise_lines.logo_media_id`               | Obligatorio; SVG, PNG o WEBP; máx. 2 MB             |
| Propina prepago por noche (USD) | `tips_prepaid_per_night_usd`               | Opcional, ≥ 0 (ej. Virgin: 20)                      |
| Propina a bordo por noche (USD) | `tips_onboard_per_night_usd`               | Opcional, ≥ 0 (ej. Virgin: 22)                      |
| Nota de propinas                | `tips_notes`                               | Opcional, máx. 500                                  |
| Plantilla de condiciones        | `condition_templates` con `cruise_line_id` | Opcional (HU-CRU-08)                                |
| Política de cancelación         | `cancellation_policies` + tramos           | Opcional; una o más por rango de noches (HU-CRU-22) |
| Ítems habituales                | `cruise_line_inclusion_defaults`           | Opcional (HU-CRU-19 CA4)                            |
| Activa                          | `is_active`                                | Por defecto sí                                      |

1. Dado el formulario completo, cuando guardo, entonces la naviera queda disponible en el selector de barcos.
2. Dado un nombre que ya existe, cuando guardo, entonces se rechaza con "Ya existe una naviera con ese nombre".
3. Dada una naviera con barcos, cuando intento eliminarla, entonces el sistema solo ofrece desactivarla.
4. Dada una naviera inactiva, cuando creo un barco, entonces no aparece en el selector; sus barcos y paquetes existentes no cambian.

### HU-CRU-02 Gestionar barcos

Como administrador, quiero crear un barco con fotos y ficha técnica, para que el cliente vea "El barco" sin cargarlo en cada paquete.

Prioridad: Debe · Puntos: 8 · Tablas: `ships`, `ship_images` · Depende de: HU-CRU-01, HU-CRU-50

| Campo                         | Columna                                  | Validación                                                                            |
| ----------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------- |
| Naviera                       | `ships.cruise_line_id`                   | Obligatorio, naviera activa                                                           |
| Nombre                        | `name`                                   | Obligatorio; único por naviera; máx. 120                                              |
| Tipo de crucero (D-86)        | `cruise_type`                            | Obligatorio: Marítimo o Fluvial; por defecto Marítimo                                 |
| Galería                       | `ship_images` (`sort_order`, `is_cover`) | Mín. 4, máx. 12; JPG, PNG o WEBP; máx. 8 MB c/u; reordenable; exactamente una portada |
| Video                         | `video_url`                              | Opcional; URL de YouTube o Vimeo                                                      |
| Descripción                   | `description`                            | Obligatorio; máx. 1.500 caracteres de texto visible                                   |
| Año de construcción           | `year_built`                             | Obligatorio; de 1950 al año actual                                                    |
| Año de renovación             | `year_renovated`                         | Opcional; ≥ año de construcción                                                       |
| Tonelaje (tn)                 | `tonnage`                                | Obligatorio en los marítimos; opcional en los fluviales (D-86); > 0                   |
| Capacidad de pasajeros        | `max_passengers`                         | Obligatorio; > 0                                                                      |
| Total de cabinas, tripulación | `total_cabins`, `crew`                   | Opcionales                                                                            |
| Eslora y manga (pies)         | `length_ft`, `beam_ft`                   | Opcionales                                                                            |
| Bandera                       | `flag`                                   | Opcional                                                                              |
| Ratio tonelaje / pasajero     | `space_ratio`                            | Calculado por la base; no editable                                                    |
| Categorías de cabina          | `cabin_categories`                       | Al menos una (HU-CRU-03)                                                              |

1. Dado un barco con 3 fotos, cuando guardo, entonces se rechaza con "Faltan 1 foto(s): el mínimo es 4".
2. Dado tonelaje 155.873 y capacidad 4.100, cuando guardo, entonces el ratio muestra 38:1.
3. Dado un barco fluvial sin tonelaje, cuando guardo, entonces se acepta y no muestra ratio; dado un barco marítimo sin tonelaje, se rechaza con "Escribe el tonelaje: es obligatorio en los barcos marítimos." (D-86).
4. Dado un cambio en el barco, cuando abro cualquier paquete que lo usa, entonces veo los datos nuevos.
5. Dado un barco usado por paquetes, cuando intento eliminarlo, entonces el sistema solo ofrece desactivarlo.
6. Dado que marco otra foto como portada, cuando guardo, entonces la anterior deja de serlo.

### HU-CRU-03 Gestionar categorías de cabina

Como administrador, quiero definir los tipos de cabina de cada barco, para ponerles precio en los paquetes.

Prioridad: Debe · Puntos: 3 · Tablas: `cabin_categories` · Depende de: HU-CRU-02

| Campo       | Columna                      | Validación                                                                        |
| ----------- | ---------------------------- | --------------------------------------------------------------------------------- |
| Nombre      | `name`                       | Obligatorio; único por barco (Interior, Exterior, Balcón, Suite…)                 |
| Descripción | `description`                | Opcional (ej. "camas individuales o doble, TV interactiva, caja fuerte, minibar") |
| Tamaño (m²) | `size_min_m2`, `size_max_m2` | Opcionales; máximo ≥ mínimo (ej. 17 a 22)                                         |
| Foto        | `media_id`                   | Opcional                                                                          |
| Orden       | `sort_order`                 | Arrastrar para ordenar                                                            |

1. Dada una categoría, cuando la uso en un paquete, entonces su descripción y foto se muestran en la tabla de tarifas.
2. Dada una categoría con tarifas, cuando intento eliminarla, entonces solo puedo desactivarla.

### HU-CRU-04 Gestionar puertos

Como administrador, quiero un catálogo de puertos con imágenes y descripción, para armar itinerarios sin volver a subir fotos.

Prioridad: Debe · Puntos: 5 · Tablas: `ports`, `port_images` · Depende de: HU-CRU-50

| Campo             | Columna             | Validación                                                                            |
| ----------------- | ------------------- | ------------------------------------------------------------------------------------- |
| Nombre            | `name`              | Obligatorio; único junto al país (ej. "Livorno (Florencia/Pisa)")                     |
| País              | `country_code`      | Obligatorio; ISO de 2 letras, elegido de una lista                                    |
| Imágenes          | `port_images`       | 1 a 5, carrusel, reordenables (0 solo al crearlo desde la importación de Excel, D-88) |
| Descripción corta | `short_description` | Opcional; máx. 600                                                                    |
| Enlace al mapa    | `map_url`           | Opcional; URL válida                                                                  |

1. Dado que escribo en el buscador de puertos, cuando hay coincidencias, entonces se sugieren los existentes antes de ofrecer "Crear puerto".
2. Dado el itinerario de un paquete, cuando creo un puerto desde ahí, entonces se guarda en el catálogo y queda elegido sin salir del formulario.
3. Dado un puerto usado en itinerarios, cuando intento eliminarlo, entonces solo puedo desactivarlo.
4. Dado un puerto creado por la importación de Excel (HU-CRU-54), cuando se crea, entonces queda sin foto y el resultado de la importación avisa que hay que subirla aquí (D-88).

### HU-CRU-05 Gestionar aerolíneas y aeropuertos

Como administrador, quiero registrar aerolíneas con logo y aeropuertos con código IATA, para cargar el itinerario aéreo.

Prioridad: Debe · Puntos: 3 · Tablas: `airlines`, `airports` · Depende de: HU-CRU-50

| Campo                            | Columna                        | Validación                                        |
| -------------------------------- | ------------------------------ | ------------------------------------------------- |
| Aerolínea: nombre                | `airlines.name`                | Obligatorio                                       |
| Aerolínea: código IATA           | `airlines.iata_code`           | Obligatorio; 2 caracteres; único (ej. LA)         |
| Aerolínea: logo                  | `airlines.logo_media_id`       | Opcional                                          |
| Aeropuerto: código IATA          | `airports.iata_code`           | Obligatorio; 3 letras mayúsculas; único (ej. SCL) |
| Aeropuerto: nombre, ciudad, país | `name`, `city`, `country_code` | Ciudad y país obligatorios                        |

1. Dado un código IATA en minúsculas, cuando guardo, entonces se guarda en mayúsculas.
2. Dado un código IATA repetido, cuando guardo, entonces se rechaza indicando qué registro lo usa.

### HU-CRU-06 Gestionar hoteles

Como administrador, quiero registrar hoteles, para usarlos como noche pre o post crucero.

Prioridad: Debería · Puntos: 2 · Tablas: `hotels` · Depende de: HU-CRU-50

| Campo             | Columna                | Validación                                                                       |
| ----------------- | ---------------------- | -------------------------------------------------------------------------------- |
| Nombre            | `name`                 | Obligatorio; único junto a la ciudad (ej. Doral Inn & Suites Miami Airport West) |
| Ciudad, país      | `city`, `country_code` | Ciudad obligatoria                                                               |
| Foto              | `media_id`             | Opcional                                                                         |
| Descripción corta | `short_description`    | Opcional; máx. 600                                                               |

1. Dado un hotel usado en paquetes, cuando intento eliminarlo, entonces solo puedo desactivarlo.

### HU-CRU-07 Gestionar ítems de "Incluye / No incluye"

Como administrador, quiero una lista maestra de ítems, para marcarlos con un check en cada paquete.

Prioridad: Debe · Puntos: 3 · Tablas: `inclusion_items` · Depende de: ninguna

| Campo         | Columna          | Validación                                               |
| ------------- | ---------------- | -------------------------------------------------------- |
| Texto         | `label`          | Obligatorio; único; máx. 150                             |
| Ícono         | `icon`           | Opcional; nombre de un ícono de la librería del proyecto |
| Tipo sugerido | `suggested_type` | Incluye, No incluye o Ambos                              |

Ejemplos: Tasas portuarias, Pensión completa, Propinas de naviera, Seguro de asistencia, Traslados aeropuerto–hotel–puerto, Excursiones, Wifi, Bebidas alcohólicas.

1. Dado el formulario del paquete, cuando creo un ítem con "+ Crear ítem", entonces queda en la lista maestra y marcado en el paquete.
2. Dado un texto ya existente (sin importar mayúsculas ni tildes), cuando intento crearlo, entonces el sistema propone el existente.
3. Dado un agente sin `catalogs.manage`, cuando crea un ítem desde el paquete, entonces se permite; editarlo o desactivarlo desde el catálogo no.

### HU-CRU-08 Gestionar plantillas de condiciones

Como administrador, quiero plantillas de condiciones generales y por naviera, para no copiarlas en cada paquete.

Prioridad: Debe · Puntos: 3 · Tablas: `condition_templates` · Depende de: HU-CRU-01

| Campo   | Columna          | Validación                                          |
| ------- | ---------------- | --------------------------------------------------- |
| Nombre  | `name`           | Obligatorio                                         |
| Naviera | `cruise_line_id` | Vacío = plantilla general                           |
| Texto   | `body`           | Obligatorio; texto enriquecido saneado (RNF-CRU-03) |

1. Dado el sistema, cuando se usa, entonces existe exactamente una plantilla general activa (pasaporte vigente 6 meses, visados y vacunas, alza de impuestos, cabina garantizada, itinerario sujeto a cambios).
2. Dado un paquete nuevo, cuando elijo el barco, entonces se precarga la plantilla activa de su naviera, o la general si no hay.
3. Dado un cambio en la plantilla, cuando guardo, entonces los paquetes existentes no cambian (cada uno guarda su copia en `packages.conditions_body`).

### HU-CRU-09 Gestionar regiones y eventos especiales

Como administrador, quiero mantener las regiones de destino y los eventos especiales, para filtrar paquetes y armar landings como Cyber Day.

Prioridad: Debe · Puntos: 3 · Tablas: `regions`, `special_events` · Depende de: ninguna

| Campo                 | Columna                       | Validación                                             |
| --------------------- | ----------------------------- | ------------------------------------------------------ |
| Región: nombre        | `regions.name`                | Obligatorio; único (Caribe, Mediterráneo, Sudamérica…) |
| Región: slug          | `regions.slug`                | Se genera del nombre; único                            |
| Región: orden         | `sort_order`                  | Arrastrar para ordenar                                 |
| Evento: nombre y slug | `special_events.name`, `slug` | Obligatorios; slug único                               |
| Evento: vigencia      | `starts_at`, `ends_at`        | Opcionales; fin posterior al inicio                    |

1. Dada una región usada por paquetes, cuando intento eliminarla, entonces solo puedo desactivarla.
2. Dado un evento cuya fecha de fin pasó, cuando abro el selector del paquete, entonces no aparece; los paquetes que lo tenían lo conservan.

## Épica EP-CRU-02 — Crear paquete

El formulario se divide en 8 pasos con barra de progreso: 1 Datos generales · 2 Salidas y tarifas · 3 Itinerario · 4 Vuelos, hotel y traslados · 5 Incluye / No incluye · 6 Lo mejor del viaje y ruta · 7 Condiciones y cancelación · 8 Publicación y vigencia. Se puede guardar como borrador en cualquier paso; los obligatorios de publicación se exigen solo al enviar a aprobación (HU-CRU-29).

### HU-CRU-10 Datos generales del paquete

Como agente, quiero cargar los datos básicos del plan, para que se muestre en el listado y en la ficha.

Prioridad: Debe · Puntos: 8 · Tablas: `packages`, `package_badges` · Depende de: HU-CRU-02, HU-CRU-04, HU-CRU-09, HU-CRU-50

| Campo                | Columna                                                  | Validación                                                           |
| -------------------- | -------------------------------------------------------- | -------------------------------------------------------------------- |
| Barco                | `ship_id`                                                | Obligatorio; buscador; trae naviera, logo, fotos y ficha técnica     |
| Título               | `title`                                                  | Obligatorio; máx. 120 (ej. "MSC Meraviglia – Caribe y Bahamas")      |
| Slug (URL)           | `slug`                                                   | Se genera del título; editable; único; minúsculas, números y guiones |
| Resumen              | `summary`                                                | Obligatorio; máx. 300; se muestra en la tarjeta                      |
| Descripción general  | `description`                                            | Obligatorio; texto enriquecido saneado                               |
| Región / destino     | `region_id`                                              | Obligatorio                                                          |
| Puerto de salida     | `departure_port_id`                                      | Obligatorio; arma "8 días desde Barcelona"                           |
| Duración             | `duration_days`, `duration_nights`, `duration_is_manual` | Calculada desde el itinerario (HU-CRU-15); editable; noches ≤ días   |
| Imagen de portada    | `cover_media_id`                                         | Opcional; vacía = portada del barco                                  |
| PDF del plan         | `pdf_media_id` o `pdf_url`                               | Opcional; PDF máx. 10 MB; botón "Descargar programa"                 |
| Ventajas / etiquetas | `package_badges.label`                                   | Opcionales; máx. 60 c/u; máx. 4; ordenables                          |
| Evento especial      | `special_event_id`                                       | Opcional; solo eventos activos                                       |
| SEO                  | `meta_title`, `meta_description`                         | Opcionales; máx. 70 y 160; se precargan del título y el resumen      |

1. Dado que elijo el barco, cuando se carga, entonces veo su naviera, logo, portada y datos técnicos, y se precargan la plantilla de condiciones, la política de cancelación y las propinas de la naviera.
2. Dado un slug que ya existe, cuando salgo del campo, entonces el sistema propone uno libre agregando -2, -3…
3. Dado un paquete nuevo, cuando guardo el paso 1 con al menos el barco y el título, entonces queda en estado Borrador, con `created_by_id` del usuario.
4. Dado un título de más de 120 caracteres, cuando escribo, entonces veo el contador y no puedo guardar.

### HU-CRU-11 Elegir la modalidad de fechas

Como agente, quiero indicar si el paquete tiene fecha única o varias salidas, porque las dos fichas actuales funcionan distinto.

Prioridad: Debe · Puntos: 3 · Tablas: `packages.date_mode`, `packages.fares_by_departure` · Depende de: HU-CRU-10

- Fecha única con precio fijo (ej. MSC Meraviglia, 9 de enero de 2027): una salida y una tabla de tarifas.
- Varias salidas (ej. Resilient Lady: 12 salidas en 2027, de USD 949 a USD 1.673): una tabla de salidas con su precio.

1. Dado Fecha única, cuando cargo salidas, entonces el sistema permite solo una.
2. Dado un paquete con varias salidas, cuando cambio a Fecha única, entonces el sistema avisa que solo se conserva la primera salida activa (con sus vuelos y tarifas) y pide confirmación.
3. Dado Varias salidas, cuando elijo "Tarifas por salida", entonces `fares_by_departure` = 1 y cada salida tiene su propia tabla de tarifas; si no, una tabla sirve para todas.

### HU-CRU-12 Cargar salidas

Como agente, quiero agregar salidas con fecha y precio, para mostrar el calendario de fechas disponibles.

Prioridad: Debe · Puntos: 8 · Tablas: `package_departures` · Depende de: HU-CRU-11

| Campo                | Columna          | Validación                                                                                                          |
| -------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------- |
| Fecha de zarpe       | `departure_date` | Obligatoria; futura; única en el paquete                                                                            |
| Fecha de regreso     | `return_date`    | Calculada: zarpe + noches; editable; ≥ zarpe                                                                        |
| Precio "desde" (USD) | `price_from_usd` | Obligatorio si el paquete no tiene tarifas por cabina; si las tiene, se calcula de la tarifa más baja y no se edita |
| Tasas (USD)          | `taxes_usd`      | Opcional; ≥ 0; se muestra aparte ("Tasas: $178 por pasajero")                                                       |
| Cupo                 | `capacity`       | Opcional; entero ≥ 0                                                                                                |
| Estado               | `status`         | Activa o Agotada a mano; Vencida solo la pone el sistema (HU-CRU-31)                                                |
| Cierre de venta      | `sale_closes_at` | Calculado: zarpe − días configurados (decisión abierta); editable                                                   |

1. Dado el botón "Agregar salida" o "Duplicar salida", cuando lo uso, entonces aparece una fila nueva (la duplicada con fecha +7 días) lista para editar.
2. Dado un CSV o una tabla pegada con noches, fecha, puerto y precio, cuando lo importo, entonces veo una vista previa con las filas válidas y los errores por fila antes de confirmar.
3. Dada una fecha repetida, cuando guardo, entonces se rechaza indicando la fila.
4. Dadas salidas activas, cuando guardo, entonces `packages.min_price_usd` = menor precio entre salidas activas y `packages.next_departure_date` = zarpe más próximo.
5. Dada una salida marcada Agotada, cuando se ve la ficha, entonces aparece como agotada y no cuenta para el precio "desde".

### HU-CRU-13 Cargar tarifas por cabina

Como agente, quiero cargar el precio por tipo de cabina y por pasajero, para mostrar la tabla de tarifas como en la ficha MSC.

Prioridad: Debe · Puntos: 8 · Tablas: `package_fares`, `package_fare_variants` · Depende de: HU-CRU-03, HU-CRU-12, HU-CRU-40

| Campo                        | Columna                                     | Validación                                                                |
| ---------------------------- | ------------------------------------------- | ------------------------------------------------------------------------- |
| Categoría de cabina          | `cabin_category_id`                         | Obligatorio; solo categorías activas del barco del paquete                |
| Variante                     | `variant_id` → `package_fare_variants.name` | Opcional (ej. "Solo crucero", "+ Bebidas Easy"); única por paquete        |
| Salida                       | `departure_id`                              | Vacía = todas las salidas; obligatoria si `fares_by_departure` = 1        |
| Garantizada                  | `is_guaranteed`                             | Por defecto sí                                                            |
| Personas que cubre           | `occupancy`                                 | 1 a 4; por defecto 2                                                      |
| Programa por pasajero (USD)  | `program_price_usd`                         | Obligatorio; ≥ 0                                                          |
| Impuestos por pasajero (USD) | `taxes_usd`                                 | Obligatorio; ≥ 0 (puede ser 0)                                            |
| Total por pasajero           | `total_per_person_usd`                      | Calculado por la base: programa + impuestos (457 + 342 = 799)             |
| Total cabina                 | `total_cabin_usd`                           | Calculado: total por pasajero × personas (799 × 2 = 1.598)                |
| Precio anterior (USD)        | `previous_price_usd`                        | Opcional; mayor que el programa; se muestra tachado con el % de descuento |

1. Dado un monto en USD, cuando lo escribo, entonces veo a su lado el valor en CLP en gris según HU-CRU-41.
2. Dadas tarifas cargadas, cuando guardo, entonces el precio "desde" de cada salida y del paquete se recalcula con la tarifa por pasajero más baja.
3. Dada una categoría, cuando la elijo, entonces su descripción, tamaño y foto vienen del barco y no se editan aquí.
4. Dado un precio anterior menor o igual al programa, cuando guardo, entonces se rechaza con "El precio anterior debe ser mayor que el actual".
5. Dada la misma categoría y variante para la misma salida, cuando guardo, entonces se rechaza por duplicada.

### HU-CRU-14 Moneda y conversión

Como agente, quiero cargar en USD y ver el equivalente en CLP, para no convertir a mano.

Prioridad: Debe · Puntos: 3 · Tablas: lee `exchange_rates`, `system_settings` · Depende de: HU-CRU-40, HU-CRU-41

1. Dado cualquier monto del administrador, cuando se muestra, entonces la moneda base es USD (fija) y a su lado aparece el CLP con la nota "Tipo de cambio de referencia al dd/mm hh:mm".
2. Dada la ficha pública, cuando el cliente cambia entre USD y CLP, entonces todos los montos cambian sin recargar la página.
3. Dado que no hay tipo de cambio válido, cuando se muestra un monto, entonces se muestra solo en USD y no se muestra un CLP de 0.

### HU-CRU-34 Vista previa del paquete

Como agente, quiero ver el paquete tal como lo verá el cliente antes de enviarlo, para revisar textos, fotos y precios.

Prioridad: Debería · Puntos: 5 · Tablas: lee todas las del paquete · Depende de: HU-CRU-10 a HU-CRU-23

1. Dado un paquete en cualquier estado, cuando pulso "Vista previa", entonces se abre la ficha pública con los datos guardados y una franja que dice "Vista previa — no publicado".
2. Dada la vista previa, cuando la abre alguien sin sesión, entonces recibe 404 (la URL lleva un token temporal de 24 horas).
3. Dada la vista previa, cuando la reviso, entonces tiene `noindex` y no aparece en el sitemap.
4. Dado un paquete con varias salidas, cuando elijo una fecha en la vista previa, entonces cambian precio, vuelos y fechas del itinerario.

## Épica EP-CRU-03 — Itinerarios y ruta

### HU-CRU-15 Cargar el itinerario del crucero

Como agente, quiero cargar día por día los puertos con sus horarios, para que el cliente vea la tabla "Itinerario del crucero" y el carrusel de puertos.

Prioridad: Debe · Puntos: 8 · Tablas: `package_itinerary_days` · Depende de: HU-CRU-04, HU-CRU-10

| Campo                              | Columna                   | Validación                                            |
| ---------------------------------- | ------------------------- | ----------------------------------------------------- |
| Día                                | `day_number`              | Automático (1, 2, 3…); se renumera al arrastrar       |
| Tipo                               | `day_type`                | Puerto o Navegación; por defecto Puerto               |
| Puerto                             | `port_id`                 | Obligatorio si es Puerto; vacío si es Navegación      |
| Hora de llegada                    | `arrival_time`            | 24 h; vacía el día 1                                  |
| Hora de salida                     | `departure_time`          | 24 h; vacía el último día; posterior a la llegada     |
| Nota                               | `note`                    | Opcional; máx. 150 (ej. "Isla privada de la naviera") |
| Imagen solo para este paquete      | `image_override_media_id` | Opcional; no cambia el catálogo                       |
| Descripción solo para este paquete | `description_override`    | Opcional; máx. 600                                    |

1. Dado un día de Navegación, cuando lo guardo, entonces no tiene puerto ni horas, y la ficha lo muestra como "Navegación" con guiones.
2. Dada una salida elegida, cuando se muestra el itinerario, entonces el día 1 es la fecha de zarpe y cada día muestra su fecha y día de la semana (MSC: "domingo 10/01/2027"); con varias salidas sin elegir, solo el día de la semana.
3. Dado que agrego o quito días, cuando guardo, entonces la duración del paquete se recalcula (días = número de días; noches = días − 1) salvo que esté marcada como manual.
4. Dado un itinerario cuyo primer o último día no es Puerto, cuando envío a aprobación, entonces se rechaza con "El primer y el último día deben ser puertos".
5. Dado que reordeno días arrastrando, cuando guardo, entonces los números quedan consecutivos sin huecos ni repetidos.
6. Dada la ficha pública, cuando se muestra, entonces aparece la nota fija "Itinerario sujeto a cambios".

### HU-CRU-16 Cargar el itinerario aéreo

Como agente, quiero cargar los vuelos cuando el paquete los incluye, para mostrar "Itinerario aéreo confirmado".

Prioridad: Debe · Puntos: 5 · Tablas: `package_flight_segments`, `packages.includes_flights` · Depende de: HU-CRU-05, HU-CRU-12

| Campo            | Columna                                       | Validación                                                                                                             |
| ---------------- | --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Salida           | `departure_id`                                | Obligatoria; cada salida tiene sus vuelos                                                                              |
| Aerolínea        | `airline_id`                                  | Obligatoria; trae el logo                                                                                              |
| Número de vuelo  | `flight_number`                               | Obligatorio; máx. 10 (ej. 500)                                                                                         |
| Origen y destino | `origin_airport_id`, `destination_airport_id` | Obligatorios; distintos entre sí                                                                                       |
| Salida y llegada | `departs_at_local`, `arrives_at_local`        | Obligatorias; hora local de cada aeropuerto; llegada posterior a la salida en el mismo huso o con diferencia razonable |
| Tipo             | `segment_type`                                | Ida, Regreso o Conexión                                                                                                |
| Orden            | `sort_order`                                  | Automático por fecha de salida                                                                                         |

1. Dado "Incluye vuelo" desactivado, cuando abro el paso 4, entonces no veo la sección de vuelos.
2. Dado un vuelo que llega otro día, cuando se muestra, entonces aparece "+1 día" (ej. SCL 28-abr 23:00 → MIA 29-abr 07:40).
3. Dado que activo "Incluye vuelo", cuando guardo, entonces se marca el ítem Vuelos en Incluye y se agrega la nota de penalidades de aerolínea a la política de cancelación (HU-CRU-22 CA3).
4. Dadas varias salidas, cuando copio los vuelos de una salida a otra, entonces las fechas se desplazan según la diferencia entre zarpes.
5. Dado un paquete con vuelo y una salida sin tramos, cuando envío a aprobación, entonces se rechaza indicando la salida.

### HU-CRU-17 Cargar hotel y traslados

Como agente, quiero agregar noches de hotel antes o después del crucero y los traslados, para paquetes como el de MSC.

Prioridad: Debería · Puntos: 3 · Tablas: `package_hotel_stays`, `package_transfers` · Depende de: HU-CRU-06, HU-CRU-12

| Campo                      | Columna                           | Validación                                                                                                                 |
| -------------------------- | --------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Hotel                      | `hotel_id`                        | Obligatorio                                                                                                                |
| Momento                    | `timing`                          | Pre crucero o Post crucero                                                                                                 |
| Salida                     | `departure_id`                    | Vacía = todas las salidas                                                                                                  |
| Entrada y salida del hotel | `check_in_date`, `check_out_date` | Obligatorias; salida posterior a la entrada; pre crucero termina el día del zarpe, post crucero empieza el día del regreso |
| Régimen                    | `board_basis`                     | Opcional (ej. alojamiento y desayuno)                                                                                      |
| Traslado                   | `package_transfers.route`         | Texto; máx. 255 (ej. aeropuerto – hotel – puerto – aeropuerto)                                                             |

1. Dado un hotel cargado, cuando se muestra la ficha, entonces aparece "1 noche pre-crucero en el Doral Inn & Suites Miami Airport West, del 09 al 10 de enero" y el ítem en Incluye.
2. Dado un hotel pre crucero cuya salida no coincide con el zarpe, cuando guardo, entonces el sistema avisa la diferencia y pide confirmación.

### HU-CRU-18 Agregar la ruta

Como agente, quiero subir el mapa del recorrido, para mostrarlo en la tarjeta y en la ficha.

Prioridad: Debería · Puntos: 2 · Tablas: `packages.route_map_media_id`, `packages.route_map_mobile_media_id` · Depende de: HU-CRU-50

1. Dado un mapa JPG, PNG, WEBP o SVG de hasta 8 MB, cuando lo subo, entonces se muestra en la tarjeta del listado y junto al itinerario.
2. Dada una versión móvil, cuando la ficha se ve en pantalla menor a 600 px, entonces se usa esa versión.
3. Segunda fase (fuera de este alcance): dibujar la ruta en un mapa interactivo con los puertos del itinerario.

## Épica EP-CRU-04 — Contenido comercial

### HU-CRU-19 Marcar qué incluye y qué no incluye

Como agente, quiero marcar con checks los ítems incluidos y no incluidos, para armar las dos listas de la ficha.

Prioridad: Debe · Puntos: 5 · Tablas: `package_inclusions`, `cruise_line_inclusion_defaults` · Depende de: HU-CRU-07

| Campo          | Columna             | Validación                                                                                |
| -------------- | ------------------- | ----------------------------------------------------------------------------------------- |
| Ítem           | `inclusion_item_id` | De la lista maestra; una sola vez por paquete                                             |
| Columna        | `kind`              | Incluye o No incluye                                                                      |
| Detalle propio | `detail`            | Opcional; máx. 500 (ej. "Bebidas: refrescos, agua, café americano y zumos no exprimidos") |
| Orden          | `sort_order`        | Arrastrar dentro de cada columna                                                          |

1. Dadas dos columnas con la lista maestra, cuando marco un ítem en una, entonces se desmarca de la otra.
2. Dado el buscador, cuando no encuentro un ítem, entonces "+ Crear ítem" lo crea y lo marca (HU-CRU-07 CA1).
3. Dado "Cargar plantilla de la naviera", cuando lo pulso, entonces se marcan los ítems habituales de la naviera sin borrar los ya marcados.
4. Dado un paquete sin ítems en Incluye, cuando envío a aprobación, entonces se rechaza con "Marca al menos un ítem en Incluye".
5. Dados hotel, traslados o vuelos cargados (HU-CRU-16, HU-CRU-17), cuando guardo, entonces sus ítems quedan marcados en Incluye automáticamente.

### HU-CRU-20 Crear las tarjetas de "Lo mejor del viaje"

Como agente, quiero crear tarjetas con imagen y texto, para mostrarlas en carrusel y destacar lo que ofrece el paquete.

Prioridad: Debería · Puntos: 5 · Tablas: `highlight_cards`, `package_highlights` · Depende de: HU-CRU-50

| Campo               | Columna                         | Validación                                                |
| ------------------- | ------------------------------- | --------------------------------------------------------- |
| Imagen              | `highlight_cards.media_id`      | Obligatoria; cuadrada; mín. 400 × 400 px                  |
| Título              | `title`                         | Obligatorio; máx. 60 (ej. "Vuelos directos desde Madrid") |
| Descripción         | `description`                   | Opcional; máx. 160                                        |
| Reutilizable        | `is_library`                    | Si está activo, queda en la biblioteca                    |
| Orden en el paquete | `package_highlights.sort_order` | Arrastrar                                                 |

1. Dada la biblioteca, cuando elijo una tarjeta existente (ej. "Playas paradisíacas"), entonces se agrega sin subir la imagen otra vez.
2. Dado un paquete con menos de 3 tarjetas, cuando se muestra la ficha, entonces el carrusel no aparece; con más de 10, no se puede guardar.
3. Dada una imagen no cuadrada o menor a 400 px, cuando la subo, entonces se rechaza con el tamaño encontrado.
4. Dada una tarjeta de biblioteca usada por paquetes, cuando la edito, entonces el sistema avisa cuántos paquetes cambiarán.

### HU-CRU-21 Condiciones del programa

Como agente, quiero que las condiciones vengan de la plantilla y poder ajustarlas en este paquete.

Prioridad: Debe · Puntos: 3 · Tablas: `packages.condition_template_id`, `packages.conditions_body` · Depende de: HU-CRU-08

1. Dado un paquete nuevo, cuando elijo el barco, entonces `conditions_body` se llena con la plantilla de la naviera o la general.
2. Dado un texto editado, cuando difiere de la plantilla, entonces aparece el aviso "Modificado respecto a la plantilla" con el botón "Restaurar plantilla".
3. Dado "Restaurar plantilla", cuando confirmo, entonces el texto vuelve al de la plantilla actual.

### HU-CRU-22 Política de cancelación por tramos

Como agente, quiero cargar la política de cancelación en tramos de días, para mostrarla como tabla.

Prioridad: Debe · Puntos: 5 · Tablas: `package_cancellation_tiers`, `packages.cancellation_policy_id` · Depende de: HU-CRU-01

| Campo                        | Columna           | Validación                                |
| ---------------------------- | ----------------- | ----------------------------------------- |
| Desde (días antes del zarpe) | `days_before_min` | Obligatorio; ≥ 0                          |
| Hasta                        | `days_before_max` | Vacío = "o más"; ≥ desde                  |
| Tipo de penalidad            | `penalty_type`    | Monto fijo USD por pasajero o % del total |
| Valor                        | `penalty_value`   | ≥ 0; si es %, ≤ 100                       |

Ejemplo MSC (menos de 15 noches): 60 o más → USD 50 por pasajero · 59 a 30 → 25 % · 29 a 22 → 40 % · 21 a 15 → 60 % · 14 a 8 → 80 % · 7 a 0 → 100 %.

1. Dado el barco del paquete, cuando se carga, entonces se copia la política de la naviera que corresponde a la duración (menos de 15 noches o 15 o más) y luego se puede editar.
2. Dados tramos que se solapan o que no cubren desde el día 0, cuando guardo, entonces se rechaza indicando el hueco o el solape.
3. Dado un folleto sin política de cancelación, cuando dejo la lista vacía, entonces el paquete se puede publicar y la ficha no muestra la sección (D-89).
4. Dado "Incluye vuelo", cuando se muestra la política, entonces se añade: "Si la reserva incluye vuelo, se cobrará el costo del vuelo según las penalidades de la aerolínea, más los gastos de cancelación de los servicios terrestres".

### HU-CRU-23 Propinas y adicionales

Como agente, quiero indicar las propinas y los adicionales opcionales, para que el cliente conozca los costos extra.

Prioridad: Debería · Puntos: 3 · Tablas: `packages.tips_*`, `package_extras` · Depende de: HU-CRU-01, HU-CRU-13

| Campo                                     | Columna                                                    | Validación                                                     |
| ----------------------------------------- | ---------------------------------------------------------- | -------------------------------------------------------------- |
| Propinas incluidas                        | `tips_included`                                            | Sí o No                                                        |
| Propina prepago y a bordo por noche (USD) | `tips_prepaid_per_night_usd`, `tips_onboard_per_night_usd` | Se precargan de la naviera; ≥ 0; se ocultan si están incluidas |
| Adicional: nombre                         | `package_extras.name`                                      | Obligatorio; máx. 120                                          |
| Adicional: descripción                    | `description`                                              | Opcional                                                       |
| Adicional: precio (USD)                   | `price_usd`                                                | Opcional; ≥ 0                                                  |
| Adicional: variante ligada                | `variant_id`                                               | Opcional (ej. tarifa "+ Bebidas")                              |

1. Dadas propinas incluidas, cuando guardo, entonces el ítem "Propinas de naviera" pasa a Incluye.
2. Dado un adicional ligado a una variante, cuando se muestra la tabla de tarifas, entonces la variante enlaza a la descripción del adicional (ej. "Paquete de bebidas Easy: café, refrescos, agua AQUA, cerveza, vino de la casa y cócteles clásicos; no aplica en la isla privada").

## Épica EP-CRU-05 — Gestión y aprobación

Un paquete solo se ve en el sitio en estado Publicado. Todo cambio de estado se registra en `package_status_changes` con quién (o Sistema), cuándo y motivo.

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> PENDING_REVIEW: envía (agente)
    DRAFT --> PUBLISHED: publica directo (admin)
    PENDING_REVIEW --> PUBLISHED: aprueba (admin)
    PENDING_REVIEW --> REJECTED: rechaza con motivo (admin)
    REJECTED --> DRAFT: corrige (agente)
    PUBLISHED --> DRAFT: despublica (admin)
    PUBLISHED --> EXPIRED: Sistema - fecha límite o sin salidas activas
    EXPIRED --> PUBLISHED: reactiva (admin)
    EXPIRED --> PENDING_REVIEW: reactiva (agente)
    DRAFT --> TRASHED: elimina (admin)
    PENDING_REVIEW --> TRASHED: elimina (admin)
    REJECTED --> TRASHED: elimina (admin)
    PUBLISHED --> TRASHED: elimina (admin)
    EXPIRED --> TRASHED: elimina (admin)
    TRASHED --> DRAFT: restaura (admin)
    TRASHED --> [*]: borrado definitivo a los 30 días (HU-CRU-35)
```

Estados: DRAFT = Borrador · PENDING_REVIEW = Pendiente · REJECTED = Rechazado · PUBLISHED = Publicado · EXPIRED = Vencido · TRASHED = Papelera.

El agente envía y el administrador aprueba o rechaza; un administrador también puede publicar directamente un paquete completo. Un paquete reactivado vuelve a Publicado si lo guarda un administrador y a Pendiente si lo guarda un agente.

### HU-CRU-24 Listar y filtrar paquetes

Como agente, quiero ver todos los paquetes con filtros, para encontrar rápido el que necesito.

Prioridad: Debe · Puntos: 5 · Tablas: `packages` y sus catálogos · Depende de: HU-CRU-10

1. Dado el listado, cuando lo abro, entonces veo pestañas con contador: Todos, Borradores, Pendientes, Rechazados, Publicados, Vencidos, Papelera. "Todos" no incluye la Papelera.
2. Dados los filtros, cuando los combino, entonces puedo buscar por título, naviera, barco, región, evento, vigencia (vigentes, vencen en 7 días, vencidos) y fecha de creación desde/hasta.
3. Dada cada fila, cuando se muestra, entonces veo: título, naviera / barco, estado, precio desde (USD y CLP), próxima salida, fecha límite, creado por, actualizado y acciones según permisos.
4. Dado un paquete que vence en 7 días o menos, cuando se muestra, entonces tiene un ícono de alerta.
5. Dado el listado, cuando hay más de 20 paquetes, entonces se pagina y los filtros quedan en la URL para compartir la búsqueda.

### HU-CRU-25 Editar un paquete

Como agente, quiero editar cualquier sección de un paquete con el mismo formulario de creación.

Prioridad: Debe · Puntos: 8 · Tablas: `packages` e hijos, `package_revisions`, `package_slug_redirects`, `audit_logs` · Depende de: HU-CRU-10 a HU-CRU-23

1. Dado un paquete Publicado, cuando un agente guarda cambios, entonces se crea una revisión en `package_revisions` con estado Pendiente; el sitio sigue mostrando la versión publicada hasta que un administrador la apruebe.
2. Dada una revisión aprobada, cuando se aplica, entonces el paquete y sus hijos se reemplazan en una sola transacción y la revisión queda Aprobada.
3. Dado un administrador, cuando edita un paquete Publicado, entonces el cambio se aplica de inmediato.
4. Dado cualquier guardado, cuando termina, entonces queda en `audit_logs` la sección, antes y después (HU-CRU-52).
5. Dado un formulario con cambios sin guardar, cuando intento salir, entonces se pide confirmación.
6. Dado un cambio de slug en un paquete Publicado, cuando se guarda, entonces se crea una redirección 301 desde la URL anterior.
7. Dadas dos personas editando el mismo paquete, cuando la segunda guarda, entonces recibe un aviso de conflicto y no pisa los cambios de la primera (RNF-CRU-15).

### HU-CRU-26 Duplicar un paquete

Como agente, quiero duplicar un paquete, para crear otra salida u otra temporada sin cargar todo de nuevo.

Prioridad: Debe · Puntos: 5 · Tablas: `packages` e hijos · Depende de: HU-CRU-10 a HU-CRU-23

1. Dado un paquete, cuando lo duplico, entonces se crea un Borrador con el título "(copia)", slug nuevo libre y todos los hijos copiados.
2. Dada la copia, cuando se crea, entonces no tiene salidas vencidas, ni fecha límite, ni fecha de publicación, y un aviso pide completarlas antes de enviarla.
3. Dada la copia, cuando se crea, entonces los archivos se reutilizan (no se duplican en `media_files`) y `created_by_id` es quien duplicó.

### HU-CRU-54 Importar cruceros desde Excel

Como agente, quiero subir un Excel con uno o varios cruceros, para crearlos sin cargarlos paso a paso a partir del PDF de la naviera.

Prioridad: Debería · Puntos: 13 · Tablas: `packages` e hijos; `ports`, `cabin_categories` e `inclusion_items` (se crean si faltan) · Depende de: HU-CRU-10 a HU-CRU-23, HU-CRU-30 (D-87)

El PDF lo interpreta una IA externa con el texto que trae la plantilla; el sistema no lee PDF ni usa una clave de IA.

| Hoja          | Qué trae (una fila por…)                                                                                     |
| ------------- | ------------------------------------------------------------------------------------------------------------ |
| Instrucciones | Pasos, el texto para la IA y la explicación de cada columna                                                  |
| Cruceros      | Crucero: código (será el slug), datos generales, SEO, propinas, condiciones, fecha límite y "Publicar desde" |
| Salidas       | Salida del crucero                                                                                           |
| Tarifas       | Cabina y ocupación (y salida, si las tarifas van por salida)                                                 |
| Itinerario    | Día                                                                                                          |
| Vuelos        | Tramo de vuelo                                                                                               |
| Hoteles       | Estadía de hotel                                                                                             |
| Traslados     | Traslado                                                                                                     |
| Incluye       | Ítem incluido o no incluido                                                                                  |
| Cancelación   | Tramo de la política de cancelación                                                                          |
| Adicionales   | Adicional con su precio                                                                                      |

1. Dado el listado de paquetes, cuando tengo `packages.create`, entonces veo "Importar desde Excel" y puedo descargar la plantilla.
2. Dado un Excel completo, cuando lo subo, entonces primero veo una revisión sin que se guarde nada: cada crucero con su estado (listo, ya existe o con errores, con la hoja, la fila y la columna del problema) y lo que se agregará a los catálogos.
3. Dado un crucero cuyo código ya existe, cuando importo, entonces se salta y se avisa; nunca se reemplaza.
4. Dado un crucero con naviera o barco que no existen (o barco inactivo o sin categorías activas), región o evento que no existen, cuando reviso, entonces queda con error y no se crea.
5. Dado un puerto, una categoría de cabina o un ítem de "Incluye" que no existen, cuando creo, entonces se agregan al catálogo. Crear puertos y cabinas exige `catalogs.manage`; los puertos nuevos quedan sin foto (D-88).
6. Dados los cruceros listos, cuando confirmo, entonces cada uno se crea Inactivo pasando por las mismas validaciones de los pasos del formulario; si un paso falla, ese crucero se descarta entero y los demás siguen.
7. Dado un archivo de más de 5 MB, con más de 50 cruceros, que no es un Excel o al que le falta la hoja "Cruceros" o una columna obligatoria, cuando lo subo, entonces se rechaza con el motivo.
8. Dada la importación creada, entonces queda en la auditoría (`package.import`) con los cruceros creados, saltados y con errores.

### HU-CRU-27 Despublicar un paquete

Como administrador, quiero sacar un paquete del sitio sin borrarlo.

Prioridad: Debe · Puntos: 2 · Tablas: `packages`, `package_status_changes` · Depende de: HU-CRU-29

1. Dado un paquete Publicado, cuando lo despublico indicando un motivo, entonces pasa a Borrador, deja de verse en el sitio, el home, las landings de evento y el sitemap, y conserva todos sus datos.

### HU-CRU-28 Eliminar un paquete

Como administrador, quiero eliminar un paquete que ya no se usa.

Prioridad: Debe · Puntos: 5 · Tablas: `packages.status`, `packages.trashed_at` · Depende de: HU-CRU-24

1. Dado un paquete en cualquier estado, cuando lo elimino escribiendo su título para confirmar, entonces pasa a Papelera con `trashed_at` = ahora.
2. Dado un paquete en Papelera, cuando lo restauro, entonces vuelve a Borrador.
3. Dada la Papelera, cuando un administrador la vacía antes de tiempo, entonces se pide una confirmación que dice que no se puede deshacer y se borran definitivamente.
4. Dado un paquete con reservas o cotizaciones, cuando se intenta borrar definitivamente, entonces se impide (se activará cuando existan esos módulos).
5. Dado un borrado definitivo, cuando ocurre, entonces se borran el paquete y sus hijos, pero no las imágenes de catálogos (barco, puertos, biblioteca de tarjetas).

### HU-CRU-29 Enviar a aprobación, aprobar y rechazar

Como agente, quiero enviar un paquete completo a aprobación; como administrador, quiero aprobarlo o rechazarlo con un motivo, para que nada se publique sin revisión.

Prioridad: Debe · Puntos: 8 · Tablas: `packages` (`status`, `rejection_reason`, `approved_by_id`, `approved_at`, `published_at`), `package_status_changes`, `notifications` · Depende de: HU-CRU-10 a HU-CRU-23, HU-CRU-30

**Validación al enviar (todas deben cumplirse)**

- Datos generales completos (HU-CRU-10).
- Al menos una salida activa con fecha futura y precio, propio o de tarifas (HU-CRU-12, HU-CRU-13).
- Itinerario que empieza y termina en puerto (HU-CRU-15).
- Vuelos en cada salida si "Incluye vuelo" está activo (HU-CRU-16).
- Al menos un ítem en Incluye (HU-CRU-19).
- Tramos de cancelación válidos (HU-CRU-22).
- Fecha límite futura y no posterior a la última salida activa (HU-CRU-30).

1. Dado un paquete incompleto, cuando pulso "Enviar a aprobación", entonces veo la lista de lo que falta con enlace a cada paso, y el estado no cambia.
2. Dado un paquete completo, cuando lo envío, entonces pasa a Pendiente y los administradores reciben un aviso (HU-CRU-53).
3. Dado un paquete Pendiente, cuando un administrador lo aprueba, entonces pasa a Publicado (o queda programado si `publish_from` es futuro), se guardan `approved_by_id`, `approved_at` y `published_at`, y el agente recibe un aviso.
4. Dado un paquete Pendiente, cuando un administrador lo rechaza, entonces debe escribir un motivo (máx. 500), el paquete pasa a Rechazado y el agente ve el motivo en el formulario.
5. Dado un paquete Rechazado, cuando el agente lo corrige y guarda, entonces vuelve a Borrador y puede reenviarlo.
6. Dado un administrador, cuando crea un paquete completo, entonces puede publicarlo directamente sin pasar por Pendiente.

### HU-CRU-35 Purgar la papelera automáticamente

Como sistema, quiero borrar definitivamente los paquetes que llevan más de 30 días en la papelera, para no acumular datos sin uso.

Prioridad: Debería · Puntos: 2 · Tablas: `packages`, `system_settings` (`packages.trash_retention_days`) · Depende de: HU-CRU-28

1. Dado un paquete con `trashed_at` de hace más de los días configurados, cuando corre la tarea diaria, entonces se borra definitivamente con sus hijos.
2. Dado un paquete con reservas o cotizaciones, cuando corre la tarea, entonces no se borra y se avisa a los administradores.
3. Dada cada ejecución, cuando termina, entonces queda en `audit_logs` cuántos paquetes borró y sus títulos.

## Épica EP-CRU-06 — Vigencia y apagado automático

Un paquete deja de verse en el sitio al llegar su fecha límite o al quedarse sin salidas activas, lo que ocurra primero. No se borra: pasa a Vencido.

### HU-CRU-30 Definir la fecha límite

Como agente, quiero fijar hasta cuándo se vende el paquete, para que no siga publicado con precios caducados.

Prioridad: Debe · Puntos: 3 · Tablas: `packages.sale_deadline_at`, `packages.publish_from`, `system_settings` · Depende de: HU-CRU-12

| Campo                       | Columna            | Validación                                                                            |
| --------------------------- | ------------------ | ------------------------------------------------------------------------------------- |
| Fecha límite de publicación | `sale_deadline_at` | Obligatoria para enviar a aprobación; futura; hora por defecto 23:59 America/Santiago |
| Publicar desde              | `publish_from`     | Opcional; para programar la publicación; anterior a la fecha límite                   |

1. Dada una fecha límite posterior a la última salida activa, cuando guardo, entonces el sistema avisa y propone la fecha de esa salida.
2. Dada la primera salida, cuando abro el campo vacío, entonces se sugiere N días antes de ella (`packages.default_deadline_days`, 30 por defecto).
3. Dado un `publish_from` futuro en un paquete aprobado, cuando llega esa fecha, entonces la tarea programada lo publica.

### HU-CRU-31 Apagar paquetes y salidas automáticamente

Como sistema, quiero revisar las fechas cada 15 minutos, para apagar lo vencido sin intervención manual.

Prioridad: Debe · Puntos: 8 · Tablas: `packages`, `package_departures`, `package_status_changes` · Depende de: HU-CRU-12, HU-CRU-30

1. Dado un paquete Publicado con `sale_deadline_at` cumplida, cuando corre la tarea, entonces pasa a Vencido con `expired_reason` = DEADLINE\_REACHED y desaparece del listado público, buscador, home, contenedores, landings de evento y sitemap.
2. Dada una salida activa con zarpe pasado o con `sale_closes_at` cumplido, cuando corre la tarea, entonces pasa a Vencida y se recalculan `min_price_usd` y `next_departure_date` del paquete.
3. Dado un paquete Publicado sin salidas activas, cuando corre la tarea, entonces pasa a Vencido con `expired_reason` = NO\_ACTIVE\_DEPARTURES aunque su fecha límite no haya llegado.
4. Dada la URL de un paquete Vencido, cuando alguien la abre, entonces ve "Este paquete ya no está disponible" con paquetes similares (misma región o naviera) y la respuesta es 410.
5. Dado cada apagado, cuando ocurre, entonces queda en `package_status_changes` con `triggered_by` = SYSTEM y el motivo.
6. Dada la ficha pública, cuando se carga, entonces se vuelve a comprobar la vigencia, para que un paquete vencido no se vea entre dos ejecuciones.
7. Dada la tarea, cuando se ejecuta dos veces seguidas, entonces el resultado es el mismo (idempotente) y no duplica registros.

### HU-CRU-32 Avisar antes del vencimiento

Como administrador, quiero recibir un aviso antes de que venza un paquete, para decidir si lo renuevo.

Prioridad: Debería · Puntos: 3 · Tablas: `notifications`, `system_settings` (`packages.expiry_alert_days`) · Depende de: HU-CRU-31, HU-CRU-53

1. Dado un paquete Publicado que vence en 7 días o en 1 día, cuando corre la tarea, entonces cada administrador recibe un aviso en el panel y, si lo tiene activado, por correo.
2. Dado el aviso, cuando lo abro, entonces tiene los botones "Extender fecha" y "Duplicar con nuevas fechas".
3. Dado el mismo paquete y plazo, cuando la tarea corre de nuevo, entonces no se repite el aviso (`dedupe_key` = usuario:paquete:EXPIRY\_7D o EXPIRY\_1D).

### HU-CRU-33 Reactivar un paquete vencido

Como administrador, quiero reactivar un paquete vencido cambiando su fecha límite o agregando salidas.

Prioridad: Debería · Puntos: 3 · Tablas: `packages`, `package_departures`, `package_status_changes` · Depende de: HU-CRU-31

1. Dado un paquete Vencido, cuando guardo una fecha límite futura y al menos una salida activa, entonces vuelve a Publicado si lo guarda un administrador, o a Pendiente si lo guarda un agente.
2. Dado un paquete Vencido sin salidas activas, cuando intento reactivarlo, entonces se pide agregar al menos una salida futura.

## Épica EP-CRU-07 — Tipo de cambio USD → CLP

El precio en USD es el dato guardado; el CLP siempre se calcula al mostrarlo y nunca se escribe a mano.

### HU-CRU-40 Sincronizar el dólar

Como sistema, quiero consultar periódicamente el valor del dólar en pesos chilenos, para mostrar precios en CLP actualizados.

Prioridad: Debe · Puntos: 5 · Tablas: `exchange_rates`, `system_settings` (`fx.source`, `fx.refresh_minutes`, `fx.stale_alert_hours`) · Depende de: ninguna

1. Dada la fuente configurada (propuesta: dólar observado del Banco Central de Chile vía mindicador.cl), cuando corre la tarea cada 30 minutos, entonces se guarda un registro con `rate`, `observed_at`, `fetched_at` y `source`.
2. Dado que el sitio muestra precios, cuando necesita el dólar, entonces lee el último registro válido de `exchange_rates`; nunca llama a la fuente en cada visita.
3. Dado que la fuente falla o responde un valor no numérico o fuera de rango (menor a 500 o mayor a 2.000), cuando corre la tarea, entonces se guarda el intento con `is_valid` = 0 y `error_message`, y se sigue usando el último valor válido.
4. Dado que el último valor válido tiene más de 24 horas, cuando corre la tarea, entonces los administradores reciben un aviso (tipo FX\_STALE, una vez por día).
5. Dado el historial, cuando un administrador lo consulta, entonces ve los valores y errores de los últimos 90 días.

### HU-CRU-41 Configurar el cálculo en CLP

Como administrador, quiero ajustar cómo se convierte el precio, para cubrir la variación del dólar.

Prioridad: Debe · Puntos: 3 · Tablas: `system_settings` (`fx.spread_pct`, `fx.rounding`, `fx.manual_rate`) · Depende de: HU-CRU-40

| Campo           | Clave            | Validación                                                         |
| --------------- | ---------------- | ------------------------------------------------------------------ |
| Margen o spread | `fx.spread_pct`  | Opcional; de 0 a 10 %                                              |
| Redondeo        | `fx.rounding`    | Sin redondeo, a mil o a diez mil; por defecto a mil (hacia arriba) |
| Valor manual    | `fx.manual_rate` | Opcional; si tiene valor, reemplaza al automático                  |

```latex
CLP = \mathrm{redondeo}\left(USD \times \mathrm{dolar} \times \left(1 + \frac{margen}{100}\right)\right)
```

1. Dados USD 799, dólar 950 y margen 2 %, cuando se calcula con redondeo a mil, entonces el CLP es 775.000 (799 × 950 × 1,02 = 774.231 redondeado hacia arriba).
2. Dada la ficha pública, cuando se muestra un precio en CLP, entonces aparece "Valor en CLP referencial al dd/mm/aaaa. El cobro se confirma al momento de reservar".
3. Dado un cambio de dólar o de configuración, cuando se guarda, entonces todos los precios del sitio se actualizan sin editar los paquetes.
4. Dado un valor manual activo, cuando se muestra el tipo de cambio de referencia, entonces el panel indica "Valor manual" para que no se olvide desactivarlo.
5. Dado cualquier cambio de configuración, cuando se guarda, entonces queda en `audit_logs` y en `system_settings.updated_by_id`.

## Plan de sprints y módulos para Claude Code

El backlog suma 188 puntos en 8 módulos y 9 sprints de dos semanas, con una velocidad supuesta de 20 a 26 puntos por sprint. Cada módulo tiene su prompt para Claude Code (carpeta `docs/cruceros/prompts/` del paquete entregado) y se construye en este orden porque cada uno usa lo anterior.

| Sprint | Módulo y prompt                                                              | Historias                                                         | Puntos |
| ------ | ---------------------------------------------------------------------------- | ----------------------------------------------------------------- | ------ |
| 1      | 01 Fundamentos (`01-fundamentos.md`)                                         | HU-CRU-50, HU-CRU-51 y la base de auditoría de HU-CRU-52          | 11     |
| 1      | 02 Tipo de cambio (`02-tipo-de-cambio.md`)                                   | HU-CRU-40, HU-CRU-41, HU-CRU-14                                   | 11     |
| 2      | 03 Catálogos, parte A (`03-catalogos.md`)                                    | HU-CRU-09, HU-CRU-01, HU-CRU-02, HU-CRU-03                        | 19     |
| 3      | 03 Catálogos, parte B (`03-catalogos.md`)                                    | HU-CRU-04, HU-CRU-05, HU-CRU-06, HU-CRU-07, HU-CRU-08             | 16     |
| 3 y 4  | 04 Paquete: datos, salidas y tarifas (`04-paquete-datos-salidas-tarifas.md`) | HU-CRU-10, HU-CRU-11, HU-CRU-12, HU-CRU-13                        | 27     |
| 5      | 05 Itinerarios y ruta (`05-itinerarios-y-ruta.md`)                           | HU-CRU-15, HU-CRU-16, HU-CRU-17, HU-CRU-18                        | 18     |
| 6      | 06 Contenido comercial (`06-contenido-comercial.md`)                         | HU-CRU-19, HU-CRU-20, HU-CRU-21, HU-CRU-22, HU-CRU-23             | 21     |
| 7 y 8  | 07 Gestión y aprobación (`07-gestion-y-aprobacion.md`)                       | HU-CRU-24 a HU-CRU-29, HU-CRU-34, HU-CRU-35, HU-CRU-52, HU-CRU-53 | 48     |
| 9      | 08 Vigencia y tareas programadas (`08-vigencia-y-tareas.md`)                 | HU-CRU-30, HU-CRU-31, HU-CRU-32, HU-CRU-33                        | 17     |

El tipo de cambio va en el sprint 1 porque las tarifas (HU-CRU-13) ya muestran CLP. La vista previa (HU-CRU-34) va con gestión porque necesita el paquete completo.

## Trazabilidad, definiciones y decisiones abiertas

### Tablas y las historias que las usan

| Tabla                                                | Historias                                                                               |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `media_files`                                        | HU-CRU-50 y toda historia con imágenes o PDF                                            |
| `permissions`, `role_permissions`                    | HU-CRU-51                                                                               |
| `audit_logs` (existente)                             | HU-CRU-52, RNF-CRU-07                                                                   |
| `notifications`                                      | HU-CRU-29, HU-CRU-32, HU-CRU-40, HU-CRU-53                                              |
| `cruise_lines`                                       | HU-CRU-01, HU-CRU-10, HU-CRU-23                                                         |
| `ships`, `ship_images`                               | HU-CRU-02, HU-CRU-10                                                                    |
| `cabin_categories`                                   | HU-CRU-03, HU-CRU-13                                                                    |
| `ports`, `port_images`                               | HU-CRU-04, HU-CRU-10, HU-CRU-15                                                         |
| `airlines`, `airports`                               | HU-CRU-05, HU-CRU-16                                                                    |
| `hotels`                                             | HU-CRU-06, HU-CRU-17                                                                    |
| `inclusion_items`                                    | HU-CRU-07, HU-CRU-19                                                                    |
| `cruise_line_inclusion_defaults`                     | HU-CRU-01, HU-CRU-19                                                                    |
| `condition_templates`                                | HU-CRU-08, HU-CRU-21                                                                    |
| `cancellation_policies`, `cancellation_policy_tiers` | HU-CRU-01, HU-CRU-22                                                                    |
| `highlight_cards`                                    | HU-CRU-20                                                                               |
| `regions`, `special_events`                          | HU-CRU-09, HU-CRU-10, HU-CRU-24                                                         |
| `packages`                                           | HU-CRU-10, HU-CRU-11, HU-CRU-18, HU-CRU-21, HU-CRU-23, HU-CRU-24 a HU-CRU-31, HU-CRU-33 |
| `package_badges`                                     | HU-CRU-10                                                                               |
| `package_slug_redirects`                             | HU-CRU-25                                                                               |
| `package_revisions`                                  | HU-CRU-25, HU-CRU-29                                                                    |
| `package_status_changes`                             | HU-CRU-27 a HU-CRU-31, HU-CRU-33, HU-CRU-52                                             |
| `package_departures`                                 | HU-CRU-11, HU-CRU-12, HU-CRU-31, HU-CRU-33                                              |
| `package_fare_variants`, `package_fares`             | HU-CRU-13, HU-CRU-23                                                                    |
| `package_itinerary_days`                             | HU-CRU-15                                                                               |
| `package_flight_segments`                            | HU-CRU-16                                                                               |
| `package_hotel_stays`, `package_transfers`           | HU-CRU-17                                                                               |
| `package_inclusions`                                 | HU-CRU-19                                                                               |
| `package_highlights`                                 | HU-CRU-20                                                                               |
| `package_cancellation_tiers`                         | HU-CRU-22                                                                               |
| `package_extras`                                     | HU-CRU-23                                                                               |
| `exchange_rates`                                     | HU-CRU-14, HU-CRU-40                                                                    |
| `system_settings`                                    | HU-CRU-30 a HU-CRU-32, HU-CRU-35, HU-CRU-40, HU-CRU-41                                  |

### Definición de listo (antes de entrar a un sprint)

- La historia tiene criterios de aceptación verificables y sus campos ligados a columnas.
- Sus dependencias están terminadas o en el mismo sprint.
- Las decisiones abiertas que la afectan están resueltas.
- Hay diseño de pantalla o se acordó usar los componentes del administrador.

### Definición de terminado

- Cumple todos sus criterios de aceptación y los RNF que le aplican.
- Validación en el servidor con esquema y permisos por endpoint.
- Pruebas unitarias de reglas y de integración de endpoints, en verde.
- Registro en `audit_logs` de cada cambio.
- Sin errores de TypeScript ni del linter; revisado por otra persona o por un segundo agente.
- Probado en el entorno de cPanel con la base MySQL real.

### Decisiones abiertas

- [ ] Confirmar que se mantiene la aprobación de un administrador antes de publicar (HU-CRU-29).
- [x] Elegir la fuente del dólar y si se aplica margen (HU-CRU-40, HU-CRU-41). Ver D-27.
- [x] Definir el redondeo a mil: hacia arriba (propuesto) o al más cercano (HU-CRU-41). Ver D-26.
- [x] Días antes del zarpe en que cierra la venta de una salida (HU-CRU-12, `departures.sale_close_days_before`). Por ahora se escribe a mano: ver D-50.
- [x] Tarifas por salida o una sola vez para todas como opción por defecto (HU-CRU-11, HU-CRU-13). Una tabla para todas: ver D-51.
- [ ] Paquetes que no son cruceros (Aruba, Fórmula 1): hoy `packages.ship_id` es obligatorio; haría falta volverlo opcional junto con el itinerario.
- [ ] Almacenamiento de archivos: carpeta del hosting cPanel o un servicio externo como S3 o Cloudflare R2 (HU-CRU-50).
- [ ] Correo para avisos: servidor SMTP del hosting o un proveedor transaccional (HU-CRU-32, HU-CRU-53).
- [ ] Reservas y cotizaciones: módulo siguiente; HU-CRU-28 CA4 y HU-CRU-35 CA2 dependen de él.
