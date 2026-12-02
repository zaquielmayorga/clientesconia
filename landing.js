const phases = [
  ["Responder", "Una persona pregunta por un presupuesto. El asistente responde y registra la consulta."],
  ["Cualificar", "El asistente aclara qué servicio necesita la persona y en qué plazo. Si hace falta, pasa la conversación al equipo."],
  ["Agendar", "La persona elige un horario disponible y recibe la confirmación y un recordatorio."],
];

const tabs = Array.from(document.querySelectorAll(".demo-tabs button"));
const description = document.querySelector("#demo-description");
const stageName = document.querySelector("#stage-name");
const stage = document.querySelector(".stage");
const canvas = document.querySelector("#funnel");
const context = canvas.getContext("2d");
const animateDemo = matchMedia("(prefers-reduced-motion: no-preference) and (pointer: fine)");
let selectedPhase = 0;
let width = 0;
let height = 0;
let angle = 0.6;
let pointer = 0;
let onscreen = false;
let frame = 0;

function selectPhase(index, focus) {
  selectedPhase = index;
  tabs.forEach((tab, position) => {
    const active = position === index;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
  });
  const [name, detail] = phases[index];
  description.textContent = detail;
  description.setAttribute("aria-labelledby", tabs[index].id);
  stageName.textContent = name;
  if (focus) tabs[index].focus();
  if (context && !frame) draw(0);
}

tabs.forEach((tab, index) => {
  tab.addEventListener("click", () => selectPhase(index, false));
  tab.addEventListener("keydown", event => {
    const next = {
      ArrowRight: (index + 1) % tabs.length,
      ArrowLeft: (index - 1 + tabs.length) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    selectPhase(next, true);
  });
});

const decks = [
  { elevation: 104, half: 143, points: 90 },
  { elevation: 0, half: 103, points: 56 },
  { elevation: -106, half: 63, points: 28 },
];
const points = decks.map((deck, layer) => Array.from({ length: deck.points }, (_, index) => {
  const phi = index * 2.399963;
  const radius = Math.sqrt((index + .5) / deck.points) * deck.half * .95;
  return {
    x: Math.cos(phi) * radius,
    y: deck.elevation + 3 + Math.sin(index * 17 + layer) * 23,
    z: Math.sin(phi) * radius * .85,
    weight: (index % 11) / 10,
  };
}));

function projector(rotation) {
  const horizontal = Math.cos(rotation);
  const vertical = Math.sin(rotation);
  const scale = Math.min(width / 565, height / 390);
  return (x, y, z) => {
    const rx = x * horizontal - z * vertical;
    const rz = x * vertical + z * horizontal;
    const sy = y * .855 - rz * .519;
    const depth = y * .519 + rz * .855;
    const magnification = 640 / (640 - depth) * scale;
    return [
      width * .51 + rx * magnification,
      height * .48 - sy * magnification,
    ];
  };
}

function strokePath(vertices, color, size = 1, fill = null) {
  context.beginPath();
  vertices.forEach(([x, y], index) => {
    if (index === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  });
  if (fill) {
    context.fillStyle = fill;
    context.fill();
  }
  context.strokeStyle = color;
  context.lineWidth = size;
  context.stroke();
}

function corners(project, y, size) {
  return [
    project(-size, y, -size * .84),
    project(size, y, -size * .84),
    project(size, y, size * .84),
    project(-size, y, size * .84),
  ];
}

function drawDeck(project, deck, index, time) {
  const { elevation: y, half } = deck;
  const active = index === selectedPhase;
  const stroke = active ? "#daff66d9" : "#b3d06672";
  const mesh = active ? "#c4f2475a" : "#8eae4240";
  const outline = corners(project, y, half);
  const base = corners(project, y - 10, half);
  strokePath([...base, base[0]], "#a3c85323", 1, "#10160ccf");
  for (let side = 0; side < outline.length; side++) {
    strokePath([outline[side], base[side]], stroke, .75);
  }
  strokePath([...outline, outline[0]], stroke, active ? 1.5 : 1, active ? "#91b33348" : "#3e532349");
  const divisions = 12;
  for (let index = 1; index < divisions; index++) {
    const gridX = -half + 2 * half * index / divisions;
    const gridZ = gridX * .84;
    strokePath([project(gridX, y, -half * .84), project(gridX, y, half * .84)], mesh, .55);
    strokePath([project(-half, y, gridZ), project(half, y, gridZ)], mesh, .55);
  }
  for (const [x, y] of outline) {
    context.fillStyle = active ? "#e1ff78" : "#a8ca55";
    context.fillRect(x - 1.4, y - 1.4, 2.8, 2.8);
  }
  points[index].forEach((point, position) => {
    const drift = animateDemo.matches ? Math.sin(time * .0016 + position * .7) * (3 + point.weight * 4) : 0;
    const [x, y] = project(point.x, point.y + drift, point.z);
    const size = .8 + Math.pow(point.weight, 2) * (active ? 2 : 1);
    const glow = active && point.weight > .7;
    context.fillStyle = glow ? "#e5ff83" : active ? "#bdef529e" : "#a5c95070";
    context.shadowBlur = glow ? 9 : 0;
    context.shadowColor = "#ddff5d";
    context.fillRect(x - size / 2, y - size / 2, size, size);
  });
  context.shadowBlur = 0;
}

function draw(time) {
  if (!width || !height) return;
  const target = animateDemo.matches ? .6 + pointer * .24 + Math.sin(time * .00029) * .075 : .6;
  angle += (target - angle) * .08;
  const project = projector(angle);
  context.clearRect(0, 0, width, height);

  const footprint = corners(project, -150, 124);
  context.setLineDash([3, 5]);
  strokePath([...footprint, footprint[0]], "#aecf603f");
  const top = corners(project, decks[0].elevation, decks[0].half);
  const middle = corners(project, decks[1].elevation, decks[1].half);
  const bottom = corners(project, decks[2].elevation, decks[2].half);
  for (let index = 0; index < 4; index++) {
    strokePath([top[index], middle[index], bottom[index]], "#c1e65067");
  }
  strokePath([project(0, 155, 0), project(0, -160, 0)], "#d0f66c48");
  context.setLineDash([]);

  for (let index = decks.length - 1; index >= 0; index--) {
    drawDeck(project, decks[index], index, time);
  }
}

function render(time) {
  frame = 0;
  draw(time);
  if (onscreen && animateDemo.matches) frame = requestAnimationFrame(render);
}

function resize() {
  width = stage.clientWidth;
  height = stage.clientHeight;
  const ratio = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  draw(0);
}

if (context) {
  resize();
  stage.classList.add("is-ready");
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([entry]) => {
    onscreen = entry.isIntersecting;
    if (onscreen && !frame) render(0);
  }).observe(stage);
  stage.addEventListener("pointermove", event => {
    if (event.pointerType === "touch") return;
    const bounds = stage.getBoundingClientRect();
    pointer = (event.clientX - bounds.left) / bounds.width * 2 - 1;
  });
  stage.addEventListener("pointerleave", () => { pointer = 0; });
  animateDemo.addEventListener("change", () => {
    if (onscreen && !frame) render(0);
  });
}

const form = document.querySelector("#request-form");
const status = document.querySelector("#form-status");

form.addEventListener("submit", event => {
  event.preventDefault();
  const data = new FormData(form);
  const subject = "Solicitud de llamada gratis";
  const body = [
    "Nombre: " + data.get("nombre"),
    "Negocio: " + data.get("negocio"),
    "Contacto: " + data.get("contacto"),
    "",
    data.get("mensaje"),
  ].join("\n");

  status.textContent = "Envía el borrador desde tu correo. También puedes escribirnos directamente por WhatsApp.";
  status.hidden = false;
  window.location.href = form.getAttribute("action") + "?subject=" + encodeURIComponent(subject) +
    "&body=" + encodeURIComponent(body);
});
