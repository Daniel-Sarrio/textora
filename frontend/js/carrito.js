// Gestión del carrito temporal. Cada usuario tiene su propia clave en localStorage.
const REFERENCIA_CARRITO_VALIDA = /^[A-Za-z0-9._-]{1,64}$/;
const CANTIDAD_MAXIMA = 99;
let usuarioContadorCarrito = null;

// Solo admite direcciones web normales para las imágenes guardadas.
function normalizarUrlImagenCarrito(url) {
    if (typeof url !== "string" || !url) {
        return "";
    }

    try {
        const direccion = new URL(url);
        return ["http:", "https:"].includes(direccion.protocol) ? direccion.href : "";
    } catch (error) {
        return "";
    }
}

// Genera una clave distinta para cada usuario del navegador.
function obtenerClaveCarrito(usuarioId) {
    return `texora_carrito_${usuarioId}`;
}

// Lee y valida la estructura básica del carrito guardado.
function obtenerCarrito(usuarioId) {
    try {
        const datos = JSON.parse(
            localStorage.getItem(obtenerClaveCarrito(usuarioId)) || "[]"
        );

        if (!Array.isArray(datos)) {
            return [];
        }

        return datos.filter(function (item) {
            return item
                && REFERENCIA_CARRITO_VALIDA.test(String(item.externalProductId))
                && REFERENCIA_CARRITO_VALIDA.test(String(item.externalArticleId))
                && Number.isInteger(item.quantity)
                && item.quantity > 0
                && item.quantity <= CANTIDAD_MAXIMA;
        });
    } catch (error) {
        localStorage.removeItem(obtenerClaveCarrito(usuarioId));
        return [];
    }
}

// Guarda el array y actualiza todos los contadores visibles.
function guardarCarrito(usuarioId, carrito) {
    localStorage.setItem(obtenerClaveCarrito(usuarioId), JSON.stringify(carrito));
    actualizarContadorCarrito(usuarioId);
}

// Suma las cantidades y las muestra en la cabecera.
function actualizarContadorCarrito(usuarioId) {
    // Se recuerda el usuario para poder actualizar el contador al volver atrás.
    usuarioContadorCarrito = usuarioId;

    const cantidad = obtenerCarrito(usuarioId).reduce(function (total, item) {
        return total + item.quantity;
    }, 0);

    document.querySelectorAll("[data-contador-carrito]").forEach(function (contador) {
        contador.textContent = cantidad;
    });
}

// Obtiene una imagen pública del artículo o del producto para mostrarla en el carrito.
function obtenerImagenCarrito(producto, articulo) {
    const grupos = [articulo.imagenes, producto.imagenes];

    for (const grupo of grupos) {
        if (grupo && typeof grupo === "object") {
            for (const imagen of Object.values(grupo)) {
                if (imagen && (imagen.url_min || imagen.url_med)) {
                    return normalizarUrlImagenCarrito(imagen.url_min || imagen.url_med);
                }
            }
        }
    }

    return "";
}

// Añade una variante concreta o incrementa su cantidad si ya existe.
function agregarAlCarrito(usuarioId, producto, articulo) {
    const precio = articulo.pvp === null || articulo.pvp === ""
        ? Number.NaN
        : Number(articulo.pvp);
    const stock = Math.max(0, Math.floor(Number(articulo.disponible)));

    if (!REFERENCIA_CARRITO_VALIDA.test(String(articulo.refArticulo))
        || articulo.refProductoPadre !== producto.refProducto
        || !Number.isFinite(precio)
        || stock <= 0) {
        return { ok: false, mensaje: "Esta variante no se puede añadir" };
    }

    const carrito = obtenerCarrito(usuarioId);
    const existente = carrito.find(function (item) {
        return item.externalArticleId === articulo.refArticulo;
    });

    if (existente) {
        if (existente.quantity >= stock || existente.quantity >= CANTIDAD_MAXIMA) {
            return { ok: false, mensaje: "No hay más unidades disponibles" };
        }

        existente.quantity += 1;
        existente.unitPrice = precio;
        existente.availableStock = stock;
    } else {
        carrito.push({
            externalProductId: producto.refProducto,
            externalArticleId: articulo.refArticulo,
            productName: articulo.descripcion || producto.descripcion,
            size: articulo.descTalla || "",
            color: articulo.descColor || "",
            quantity: 1,
            unitPrice: precio,
            availableStock: stock,
            image: obtenerImagenCarrito(producto, articulo),
        });
    }

    guardarCarrito(usuarioId, carrito);
    return { ok: true, mensaje: "Producto añadido al carrito" };
}

// Elimina un artículo utilizando su referencia única de ES-TELA.
function eliminarDelCarrito(usuarioId, referenciaArticulo) {
    const carrito = obtenerCarrito(usuarioId).filter(function (item) {
        return item.externalArticleId !== referenciaArticulo;
    });

    guardarCarrito(usuarioId, carrito);
}

// Actualiza una cantidad respetando el stock y el límite del carrito.
function cambiarCantidadCarrito(usuarioId, referenciaArticulo, cantidad, stock) {
    const carrito = obtenerCarrito(usuarioId);
    const item = carrito.find(function (elemento) {
        return elemento.externalArticleId === referenciaArticulo;
    });
    const limite = Math.min(CANTIDAD_MAXIMA, stock);

    if (!item || !Number.isInteger(cantidad) || cantidad < 1 || cantidad > limite) {
        return false;
    }

    item.quantity = cantidad;
    guardarCarrito(usuarioId, carrito);
    return true;
}

// Formatea los importes siempre en euros.
function formatearPrecio(precio) {
    return new Intl.NumberFormat("es-ES", {
        style: "currency",
        currency: "EUR",
    }).format(precio);
}

// Vuelve a consultar el artículo porque localStorage puede estar desactualizado.
async function comprobarArticuloCarrito(item) {
    try {
        const respuesta = await fetch(
            `${API_URL}/articulos/${encodeURIComponent(item.externalArticleId)}`,
            { credentials: "include" }
        );

        if (respuesta.status === 401) {
            window.location.replace("index.html");
            return null;
        }

        if (!respuesta.ok) {
            throw new Error("No se pudo comprobar el artículo");
        }

        const articulo = await respuesta.json();

        if (articulo.refArticulo !== item.externalArticleId
            || articulo.refProductoPadre !== item.externalProductId) {
            throw new Error("El artículo no coincide");
        }

        const precio = articulo.pvp === null || articulo.pvp === ""
            ? Number.NaN
            : Number(articulo.pvp);

        return {
            ...item,
            productName: articulo.descripcion || item.productName,
            size: articulo.descTalla || "",
            color: articulo.descColor || "",
            unitPrice: precio,
            availableStock: Math.max(0, Math.floor(Number(articulo.disponible))),
        };
    } catch (error) {
        console.error("No se ha podido comprobar un artículo del carrito", error);
        return { ...item, availableStock: 0 };
    }
}

// Crea con DOM la tarjeta de un artículo del carrito.
function crearElementoCarrito(item, usuarioId) {
    const elemento = document.createElement("article");
    elemento.className = "item-carrito";

    const imagen = document.createElement("img");
    const urlImagen = normalizarUrlImagenCarrito(item.image);
    imagen.className = "imagen-item-carrito";
    imagen.alt = item.productName;

    if (urlImagen) {
        imagen.src = urlImagen;
    } else {
        imagen.hidden = true;
    }
    imagen.addEventListener("error", function () {
        imagen.hidden = true;
    });

    const informacion = document.createElement("div");
    informacion.className = "informacion-item-carrito";

    const nombre = document.createElement("h2");
    nombre.textContent = item.productName;

    const variante = document.createElement("p");
    variante.textContent = [item.size, item.color].filter(Boolean).join(" · ");

    const referencia = document.createElement("p");
    referencia.className = "referencia-articulo";
    referencia.textContent = `Artículo ${item.externalArticleId}`;

    const precio = document.createElement("p");
    precio.className = "precio-item-carrito";
    precio.textContent = formatearPrecio(item.unitPrice);

    informacion.append(nombre, variante, referencia, precio);

    const controles = document.createElement("div");
    controles.className = "controles-item-carrito";

    const etiquetaCantidad = document.createElement("label");
    etiquetaCantidad.textContent = "Cantidad";

    const cantidad = document.createElement("input");
    cantidad.type = "number";
    cantidad.min = "1";
    cantidad.max = String(Math.min(CANTIDAD_MAXIMA, item.availableStock));
    cantidad.value = String(Math.min(item.quantity, Math.max(1, item.availableStock)));
    cantidad.disabled = item.availableStock <= 0;
    etiquetaCantidad.appendChild(cantidad);

    const stock = document.createElement("p");
    stock.className = item.availableStock > 0
        ? "stock-item-carrito disponible"
        : "stock-item-carrito agotado";
    stock.textContent = item.availableStock > 0 ? "Disponible" : "Agotado";

    const eliminar = document.createElement("button");
    eliminar.type = "button";
    eliminar.className = "boton-eliminar-carrito";
    eliminar.textContent = "Eliminar";

    cantidad.addEventListener("change", function () {
        const nuevaCantidad = Number.parseInt(cantidad.value, 10);
        const cambiado = cambiarCantidadCarrito(
            usuarioId,
            item.externalArticleId,
            nuevaCantidad,
            item.availableStock
        );

        if (!cambiado) {
            cantidad.value = String(item.quantity);
        }

        mostrarPaginaCarrito(usuarioId);
    });

    eliminar.addEventListener("click", function () {
        eliminarDelCarrito(usuarioId, item.externalArticleId);
        mostrarPaginaCarrito(usuarioId);
    });

    controles.append(etiquetaCantidad, stock, eliminar);
    elemento.append(imagen, informacion, controles);
    return elemento;
}

// Dibuja todos los artículos y calcula el total visible.
function mostrarPaginaCarrito(usuarioId) {
    const lista = document.getElementById("lista-carrito");
    const contenido = document.getElementById("contenido-carrito");
    const estado = document.getElementById("estado-carrito");
    const carrito = obtenerCarrito(usuarioId);

    lista.replaceChildren();

    if (carrito.length === 0) {
        contenido.hidden = true;
        estado.hidden = false;
        estado.textContent = "Tu carrito está vacío";
        actualizarContadorCarrito(usuarioId);
        return;
    }

    let total = 0;

    for (const item of carrito) {
        total += item.unitPrice * item.quantity;
        lista.appendChild(crearElementoCarrito(item, usuarioId));
    }

    document.getElementById("total-carrito").textContent = formatearPrecio(total);
    estado.hidden = true;
    contenido.hidden = false;
    actualizarContadorCarrito(usuarioId);
}

// Comprueba la sesión y refresca los datos reales antes de mostrar la página.
async function iniciarCarrito() {
    const usuario = await comprobarAccesoCatalogo();

    if (!usuario) {
        return;
    }

    actualizarContadorCarrito(usuario.id);
    const carrito = obtenerCarrito(usuario.id);
    const comprobado = [];

    for (const item of carrito) {
        const actualizado = await comprobarArticuloCarrito(item);

        if (actualizado && Number.isFinite(actualizado.unitPrice)) {
            actualizado.quantity = Math.min(
                actualizado.quantity,
                Math.max(1, actualizado.availableStock)
            );
            comprobado.push(actualizado);
        }
    }

    guardarCarrito(usuario.id, comprobado);
    mostrarPaginaCarrito(usuario.id);

    document.getElementById("boton-vaciar-carrito").addEventListener("click", function () {
        if (window.confirm("¿Quieres vaciar el carrito?")) {
            guardarCarrito(usuario.id, []);
            mostrarPaginaCarrito(usuario.id);
        }
    });
}

// Este archivo también se carga en catálogo y producto. Solo inicia la página
// completa cuando encuentra el contenedor propio de carrito.html.
if (document.getElementById("lista-carrito")) {
    iniciarCarrito();
}

// pageshow también se ejecuta cuando el navegador recupera una página desde
// el historial. En ese caso los scripts no se cargan de nuevo, pero el carrito
// puede haber cambiado mientras el usuario estaba en la ficha del producto.
window.addEventListener("pageshow", function () {
    if (usuarioContadorCarrito !== null) {
        actualizarContadorCarrito(usuarioContadorCarrito);
    }
});
