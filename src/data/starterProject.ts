import { StudioFilesMap } from "../types/studio";

export const STARTER_STUDIO_FILES: StudioFilesMap = {
  "index.html": `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Mi App en Sistemobile Studio</title>
    <link rel="stylesheet" href="styles.css" />
  </head>
  <body>
    <main class="shell">
      <header class="top">
        <h1>Planificador Rápido</h1>
        <p class="subtitle">Creada con Sistemobile Studio · Guardado automático</p>
      </header>

      <form id="item-form" class="composer">
        <input id="item-input" type="text" placeholder="Añade una idea o tarea..." required />
        <button type="submit">Agregar</button>
      </form>

      <ul id="item-list" class="list"></ul>
    </main>
    <script src="app.js"></script>
  </body>
</html>`,
  "styles.css": `* {
  box-sizing: border-box;
}
body {
  margin: 0;
  font-family: system-ui, -apple-system, sans-serif;
  background: #020617;
  color: #f8fafc;
  min-height: 100vh;
  display: flex;
  justify-content: center;
  padding: 24px 16px;
}
.shell {
  width: 100%;
  max-width: 520px;
  background: rgba(15, 23, 42, 0.9);
  border: 1px solid rgba(56, 189, 248, 0.35);
  border-radius: 20px;
  padding: 24px;
}
.top h1 {
  margin: 0 0 4px;
  font-size: 1.5rem;
}
.subtitle {
  margin: 0 0 20px;
  font-size: 0.85rem;
  color: #7dd3fc;
}
.composer {
  display: flex;
  gap: 8px;
  margin-bottom: 20px;
}
.composer input {
  flex: 1;
  min-height: 44px;
  padding: 0 14px;
  border-radius: 12px;
  border: 1px solid rgba(56, 189, 248, 0.35);
  background: #0f172a;
  color: #f8fafc;
}
.composer button {
  min-height: 44px;
  padding: 0 18px;
  border: none;
  border-radius: 12px;
  background: #0ea5e9;
  color: #020617;
  font-weight: 700;
  cursor: pointer;
}
.list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 10px;
}
.list li {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 14px;
  border-radius: 12px;
  background: rgba(30, 41, 59, 0.7);
  border: 1px solid rgba(148, 163, 184, 0.2);
}
.list button {
  background: transparent;
  border: 1px solid rgba(248, 113, 113, 0.45);
  color: #fca5a5;
  border-radius: 8px;
  padding: 6px 10px;
  cursor: pointer;
}`,
  "app.js": `const form = document.getElementById("item-form");
const input = document.getElementById("item-input");
const list = document.getElementById("item-list");

const items = [
  "Conectar cuenta de Google en Sistemobile",
  "Vincular repositorio en GitHub"
];

function render() {
  list.innerHTML = "";
  items.forEach((text, index) => {
    const li = document.createElement("li");
    const span = document.createElement("span");
    span.textContent = text;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "Quitar";
    btn.addEventListener("click", () => {
      items.splice(index, 1);
      render();
    });
    li.appendChild(span);
    li.appendChild(btn);
    list.appendChild(li);
  });
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const value = input.value.trim();
  if (!value) return;
  items.unshift(value);
  input.value = "";
  render();
});

render();`,
};
