// Navegación del catálogo por familias y subfamilias.
const selectorFamilia = document.getElementById("selector-familia");
const selectorSubfamilia = document.getElementById("selector-subfamilia");

let familias = [];
let subfamilias = [];
let usuarioCatalogo = null;

// Esta función normaliza la respuesta para poder recorrerla siempre con un bucle.
function convertirFamiliasEnArray(datos) {
    if (Array.isArray(datos)) {
        return datos;
    }

    if (datos && typeof datos === "object") {
        return Object.values(datos);
    }

    return [];
}

// Crea las opciones del selector de familias con los datos guardados en el array.
function mostrarFamilias() {
    selectorFamilia.innerHTML = '<option value="">Selecciona una familia</option>';

    for (const familia of familias) {
        const opcion = document.createElement("option");
        opcion.value = familia.refFamilia;
        opcion.textContent = familia.descripcion;
        selectorFamilia.appendChild(opcion);
    }

    selectorFamilia.disabled = false;
}

// Busca la familia elegida y rellena el segundo selector con sus subfamilias.
// Se ejecuta cada vez que el usuario cambia el selector de familia.
function actualizarSubfamilias() {
    const idFamilia = selectorFamilia.value;
    const familiaSeleccionada = familias.find(function (familia) {
        return familia.refFamilia === idFamilia;
    });

    selectorSubfamilia.innerHTML = "";
    mostrarEstadoProductos("Selecciona una subfamilia para ver sus productos");

    if (!familiaSeleccionada || !Array.isArray(familiaSeleccionada.subfamilias)) {
        const opcion = document.createElement("option");
        opcion.value = "";
        opcion.textContent = "Selecciona primero una familia";
        selectorSubfamilia.appendChild(opcion);
        selectorSubfamilia.disabled = true;
        return;
    }

    const opcionInicial = document.createElement("option");
    opcionInicial.value = "";
    opcionInicial.textContent = "Selecciona una subfamilia";
    selectorSubfamilia.appendChild(opcionInicial);

    for (const subfamilia of familiaSeleccionada.subfamilias) {
        const opcion = document.createElement("option");
        opcion.value = subfamilia.refsubfamilia;
        opcion.textContent = subfamilia.descripcion;
        selectorSubfamilia.appendChild(opcion);
    }

    selectorSubfamilia.disabled = familiaSeleccionada.subfamilias.length === 0;
}

// Pide al backend los productos de la subfamilia seleccionada.
// Después reutiliza las funciones de api.js para dibujar sus tarjetas.
async function cargarProductos() {
    const idSubfamilia = selectorSubfamilia.value;

    if (!idSubfamilia) {
        mostrarEstadoProductos("Selecciona una subfamilia para ver sus productos");
        return;
    }

    mostrarEstadoProductos("Cargando productos...");

    try {
        const productos = await obtenerProductosPorSubfamilia(idSubfamilia);
        mostrarProductos(productos);
        activarEnlacesProductos(productos);
    } catch (error) {
        console.error("No se han podido cargar los productos", error);
        mostrarEstadoProductos("No se han podido cargar los productos");
    }
}

// Guarda temporalmente el producto pulsado y abre su página de detalle.
// La referencia viaja en la URL, por ejemplo: producto.html?id=TC005312.
function abrirDetalleProducto(producto) {
    // Se conserva la imagen del listado como alternativa si el detalle no trae galería.
    sessionStorage.setItem("productoSeleccionado", JSON.stringify(producto));
    window.location.href = `producto.html?id=${encodeURIComponent(producto.refProducto)}`;
}

// Convierte las tarjetas creadas en api.js en enlaces accesibles.
// Cada tarjeta se relaciona con el producto que ocupa su misma posición en el array.
function activarEnlacesProductos(productos) {
    const tarjetas = document.querySelectorAll(".tarjeta-producto");

    tarjetas.forEach(function (tarjeta, indice) {
        const producto = productos[indice];

        tarjeta.tabIndex = 0;
        tarjeta.setAttribute("role", "link");
        tarjeta.setAttribute("aria-label", `Ver ${producto.descripcion}`);

        tarjeta.addEventListener("click", function () {
            abrirDetalleProducto(producto);
        });

        tarjeta.addEventListener("keydown", function (evento) {
            if (evento.key === "Enter" || evento.key === " ") {
                evento.preventDefault();
                abrirDetalleProducto(producto);
            }
        });
    });
}

// Punto de entrada del catálogo:
// 1. comprueba la sesión; 2. carga las familias; 3. restaura la selección anterior.
async function iniciarCatalogo() {
    const usuario = await comprobarAccesoCatalogo();

    if (!usuario) {
        return;
    }

    usuarioCatalogo = usuario;
    actualizarContadorCarrito(usuario.id);
    mostrarVistos(usuario.id);

    try {
        const datos = await obtenerFamilias();
        familias = convertirFamiliasEnArray(datos);

        if (familias.length === 0) {
            selectorFamilia.innerHTML = '<option value="">No hay familias disponibles</option>';
            mostrarEstadoProductos("No hay familias disponibles");
            return;
        }

        mostrarFamilias();
        restaurarSeleccionCatalogo();
    } catch (error) {
        console.error("No se han podido cargar las familias", error);
        selectorFamilia.innerHTML = '<option value="">Error al cargar familias</option>';
        mostrarEstadoProductos("No se han podido cargar las familias");
    }
}

// Recupera de sessionStorage la familia y subfamilia usadas anteriormente.
// Así, al volver desde la ficha de un producto, reaparece el mismo listado.
function restaurarSeleccionCatalogo() {
    const familiaGuardada = sessionStorage.getItem("familiaCatalogo");
    const subfamiliaGuardada = sessionStorage.getItem("subfamiliaCatalogo");
    const existeFamilia = Array.from(selectorFamilia.options).some(function (opcion) {
        return opcion.value === familiaGuardada;
    });

    if (!existeFamilia) {
        mostrarEstadoProductos("Selecciona una familia y una subfamilia");
        return;
    }

    selectorFamilia.value = familiaGuardada;
    actualizarSubfamilias();

    const existeSubfamilia = Array.from(selectorSubfamilia.options).some(function (opcion) {
        return opcion.value === subfamiliaGuardada;
    });

    if (existeSubfamilia) {
        selectorSubfamilia.value = subfamiliaGuardada;
        cargarProductos();
    }
}

// Al cambiar de familia se guarda su referencia y se eliminan las subfamilias antiguas.
selectorFamilia.addEventListener("change", function () {
    sessionStorage.setItem("familiaCatalogo", selectorFamilia.value);
    sessionStorage.removeItem("subfamiliaCatalogo");
    actualizarSubfamilias();
});

// Al cambiar de subfamilia se guarda la selección y se cargan sus productos.
selectorSubfamilia.addEventListener("change", function () {
    sessionStorage.setItem("subfamiliaCatalogo", selectorSubfamilia.value);
    cargarProductos();
});

// Al volver atrás desde una ficha, el navegador puede recuperar la página del
// historial sin ejecutar de nuevo los scripts, así que se refrescan los vistos.
window.addEventListener("pageshow", function () {
    if (usuarioCatalogo) {
        mostrarVistos(usuarioCatalogo.id);
    }
});

// Inicia todo el flujo cuando el navegador termina de cargar este archivo.
iniciarCatalogo();
