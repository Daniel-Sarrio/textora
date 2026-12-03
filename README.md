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

## Ejecución con Docker

### Requisitos

- Git
- Docker con Docker Compose (en Windows, Docker Desktop **abierto**)
- Puertos 3000 y 5500 libres
- Credenciales de la API de ES-TELA para ver el catálogo (no están en el repositorio)

No hace falta instalar Node.js ni PostgreSQL.

### Paso 1. Clonar el repositorio

```bash
git clone https://github.com/Daniel-Sarrio/textora.git
cd textora
```

### Paso 2. Crear el archivo `.env`

Elige **una** de las dos maneras.

#### Manera A: rápida, sin catálogo

No hay que editar nada:

```bash
cp .env.example .env
```

La aplicación arranca y permite registrarse, iniciar y cerrar sesión y ver "Mis pedidos". **El catálogo no muestra productos**, porque la plantilla no tiene credenciales reales de ES-TELA.

#### Manera B: completa, con catálogo

Si te han entregado un `.env` ya relleno, cópialo en la carpeta `textora`. No hay que hacer nada más.

Si tienes tus propias credenciales, crea el archivo y ábrelo con un editor:

```bash
cp .env.example .env
notepad .env          # Bloc de notas de Windows; en Linux: nano .env
```

Sustituye los dos valores de ES-TELA y guarda:

```env
ES_TELA_CLIENT=tu_cliente_de_es_tela
ES_TELA_API_KEY=tu_clave_de_es_tela
DB_PASSWORD=texora_local
```

Si la aplicación ya estaba arrancada, ejecuta `docker compose up -d` y vuelve a iniciar sesión.

### Paso 3. Descargar las imágenes

```bash
docker compose pull
```

### Paso 4. Arrancar la aplicación

```bash
docker compose up -d
docker compose ps
```

Deben aparecer los servicios `db`, `backend` y `frontend` en marcha, con `db` en estado `healthy`.

### Paso 5. Usar la aplicación

Abre http://localhost:5500/registro.html y crea una cuenta. La base de datos empieza sin usuarios.

### Parar la aplicación

```bash
docker compose down       # conserva los datos
docker compose down -v    # borra también los datos
```

### Problemas frecuentes

| Problema | Solución |
|---|---|
| `Falta ... en .env` | El `.env` no existe o tiene algún valor vacío (paso 2) |
| `port is already allocated` | Cierra el programa u otro contenedor que use el puerto 3000 o 5500 |
| No conecta con Docker | Abre Docker Desktop y espera a que arranque |
| El catálogo no carga | Revisa las credenciales de ES-TELA, ejecuta `docker compose up -d` y vuelve a iniciar sesión |
| La base de datos rechaza la contraseña tras cambiarla | `docker compose down -v` y `docker compose up -d` (borra los datos) |

Para ver los errores: `docker compose logs`.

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
