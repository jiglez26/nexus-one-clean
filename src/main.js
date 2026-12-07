
import {
  registerUser,
  loginUser,
  logoutUser,
  getCurrentUser
} from "./auth.js";

import "./style.css";
import { supabase } from "./supabase.js";

const app = document.querySelector("#app");

const sections = [
  ["overview", "Resumen", "◈"],
  ["map", "NEXUS MAP", "⌖"],
  ["vision", "NEXUS VISION", "◎"],
  ["control", "NEXUS CONTROL", "◉"],
  ["intelligence", "NEXUS INTELLIGENCE", "✧"],
  ["network", "NEXUS NETWORK", "⌘"]
];

const content = {
  overview: {
    title: "Centro de operaciones",
    description: "Una visión unificada para conectar información, dispositivos y espacios autorizados.",
    cards: [["SISTEMA", "En preparación"], ["CONEXIONES", "0 activas"], ["ALERTAS", "0 pendientes"]]
  },
  map: {
    title: "NEXUS MAP",
    description: "Vista de mapa preparada para futuras fuentes geográficas y dispositivos autorizados.",
    cards: [["MAPA", "Módulo inicial"], ["CAPAS", "Preparadas"], ["UBICACIONES", "Sin conectar"]]
  },
  vision: {
    title: "NEXUS VISION",
    description: "Centro preparado para integrar cámaras propias o autorizadas.",
    cards: [["CÁMARAS", "Sin conectar"], ["ANÁLISIS", "No activado"], ["PRIVACIDAD", "Prioritaria"]]
  },
  control: {
    title: "NEXUS CONTROL",
    description: "Panel de control para equipos y dispositivos propios o autorizados.",
    cards: [["DISPOSITIVOS", "0 registrados"], ["ACCIONES", "Desactivadas"], ["PERMISOS", "Requeridos"]]
  },
  intelligence: {
    title: "NEXUS INTELLIGENCE",
    description: "Espacio para análisis, indicadores y alertas.",
    cards: [["IA", "No conectada"], ["INFORMES", "0 disponibles"], ["ALERTAS", "0 activas"]]
  },
  network: {
    title: "NEXUS NETWORK",
    description: "Panel para visualizar infraestructura propia y autorizada.",
    cards: [["RED", "Sin conectar"], ["NODOS", "0 detectados"], ["SEGURIDAD", "Por configurar"]]
  }
};

const authStyles = `
.auth-screen {
  min-height:100vh; display:flex; align-items:center;
  justify-content:center; padding:24px;
  background:#070b14; color:#eef4ff;
  font-family:Arial,sans-serif;
}
.auth-card {
  width:100%; max-width:420px; padding:32px;
  background:#101a2b; border:1px solid #263b59;
  border-radius:18px; box-sizing:border-box;
}
.auth-card h1 { margin:0 0 8px; font-size:27px; }
.auth-card p { color:#9aacc5; line-height:1.5; }
.auth-card input {
  display:block; width:100%; box-sizing:border-box;
  margin:10px 0; padding:14px; border-radius:9px;
  border:1px solid #344967; background:#081222;
  color:white; font-size:16px;
}
.auth-card button {
  width:100%; padding:14px; margin-top:12px;
  border:0; border-radius:9px; background:#20c5d8;
  color:#06121c; font-weight:bold; font-size:15px;
}
.auth-card .switch {
  background:transparent; color:#48d9e8;
  border:1px solid #344967;
}
.auth-message { min-height:24px; color:#55dce8; }
.logout-button {
  padding:9px 13px; border:1px solid #344967;
  border-radius:8px; background:#101a2b; color:white;
}
`;

function showAuth(mode = "login", message = "") {
  const isRegister = mode === "register";

  app.innerHTML = `
    <div class="auth-screen">
      <div class="auth-card">
        <div style="color:#36d9e8;font-size:13px;letter-spacing:4px">
          NEXUS ONE
        </div>
        <h1>${isRegister ? "Crear cuenta" : "Bienvenido"}</h1>
        <p>El mundo nos conecta.</p>

        <form id="auth-form">
          <input id="email" type="email"
            placeholder="Correo electrónico" required
            autocomplete="email">

          <input id="password" type="password"
            placeholder="Contraseña (mínimo 6 caracteres)"
            required minlength="6"
            autocomplete="${isRegister ? "new-password" : "current-password"}">

          <button type="submit">
            ${isRegister ? "Crear cuenta" : "Iniciar sesión"}
          </button>
        </form>

        <p id="auth-message" class="auth-message">${message}</p>

        <button class="switch" id="switch-mode">
          ${isRegister ? "Ya tengo una cuenta" : "Crear una cuenta nueva"}
        </button>
      </div>
    </div>
  `;

  document.querySelector("#auth-form").addEventListener("submit", async event => {
    event.preventDefault();

    const email = document.querySelector("#email").value.trim();
    const password = document.querySelector("#password").value;
    const button = event.submitter;

    button.disabled = true;
    button.textContent = "Procesando...";

    try {
      if (isRegister) {
        await registerUser(email, password);
        showAuth(
          "login",
          "Registro enviado. Revisa tu correo para confirmar la cuenta si se solicita."
        );
      } else {
        await loginUser(email, password);
        await renderAuthenticatedApp();
      }
    } catch (error) {
      const messageBox = document.querySelector("#auth-message");
      if (messageBox) messageBox.textContent = error.message;
      button.disabled = false;
      button.textContent = isRegister ? "Crear cuenta" : "Iniciar sesión";
    }
  });

  document.querySelector("#switch-mode").addEventListener("click", () => {
    showAuth(isRegister ? "login" : "register");
  });
}

function renderSection(id) {
  const data = content[id] || content.overview;

  document.querySelectorAll(".nav-item").forEach(button => {
    button.classList.toggle("active", button.dataset.section === id);
  });

  document.querySelector("#crumb").textContent = data.title.toUpperCase();
  document.querySelector("#page-title").textContent = data.title;
  document.querySelector("#page-description").textContent = data.description;
  document.querySelector("#workspace-title").textContent =
    id === "overview" ? "Vista general" : data.title;

  document.querySelector("#metrics").innerHTML = data.cards.map(([label, value]) => `
    <article class="metric">
      <span>${label}</span>
      <strong>${value}</strong>
      <small>Información de demostración</small>
    </article>
  `).join("");
}

async function renderAuthenticatedApp() {
  const user = await getCurrentUser();

  if (!user) {
    showAuth();
    return;
  }
const { data: profile } = await supabase
  .from("profiles")
  .select("*")
  .eq("id", user.id)
  .maybeSingle();
  app.innerHTML = `
    <div class="shell">
      <aside class="sidebar">
        <a class="brand" href="#">
          <span class="brand-mark">N</span>
          <span>NEXUS <b>ONE</b><small>GLOBAL INTELLIGENCE</small></span>
        </a>

        <div class="side-label">PLATAFORMA</div>
        <nav id="navigation">
          ${sections.map(([id, label, icon], i) => `
            <button class="nav-item ${i === 0 ? "active" : ""}" data-section="${id}">
              <span class="nav-icon">${icon}</span>
              <span>${label}</span>
            </button>
          `).join("")}
        </nav>

        <div class="sidebar-bottom">
          <span class="status-dot"></span> SESIÓN ACTIVA
          <small>Cuenta autenticada</small>
        </div>
      </aside>

      <main class="main">
        <header class="topbar">
          <div>
            <span class="eyebrow">PLATAFORMA GLOBAL</span>
            <h1>El mundo nos conecta.</h1>
          </div>
          <div style="text-align:right;color:#9aacc5;font-size:12px">
  <strong style="color:#36d9e8">NEXUS ID</strong><br>
  ${profile?.email || user.email || "Usuario"}
</div>
<button id="logout" class="logout-button">Cerrar sesión</button>

        <section class="welcome">
          <div class="welcome-copy">
            <span class="eyebrow">
              NEXUS ONE / <span id="crumb">RESUMEN</span>
            </span>
            <h2 id="page-title">Centro de operaciones</h2>
            <p id="page-description">
              Una visión unificada para conectar información, dispositivos y espacios autorizados.
            </p>
          </div>
          <div class="orb"><div class="orb-core"></div><i></i><b></b></div>
        </section>

        <section class="metrics" id="metrics">
          <article class="metric"><span>SISTEMA</span><strong>En preparación</strong><small>Estado de la plataforma</small></article>
          <article class="metric"><span>CONEXIONES</span><strong>0 activas</strong><small>Fuentes autorizadas</small></article>
          <article class="metric"><span>ALERTAS</span><strong>0 pendientes</strong><small>Eventos configurados</small></article>
        </section>

        <section class="workspace">
          <div class="section-heading">
            <div><span class="eyebrow">ENTORNO NEXUS</span><h3 id="workspace-title">Vista general</h3></div>
            <span class="live-pill">DEMO</span>
          </div>
          <div class="visual-panel">
            <div class="grid-glow"></div>
            <div class="panel-center">
              <div class="pulse-ring"></div>
              <div class="nexus-symbol">N</div>
              <strong>NEXUS ONE</strong>
              <span>EL MUNDO NOS CONECTA</span>
            </div>
            <div class="panel-note">Servicios externos aún no conectados.</div>
          </div>
          <p class="notice">
            <b>Nota:</b> Esta versión es una interfaz inicial.
            Las futuras integraciones requerirán autorización y controles de privacidad.
          </p>
        </section>

        <footer>© 2026 NEXUS ONE <span>DISEÑADO PARA CONECTAR EL MUNDO</span></footer>
      </main>
    </div>
  `;

  document.querySelectorAll(".nav-item").forEach(button => {
    button.addEventListener("click", () => {
      renderSection(button.dataset.section);
    });
  });

  document.querySelector("#logout").addEventListener("click", async () => {
    try {
      await logoutUser();
      showAuth("login", "Sesión cerrada correctamente.");
    } catch (error) {
      alert(error.message);
    }
  });
}

const styleElement = document.createElement("style");
styleElement.textContent = authStyles;
document.head.appendChild(styleElement);

renderAuthenticatedApp().catch(error => {
  console.error(error);
  showAuth("login", "No se pudo conectar. Comprueba tu conexión e inténtalo de nuevo.");
});

  
