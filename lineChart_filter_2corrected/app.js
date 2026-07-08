// ---- サイズ設定（レスポンシブ用に viewBox を使う）----
const width = 350;
const height = 100;
const margin = { top: 10, right: 20, bottom: 20, left: 30 };

// DOM 参照
const chartsRoot = d3.select("#charts");
const selectEl = d3.select("#date-option");

// 文字列 "YYYYMMDD" -> Date
function parseYmd(ymd) {
  const s = String(ymd);
  const y = +s.slice(0, 4);
  const m = +s.slice(4, 6) - 1; // 0-based
  const d = +s.slice(6, 8);
  return new Date(y, m, d);
}

// スケールと軸（データごとに更新）
function createScales(monthlySales) {
  const minDate = parseYmd(monthlySales[0].month);
  const maxDate = parseYmd(monthlySales[monthlySales.length - 1].month);

  const x = d3
    .scaleTime()
    .domain([minDate, maxDate])
    .range([margin.left + 5, width - margin.right]);

  const y = d3
    .scaleLinear()
    .domain([0, d3.max(monthlySales, (d) => d.sales)])
    .nice()
    .range([height - margin.bottom, margin.top]);

  return { x, y };
}

// 折れ線ジェネレータ
function lineGen(x, y) {
  return d3
    .line()
    .x((d) => x(parseYmd(d.month)))
    .y((d) => y(d.sales))
    .curve(d3.curveLinear);
}

// 見出し（カテゴリ名）
function appendHeader(container, category) {
  container.append("h1").text(`${category} Sales (2013)`);
}

// SVG の骨組みを作る
function appendSvg(container, category) {
  const svg = container
    .append("svg")
    .attr("id", `svg-${cssSafe(category)}`)
    .attr("viewBox", `0 0 ${width} ${height}`)
    .attr("preserveAspectRatio", "xMidyMid meet");

  // 軸用の <g>
  svg.append("g").attr("class", "y-axis").attr("transform", `translate(${margin.left},0)`);
  svg
    .append("g")
    .attr("class", "x-axis")
    .attr("transform", `translate(0,${height - margin.bottom})`);

  // 折れ線 path
  svg.append("path").attr("class", `path-line path-${cssSafe(category)}`);

  return svg;
}

// 初期描画
function buildChart(container, ds) {
  appendHeader(container, ds.category);
  const svg = appendSvg(container, ds.category);
  updateChart(svg, ds); // 初回描画
}

// 更新描画（スケール・軸・線をアップデート）
function updateChart(svg, ds) {
  const { x, y } = createScales(ds.monthlySales);

  const xAxis = d3.axisBottom(x).tickFormat(d3.timeFormat("%b"))
    // 元コードは「データ長 - 1」に合わせて Tick 数を調整
    .ticks(Math.max(2, ds.monthlySales.length - 1));

  const yAxis = d3.axisLeft(y).ticks(4);

  svg.select(".x-axis").call(xAxis);
  svg.select(".y-axis").call(yAxis);

  const path = svg.select(`.path-${cssSafe(ds.category)}`);
  path.attr("d", lineGen(x, y)(ds.monthlySales));
}

// CSS セレクタ用にカテゴリー名を安全化
function cssSafe(s) {
  return String(s).replace(/[^\w-]/g, "_");
}

// ---- データ取得（GitHub API; Base64 をデコード）----
const DATA_URL =
  "https://api.github.com/repos/bsullins/d3js-resources/contents/monthlySalesbyCategoryMultiple.json";

// オリジナルデータを保持（フィルタで毎回再構築できるように）
let originalContents = []; // [{ category, monthlySales: [...] }, ...]

// 初期化
d3.json(DATA_URL).then((apiData) => {
  const decoded = JSON.parse(atob(apiData.content)); // window.atob と同じ
  originalContents = decoded.contents;

  // 初期描画：カテゴリごとにチャートを作る
  originalContents.forEach((ds) => {
    const wrapper = chartsRoot.append("div").attr("class", "chart");
    buildChart(wrapper, ds);
  });

  // セレクト変更で更新
  selectEl.on("change", () => {
    const sel = +selectEl.node().value; // 12/6/3
    // 毎回オリジナルからスライスして破壊的変更を避ける
    originalContents.forEach((orig) => {
      const sub = {
        category: orig.category,
        monthlySales: orig.monthlySales.slice(-sel), // 末尾から sel 件
      };
      const svg = d3.select(`#svg-${cssSafe(orig.category)}`);
      updateChart(svg, sub);
    });
  });
}).catch((err) => {
  console.error("Failed to fetch data:", err);
});
