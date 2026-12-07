import "./style.css";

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
    description: "Centro preparado para integrar cámaras propias o autorizadas y análisis visual responsable.",
    cards: [["CÁMARAS", "Sin conectar"], ["ANÁLISIS", "No activado"], ["PRIVACIDAD", "Prioritaria"]]
  },
  control: {
    title: "NEXUS CONTROL",
    description: "Panel de control para equipos y dispositivos propios o autorizados.",
    cards: [["DISPOSITIVOS", "0 registrados"], ["ACCIONES", "Desactivadas"], ["PERMISOS", "Requeridos"]]
  },
  intelligence: {
    title: "NEXUS INTELLIGENCE",
    description: "Espacio para análisis, indicadores y alertas configuradas con fuentes autorizadas.",
    cards: [["IA", "No conectada"], ["INFORMES", "0 disponibles"], ["ALERTAS", "0 activas"]]
  },
  network: {
    title: "NEXUS NETWORK",
    description: "Panel preparado para visualizar la conectividad de infraestructura propia y autorizada.",
    cards: [["RED", "Sin conectar"], ["NODOS", "0 detectados"], ["SEGURIDAD", "Por configurar"]]
  }
};

document.querySelector("#app").innerHTML = `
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
          <span class="nav-icon">${icon}</span><span>${label}</span>
        </button>`).join("")}
    </nav>
    <div class="sidebar-bottom">
      <span class="status-dot"></span> INTERFAZ DEMO
      <small>Versión 1.0 · Módulos en preparación</small>
    </div>
  </aside>
  <main class="main">
    <header class="topbar">
      <div><span class="eyebrow">PLATAFORMA GLOBAL</span><h1>El mundo nos conecta.</h1></div>
      <div class="top-status"><span class="status-dot"></span> SISTEMA DE DEMOSTRACIÓN</div>
    </header>
    <section class="welcome">
      <div class="welcome-copy">
        <span class="eyebrow">NEXUS ONE / <span id="crumb">RESUMEN</span></span>
        <h2 id="page-title">Centro de operaciones</h2>
        <p id="page-description">Una visión unificada para conectar información, dispositivos y espacios autorizados.</p>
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
      <p class="notice"><b>Nota:</b> Esta versión es una interfaz inicial. No accede a cámaras, redes ni dispositivos. Las futuras integraciones requerirán autorización y controles de privacidad.</p>
    </section>
    <footer>© 2026 NEXUS ONE <span>DISEÑADO PARA CONECTAR EL MUNDO</span></footer>
  </main>
</div>
`;

function renderSection(id) {
  const data = content[id] || content.overview;
  document.querySelectorAll(".nav-item").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.section === id);
  });
  document.querySelector("#crumb").textContent = data.title.toUpperCase();
  document.querySelector("#page-title").textContent = data.title;
  document.querySelector("#page-description").textContent = data.description;
  document.querySelector("#workspace-title").textContent =
    id === "overview" ? "Vista general" : data.title;
  document.querySelector("#metrics").innerHTML = data.cards.map(([label, value]) => `
    <article class="metric"><span>${label}</span><strong>${value}</strong><small>Información de demostración</small></article>
  `).join("");
}

document.querySelectorAll(".nav-item").forEach(btn => {
  btn.addEventListener("click", () => renderSection(btn.dataset.section));
});
