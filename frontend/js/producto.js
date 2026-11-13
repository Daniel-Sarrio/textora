// Ficha de producto y variantes reales de ES-TELA.
const ID_VALIDO = /^[A-Za-z0-9._-]{1,64}$/;

const estadoDetalle = document.getElementById("estado-detalle");
const detalleProducto = document.getElementById("detalle-producto");
const selectorTalla = document.getElementById("selector-talla");
const selectorColor = document.getElementById("selector-color");
const estadoVariante = document.getElementById("estado-variante");
const datosArticulo = document.getElementById("datos-articulo");
const botonAgregarCarrito = document.getElementById("boton-agregar-carrito");
const mensajeCarrito = document.getElementById("mensaje-carrito");

let articulos = [];
let usuarioProducto = null;
let productoActual = null;
let articuloSeleccionado = null;

// Realiza una petición GET al backend incluyendo la cookie de sesión.
// Si la sesión ha caducado, devuelve al usuario a la página de login.
async function pedirDatos(ruta) {
    const respuesta = await fetch(`${API_URL}${ruta}`, {
        credentials: "include",
    });

    if (respuesta.status === 401) {
        window.location.replace("index.html");
        throw new Error("Sesión no válida");
    }

    if (!respuesta.ok) {
        throw new Error("No se pudieron obtener los datos");
    }

    return await respuesta.json();
}

// Borra la variante anterior para impedir que se añada al carrito después
// de que el usuario cambie la talla o el color.
function reiniciarArticuloSeleccionado() {
    articuloSeleccionado = null;
    botonAgregarCarrito.disabled = true;
    mensajeCarrito.textContent = "";
}

// Convierte el objeto de imágenes de ES-TELA en un array fácil de recorrer.
// Solo conserva entradas que tengan una imagen mediana o una miniatura.
function obtenerImagenes(datos) {
    if (!datos || typeof datos !== "object") {
        return [];
    }

    const imagenes = [];

    for (const imagen of Object.values(datos)) {
        if (imagen && (imagen.url_med || imagen.url_min)) {
            imagenes.push(imagen);
        }
    }

    return imagenes;
}

// Cambia la fotografía grande de la galería.
// Si no existe URL, muestra el mensaje de imagen no disponible.
function mostrarImagenPrincipal(url, descripcion) {
    const imagen = document.getElementById("imagen-principal");
    const sinImagen = document.getElementById("sin-imagen");

    if (!url) {
        imagen.hidden = true;
        sinImagen.hidden = false;
        return;
    }

    imagen.hidden = false;
    sinImagen.hidden = true;
    imagen.src = url;
    imagen.alt = descripcion;
}

// Reúne las imágenes disponibles y construye los botones de miniaturas.
// Si el detalle no trae imágenes, utiliza como alternativa la del catálogo.
// Devuelve la URL de la primera imagen para usarla en «Últimos productos vistos».
function mostrarGaleria(producto) {
    const contenedor = document.getElementById("miniaturas-producto");
    let imagenes = obtenerImagenes(producto.imagenes);

    if (imagenes.length === 0 && Array.isArray(producto.colores)) {
        for (const color of producto.colores) {
            imagenes = imagenes.concat(obtenerImagenes(color.imagenes));
        }
    }

    let productoGuardado = null;

    try {
        productoGuardado = JSON.parse(
            sessionStorage.getItem("productoSeleccionado") || "null"
        );
    } catch (error) {
        sessionStorage.removeItem("productoSeleccionado");
    }

    if (imagenes.length === 0 && productoGuardado?.refProducto === producto.refProducto) {
        imagenes.push({
            url_med: productoGuardado.img_ppal_med,
            url_min: productoGuardado.img_ppal_min,
        });
    }

    contenedor.innerHTML = "";
    const primeraImagen = imagenes[0];
    mostrarImagenPrincipal(
        primeraImagen && (primeraImagen.url_med || primeraImagen.url_min),
        producto.descripcion || "Producto textil"
    );

    for (const imagen of imagenes) {
        const boton = document.createElement("button");
        const miniatura = document.createElement("img");
        const urlGrande = imagen.url_med || imagen.url_min;

        boton.type = "button";
        boton.className = "boton-miniatura";
        boton.setAttribute("aria-label", "Ver otra imagen del producto");
        miniatura.src = imagen.url_min || urlGrande;
        miniatura.alt = "";
        boton.appendChild(miniatura);
        boton.addEventListener("click", function () {
            mostrarImagenPrincipal(urlGrande, producto.descripcion || "Producto textil");
        });
        contenedor.appendChild(boton);
    }

    return primeraImagen ? primeraImagen.url_min || primeraImagen.url_med : "";
}

// Añade una pareja término/valor al listado de información del producto.
// No crea la fila cuando ES-TELA no ha enviado un valor.
function agregarDatoProducto(lista, titulo, valor) {
    if (!valor) {
        return;
    }

    const termino = document.createElement("dt");
    const descripcion = document.createElement("dd");
    termino.textContent = titulo;
    descripcion.textContent = valor;
    lista.append(termino, descripcion);
}

// Copia el HTML de la descripción utilizando solamente etiquetas permitidas.
// De esta forma se muestran tablas y párrafos sin insertar HTML peligroso.
function copiarContenidoSeguro(nodo, destino) {
    const etiquetasPermitidas = [
        "P", "BR", "STRONG", "EM", "UL", "OL", "LI",
        "TABLE", "THEAD", "TBODY", "TR", "TH", "TD",
    ];

    if (nodo.nodeType === Node.TEXT_NODE) {
        destino.appendChild(document.createTextNode(nodo.textContent));
        return;
    }

    if (nodo.nodeType !== Node.ELEMENT_NODE) {
        return;
    }

    if (!etiquetasPermitidas.includes(nodo.tagName)) {
        for (const hijo of nodo.childNodes) {
            copiarContenidoSeguro(hijo, destino);
        }
        return;
    }

    const elemento = document.createElement(nodo.tagName.toLowerCase());

    for (const hijo of nodo.childNodes) {
        copiarContenidoSeguro(hijo, elemento);
    }

    destino.appendChild(elemento);
}

// Convierte la descripción HTML recibida de ES-TELA en elementos DOM seguros.
function mostrarDescripcionProducto(descripcion) {
    const contenedor = document.getElementById("descripcion-producto");
    contenedor.replaceChildren();

    if (!descripcion) {
        return;
    }

    const documento = new DOMParser().parseFromString(descripcion, "text/html");

    for (const nodo of documento.body.childNodes) {
        copiarContenidoSeguro(nodo, contenedor);
    }
}

// Coloca en la página los datos generales: nombre, referencia, categoría,
// descripción, composición, acabado e imágenes. Devuelve la imagen principal.
function mostrarInformacionProducto(producto) {
    document.title = `${producto.descripcion || "Producto"} - TEXORA`;
    document.getElementById("nombre-producto").textContent =
        producto.descripcion || producto.titulo || "Producto textil";
    document.getElementById("referencia-detalle").textContent =
        `Ref. ${producto.refProducto}`;
    mostrarDescripcionProducto(producto.descripcionLarga);

    const categoria = [producto.descFamilia, producto.descSubfamilia]
        .filter(Boolean)
        .join(" · ");
    document.getElementById("categoria-producto").textContent = categoria;

    const lista = document.getElementById("datos-producto");
    lista.innerHTML = "";
    agregarDatoProducto(lista, "Composición", producto.descComposicion);
    agregarDatoProducto(lista, "Acabado", producto.descAcabado);

    return mostrarGaleria(producto);
}

// Consulta los artículos hijos indicados por el producto.
// Cada artículo representa una combinación real de talla y color.
async function cargarArticulos(producto) {
    if (!producto.refArticulosHijos || typeof producto.refArticulosHijos !== "object") {
        return [];
    }

    const referencias = [...new Set(Object.values(producto.refArticulosHijos))]
        .filter(function (referencia) {
            return ID_VALIDO.test(String(referencia));
        });
    const resultado = [];

    // Cada artículo indica la combinación real de talla y color.
    for (const referencia of referencias) {
        try {
            const articulo = await pedirDatos(
                `/articulos/${encodeURIComponent(referencia)}`
            );

            if (articulo.refProductoPadre === producto.refProducto) {
                resultado.push(articulo);
            }
        } catch (error) {
            console.error("No se ha podido cargar un artículo", error);
        }
    }

    return resultado;
}

// Crea una lista sin valores repetidos a partir de un campo de los artículos.
// Se usa tanto para obtener las tallas como para obtener los colores.
function obtenerOpcionesUnicas(lista, campoId, campoNombre) {
    const opciones = [];

    for (const articulo of lista) {
        const id = articulo[campoId];
        const yaExiste = opciones.some(function (opcion) {
            return opcion.id === id;
        });

        if (id && !yaExiste) {
            opciones.push({ id: id, nombre: articulo[campoNombre] || id });
        }
    }

    return opciones;
}

// Vacía y vuelve a rellenar un elemento <select> con las opciones recibidas.
function rellenarSelector(selector, opciones, mensaje) {
    selector.innerHTML = "";

    const opcionInicial = document.createElement("option");
    opcionInicial.value = "";
    opcionInicial.textContent = mensaje;
    selector.appendChild(opcionInicial);

    for (const opcion of opciones) {
        const elemento = document.createElement("option");
        elemento.value = opcion.id;
        elemento.textContent = opcion.nombre;
        selector.appendChild(elemento);
    }

    selector.disabled = opciones.length === 0;
}

// Prepara los selectores usando únicamente las variantes que existen realmente.
// También contempla productos que solo tienen talla, solo color o ninguna opción.
function prepararVariantes() {
    const tallas = obtenerOpcionesUnicas(articulos, "refTalla", "descTalla");
    const colores = obtenerOpcionesUnicas(articulos, "refColor", "descColor");

    document.getElementById("grupo-talla").hidden = tallas.length === 0;
    document.getElementById("grupo-color").hidden = colores.length === 0;
    rellenarSelector(selectorTalla, tallas, "Selecciona una talla");

    if (tallas.length === 0) {
        rellenarSelector(selectorColor, colores, "Selecciona un color");
    } else {
        rellenarSelector(selectorColor, [], "Selecciona primero una talla");
    }

    if (articulos.length === 0) {
        estadoVariante.textContent = "No hay variantes disponibles en este momento";
    } else if (tallas.length === 0 && colores.length === 0 && articulos.length === 1) {
        consultarVariante(articulos[0].refArticulo);
    }
}

// Al elegir una talla, filtra los artículos y muestra solamente sus colores válidos.
// Si esa talla no necesita color, consulta directamente su único artículo.
function actualizarColores() {
    const talla = selectorTalla.value;
    reiniciarArticuloSeleccionado();
    datosArticulo.hidden = true;

    if (!talla) {
        rellenarSelector(selectorColor, [], "Selecciona primero una talla");
        estadoVariante.textContent = "Selecciona una variante para consultar su disponibilidad";
        return;
    }

    const articulosDeTalla = articulos.filter(function (articulo) {
        return articulo.refTalla === talla;
    });
    const colores = obtenerOpcionesUnicas(articulosDeTalla, "refColor", "descColor");

    if (colores.length === 0 && articulosDeTalla.length === 1) {
        consultarVariante(articulosDeTalla[0].refArticulo);
        return;
    }

    rellenarSelector(selectorColor, colores, "Selecciona un color");
    estadoVariante.textContent = "Selecciona un color para consultar la variante";
}

// Busca en memoria el artículo que coincide con la talla y el color elegidos.
function buscarArticuloSeleccionado() {
    return articulos.find(function (articulo) {
        const coincideTalla = !selectorTalla.value || articulo.refTalla === selectorTalla.value;
        const coincideColor = !selectorColor.value || articulo.refColor === selectorColor.value;
        return coincideTalla && coincideColor;
    });
}

// Consulta de nuevo el artículo seleccionado y muestra su precio y disponibilidad.
async function consultarVariante(referencia) {
    if (!ID_VALIDO.test(String(referencia))) {
        estadoVariante.textContent = "La variante seleccionada no es válida";
        return;
    }

    datosArticulo.hidden = true;
    reiniciarArticuloSeleccionado();
    estadoVariante.textContent = "Consultando disponibilidad...";

    try {
        const articulo = await pedirDatos(
            `/articulos/${encodeURIComponent(referencia)}`
        );

        if (articulo.refProductoPadre !== productoActual.refProducto) {
            throw new Error("El artículo no pertenece al producto mostrado");
        }

        const precio = Number(articulo.pvp);
        const disponible = Number(articulo.disponible) > 0;

        document.getElementById("precio-articulo").textContent = Number.isFinite(precio)
            ? new Intl.NumberFormat("es-ES", {
                style: "currency",
                currency: "EUR",
            }).format(precio)
            : "Precio no disponible";
        document.getElementById("stock-articulo").textContent = disponible
            ? "Disponible"
            : "Agotado";
        document.getElementById("stock-articulo").className = disponible
            ? "stock-articulo disponible"
            : "stock-articulo agotado";
        document.getElementById("referencia-articulo").textContent =
            `Artículo ${articulo.refArticulo}`;

        datosArticulo.hidden = false;
        estadoVariante.textContent = "";
        articuloSeleccionado = articulo;
        botonAgregarCarrito.disabled = !disponible || !Number.isFinite(precio);
    } catch (error) {
        console.error("No se ha podido consultar la variante", error);
        estadoVariante.textContent = "No se ha podido consultar esta variante";
    }
}

// Gestiona el cambio del selector de color y lanza la consulta de la variante completa.
function seleccionarColor() {
    reiniciarArticuloSeleccionado();

    if (!selectorColor.value) {
        datosArticulo.hidden = true;
        estadoVariante.textContent = "Selecciona un color para consultar la variante";
        return;
    }

    const articulo = buscarArticuloSeleccionado();

    if (articulo) {
        consultarVariante(articulo.refArticulo);
    }
}

// Añade al carrito la combinación concreta que se ha consultado previamente.
function agregarVarianteAlCarrito() {
    if (!usuarioProducto || !productoActual || !articuloSeleccionado) {
        mensajeCarrito.textContent = "Selecciona primero una variante disponible";
        return;
    }

    const resultado = agregarAlCarrito(
        usuarioProducto.id,
        productoActual,
        articuloSeleccionado
    );

    mensajeCarrito.textContent = resultado.mensaje;
}

// Regresa al listado anterior conservando su estado cuando existe historial.
// Si la ficha se abrió directamente, vuelve a catalogo.html.
function volverAlCatalogo() {
    if (document.referrer.includes("catalogo.html")) {
        window.history.back();
    } else {
        window.location.href = "catalogo.html";
    }
}

// Punto de entrada de la ficha:
// 1. comprueba la sesión; 2. valida la referencia de la URL;
// 3. carga el producto y sus artículos; 4. muestra la ficha y los selectores.
async function iniciarDetalle() {
    const usuario = await comprobarAccesoCatalogo();

    if (!usuario) {
        return;
    }

    usuarioProducto = usuario;
    actualizarContadorCarrito(usuario.id);

    const parametros = new URLSearchParams(window.location.search);
    const referencia = parametros.get("id");

    if (!referencia || !ID_VALIDO.test(referencia)) {
        estadoDetalle.textContent = "La referencia del producto no es válida";
        return;
    }

    try {
        const producto = await pedirDatos(
            `/productos/${encodeURIComponent(referencia)}`
        );

        if (producto.refProducto !== referencia) {
            throw new Error("El producto recibido no coincide con la referencia");
        }

        productoActual = producto;
        const imagenPrincipal = mostrarInformacionProducto(producto);
        guardarProductoVisto(usuario.id, producto, imagenPrincipal);
        articulos = await cargarArticulos(producto);
        prepararVariantes();
        estadoDetalle.hidden = true;
        detalleProducto.hidden = false;
    } catch (error) {
        console.error("No se ha podido cargar el producto", error);
        estadoDetalle.textContent = "No se ha podido cargar el producto";
    }
}

// Eventos que conectan las acciones del usuario con las funciones anteriores.
selectorTalla.addEventListener("change", actualizarColores);
selectorColor.addEventListener("change", seleccionarColor);
botonAgregarCarrito.addEventListener("click", agregarVarianteAlCarrito);
document.getElementById("boton-volver").addEventListener("click", volverAlCatalogo);

// Comienza el flujo de la página de producto.
iniciarDetalle();
