import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const OPENWEATHER_API_KEY = "d1ce1c070a864d173d05fb3dcc684226";

const saludoUsuario = document.getElementById("saludo-usuario");
const btnCerrarSesion = document.getElementById("btn-cerrar-sesion");
const estadoClima = document.getElementById("estado-clima");
const datosClima = document.getElementById("datos-clima");
const contenedorRecomendacion = document.getElementById("contenedor-recomendacion");

// 1. Verificar sesión activa y obtener nombre desde Firestore
onAuthStateChanged(auth, async (usuario) => {
  if (!usuario) {
    // Si no hay sesión iniciada, regresar al login
    window.location.href = "index.html";
    return;
  }

  try {
    const docRef = doc(db, "usuarios", usuario.uid);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const datos = docSnap.data();
      saludoUsuario.textContent = `Bienvenido a Café Norte, ${datos.nombre}`;
    }
  } catch (error) {
    console.error("Error al obtener perfil:", error);
  }

  // Una vez validado el usuario, iniciar geolocalización
  obtenerUbicacionYClima();
});

// 2. Cerrar sesión
btnCerrarSesion.addEventListener("click", async () => {
  await signOut(auth);
  window.location.href = "index.html";
});

// 3. Solicitar Geolocalización al navegador
function obtenerUbicacionYClima() {
  if (!("geolocation" in navigator)) {
    estadoClima.textContent = "Tu navegador no soporta geolocalización.";
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (posicion) => {
      const lat = posicion.coords.latitude;
      const lon = posicion.coords.longitude;
      consultarOpenWeather(lat, lon);
    },
    (error) => {
      estadoClima.textContent = "Permiso de ubicación denegado o no disponible. Activa la ubicación para ver el pronóstico local.";
      contenedorRecomendacion.innerHTML = `
        <p>No fue posible detectar tu clima local, pero te sugerimos probar nuestro <strong>Café Americano de Especialidad</strong> o un <strong>Frappé Mocha</strong>.</p>
      `;
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
  );
}

// 4. Consultar API de OpenWeather y generar recomendación
async function consultarOpenWeather(lat, lon) {
  estadoClima.textContent = "Consultando pronóstico meteorológico...";

  try {
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${OPENWEATHER_API_KEY}&units=metric&lang=es`;
    const respuesta = await fetch(url);

    if (!respuesta.ok) {
      throw new Error("No se pudo obtener respuesta de OpenWeather. Verifica que tu API Key esté activa.");
    }

    const data = await respuesta.json();
    const temp = Math.round(data.main.temp);
    const sensacion = Math.round(data.main.feels_like);
    const humedad = data.main.humidity;
    const descripcion = data.weather[0].description;
    const icono = data.weather[0].icon;
    const ciudad = data.name;

    // Mostrar datos en pantalla
    estadoClima.classList.add("oculto");
    datosClima.classList.remove("oculto");

    document.getElementById("temperatura").textContent = `${temp} °C`;
    document.getElementById("descripcion-clima").textContent = descripcion.charAt(0).toUpperCase() + descripcion.slice(1);
    document.getElementById("icono-clima").src = `https://openweathermap.org/img/wn/${icono}@2x.png`;
    document.getElementById("ciudad-nombre").textContent = `Ciudad Juárez (${ciudad})`;
    document.getElementById("sensacion-termica").textContent = `${sensacion} °C`;
    document.getElementById("humedad").textContent = `${humedad} %`;

    // Lógica de recomendación de negocio según temperatura
    generarRecomendacion(temp);

  } catch (error) {
    console.error(error);
    estadoClima.textContent = error.message;
  }
}

function generarRecomendacion(temperatura) {
  let titulo = "";
  let detalle = "";
  let promocion = "";

  if (temperatura >= 26) {
    titulo = "Frappé Caramelo Helado o Frappé Mocha";
    detalle = `Con una temperatura actual de ${temperatura} °C, la mejor opción para refrescarte es una de nuestras bebidas frías preparadas con hielo frappé y crema batida artesanal.`;
    promocion = "Promoción activa: Obtén 20% de descuento en cualquier Frappé al ordenar en línea hoy.";
  } else if (temperatura >= 17 && temperatura < 26) {
    titulo = "Latte Vainilla o Cold Brew Suave";
    detalle = `El clima templado de ${temperatura} °C es ideal para disfrutar un café balanceado, ya sea ligeramente tibio o servido a las rocas.`;
    promocion = "Sugerencia del barista: Acompaña tu bebida con nuestra selección de repostería del día.";
  } else {
    titulo = "Capuchino Clásico o Café Americano Caliente";
    detalle = `Ante los ${temperatura} °C registrados en tu zona, te recomendamos una bebida caliente recién extraída para mantenerte confortable.`;
    promocion = "Promoción activa: Disfruta de un 2x1 en Café Americano o Capuchino caliente presentando tu sesión activa.";
  }

  contenedorRecomendacion.innerHTML = `
    <h3 class="titulo-bebida">${titulo}</h3>
    <p class="detalle-bebida">${detalle}</p>
    <div class="caja-promo">${promocion}</div>
  `;
}