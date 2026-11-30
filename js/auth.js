import { auth, db } from "./firebase-config.js";
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword 
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { 
  doc, 
  setDoc 
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Alternar entre vista de Login y Registro
const formLogin = document.getElementById("form-login");
const formRegistro = document.getElementById("form-registro");
const btnMostrarRegistro = document.getElementById("btn-mostrar-registro");
const btnMostrarLogin = document.getElementById("btn-mostrar-login");
const mensajeAlerta = document.getElementById("mensaje-alerta");

btnMostrarRegistro.addEventListener("click", (e) => {
  e.preventDefault();
  formLogin.classList.add("oculto");
  formRegistro.classList.remove("oculto");
  mensajeAlerta.textContent = "";
});

btnMostrarLogin.addEventListener("click", (e) => {
  e.preventDefault();
  formRegistro.classList.add("oculto");
  formLogin.classList.remove("oculto");
  mensajeAlerta.textContent = "";
});

// Función para mostrar mensajes en pantalla
function mostrarMensaje(texto, esError = true) {
  mensajeAlerta.textContent = texto;
  mensajeAlerta.className = esError ? "alerta error" : "alerta exito";
}

// 1. REGISTRO DE USUARIO
formRegistro.addEventListener("submit", async (e) => {
  e.preventDefault();
  const nombre = document.getElementById("reg-nombre").value.trim();
  const email = document.getElementById("reg-email").value.trim();
  const password = document.getElementById("reg-password").value;

  try {
    // Crea credenciales en Firebase Auth
    const credenciales = await createUserWithEmailAndPassword(auth, email, password);
    const uid = credenciales.user.uid;

    // Guarda el perfil del usuario en Firestore Database
    await setDoc(doc(db, "usuarios", uid), {
      nombre: nombre,
      email: email,
      fechaRegistro: new Date().toISOString()
    });

    mostrarMensaje("¡Cuenta creada con éxito! Redirigiendo...", false);
    setTimeout(() => {
      window.location.href = "inicio.html";
    }, 1500);

  } catch (error) {
    console.error(error);
    if (error.code === "auth/email-already-in-use") {
      mostrarMensaje("Este correo ya está registrado.");
    } else if (error.code === "auth/weak-password") {
      mostrarMensaje("La contraseña debe tener al menos 6 caracteres.");
    } else {
      mostrarMensaje("Error al registrar: " + error.message);
    }
  }
});

// 2. INICIO DE SESIÓN
formLogin.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("login-email").value.trim();
  const password = document.getElementById("login-password").value;

  try {
    await signInWithEmailAndPassword(auth, email, password);
    mostrarMensaje("Iniciando sesión...", false);
    setTimeout(() => {
      window.location.href = "inicio.html";
    }, 1000);
  } catch (error) {
    console.error(error);
    mostrarMensaje("Correo o contraseña incorrectos.");
  }
});