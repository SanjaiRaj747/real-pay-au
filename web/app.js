const $ = (id) => document.getElementById(id);
const MONTHS = { 1: "March", 2: "June", 3: "September", 4: "December" };

const quarterName = (quarter) => `${MONTHS[quarter.slice(5)]} ${quarter.slice(0, 4)}`;
const dollars = (value) => `$${(Math.round(value / 100) * 100).toLocaleString("en-AU")}`;
const signed = (value) => `${value < 0 ? "−" : "+"}${Math.abs(value).toFixed(1)}%`;

let data = [];

function svg(tag, attributes, parent, text) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  if (text !== undefined) node.textContent = text;
  parent?.append(node);
  return node;
}

function update() {
  const from = data.findIndex((row) => row.quarter === $("start").value);
  const base = data[from];
  // Percentage change since the chosen quarter, so both lines start at zero.
  const points = data.slice(from).map((row) => ({
    quarter: row.quarter,
    prices: (row.prices / base.prices - 1) * 100,
    wages: (row.wages / base.wages - 1) * 100,
  }));
  const last = points.at(-1);
  const priceGrowth = 1 + last.prices / 100;
  const wageGrowth = 1 + last.wages / 100;
  const real = (wageGrowth / priceGrowth - 1) * 100;

  // The source rounds growth to 0.1%, so gaps under half a percent are not called either way.
  let answer = `About even. Average pay buys roughly what it did in ${quarterName(base.quarter)}.`;
  if (real <= -0.5) answer = `No. Average pay buys ${Math.abs(real).toFixed(1)}% less than in ${quarterName(base.quarter)}.`;
  if (real >= 0.5) answer = `Yes. Average pay buys ${real.toFixed(1)}% more than in ${quarterName(base.quarter)}.`;
  $("answer").textContent = answer;

  const then = Number($("then").value);
  const now = Number($("now").value);
  $("needed").textContent = then > 0 ? dollars(then * priceGrowth) : "–";
  $("average").textContent = then > 0 ? dollars(then * wageGrowth) : "–";
  const hasOwn = then > 0 && now > 0;
  const own = (now / (then * priceGrowth) - 1) * 100;
  $("own").textContent = hasOwn ? `${signed(own)} since then` : "Add your salary now";
  $("own").classList.toggle("empty", !hasOwn);

  $("base").textContent = `since ${quarterName(base.quarter)}`;
  drawChart(points);
  $("rows").replaceChildren(...points.toReversed().map((point) => {
    const row = document.createElement("tr");
    for (const text of [quarterName(point.quarter), signed(point.prices), signed(point.wages)]) {
      row.insertCell().textContent = text;
    }
    return row;
  }));
}

function drawChart(points) {
  const box = $("chart");
  const width = box.clientWidth;
  const height = 320;
  const pad = { top: 14, right: 118, bottom: 28, left: 44 };
  const values = points.flatMap((point) => [point.prices, point.wages]);
  const step = [1, 2, 5, 10, 20, 50].find((size) => (Math.max(...values) - Math.min(...values)) / size <= 6);
  const low = Math.floor(Math.min(...values) / step) * step;
  const high = Math.max(Math.ceil(Math.max(...values) / step) * step, low + step);
  const x = (i) => pad.left + (i / (points.length - 1)) * (width - pad.left - pad.right);
  const y = (value) => height - pad.bottom - ((value - low) / (high - low)) * (height - pad.top - pad.bottom);

  const last = points.at(-1);
  const chart = svg("svg", {
    viewBox: `0 0 ${width} ${height}`,
    role: "img",
    tabindex: 0,
    "aria-label": `Line chart. Prices ${signed(last.prices)}, wages ${signed(last.wages)}. Use the arrow keys to read each quarter.`,
  });

  for (let tick = low; tick <= high; tick += step) {
    svg("line", { x1: pad.left, x2: width - pad.right, y1: y(tick), y2: y(tick), class: tick === 0 ? "zero" : "grid" }, chart);
    svg("text", { x: pad.left - 8, y: y(tick) + 4, "text-anchor": "end" }, chart, `${tick}%`);
  }

  const every = Math.max(1, Math.ceil(points.length / 4 / Math.max(2, Math.floor(width / 110))));
  const firstYear = Number(points[0].quarter.slice(0, 4));
  points.forEach((point, i) => {
    const year = Number(point.quarter.slice(0, 4));
    if (i > 0 && point.quarter.endsWith("Q1") && (year - firstYear - 1) % every === 0) {
      svg("text", { x: x(i), y: height - 6, "text-anchor": "middle" }, chart, year);
    }
  });

  // Keep the two end labels at least one text line apart.
  const gap = Math.max(0, 18 - Math.abs(y(last.prices) - y(last.wages))) / 2;
  const pricesOnTop = last.prices >= last.wages;
  for (const name of ["prices", "wages"]) {
    const path = points.map((point, i) => `${i ? "L" : "M"}${x(i)} ${y(point[name])}`).join("");
    svg("path", { d: path, class: `line ${name}` }, chart);
    svg("circle", { cx: x(points.length - 1), cy: y(last[name]), r: 5, class: `dot ${name}` }, chart);
    const shift = (name === "prices") === pricesOnTop ? -gap : gap;
    const label = `${name === "prices" ? "Prices" : "Wages"} ${signed(last[name])}`;
    svg("text", { x: width - pad.right + 10, y: y(last[name]) + 4 + shift, class: "end" }, chart, label);
  }

  const guide = svg("line", { y1: pad.top, y2: height - pad.bottom, class: "zero", visibility: "hidden" }, chart);
  const tip = document.createElement("div");
  tip.className = "tip";
  tip.hidden = true;
  let active = points.length - 1;

  function show(i) {
    active = Math.min(points.length - 1, Math.max(0, i));
    const point = points[active];
    guide.setAttribute("x1", x(active));
    guide.setAttribute("x2", x(active));
    guide.setAttribute("visibility", "visible");
    tip.replaceChildren(...[
      quarterName(point.quarter), `Prices ${signed(point.prices)}`, `Wages ${signed(point.wages)}`,
    ].map((text) => Object.assign(document.createElement("div"), { textContent: text })));
    tip.hidden = false;
    const right = x(active) + 12 + tip.offsetWidth > width;
    tip.style.left = `${right ? x(active) - 12 - tip.offsetWidth : x(active) + 12}px`;
  }
  function hide() {
    tip.hidden = true;
    guide.setAttribute("visibility", "hidden");
  }

  chart.addEventListener("pointermove", (event) => {
    const position = event.clientX - chart.getBoundingClientRect().left - pad.left;
    show(Math.round((position / (width - pad.left - pad.right)) * (points.length - 1)));
  });
  chart.addEventListener("pointerleave", hide);
  chart.addEventListener("focus", () => show(active));
  chart.addEventListener("blur", hide);
  chart.addEventListener("keydown", (event) => {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!move) return;
    event.preventDefault();
    show(active + move);
  });

  box.replaceChildren(chart, tip);
}

async function start() {
  const response = await fetch("data.json");
  if (!response.ok) throw new Error(`Data request failed: ${response.status}`);
  data = await response.json();

  // The newest quarter is left out: there is nothing after it to compare with.
  const choices = data.slice(0, -1).toReversed();
  $("start").replaceChildren(...choices.map((row) => new Option(quarterName(row.quarter), row.quarter)));
  $("start").value = data.at(-21).quarter;

  $("controls").addEventListener("input", update);
  $("controls").addEventListener("submit", (event) => event.preventDefault());
  window.addEventListener("resize", update);
  update();
}

start().catch((error) => {
  console.error(error);
  $("answer").textContent = "The data could not be loaded. Please try again later.";
});
