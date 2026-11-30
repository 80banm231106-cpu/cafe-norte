import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { collection, addDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const btnCerrarSesion = document.getElementById("btn-cerrar-sesion");
const gridProductos = document.getElementById("grid-productos");
const seccionPago = document.getElementById("seccion-pago");
const seccionComprobante = document.getElementById("seccion-comprobante");
const btnCancelarPago = document.getElementById("btn-cancelar-pago");

let usuarioActual = null;
let productoSeleccionado = null;

// Verificar sesión activa
onAuthStateChanged(auth, (usuario) => {
  if (!usuario) {
    window.location.href = "index.html";
    return;
  }
  usuarioActual = usuario;
  renderizarCatalogo();
});

btnCerrarSesion.addEventListener("click", async () => {
  await signOut(auth);
  window.location.href = "index.html";
});

// Catálogo de productos de Café Norte (con imágenes reales libre de derechos)
const catalogoProductos = [
  {
    id: "prod-01",
    nombre: "Frappé Caramelo de la Casa",
    categoria: "Bebida Fría",
    descripcion: "Mezcla cremosa de café espresso, leche fría, hielo triturado y jarabe artesanal de caramelo.",
    precio: 75.00,
    imagen: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=500&q=80"
  },
  {
    id: "prod-02",
    nombre: "Café Americano de Especialidad",
    categoria: "Bebida Caliente",
    descripcion: "Extracción doble de grano arábica tostado medio con notas achocolatadas y aroma intenso.",
    precio: 50.00,
    imagen: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=500&q=80"
  },
  {
    id: "prod-03",
    nombre: "Frappé Mocha Oscuro",
    categoria: "Bebida Fría",
    descripcion: "Combinación refrescante de cacao semiamargo, carga de espresso y crema batida ligera.",
    precio: 80.00,
    imagen: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=500&q=80"
  },
  {
    id: "prod-04",
    nombre: "Capuchino Clásico",
    categoria: "Bebida Caliente",
    descripcion: "Balance perfecto entre espresso recién molido, leche vaporizada y espuma aterciopelada.",
    precio: 65.00,
    imagen: "https://images.unsplash.com/photo-1534778101976-62847782c213?auto=format&fit=crop&w=500&q=80"
  }
];

function renderizarCatalogo() {
  gridProductos.innerHTML = "";

  catalogoProductos.forEach((producto) => {
    const tarjeta = document.createElement("div");
    tarjeta.className = "tarjeta-producto";
    tarjeta.innerHTML = `
      <img src="${producto.imagen}" alt="${producto.nombre}" class="img-producto">
      <div class="info-producto">
        <span class="categoria-badge">${producto.categoria}</span>
        <h3>${producto.nombre}</h3>
        <p>${producto.descripcion}</p>
        <div class="pie-producto">
          <span class="precio-producto">$${producto.precio.toFixed(2)} MXN</span>
          <button class="btn-primario btn-seleccionar" data-id="${producto.id}">Seleccionar</button>
        </div>
      </div>
    `;
    gridProductos.appendChild(tarjeta);
  });

  // Asignar eventos a botones de selección
  document.querySelectorAll(".btn-seleccionar").forEach((boton) => {
    boton.addEventListener("click", (e) => {
      const id = e.target.getAttribute("data-id");
      prepararPago(id);
    });
  });
}

function prepararPago(idProducto) {
  productoSeleccionado = catalogoProductos.find((p) => p.id === idProducto);
  if (!productoSeleccionado) return;

  // Ocultar comprobante previo si existía y mostrar panel de pago
  seccionComprobante.classList.add("oculto");
  seccionPago.classList.remove("oculto");

  document.getElementById("pago-nombre-producto").textContent = productoSeleccionado.nombre;
  document.getElementById("pago-desc-producto").textContent = productoSeleccionado.descripcion;
  document.getElementById("pago-precio-producto").textContent = `$${productoSeleccionado.precio.toFixed(2)} MXN`;

  // Limpiar contenedor anterior de PayPal y renderizar nuevo botón
  const contenedorPaypal = document.getElementById("paypal-button-container");
  contenedorPaypal.innerHTML = "";

  if (window.paypal) {
    window.paypal.Buttons({
      createOrder: function (data, actions) {
        return actions.order.create({
          purchase_units: [{
            description: productoSeleccionado.nombre,
            amount: {
              currency_code: "MXN",
              value: productoSeleccionado.precio.toFixed(2)
            }
          }]
        });
      },
      onApprove: async function (data, actions) {
        const detalles = await actions.order.capture();
        registrarPedidoEnFirestore(detalles.id);
      },
      onError: function (err) {
        console.error("Error en pasarela PayPal:", err);
        alert("Ocurrió un inconveniente al procesar el pago con PayPal.");
      }
    }).render("#paypal-button-container");
  } else {
    contenedorPaypal.innerHTML = "<p>No se pudo cargar el módulo de PayPal. Verifica tu conexión a internet.</p>";
  }

  // Desplazar suavemente hacia el área de pago
  seccionPago.scrollIntoView({ behavior: "smooth" });
}

btnCancelarPago.addEventListener("click", () => {
  seccionPago.classList.add("oculto");
  productoSeleccionado = null;
});

async function registrarPedidoEnFirestore(folioPaypal) {
  try {
    // Guardar registro de compra en Firestore
    await addDoc(collection(db, "pedidos"), {
      usuarioUid: usuarioActual.uid,
      usuarioEmail: usuarioActual.email,
      producto: productoSeleccionado.nombre,
      monto: productoSeleccionado.precio,
      moneda: "MXN",
      folioTransaccion: folioPaypal,
      fecha: new Date().toISOString()
    });
  } catch (error) {
    console.error("Error al guardar pedido en Firestore:", error);
  }

  // Mostrar comprobante visual al cliente
  seccionPago.classList.add("oculto");
  seccionComprobante.classList.remove("oculto");

  document.getElementById("comp-folio").textContent = folioPaypal;
  document.getElementById("comp-cliente").textContent = usuarioActual.email;
  document.getElementById("comp-producto").textContent = productoSeleccionado.nombre;
  document.getElementById("comp-monto").textContent = `$${productoSeleccionado.precio.toFixed(2)} MXN`;

  seccionComprobante.scrollIntoView({ behavior: "smooth" });
}