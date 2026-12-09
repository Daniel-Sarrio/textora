# TEXORA

**Tienda web de textil del hogar conectada a un catálogo real de proveedor.**

TEXORA es una aplicación web full stack que permite a los usuarios registrados explorar el catálogo de productos textiles de **ES-TELA** (sábanas, fundas, toallas…), consultar sus variantes reales de talla y color con precio y stock en tiempo real, añadirlas a un carrito y revisar su historial de pedidos.

Proyecto académico del **2.º curso de Desarrollo de Aplicaciones Web (DAW)**, asignatura *Desarrollo Web en Entorno Cliente*.

![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla-F7DF1E?logo=javascript&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-20.6+-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)

---

## Capturas de pantalla

Capturas reales de la aplicación en funcionamiento, con datos del catálogo de ES-TELA.

### Acceso

| Inicio de sesión | Registro |
|:---:|:---:|
| ![Pantalla de inicio de sesión](docs/screenshots/01-login.png) | ![Pantalla de registro](docs/screenshots/02-registro.png) |

### Catálogo y ficha de producto

**Catálogo** con selección de familia y subfamilia:

![Catálogo de productos](docs/screenshots/03-catalogo.png)

**Ficha de producto** con galería, tabla de medidas, composición y acabado:

![Ficha de producto](docs/screenshots/04-producto.png)

**Selección de variante:** al elegir talla y color se consulta el precio y la disponibilidad reales en ES-TELA.

![Selector de talla y color con precio y stock](docs/screenshots/05-variantes.png)

### Carrito y pedidos

| Carrito | Mis pedidos (sin pedidos aún) |
|:---:|:---:|
| ![Carrito con resumen](docs/screenshots/06-carrito.png) | ![Historial de pedidos vacío](docs/screenshots/07-pedidos.png) |

### Diseño responsive (móvil, 390 px)

<p align="center">
  <img src="docs/screenshots/08-movil.png" alt="Catálogo en móvil con productos vistos recientemente" width="320">
</p>

---

## Funcionalidades

| Área | Qué hace |
|---|---|
| **Autenticación** | Registro, inicio y cierre de sesión. Las páginas privadas no se muestran hasta comprobar la sesión en el servidor. |
| **Catálogo** | Navegación por familias y subfamilias con datos reales de ES-TELA. Recuerda la última selección al volver desde una ficha. |
| **Ficha de producto** | Galería de imágenes, descripción, composición y acabado. Selectores de talla y color que solo ofrecen combinaciones que existen realmente, con precio y disponibilidad consultados al momento. |
| **Carrito** | Carrito por usuario con control de cantidades según el stock. Al abrirlo, vuelve a validar precios y disponibilidad con ES-TELA. |
| **Mis pedidos** | Historial de pedidos del usuario con fecha, estado, productos, cantidades, precios y total. Cada usuario solo puede ver los suyos. |
| **Últimos productos vistos** | Los 5 últimos productos visitados, sin duplicados y ordenados del más reciente al más antiguo. El historial es independiente para cada usuario. |
| **Diseño responsive** | Adaptado a móvil, tablet y escritorio con Flexbox, Grid y media queries. Probado a 360, 768 y 1280 px sin desbordamientos. |

---

## Stack tecnológico

**Frontend**
- HTML5 semántico y CSS3 (variables, Flexbox, Grid, media queries)
- JavaScript Vanilla: `fetch`, `async/await`, manipulación del DOM y `localStorage`/`sessionStorage`
- Sin frameworks ni librerías externas. Iconos SVG en línea.

**Backend**
- Node.js (≥ 20.6) + Express 5
- PostgreSQL con el driver `pg`, usando consultas parametrizadas
- Módulos nativos de Node: `crypto` (scrypt), `node:test` y `--env-file`

**Integración**
- API REST de **ES-TELA**, el proveedor real del catálogo textil

---

## Arquitectura

```mermaid
flowchart LR
    A[Navegador<br/>HTML · CSS · JS Vanilla] -- "fetch + cookie de sesión" --> B[Backend<br/>Node.js + Express]
    B -- "usuarios y pedidos" --> C[(PostgreSQL<br/>texora_db)]
    B -- "catálogo, artículos y stock<br/>(credenciales privadas)" --> D[API ES-TELA]
```

El backend actúa como **intermediario (proxy)** entre el navegador y ES-TELA. Así las credenciales de la API nunca llegan al cliente y se pueden filtrar los datos antes de enviarlos.

---

## Seguridad

Aunque es un proyecto académico, se ha cuidado la seguridad:

- **Credenciales fuera del cliente:** la clave de ES-TELA y los datos de PostgreSQL viven en variables de entorno (`.env`, excluido del repositorio).
- **Filtrado de datos sensibles:** las respuestas de ES-TELA se limpian antes de enviarlas al navegador, eliminando campos como el coste o el precio de compra del proveedor.
- **Contraseñas con scrypt:** se guardan con sal aleatoria y se comparan con `timingSafeEqual`. Cuando el email no existe, el servidor tarda lo mismo en responder, para no revelar qué cuentas están registradas.
- **Sesión en cookie `HttpOnly` y `SameSite=Lax`:** el frontend no guarda ningún token accesible desde JavaScript.
- **Autorización por sesión:** las rutas privadas obtienen el id del usuario de la sesión, nunca de la URL. Un usuario no puede consultar los pedidos de otro.
- **Validación de entradas:** identificadores con expresiones regulares, rechazo de parámetros no previstos y límite de 10 kB en el cuerpo de las peticiones.
- **Protección HTTP:** CORS con lista de orígenes permitidos, *rate limiting* (más estricto en autenticación), cabeceras `nosniff`, `X-Frame-Options` y `no-store`, y mensajes de error que no revelan detalles internos.
- **Prevención de XSS:** el contenido se inserta con `textContent`. La descripción HTML del proveedor se reconstruye con una lista blanca de etiquetas.

---

## Estructura del proyecto

```
texora/
├── backend/
│   ├── database/schema.sql      # Esquema de users, orders y order_items
│   ├── src/
│   │   ├── config/              # Conexión a PostgreSQL
│   │   ├── controllers/         # Lógica de auth, productos y pedidos
│   │   ├── middleware/          # Protección de rutas privadas
│   │   ├── routes/              # Definición de endpoints
│   │   └── services/            # ES-TELA, contraseñas y sesiones
│   ├── test/                    # Tests con node:test
│   └── server.js                # Configuración de Express
├── docs/screenshots/            # Capturas usadas en este README
├── compose.yml                  # Orquestación con Docker (db, backend y frontend)
└── frontend/
    ├── index.html · registro.html
    ├── catalogo.html · producto.html
    ├── carrito.html · pedidos.html
    ├── css/styles.css
    └── js/                      # Un archivo por página y funcionalidad
```

---

## API

Todas las rutas, excepto `/health`, el registro y el login, requieren sesión.

| Método | Ruta | Descripción |
|---|---|---|
| `POST` | `/api/auth/register` | Crea una cuenta e inicia sesión |
| `POST` | `/api/auth/login` | Inicia sesión |
| `POST` | `/api/auth/logout` | Cierra la sesión |
| `GET` | `/api/auth/me` | Datos del usuario autenticado |
| `GET` | `/api/familias` | Familias y subfamilias del catálogo |
| `GET` | `/api/subfamilias/:id/productos` | Productos de una subfamilia |
| `GET` | `/api/productos/:id` | Detalle de un producto |
| `GET` | `/api/articulos/:id` | Variante concreta con precio y stock |
| `GET` | `/api/stocks` | Stock general |
| `GET` | `/api/pedidos` | Historial de pedidos del usuario |
| `GET` | `/health` | Estado del servidor |

---

## Instalación y ejecución

**Requisitos:** Node.js 20.6 o superior, PostgreSQL y credenciales de la API de ES-TELA.

1. Clona el repositorio e instala las dependencias del backend:

   ```bash
   git clone https://github.com/Daniel-Sarrio/textora.git
   cd textora/backend
   npm install
   ```

2. Crea la base de datos `texora_db` y ejecuta `backend/database/schema.sql`.

3. Copia `backend/.env.example` como `backend/.env` y completa las variables (ES-TELA, PostgreSQL y `CORS_ORIGIN`).

4. Arranca el backend (puerto 3000 por defecto):

   ```bash
   npm start
   ```

5. Sirve la carpeta `frontend/` con Live Server de VS Code (puerto 5500). El proyecto ya incluye la configuración en `.vscode/settings.json`.

Para más detalles de configuración, consulta [backend/README.md](backend/README.md).

### Con Docker

Alternativa que levanta PostgreSQL, el backend y el frontend con un solo comando. Requiere Docker Desktop en marcha.

1. Copia `.env.example` (en la raíz) como `.env` y rellena `ES_TELA_CLIENT`, `ES_TELA_API_KEY` y `DB_PASSWORD`.

2. Construye y arranca los tres servicios:

   ```bash
   docker compose up --build
   ```

3. Abre [http://localhost:5500](http://localhost:5500). El backend queda en el puerto 3000 y la base de datos solo es accesible desde la red interna de Compose.

Los datos de PostgreSQL se conservan en el volumen `datos-postgres`. Para borrarlos: `docker compose down -v`.

---

## Tests

El backend incluye tests automáticos con el runner nativo de Node (`node:test`). Simulan la API de ES-TELA y la base de datos, así que no hacen llamadas reales:

```bash
cd backend
npm test
```

Comprueban, entre otras cosas:

- El flujo completo de registro, login y logout.
- Que las rutas privadas exigen sesión.
- Que los datos sensibles del proveedor se filtran.
- Que cada usuario solo recibe sus propios pedidos.

---

## Decisiones de diseño

- **JavaScript Vanilla a propósito:** el objetivo de la asignatura es dominar el DOM, los eventos y `fetch` sin la abstracción de un framework.
- **Código pensado para leerse:** funciones pequeñas con nombres en español y comentarios que explican el porqué.
- **Datos por usuario en el navegador:** el carrito y los productos vistos usan una clave de `localStorage` distinta para cada usuario. Así dos personas que comparten navegador no ven los datos de la otra. Solo se guarda información pública del catálogo.
- **Validación doble:** el carrito se vuelve a comprobar contra ES-TELA al abrirlo, porque los datos guardados en el navegador pueden haber quedado desactualizados.

---

## Autor

**Daniel Sarrio** · [GitHub](https://github.com/Daniel-Sarrio)

Proyecto desarrollado con fines educativos. Los datos del catálogo pertenecen a ES-TELA.
