const canvas = document.querySelector("#visualCanvas");
const ctx = canvas.getContext("2d");

const queryWord = document.querySelector("#queryWord");
const compareWord = document.querySelector("#compareWord");
const scaleVector = document.querySelector("#scaleVector");
const scaleValue = document.querySelector("#scaleValue");
const resetButton = document.querySelector("#resetButton");
const demoButton = document.querySelector("#demoButton");
const cosReadout = document.querySelector("#cosReadout");
const distanceReadout = document.querySelector("#distanceReadout");
const corrReadout = document.querySelector("#corrReadout");
const cosMetric = document.querySelector("#cosMetric");
const distanceMetric = document.querySelector("#distanceMetric");
const keywordMetric = document.querySelector("#keywordMetric");
const corrMetric = document.querySelector("#corrMetric");
const semanticResults = document.querySelector("#semanticResults");
const keywordResults = document.querySelector("#keywordResults");
const pairTable = document.querySelector("#pairTable");

const words = [
  { word: "사과", vector: [0.92, 0.08, 0.22], group: "food" },
  { word: "포도", vector: [0.88, 0.06, 0.28], group: "food" },
  { word: "바나나", vector: [0.86, 0.04, 0.19], group: "food" },
  { word: "빵", vector: [0.78, 0.08, 0.05], group: "food" },
  { word: "식당", vector: [0.72, 0.16, 0.10], group: "food" },
  { word: "컴퓨터", vector: [0.06, 0.95, 0.10], group: "tech" },
  { word: "아이폰", vector: [0.22, 0.89, 0.14], group: "tech" },
  { word: "스마트폰", vector: [0.16, 0.93, 0.12], group: "tech" },
  { word: "인공지능", vector: [0.08, 0.98, 0.18], group: "tech" },
  { word: "모래사장", vector: [0.04, 0.08, 0.92], group: "nature" },
  { word: "해변", vector: [0.05, 0.10, 0.88], group: "nature" },
  { word: "바다", vector: [0.03, 0.06, 0.95], group: "nature" },
  { word: "자동차", vector: [0.05, 0.40, 0.08], group: "object" },
  { word: "버스", vector: [0.06, 0.35, 0.07], group: "object" },
  { word: "학교", vector: [0.28, 0.48, 0.12], group: "object" },
];

const pairs = [
  ["사과", "포도", "유목: 과일", 0.86],
  ["사과", "바나나", "유목: 과일", 0.82],
  ["사과", "빵", "음식 범주", 0.78],
  ["사과", "식당", "음식 연상", 0.74],
  ["사과", "컴퓨터", "관련 낮음", 0.08],
  ["사과", "아이폰", "브랜드 이름 연상", 0.45],
  ["아이폰", "스마트폰", "기기-범주", 0.93],
  ["컴퓨터", "인공지능", "기술 범주", 0.82],
  ["컴퓨터", "스마트폰", "디지털 기기", 0.72],
  ["모래사장", "해변", "장소 유사", 0.91],
  ["해변", "바다", "장소 인접", 0.86],
  ["사과", "모래사장", "글자는 일부 유사, 의미 다름", 0.10],
  ["자동차", "버스", "교통수단", 0.79],
  ["자동차", "바다", "관련 낮음", 0.15],
  ["학교", "컴퓨터", "학습 도구 연상", 0.68],
  ["학교", "식당", "생활 공간 연상", 0.56],
];

const state = {
  query: "사과",
  compare: "포도",
  scale: 1,
};

function dot(a, b) {
  return a.reduce((sum, value, index) => sum + value * b[index], 0);
}

function norm(vector) {
  return Math.hypot(...vector);
}

function scale(vector, factor) {
  return vector.map((value) => value * factor);
}

function cosine(a, b) {
  const denominator = norm(a) * norm(b);
  return denominator === 0 ? 0 : dot(a, b) / denominator;
}

function distance(a, b) {
  return Math.hypot(...a.map((value, index) => value - b[index]));
}

function wordData(word) {
  return words.find((item) => item.word === word);
}

function commonCharScore(a, b) {
  const aChars = [...new Set([...a])];
  const bChars = [...new Set([...b])];
  const intersection = aChars.filter((char) => bChars.includes(char)).length;
  const union = new Set([...aChars, ...bChars]).size;
  return union === 0 ? 0 : intersection / union;
}

function pearson(xs, ys) {
  const n = xs.length;
  const meanX = xs.reduce((sum, value) => sum + value, 0) / n;
  const meanY = ys.reduce((sum, value) => sum + value, 0) / n;
  let numerator = 0;
  let denomX = 0;
  let denomY = 0;

  for (let i = 0; i < n; i += 1) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    numerator += dx * dy;
    denomX += dx * dx;
    denomY += dy * dy;
  }

  return numerator / Math.sqrt(denomX * denomY);
}

function pairScores() {
  return pairs.map(([a, b, relation, human]) => {
    const score = cosine(wordData(a).vector, wordData(b).vector);
    return { a, b, relation, human, score };
  });
}

function currentVectors() {
  const query = wordData(state.query).vector;
  const compare = scale(wordData(state.compare).vector, state.scale);
  return { query, compare };
}

function rankByCosine() {
  const query = wordData(state.query).vector;
  return words
    .filter((item) => item.word !== state.query)
    .map((item) => ({
      word: item.word,
      score: cosine(query, item.vector),
      group: item.group,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
}

function rankByKeyword() {
  return words
    .filter((item) => item.word !== state.query)
    .map((item) => ({
      word: item.word,
      score: commonCharScore(state.query, item.word),
      group: item.group,
    }))
    .sort((a, b) => b.score - a.score || a.word.localeCompare(b.word, "ko"))
    .slice(0, 5);
}

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(1, Math.floor(rect.width * ratio));
  canvas.height = Math.max(1, Math.floor(rect.height * ratio));
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function viewport() {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const split = width > 840 ? width * 0.58 : width;

  return {
    width,
    height,
    vector: {
      cx: split * 0.5,
      cy: height * 0.54,
      scale: Math.min(split, height) / 3.6,
      width: split,
    },
    scatter: {
      x: width > 840 ? split + 42 : 34,
      y: width > 840 ? 70 : height * 0.08,
      width: width > 840 ? width - split - 84 : width - 68,
      height: width > 840 ? Math.min(360, height - 170) : 210,
    },
  };
}

function project(vector, view) {
  return {
    x: view.vector.cx + (vector[0] - vector[1]) * view.vector.scale * 0.88,
    y: view.vector.cy - vector[2] * view.vector.scale + (vector[0] + vector[1]) * view.vector.scale * 0.28,
  };
}

function groupColor(group) {
  return {
    food: "#efc45f",
    tech: "#68d7d1",
    nature: "#91d47d",
    object: "#82aef0",
  }[group] || "#f2f0eb";
}

function drawBackground(view) {
  ctx.clearRect(0, 0, view.width, view.height);
  ctx.save();
  ctx.strokeStyle = "rgba(242, 240, 235, 0.08)";
  ctx.lineWidth = 1;

  for (let i = 0; i <= 1.2; i += 0.2) {
    const a = project([i, 0, 0], view);
    const b = project([i, 1.1, 0], view);
    const c = project([0, i, 0], view);
    const d = project([1.1, i, 0], view);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.moveTo(c.x, c.y);
    ctx.lineTo(d.x, d.y);
    ctx.stroke();
  }

  ctx.fillStyle = "rgba(173, 182, 187, 0.92)";
  ctx.font = "12px ui-sans-serif, system-ui";
  ctx.fillText("3D semantic vector space", 22, 28);
  ctx.fillText("human score vs cosine similarity", view.scatter.x, 28);
  ctx.restore();
}

function drawAxes(view) {
  const origin = project([0, 0, 0], view);
  const axes = [
    { vector: [1.2, 0, 0], label: "음식", color: "#efc45f" },
    { vector: [0, 1.2, 0], label: "기술", color: "#68d7d1" },
    { vector: [0, 0, 1.2], label: "자연", color: "#91d47d" },
  ];

  axes.forEach((axis) => {
    const end = project(axis.vector, view);
    ctx.strokeStyle = axis.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(origin.x, origin.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
    ctx.fillStyle = axis.color;
    ctx.fillText(axis.label, end.x + 6, end.y - 6);
  });
}

function drawWords(view) {
  words.forEach((item) => {
    const point = project(item.vector, view);
    const selected = item.word === state.query || item.word === state.compare;

    ctx.fillStyle = selected ? "#f2f0eb" : groupColor(item.group);
    ctx.globalAlpha = selected ? 1 : 0.7;
    ctx.beginPath();
    ctx.arc(point.x, point.y, selected ? 6 : 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = selected ? "#f2f0eb" : "rgba(173, 182, 187, 0.82)";
    ctx.font = selected ? "700 12px ui-sans-serif, system-ui" : "12px ui-sans-serif, system-ui";
    ctx.fillText(item.word, point.x + 8, point.y + 4);
  });
}

function drawCurrentVectors(view) {
  const origin = project([0, 0, 0], view);
  const { query, compare } = currentVectors();
  const queryPoint = project(query, view);
  const comparePoint = project(compare, view);

  const vectors = [
    { point: queryPoint, color: "#efc45f", label: state.query },
    { point: comparePoint, color: "#68d7d1", label: `${state.compare} x${state.scale.toFixed(2)}` },
  ];

  vectors.forEach((vector) => {
    ctx.strokeStyle = vector.color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(origin.x, origin.y);
    ctx.lineTo(vector.point.x, vector.point.y);
    ctx.stroke();
    ctx.fillStyle = vector.color;
    ctx.fillText(vector.label, vector.point.x + 10, vector.point.y - 8);
  });

  ctx.strokeStyle = "rgba(239, 119, 104, 0.82)";
  ctx.setLineDash([6, 6]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(queryPoint.x, queryPoint.y);
  ctx.lineTo(comparePoint.x, comparePoint.y);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawScatter(view) {
  const scores = pairScores();
  const humans = scores.map((item) => item.human);
  const cosines = scores.map((item) => item.score);
  const r = pearson(humans, cosines);
  const box = view.scatter;

  ctx.save();
  ctx.fillStyle = "rgba(10, 12, 15, 0.72)";
  ctx.strokeStyle = "rgba(242, 240, 235, 0.14)";
  ctx.beginPath();
  ctx.roundRect(box.x, box.y, box.width, box.height, 6);
  ctx.fill();
  ctx.stroke();

  const pad = 34;
  const left = box.x + pad;
  const right = box.x + box.width - 16;
  const bottom = box.y + box.height - pad;
  const top = box.y + 18;

  ctx.strokeStyle = "rgba(242, 240, 235, 0.28)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(left, top);
  ctx.lineTo(left, bottom);
  ctx.lineTo(right, bottom);
  ctx.stroke();

  ctx.fillStyle = "rgba(173, 182, 187, 0.9)";
  ctx.font = "12px ui-sans-serif, system-ui";
  ctx.fillText("human", right - 46, bottom + 22);
  ctx.fillText("cos", left - 24, top + 4);
  ctx.fillText(`r = ${r.toFixed(3)}`, left + 8, top + 18);

  scores.forEach((item) => {
    const x = left + item.human * (right - left);
    const y = bottom - item.score * (bottom - top);
    const highlight = item.a === state.query || item.b === state.query;
    ctx.fillStyle = highlight ? "#efc45f" : "rgba(104, 215, 209, 0.78)";
    ctx.beginPath();
    ctx.arc(x, y, highlight ? 5 : 4, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.strokeStyle = "rgba(145, 212, 125, 0.72)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(left, bottom);
  ctx.lineTo(right, top);
  ctx.stroke();
  ctx.restore();

  return r;
}

function drawFormulaPanel(view) {
  const x = 22;
  const y = view.height - 172;
  const width = Math.min(420, view.vector.width - 44);
  const { query, compare } = currentVectors();
  const cosValue = cosine(query, compare);
  const distValue = distance(query, compare);
  const lines = [
    `a dot b = ${dot(query, compare).toFixed(3)}`,
    `cos theta = (a dot b) / (|a||b|) = ${cosValue.toFixed(3)}`,
    `L2 distance = sqrt(sum((a_i - b_i)^2)) = ${distValue.toFixed(3)}`,
    "벡터 크기가 변해도 방향이 같으면 cos theta는 유지된다.",
  ];

  ctx.save();
  ctx.fillStyle = "rgba(10, 12, 15, 0.74)";
  ctx.strokeStyle = "rgba(242, 240, 235, 0.14)";
  ctx.beginPath();
  ctx.roundRect(x, y, width, 126, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "rgba(173, 182, 187, 0.96)";
  ctx.font = "12px ui-sans-serif, system-ui";
  lines.forEach((line, index) => {
    ctx.fillText(line, x + 14, y + 24 + index * 24);
  });
  ctx.restore();
}

function draw() {
  const view = viewport();
  drawBackground(view);
  drawAxes(view);
  drawWords(view);
  drawCurrentVectors(view);
  const r = drawScatter(view);
  drawFormulaPanel(view);
  return r;
}

function renderRankList(target, results) {
  target.innerHTML = "";
  results.forEach((result) => {
    const li = document.createElement("li");
    li.innerHTML = `<strong>${result.word}</strong> <span>${result.score.toFixed(3)}</span>`;
    target.append(li);
  });
}

function renderPairTable() {
  pairTable.innerHTML = "";
  pairScores().forEach((item) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${item.a} - ${item.b}</td>
      <td>${item.relation}</td>
      <td>${item.human.toFixed(2)}</td>
      <td>${item.score.toFixed(3)}</td>
    `;
    pairTable.append(tr);
  });
}

function updateMetrics(r) {
  const { query, compare } = currentVectors();
  const cosValue = cosine(query, compare);
  const distValue = distance(query, compare);
  const keywordValue = commonCharScore(state.query, state.compare);

  scaleValue.textContent = `${state.scale.toFixed(2)}x`;
  cosReadout.textContent = `cos theta = ${cosValue.toFixed(3)}`;
  distanceReadout.textContent = `L2 distance = ${distValue.toFixed(3)}`;
  corrReadout.textContent = `r = ${r.toFixed(3)}`;
  cosMetric.textContent = `${cosValue.toFixed(3)} (theta ${(Math.acos(clamp(cosValue, -1, 1)) * 180 / Math.PI).toFixed(1)} deg)`;
  distanceMetric.textContent = distValue.toFixed(3);
  keywordMetric.textContent = keywordValue.toFixed(3);
  corrMetric.textContent = r.toFixed(3);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function render() {
  const r = draw();
  updateMetrics(r);
  renderRankList(semanticResults, rankByCosine());
  renderRankList(keywordResults, rankByKeyword());
}

function fillSelects() {
  words.forEach((item) => {
    const queryOption = document.createElement("option");
    queryOption.value = item.word;
    queryOption.textContent = item.word;
    queryWord.append(queryOption);

    const compareOption = document.createElement("option");
    compareOption.value = item.word;
    compareOption.textContent = item.word;
    compareWord.append(compareOption);
  });

  queryWord.value = state.query;
  compareWord.value = state.compare;
}

queryWord.addEventListener("change", () => {
  state.query = queryWord.value;
  if (state.compare === state.query) {
    state.compare = words.find((item) => item.word !== state.query).word;
    compareWord.value = state.compare;
  }
  render();
});

compareWord.addEventListener("change", () => {
  state.compare = compareWord.value;
  render();
});

scaleVector.addEventListener("input", () => {
  state.scale = Number(scaleVector.value);
  render();
});

resetButton.addEventListener("click", () => {
  state.query = "사과";
  state.compare = "포도";
  state.scale = 1;
  queryWord.value = state.query;
  compareWord.value = state.compare;
  scaleVector.value = String(state.scale);
  render();
});

demoButton.addEventListener("click", () => {
  state.query = "사과";
  state.compare = "모래사장";
  state.scale = 2.4;
  queryWord.value = state.query;
  compareWord.value = state.compare;
  scaleVector.value = String(state.scale);
  render();
});

window.addEventListener("resize", () => {
  resizeCanvas();
  render();
});

fillSelects();
resizeCanvas();
renderPairTable();
render();
