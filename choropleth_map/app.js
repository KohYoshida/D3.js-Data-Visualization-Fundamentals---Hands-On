// 幅と高さ
const width = 500;
const height = 300;

// My Geodata Convert is a good way to make a dataset

// 地図の投影法
const projection = d3.geoAlbersUsa()
  .translate([width / 2, height / 2])
  .scale(500);

// パスジェネレータ
const path = d3.geoPath().projection(projection);

// カラースケール
const color = d3.scaleLinear()
  .range([
    "rgb(255,247,236)",
    "rgb(254,232,200)",
    "rgb(253,212,158)",
    "rgb(253,187,132)",
    "rgb(252,141,89)",
    "rgb(239,101,72)",
    "rgb(215,48,31)",
    "rgb(153,0,0)"
  ]);
// this palette is copied and paseted from "Color Brewer," a free online app

// SVG 要素を作成
const svg = d3
  .select("#map-container")
  .append("svg")
  .attr("width", width)
  .attr("height", height);

// CSV と GeoJSON を並行して読み込む（v7 は Promise ベース）
Promise.all([
  // CSV: state と sales を明示的に数値変換
  d3.csv("state-sales.csv", d => ({
    state: d.state,
    sales: +d.sales
  })),
  d3.json("us.json")
])
  .then(([data, json]) => {
    // カラースケールの入力ドメイン設定
    const maxSales = d3.max(data, d => d.sales);
    color.domain([0, maxSales]);

    // 州名 → 売上 の Map を作成してマージしやすくする
    const salesByState = new Map(data.map(d => [d.state, d.sales]));

    // GeoJSON に値をマージ
    json.features.forEach(feature => {
      const stateName = feature.properties.NAME;
      const value = salesByState.get(stateName);
      if (value != null) {
        feature.properties.value = value;
      }
    });

    // パスをバインドして塗り分け
    svg
      .selectAll("path")
      .data(json.features)
      .join("path") // v3 の enter().append() + exit().remove() → v7 では join() が基本
      .attr("d", path)
      .attr("class", "state")
      .attr("fill", d => {
        const value = d.properties.value;
        return value != null ? color(value) : "#ccc"; // "#ffffff" if you want white out no value areas 
      });
  })
  .catch(err => {
    console.error("データ読み込みエラー:", err);
  });
