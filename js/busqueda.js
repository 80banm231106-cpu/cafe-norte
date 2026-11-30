import { auth } from "./firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const btnCerrarSesion = document.getElementById("btn-cerrar-sesion");
const mensajeMapa = document.getElementById("mensaje-mapa");
const listaSucursalesEl = document.getElementById("lista-sucursales");
const listaPlacesEl = document.getElementById("lista-places");

// Verificar sesión activa
onAuthStateChanged(auth, (usuario) => {
  if (!usuario) {
    window.location.href = "index.html";
    return;
  }
  iniciarLocalizador();
});

btnCerrarSesion.addEventListener("click", async () => {
  await signOut(auth);
  window.location.href = "index.html";
});

// Catálogo de sucursales propias de Café Norte en Ciudad Juárez
const sucursalesCafeNorte = [
  {
    id: 1,
    nombre: "Café Norte - Matriz Tecnológico",
    direccion: "Av. Tecnológico #4520, Col. Jardines del Norte",
    horario: "Lun-Dom: 7:00 a.m. - 9:00 p.m.",
    lat: 31.6904,
    lon: -106.4245
  },
  {
    id: 2,
    nombre: "Café Norte - Zona Pronaf",
    direccion: "Av. Henry Dunant #4010, Área Pronaf",
    horario: "Lun-Dom: 7:30 a.m. - 10:00 p.m.",
    lat: 31.7418,
    lon: -106.4472
  },
  {
    id: 3,
    nombre: "Café Norte - Plaza Las Misiones",
    direccion: "Blvd. Teófilo Borunda #8681, Partido Iglesias",
    horario: "Lun-Dom: 8:00 a.m. - 9:30 p.m.",
    lat: 31.6821,
    lon: -106.4108
  },
  {
    id: 4,
    nombre: "Café Norte - Gómez Morín",
    direccion: "Av. Manuel Gómez Morín #7850, Satélite",
    horario: "Lun-Dom: 7:00 a.m. - 9:00 p.m.",
    lat: 31.6989,
    lon: -106.3865
  }
];

let mapa;

// Fórmula Haversine para calcular distancia en km entre dos coordenadas
function calcularDistanciaKm(lat1, lon1, lat2, lon2) {
  const R = 6371; // Radio de la Tierra en km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return (R * c).toFixed(2);
}

function iniciarLocalizador() {
  // Coordenadas por defecto (Centro geográfico de Juárez) si el usuario niega GPS
  let userLat = 31.7100;
  let userLon = -106.4200;

  if ("geolocation" in navigator) {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        userLat = pos.coords.latitude;
        userLon = pos.coords.longitude;
        mensajeMapa.textContent = "Ubicación detectada correctamente. Mostrando sucursales ordenadas por cercanía.";
        renderizarMapaYSucursales(userLat, userLon, true);
        buscarLugaresCercanosPlaces(userLat, userLon);
      },
      () => {
        mensajeMapa.textContent = "No se pudo obtener tu GPS exacto. Mostrando vista general de sucursales en Ciudad Juárez.";
        renderizarMapaYSucursales(userLat, userLon, false);
        buscarLugaresCercanosPlaces(userLat, userLon);
      }
    );
  } else {
    renderizarMapaYSucursales(userLat, userLon, false);
  }
}

function renderizarMapaYSucursales(userLat, userLon, tieneGpsReal) {
  mapa = L.map("mapa-sucursales").setView([userLat, userLon], 12);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors"
  }).addTo(mapa);

  // Ícono personalizado para el usuario
  if (tieneGpsReal) {
    const iconoUsuario = L.divIcon({
      className: "pin-usuario",
      html: "<div class='marcador-azul'>Tú</div>",
      iconSize: [34, 34]
    });

    L.marker([userLat, userLon], { icon: iconoUsuario })
      .addTo(mapa)
      .bindPopup("<strong>Tu ubicación actual</strong>")
      .openPopup();
  }

  // Calcular distancia a cada sucursal y ordenar de la más cercana a la más lejana
  const sucursalesConDistancia = sucursalesCafeNorte.map((suc) => ({
    ...suc,
    distancia: parseFloat(calcularDistanciaKm(userLat, userLon, suc.lat, suc.lon))
  })).sort((a, b) => a.distancia - b.distancia);

  // Ícono personalizado para Café Norte
  const iconoCafe = L.divIcon({
    className: "pin-cafe",
    html: "<div class='marcador-cafe'>CN</div>",
    iconSize: [34, 34]
  });

  listaSucursalesEl.innerHTML = "";

  sucursalesConDistancia.forEach((suc, indice) => {
    // Agregar marcador al mapa
    const marcador = L.marker([suc.lat, suc.lon], { icon: iconoCafe })
      .addTo(mapa)
      .bindPopup(`
        <strong>${suc.nombre}</strong><br>
        ${suc.direccion}<br>
        <em>Distancia: ${suc.distancia} km</em>
      `);

    // Crear tarjeta en el panel lateral
    const tarjeta = document.createElement("div");
    tarjeta.className = indice === 0 ? "item-sucursal mas-cercana" : "item-sucursal";
    tarjeta.innerHTML = `
      <div class="sucursal-cabecera">
        <strong>${suc.nombre}</strong>
        ${indice === 0 ? '<span class="etiqueta-cercana">Más cercana</span>' : ''}
      </div>
      <p>${suc.direccion}</p>
      <p class="sucursal-meta">${suc.horario} | <strong>A ${suc.distancia} km de ti</strong></p>
    `;

    // Al hacer clic en la tarjeta, centrar el mapa en esa sucursal
    tarjeta.addEventListener("click", () => {
      mapa.setView([suc.lat, suc.lon], 15);
      marcador.openPopup();
    });

    listaSucursalesEl.appendChild(tarjeta);
  });
}

// Consulta a Overpass API (Places de OpenStreetMap) para puntos de referencia cercanos (sin cafeterías competencia)
async function buscarLugaresCercanosPlaces(lat, lon) {
  try {
    // Busca parques, universidades, bancos o centros comerciales en un radio de 1500m
    const query = `
      [out:json][timeout:15];
      (
        node["amenity"~"university|bank|library"](around:1500,${lat},${lon});
        node["leisure"="park"](around:1500,${lat},${lon});
        node["shop"="mall"](around:1500,${lat},${lon});
      );
      out body 6;
    `;
    const url = "https://overpass-api.de/api/interpreter?data=" + encodeURIComponent(query);
    const respuesta = await fetch(url);
    const data = await respuesta.json();

    listaPlacesEl.innerHTML = "";

    const lugaresConNombre = data.elements.filter(el => el.tags && el.tags.name).slice(0, 5);

    if (lugaresConNombre.length === 0) {
      listaPlacesEl.innerHTML = "<li>Zona comercial y residencial cercana a nuestras rutas principales.</li>";
      return;
    }

    lugaresConNombre.forEach(lugar => {
      const li = document.createElement("li");
      const tipo = lugar.tags.amenity || lugar.tags.leisure || lugar.tags.shop || "Punto de interés";
      li.innerHTML = `<strong>${lugar.tags.name}</strong> <span class="tipo-place">(${traducirTipo(tipo)})</span>`;
      listaPlacesEl.appendChild(li);

      // Marcador discreto en el mapa para el punto de referencia
      L.circleMarker([lugar.lat, lugar.lon], {
        radius: 6,
        color: "#5c3d2e",
        fillColor: "#c87d4b",
        fillOpacity: 0.7
      }).addTo(mapa).bindPopup(`Referencia cercana: ${lugar.tags.name}`);
    });

  } catch (error) {
    console.error("Error consultando Places:", error);
    listaPlacesEl.innerHTML = "<li>Puntos de referencia disponibles en el mapa interactivo.</li>";
  }
}

function traducirTipo(tipo) {
  const diccionario = {
    university: "Universidad / Institución",
    bank: "Sucursal Bancaria",
    library: "Biblioteca",
    park: "Parque Público",
    mall: "Plaza Comercial"
  };
  return diccionario[tipo] || "Punto de referencia";
}