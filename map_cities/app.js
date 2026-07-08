// 幅と高さ
const width = 500;
const height = 300;

// 投影法（v3: d3.geo.albersUsa → v7: d3.geoAlbersUsa）
const projection = d3.geoAlbersUsa()
  .translate([width / 2, height / 2])
  .scale(500);

// パスジェネレータ（v3: d3.geo.path → v7: d3.geoPath）
const path = d3.geoPath().projection(projection);

// SVG 作成
const svg = d3
  .select("#map-container")
  .append("svg")
  .attr("width", width)
  .attr("height", height);

// GeoJSON と CSV を並行して読み込み
Promise.all([
  d3.json("us.json"),
  d3.csv("sales-by-city.csv", d => ({
    // CSV の列名に合わせて調整してください
    city: d.city,          // 任意：都市名があれば
    lon: +d.lon,
    lat: +d.lat,
    sales: +d.sales
  }))
])
  .then(([json, data]) => {
    // 地図描画
    svg
      .selectAll("path")
      .data(json.features)
      .join("path") // v7 では enter/exit を join に統一
      .attr("d", path)
      .attr("class", "state")
      .attr("fill", "#666666");

    // 都市（サークル）描画
    svg
      .selectAll("circle")
      .data(data)
      .join("circle")
      .attr("class", "city-dot")
      .attr("cx", d => {
        const projected = projection([d.lon, d.lat]);
        return projected ? projected[0] : -9999; // 範囲外なら画面外へ
      })
      .attr("cy", d => {
        const projected = projection([d.lon, d.lat]);
        return projected ? projected[1] : -9999;
      })
      .attr("r", d => Math.sqrt(d.sales * 0.0001))
      .attr("fill", "red")
      .attr("fill-opacity", 0.7);
  })
  .catch(err => {
    console.error("データ読み込みエラー:", err);
  });
