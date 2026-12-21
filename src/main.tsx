import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles.css";

// Depois de um deploy, uma aba aberta antes pede arquivos de código que não
// existem mais e a tela fica em branco. Recarrega uma vez para pegar a versão nova.
const reloadKey = "reconta-reload-after-deploy";
window.addEventListener("vite:preloadError", (event) => {
  const last = Number(sessionStorage.getItem(reloadKey) || 0);
  if (Date.now() - last < 10_000) return;
  event.preventDefault();
  sessionStorage.setItem(reloadKey, String(Date.now()));
  window.location.reload();
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
