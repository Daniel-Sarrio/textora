// Historial de pedidos del usuario autenticado («Mis pedidos»).
const ESTADOS_PEDIDO = {
    pending: "Pendiente",
    completed: "Completado",
    cancelled: "Cancelado",
};

// Pide al backend los pedidos del usuario de la sesión actual.
async function obtenerPedidos() {
    const respuesta = await fetch(`${API_URL}/pedidos`, {
        credentials: "include",
    });

    if (respuesta.status === 401) {
        window.location.replace("index.html");
        throw new Error("Sesión no válida");
    }

    if (!respuesta.ok) {
        throw new Error("No se pudieron obtener los pedidos");
    }

    const datos = await respuesta.json();
    return Array.isArray(datos.orders) ? datos.orders : [];
}

// Muestra la fecha en formato español, por ejemplo: 10 de enero de 2026, 11:00.
function formatearFecha(fecha) {
    return new Intl.DateTimeFormat("es-ES", {
        dateStyle: "long",
        timeStyle: "short",
    }).format(new Date(fecha));
}

// Crea una fila de la tabla con el producto, la cantidad y los precios.
function crearFilaProducto(item) {
    const fila = document.createElement("tr");

    const producto = document.createElement("td");
    const nombre = document.createElement("strong");
    nombre.textContent = item.productName;
    const variante = document.createElement("span");
    variante.className = "variante-pedido";
    variante.textContent = [item.size, item.color].filter(Boolean).join(" · ");
    producto.append(nombre, variante);

    const cantidad = document.createElement("td");
    cantidad.textContent = item.quantity;
    cantidad.dataset.titulo = "Cantidad";

    const precio = document.createElement("td");
    precio.textContent = formatearPrecio(item.unitPrice);
    precio.dataset.titulo = "Precio";

    const subtotal = document.createElement("td");
    subtotal.textContent = formatearPrecio(item.unitPrice * item.quantity);
    subtotal.dataset.titulo = "Subtotal";

    fila.append(producto, cantidad, precio, subtotal);
    return fila;
}

// Crea con DOM la tarjeta completa de un pedido.
function crearTarjetaPedido(pedido) {
    const tarjeta = document.createElement("article");
    tarjeta.className = "tarjeta-pedido";

    const cabecera = document.createElement("div");
    cabecera.className = "cabecera-pedido";

    const titulo = document.createElement("h2");
    titulo.textContent = `Pedido n.º ${pedido.id}`;

    const fecha = document.createElement("p");
    fecha.className = "fecha-pedido";
    fecha.textContent = formatearFecha(pedido.createdAt);

    const estado = document.createElement("span");
    estado.className = `estado-pedido estado-${pedido.status}`;
    estado.textContent = ESTADOS_PEDIDO[pedido.status] || pedido.status;

    const datos = document.createElement("div");
    datos.append(titulo, fecha);
    cabecera.append(datos, estado);

    const tabla = document.createElement("table");
    tabla.className = "tabla-pedido";
    tabla.innerHTML = `
        <thead>
            <tr>
                <th scope="col">Producto</th>
                <th scope="col">Cantidad</th>
                <th scope="col">Precio</th>
                <th scope="col">Subtotal</th>
            </tr>
        </thead>`;

    const cuerpo = document.createElement("tbody");
    for (const item of pedido.items) {
        cuerpo.appendChild(crearFilaProducto(item));
    }
    tabla.appendChild(cuerpo);

    const total = document.createElement("p");
    total.className = "total-pedido";
    total.textContent = "Total: ";
    const importe = document.createElement("strong");
    importe.textContent = formatearPrecio(pedido.total);
    total.appendChild(importe);

    tarjeta.append(cabecera, tabla, total);
    return tarjeta;
}

// Punto de entrada: comprueba la sesión, carga los pedidos y los dibuja.
async function iniciarPedidos() {
    const usuario = await comprobarAccesoCatalogo();

    if (!usuario) {
        return;
    }

    actualizarContadorCarrito(usuario.id);

    const lista = document.getElementById("lista-pedidos");
    const estado = document.getElementById("estado-pedidos");

    try {
        const pedidos = await obtenerPedidos();

        if (pedidos.length === 0) {
            estado.textContent = "Todavía no has realizado ningún pedido";
            return;
        }

        for (const pedido of pedidos) {
            lista.appendChild(crearTarjetaPedido(pedido));
        }

        estado.hidden = true;
    } catch (error) {
        console.error("No se han podido cargar los pedidos", error);
        estado.textContent = "No se han podido cargar tus pedidos";
    }
}

iniciarPedidos();
