// ===== レイアウト & DOM 参照 =====
const width = 350;
const height = 100;
const margin = { top: 10, right: 20, bottom: 20, left: 30 };

const chartsRoot = d3.select("#charts");      // チャートを入れるラッパー
const selectEl   = d3.select("#date-option"); // 期間セレクト

// ===== 日付パーサー (YYYYMMDD -> Date) =====
function parseYmd(ymd) {
  const s = String(ymd);
  const y = +s.slice(0, 4);
  const m = +s.slice(4, 6) - 1;  // 0-based month
  const d = +s.slice(6, 8);
  return new Date(y, m, d);
}

// ===== ツールチップ（1回だけ生成）=====
const tooltip = d3.select("body")
  .append("div")
  .attr("class", "tooltip")
  .style("position", "absolute")
  .style("opacity", 0); // 初期は非表示（CSS側でやってもOK）

// ===== CSS セレクタ用に文字列を安全化 =====
function cssSafe(s) {
  return String(s).replace(/[^\w-]/g, "_");
}

// ===== スケール生成 =====
function createScales(monthlySales) {
  const minDate = parseYmd(monthlySales[0].month);
  const maxDate = parseYmd(monthlySales[monthlySales.length - 1].month);

  const x = d3.scaleTime()
    .domain([minDate, maxDate])
    .range([margin.left + 5, width - margin.right]);

  const y = d3.scaleLinear()
    .domain([0, d3.max(monthlySales, d => d.sales)])
    .nice()
    .range([height - margin.bottom, margin.top]);

  return { x, y };
}

// ===== 折れ線ジェネレータ =====
function lineGen(x, y) {
  return d3.line()
    .x(d => x(parseYmd(d.month)))
    .y(d => y(d.sales))
    .curve(d3.curveLinear);
}

// ===== 見出し（カテゴリ名）=====
function appendHeader(container, category) {
  container.append("h1").text(`${category} Sales (2013)`);
}

// ===== SVG の骨組み生成 =====
function appendSvg(container, category) {
  const safe = cssSafe(category);

  const svg = container.append("svg")
    .attr("id", `svg-${safe}`)
    .attr("viewBox", `0 0 ${width} ${height}`)
    .attr("preserveAspectRatio", "xMidYMid meet");

  // 軸用 <g>
  svg.append("g")
    .attr("class", "y-axis")
    .attr("transform", `translate(${margin.left},0)`);

  svg.append("g")
    .attr("class", "x-axis")
    .attr("transform", `translate(0,${height - margin.bottom})`);

  // 折れ線 path
  svg.append("path")
    .attr("class", `path-line path-${safe}`)
    .attr("fill", "none")
    .attr("stroke", "purple")
    .attr("stroke-width", 2);

  // 点用のグループ
  svg.append("g")
    .attr("class", `points points-${safe}`);

  return svg;
}

// ===== 点（circle）の更新（ツールチップ付き + アニメーション）=====
function updatePoints(svg, ds, x, y) {
  const safe = cssSafe(ds.category);
  const pointsGroup = svg.select(`.points-${safe}`);

  // key に month を使うと join が安定する
  const circles = pointsGroup
    .selectAll("circle")
    .data(ds.monthlySales, d => d.month);

  const circlesEnter = circles.enter()
    .append("circle")
    .attr("r", 4)
    .attr("fill", "#666666")
    // まずは現在位置 or 初期位置をセット
    .attr("cx", d => x(parseYmd(d.month)))
    .attr("cy", d => y(d.sales))
    // ツールチップイベント
    .on("pointerover", (event, d) => {
      tooltip
        .style("opacity", 0.9)
        .html(`<strong>Sales $${d.sales}K</strong>`)
        .style("left", event.pageX + "px")
        .style("top", (event.pageY - 28) + "px");
    })
    .on("pointerout", () => {
      tooltip
        .transition()
        .duration(300)
        .style("opacity", 0);
    })
    .on("pointermove", (event) => {
      tooltip
        .style("left", event.pageX + "px")
        .style("top", (event.pageY - 28) + "px");
    });

  circles.exit().remove();

  // 既存 + enter をまとめてアニメーション
  circles.merge(circlesEnter)
    .transition()
    .duration(500)
    .ease(d3.easeLinear)
    .attr("cx", d => x(parseYmd(d.month)))
    .attr("cy", d => y(d.sales));
}

// ===== チャート更新（軸・線・点）=====
function updateChart(svg, ds) {
  const { x, y } = createScales(ds.monthlySales);

  const xAxis = d3.axisBottom(x)
    .tickFormat(d3.timeFormat("%b"))
    .ticks(Math.max(2, ds.monthlySales.length - 1));

  const yAxis = d3.axisLeft(y).ticks(4);

  svg.select(".x-axis").call(xAxis);
  svg.select(".y-axis").call(yAxis);

  const safe = cssSafe(ds.category);
  const path = svg.select(`.path-${safe}`);
  const line = lineGen(x, y);

  // 線をアニメーション付きで更新
  path
    .transition()
    .duration(500)
    .ease(d3.easeLinear)
    .attr("d", line(ds.monthlySales));

  // 点もアニメーション付きで更新
  updatePoints(svg, ds, x, y);
}

// ===== 初期描画（カテゴリごとに 1 回だけ呼ぶ）=====
function buildChart(container, ds) {
  appendHeader(container, ds.category);
  const svg = appendSvg(container, ds.category);
  updateChart(svg, ds); // 初回描画も updateChart に任せる
}

// ===== データ取得 & イベント設定 =====
const DATA_URL =
  "https://api.github.com/repos/bsullins/d3js-resources/contents/monthlySalesbyCategoryMultiple.json";

// オリジナルデータを保持（非破壊で subset を作るため）
let originalContents = [];

d3.json(DATA_URL)
  .then((apiData) => {
    const decoded = JSON.parse(atob(apiData.content));
    originalContents = decoded.contents;

    // 初期描画：カテゴリごとにチャートを作る
    originalContents.forEach((ds) => {
      const wrapper = chartsRoot.append("div").attr("class", "chart");
      buildChart(wrapper, ds);
    });

    // 期間セレクト変更時の更新
    selectEl.on("change", () => {
      const sel = +selectEl.node().value; // 12 / 6 / 3

      originalContents.forEach((orig) => {
        // オリジナルから末尾 sel 件だけを取り出してサブセットを作る
        const sub = {
          category: orig.category,
          monthlySales: orig.monthlySales.slice(-sel),
        };

        const svg = d3.select(`#svg-${cssSafe(orig.category)}`);
        updateChart(svg, sub);
      });
    });
  })
  .catch((err) => {
    console.error("Failed to fetch data:", err);
  });
