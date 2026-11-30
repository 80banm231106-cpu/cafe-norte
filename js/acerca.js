import { auth } from "./firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const btnCerrarSesion = document.getElementById("btn-cerrar-sesion");

// Verificar sesión activa
onAuthStateChanged(auth, (usuario) => {
  if (!usuario) {
    window.location.href = "index.html";
    return;
  }
  cargarMapaMatriz();
});

btnCerrarSesion.addEventListener("click", async () => {
  await signOut(auth);
  window.location.href = "index.html";
});

function cargarMapaMatriz() {
  // Coordenadas de Sucursal Matriz en Av. Tecnológico, Ciudad Juárez
  const latMatriz = 31.6904;
  const lonMatriz = -106.4245;

  const mapa = L.map("mapa-matriz").setView([latMatriz, lonMatriz], 15);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors"
  }).addTo(mapa);

  const iconoCafe = L.divIcon({
    className: "pin-cafe",
    html: "<div class='marcador-cafe'>CN</div>",
    iconSize: [34, 34]
  });

  L.marker([latMatriz, lonMatriz], { icon: iconoCafe })
    .addTo(mapa)
    .bindPopup("<strong>Café Norte - Matriz</strong><br>Av. Tecnológico #4520, Ciudad Juárez")
    .openPopup();
}