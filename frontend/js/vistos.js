// Últimos productos vistos. Se guardan en localStorage con una clave distinta
// para cada usuario, igual que el carrito, para que dos personas que usan el
// mismo navegador no compartan su historial.
// Solo se guarda información pública del catálogo: referencia, nombre e imagen.
const MAXIMO_VISTOS = 5;
const REFERENCIA_VISTO_VALIDA = /^[A-Za-z0-9._-]{1,64}$/;

function obtenerClaveVistos(usuarioId) {
    return `texora_vistos_${usuarioId}`;
}

// Lee la lista guardada y descarta cualquier dato con un formato inesperado.
function obtenerVistos(usuarioId) {
    try {
        const datos = JSON.parse(
            localStorage.getItem(obtenerClaveVistos(usuarioId)) || "[]"
        );

        if (!Array.isArray(datos)) {
            return [];
        }

        return datos.filter(function (producto) {
            return producto
                && REFERENCIA_VISTO_VALIDA.test(String(producto.ref))
                && typeof producto.nombre === "string";
        });
    } catch (error) {
        localStorage.removeItem(obtenerClaveVistos(usuarioId));
        return [];
    }
}

// Añade el producto al principio de la lista.
// Si ya estaba, primero se quita para no tenerlo repetido.
function guardarProductoVisto(usuarioId, producto, imagen) {
    if (!REFERENCIA_VISTO_VALIDA.test(String(producto.refProducto))) {
        return;
    }

    const vistos = obtenerVistos(usuarioId).filter(function (visto) {
        return visto.ref !== producto.refProducto;
    });

    vistos.unshift({
        ref: producto.refProducto,
        nombre: producto.descripcion || producto.titulo || "Producto textil",
        imagen: normalizarUrlImagenCarrito(imagen),
    });

    localStorage.setItem(
        obtenerClaveVistos(usuarioId),
        JSON.stringify(vistos.slice(0, MAXIMO_VISTOS))
    );
}

// Crea el enlace con la imagen y el nombre de un producto visto.
function crearTarjetaVisto(producto) {
    const enlace = document.createElement("a");
    enlace.className = "tarjeta-visto";
    enlace.href = `producto.html?id=${encodeURIComponent(producto.ref)}`;

    const imagen = document.createElement("img");
    const urlImagen = normalizarUrlImagenCarrito(producto.imagen);
    imagen.alt = "";
    imagen.loading = "lazy";

    if (urlImagen) {
        imagen.src = urlImagen;
    } else {
        imagen.hidden = true;
    }
    imagen.addEventListener("error", function () {
        imagen.hidden = true;
    });

    const nombre = document.createElement("span");
    nombre.textContent = producto.nombre;

    enlace.append(imagen, nombre);
    return enlace;
}

// Dibuja la sección «Últimos productos vistos». Si está vacía, la oculta.
function mostrarVistos(usuarioId) {
    const seccion = document.getElementById("seccion-vistos");
    const lista = document.getElementById("lista-vistos");
    const vistos = obtenerVistos(usuarioId);

    lista.replaceChildren();

    for (const producto of vistos) {
        lista.appendChild(crearTarjetaVisto(producto));
    }

    seccion.hidden = vistos.length === 0;
}
