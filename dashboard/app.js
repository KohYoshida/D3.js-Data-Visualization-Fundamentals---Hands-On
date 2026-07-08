// =====================
// 共通ユーティリティ
// =====================

// 売上・利益のフォーマット（k, M など SI 接頭辞つき）
function formatSales(value) {
  const f = d3.formatPrefix(",.0", value); // v7 の formatPrefix はフォーマッタを返す
  return f(value);
}

function compareNums(a, b) {
  return a - b;
}

// =====================
// 上段バーグラフ＋凡例
// =====================

function buildBar(data) {
  const margin = { top: 20, right: 30, bottom: 30, left: 40 };
  const width = 800 - margin.left - margin.right;
  const height = 200 - margin.top - margin.bottom;

  const svg = d3
    .select("#barChart")
    .attr("width", width + margin.left + margin.right)
    .attr("height", height + margin.top + margin.bottom)
    .append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`);

  // スケール
  const x = d3
    .scaleBand()
    .domain(data.map(d => d.month))
    .range([0, width])
    .padding(0.1);

  const y = d3
    .scaleLinear()
    .domain([0, d3.max(data, d => d.sales)])
    .nice()
    .range([height, 0]);

  // 軸
  const xAxis = d3.axisBottom(x);
  const yAxis = d3
    .axisLeft(y)
    .ticks(3)
    .tickFormat(d3.format("s"));

  svg
    .append("g")
    .attr("class", "x-axis")
    .attr("transform", `translate(0,${height})`)
    .call(xAxis);

  svg
    .append("g")
    .attr("class", "y-axis")
    .call(yAxis);

  // 利益で色分け
  const minProfit = d3.min(data, d => d.profit);
  const maxProfit = d3.max(data, d => d.profit);

  const color = d3
    .scaleQuantize()
    .domain([minProfit, maxProfit])
    .range([
      "rgb(202,0,32)",
      "rgb(244,165,130)",
      "rgb(186,186,186)",
      "rgb(64,64,64)"
    ]);

  // ツールチップ
  const barTooltip = d3
    .select("body")
    .append("div")
    .attr("class", "tooltip")
    .style("opacity", 0);

  const formatRatio = d3.format("%");

  svg
    .selectAll("rect.bar")
    .data(data)
    .enter()
    .append("rect")
    .attr("class", "bar")
    .attr("x", d => x(d.month))
    .attr("y", d => y(d.sales))
    .attr("width", x.bandwidth())
    .attr("height", d => height - y(d.sales))
    .attr("fill", d => color(d.profit))
    .on("mouseover", (event, d) => {
      barTooltip
        .transition()
        .duration(500)
        .style("opacity", 0.9);

      let tip = `<strong>Sales:</strong> $${formatSales(d.sales)}<br/>`;
      tip += `<strong>Profit:</strong> $${formatSales(d.profit)}<br/>`;
      tip += `<strong>Ratio:</strong> ${formatRatio(d.profit / d.sales)}<br/>`;

      barTooltip
        .html(tip)
        .style("left", `${event.pageX}px`)
        .style("top", `${event.pageY - 28}px`);
    })
    .on("mouseout", () => {
      barTooltip
        .transition()
        .duration(500)
        .style("opacity", 0);
    });
}

function buildLegend(data) {
  const svg = d3
    .select("#barChartLegend")
    .attr("width", 220)
    .attr("height", 60);

  const minProfit = d3.min(data, d => d.profit);
  const maxProfit = d3.max(data, d => d.profit);

  const color = d3
    .scaleQuantize()
    .domain([minProfit, maxProfit])
    .range([
      "rgb(202,0,32)",
      "rgb(244,165,130)",
      "rgb(186,186,186)",
      "rgb(64,64,64)"
    ]);

  // 凡例用データ（利益値をソート）
  const barLegendData = [];
  data.forEach(d => {
    const val = +d.profit;
    if (!Number.isNaN(val)) barLegendData.push(val);
  });
  barLegendData.sort((a, b) => a - b);

  const legendWidth = 200;
  const legendHeight = 10;
  const legendX = 10;
  const legendY = 25;
  const step = legendWidth / barLegendData.length;

  // 見出し
  svg
    .append("text")
    .attr("x", legendX)
    .attr("y", 15)
    .attr("class", "profitLabel")
    .text("Profit");

  // カラーの帯
  svg
    .selectAll("rect.barChartLegend")
    .data(barLegendData)
    .enter()
    .append("rect")
    .attr("class", "barChartLegend")
    .attr("x", (d, i) => legendX + i * step)
    .attr("y", legendY)
    .attr("width", step)
    .attr("height", legendHeight)
    .attr("fill", d => color(d));

  // 最小値・最大値ラベル
  const extent = [barLegendData[0], barLegendData[barLegendData.length - 1]];

  svg
    .selectAll("text.profitLegend")
    .data(extent)
    .enter()
    .append("text")
    .attr("class", "profitLegend")
    .attr("x", (d, i) => legendX + i * legendWidth)
    .attr("y", legendY + legendHeight + 15)
    .attr("font-size", "12px")
    .attr("font-family", "sans-serif")
    .text(d => formatSales(d));
}

// =====================
// 左下スパークライン
// =====================

function buildLine(ds) {
  const margin = { top: 20, right: 30, bottom: 30, left: 40 };
  const width = 400 - margin.left - margin.right;
  const height = 100 - margin.top - margin.bottom;

  const xScale = d3
    .scaleLinear()
    .domain(d3.extent(ds.monthlySales, d => d.month))
    .range([0, width])
    .nice();

  const yScale = d3
    .scaleLinear()
    .domain([0, d3.max(ds.monthlySales, d => d.sales)])
    .range([height, 0])
    .nice();

  const lineFun = d3
    .line()
    .x(d => xScale(d.month))
    .y(d => yScale(d.sales))
    .curve(d3.curveLinear);

  const svg = d3
    .select("#bottomLeft")
    .append("svg")
    .attr("width", width)
    .attr("height", height);

  svg
    .append("path")
    .datum(ds.monthlySales)
    .attr("d", lineFun)
    .attr("stroke", "#666666")
    .attr("stroke-width", 2)
    .attr("fill", "none");
}

function showHeader(ds) {
  d3
    .select("#bottomLeft")
    .append("h2")
    .text(`${ds.category} Sales Trend (2013)`);
}

// =====================
// 右下地図
// =====================

function buildMap() {
  const margin = { top: 20, right: 30, bottom: 30, left: 40 };
  const width = 400 - margin.left - margin.right;
  const height = 400 - margin.top - margin.bottom;

  const projection = d3
    .geoAlbersUsa()
    .translate([width / 2 + 10, height / 2 - 80])
    .scale(height + 50);

  const path = d3.geoPath().projection(projection);

  const color = d3
    .scaleLinear()
    .range([
      "rgb(229,245,224)",
      "rgb(199,233,192)",
      "rgb(161,217,155)",
      "rgb(116,196,118)",
      "rgb(65,171,93)",
      "rgb(35,139,69)",
      "rgb(0,90,50)"
    ]);

  const svg = d3
    .select("#bottomRight")
    .append("svg")
    .attr("width", width)
    .attr("height", height);

  // CSV と GeoJSON を並行読み込み
  Promise.all([
    d3.csv("2013-state-sales.csv", d => ({
      state: d.state,
      sales: +d.sales
    })),
    d3.json("us.json")
  ])
    .then(([stateData, usJson]) => {
      // カラーの domain
      color.domain([0, d3.max(stateData, d => d.sales)]);

      // 州名→売上の Map
      const salesByState = new Map(
        stateData.map(d => [d.state, d.sales])
      );

      // GeoJSON に値を埋め込む
      usJson.features.forEach(f => {
        const value = salesByState.get(f.properties.NAME);
        f.properties.value = value;
      });

      // ツールチップ
      const mapTooltip = d3
        .select("body")
        .append("div")
        .attr("class", "tooltip")
        .attr("id", "mapTooltip")
        .style("opacity", 0);

      // 地図本体
      svg
        .selectAll("path.state")
        .data(usJson.features)
        .enter()
        .append("path")
        .attr("class", "state")
        .attr("d", path)
        .attr("fill", d => {
          const value = d.properties.value;
          return value ? color(value) : "#fff";
        })
        .on("mouseover", (event, d) => {
          mapTooltip
            .transition()
            .duration(500)
            .style("opacity", 0.9);

          let tip = `<strong>${d.properties.NAME}</strong><br/>`;
          tip += `<strong>Sales:</strong> $${formatSales(
            d.properties.value || 0
          )}<br/>`;

          mapTooltip
            .html(tip)
            .style("left", `${event.pageX}px`)
            .style("top", `${event.pageY - 28}px`);
        })
        .on("mouseout", () => {
          mapTooltip
            .transition()
            .duration(500)
            .style("opacity", 0);
        });

      // 凡例用データ
      const legendData = [];
      usJson.features.forEach(f => {
        const val = +f.properties.value;
        if (!Number.isNaN(val)) legendData.push(val);
      });
      legendData.sort((a, b) => a - b);

      const legendY = height - 140;
      const legendHeight = 10;
      const step = width / legendData.length;

      // カラーレジェンド
      svg
        .selectAll("rect.mapLegend")
        .data(legendData)
        .enter()
        .append("rect")
        .attr("class", "mapLegend")
        .attr("x", (d, i) => i * step)
        .attr("y", legendY)
        .attr("width", step)
        .attr("height", legendHeight)
        .attr("fill", d => color(d));

      // 最小値・最大値ラベル
      const extent = [legendData[0], legendData[legendData.length - 1]];

      svg
        .selectAll("text.mapLegendLabel")
        .data(extent)
        .enter()
        .append("text")
        .attr("class", "mapLegendLabel")
        .attr("x", (d, i) => (width - margin.left / 2) * i)
        .attr("y", legendY - 10)
        .attr("font-size", "12px")
        .attr("font-family", "sans-serif")
        .text(d => formatSales(d));
    })
    .catch(error => {
      console.error("Error loading map data:", error);
    });
}

// =====================
// 初期処理
// =====================

(function init() {
  // 上のバーグラフ＋凡例
  d3
    .csv("2013-monthly-sales.csv", d => ({
      month: d.month,
      sales: +d.sales,
      profit: +d.profit
    }))
    .then(data => {
      buildLegend(data);
      buildBar(data);
    })
    .catch(error => {
      console.error("Error loading monthly sales:", error);
    });

  // 左下スパークライン
  d3
    .json("2013-category-sales.json")
    .then(data => {
      data.contents.forEach(ds => {
        // 月と売上を数値化
        ds.monthlySales.forEach(d => {
          d.month = +d.month;
          d.sales = +d.sales;
        });
        showHeader(ds);
        buildLine(ds);
      });
    })
    .catch(error => {
      console.error("Error loading category sales:", error);
    });

  // 右下地図
  buildMap();
})();
