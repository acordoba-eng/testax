/**
 * PAE Sprint Review — Gráficos interactivos (Apache ECharts)
 * Tablero de grado de avance: Distribución CH/OH + Cobertura por Yacimiento
 */
(function () {
  "use strict";

  // Esperar a que ECharts cargue
  function initCharts() {
    if (typeof echarts === "undefined") {
      setTimeout(initCharts, 200);
      return;
    }

    initPieChart();
    initCoberturaChart();

    // Responsividad
    window.addEventListener("resize", () => {
      const pie = echarts.getInstanceByDom(document.getElementById("chart-pie-ch-oh"));
      const bar = echarts.getInstanceByDom(document.getElementById("chart-cobertura"));
      if (pie) pie.resize();
      if (bar) bar.resize();
    });
  }

  function initPieChart() {
    const dom = document.getElementById("chart-pie-ch-oh");
    if (!dom) return;
    const chart = echarts.init(dom, null, { renderer: "canvas" });

    const option = {
      backgroundColor: "transparent",
      tooltip: {
        trigger: "item",
        formatter: "{b}: {c} ({d}%)",
        backgroundColor: "rgba(10, 22, 40, 0.92)",
        borderColor: "rgba(125, 211, 252, 0.3)",
        textStyle: { color: "#eaf6ff", fontSize: 12 }
      },
      legend: {
        bottom: 8,
        left: "center",
        textStyle: { color: "#94a8b8", fontSize: 11 },
        itemWidth: 12,
        itemHeight: 12
      },
      toolbox: {
        right: 8,
        top: 4,
        feature: {
          saveAsImage: { title: "Guardar", pixelRatio: 2 }
        },
        iconStyle: { borderColor: "#7B7B7B" }
      },
      series: [{
        name: "Distribución CH vs OH",
        type: "pie",
        radius: ["42%", "72%"],
        center: ["50%", "45%"],
        avoidLabelOverlap: true,
        itemStyle: {
          borderRadius: 6,
          borderColor: "rgba(10, 22, 40, 0.8)",
          borderWidth: 2
        },
        label: {
          show: true,
          formatter: "{b}\n{c} ({d}%)",
          color: "#dceeff",
          fontSize: 11
        },
        emphasis: {
          label: { show: true, fontSize: 13, fontWeight: "bold" },
          itemStyle: { shadowBlur: 10, shadowOffsetX: 0, shadowColor: "rgba(0, 0, 0, 0.3)" }
        },
        data: [
          { value: 3847, name: "Case Hole (CH)", itemStyle: { color: "#003366" } },
          { value: 5244, name: "Open Hole (OH)", itemStyle: { color: "#00A651" } },
          { value: 52, name: "Otro", itemStyle: { color: "#7B7B7B" } }
        ]
      }]
    };

    chart.setOption(option);
  }

  function initCoberturaChart() {
    const dom = document.getElementById("chart-cobertura");
    if (!dom) return;
    const chart = echarts.init(dom, null, { renderer: "canvas" });

    // Datos de cobertura por yacimiento (del gráfico real)
    const yacimientos = [
      "Valle Hermoso", "Zorro", "Tres Picos", "Valle Martín", "Bayo",
      "Pampa", "Mariana", "Cañadón Grande", "Cañadón Pedro",
      "Escorial", "Anticlinal Grande", "Jorge", "El Triángulo",
      "Las Flores", "Cerro Dragón", "Oriental", "Anticlinal Funes",
      "Choike", "Cerro Tortuga"
    ];

    const pozosConLAS = [3193, 2821, 845, 733, 473, 123, 93, 37, 33, 28, 27, 23, 22, 20, 20, 19, 13, 12, 11];
    const pozosSinLAS = [25, 30, 15, 5, 1, 85, 6, 540, 130, 340, 150, 132, 136, 190, 650, 500, 50, 40, 290];
    const cobertura = pozosConLAS.map((v, i) => Math.round((v / (v + pozosSinLAS[i])) * 1000) / 10);

    const option = {
      backgroundColor: "transparent",
      tooltip: {
        trigger: "axis",
        backgroundColor: "rgba(10, 22, 40, 0.92)",
        borderColor: "rgba(125, 211, 252, 0.3)",
        textStyle: { color: "#eaf6ff", fontSize: 12 },
        axisPointer: { type: "shadow" }
      },
      legend: {
        top: 4,
        right: 80,
        textStyle: { color: "#94a8b8", fontSize: 11 },
        itemWidth: 12,
        itemHeight: 12
      },
      toolbox: {
        right: 8,
        top: 4,
        feature: {
          saveAsImage: { title: "Guardar", pixelRatio: 2 }
        },
        iconStyle: { borderColor: "#7B7B7B" }
      },
      grid: {
        left: 50,
        right: 50,
        top: 50,
        bottom: 80,
        containLabel: true
      },
      dataZoom: [
        { type: "slider", bottom: 8, height: 20, borderColor: "rgba(125, 211, 252, 0.2)", fillerColor: "rgba(16, 185, 129, 0.15)" },
        { type: "inside" }
      ],
      xAxis: {
        type: "category",
        data: yacimientos,
        axisLabel: {
          color: "#7B7B7B",
          fontSize: 10,
          rotate: 35,
          interval: 0
        },
        axisLine: { lineStyle: { color: "rgba(125, 211, 252, 0.2)" } }
      },
      yAxis: [
        {
          type: "value",
          name: "Pozos",
          nameTextStyle: { color: "#94a8b8", fontSize: 11 },
          axisLabel: { color: "#7B7B7B", fontSize: 10 },
          splitLine: { lineStyle: { color: "rgba(125, 211, 252, 0.08)" } }
        },
        {
          type: "value",
          name: "% Cobertura",
          nameTextStyle: { color: "#94a8b8", fontSize: 11 },
          min: 0,
          max: 100,
          axisLabel: { color: "#7B7B7B", fontSize: 10, formatter: "{value}%" },
          splitLine: { show: false }
        }
      ],
      series: [
        {
          name: "Con .LAS",
          type: "bar",
          stack: "pozos",
          data: pozosConLAS,
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: "#00A651" },
              { offset: 1, color: "#4CBB17" }
            ]),
            borderRadius: [3, 3, 0, 0]
          }
        },
        {
          name: "Sin .LAS",
          type: "bar",
          stack: "pozos",
          data: pozosSinLAS,
          itemStyle: {
            color: "#B0B0B0",
            borderRadius: [3, 3, 0, 0]
          }
        },
        {
          name: "% Cobertura",
          type: "line",
          yAxisIndex: 1,
          data: cobertura,
          smooth: true,
          symbol: "circle",
          symbolSize: 6,
          lineStyle: { color: "#005B96", width: 2 },
          itemStyle: { color: "#005B96", borderColor: "#fff", borderWidth: 1 },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: "rgba(0, 91, 150, 0.25)" },
              { offset: 1, color: "rgba(0, 91, 150, 0.02)" }
            ])
          }
        }
      ]
    };

    chart.setOption(option);
  }

  // Iniciar cuando el DOM esté listo
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initCharts);
  } else {
    initCharts();
  }
})();


/**
 * Cronograma Gantt — ECharts
 */
(function () {
  "use strict";

  function initGantt() {
    if (typeof echarts === "undefined") {
      setTimeout(initGantt, 200);
      return;
    }

    const dom = document.getElementById("chart-gantt");
    if (!dom) return;
    const chart = echarts.init(dom, null, { renderer: "canvas" });

    // Tareas del cronograma (de abajo hacia arriba en el eje Y)
    const categories = [
      "Revisión Seguridad Prod",
      "Pasaje MDE a Prod",
      "Revisión Seguridad Test",
      "Pasaje MDE a Test",
      "Revisión Seguridad Dev",
      "Pruebas de usuario",
      "Ingesta Perfiles SharePoint → AWS",
      "Integración Maestro de Pozos",
      "Config. e Infraestructura",
      "Desarrollo aplicación MVP",
      "Desarrollo en Sandbox",
      "Relevamiento NQN",
      "Relevamiento GSJ",
      "Arquitectura de Solución"
    ];

    // Datos: [categoría_index, fecha_inicio, fecha_fin, responsable]
    const tasks = [
      { cat: 13, start: "2025-02-09", end: "2025-03-02", name: "Arquitectura de Solución", resp: "Nahuel", color: "#003366" },
      { cat: 12, start: "2025-02-09", end: "2025-03-09", name: "Relevamiento GSJ", resp: "Eliana", color: "#005B96" },
      { cat: 11, start: "2025-02-23", end: "2025-03-23", name: "Relevamiento NQN", resp: "Eliana", color: "#005B96" },
      { cat: 10, start: "2025-02-16", end: "2025-04-06", name: "Desarrollo en Sandbox", resp: "Angel/Colo", color: "#0080C6" },
      { cat: 9, start: "2025-03-16", end: "2025-07-13", name: "Desarrollo aplicación MVP", resp: "Iván", color: "#00A651" },
      { cat: 8, start: "2025-03-23", end: "2025-06-22", name: "Config. e Infraestructura", resp: "Nahuel", color: "#4CBB17" },
      { cat: 7, start: "2025-04-06", end: "2025-05-25", name: "Integración Maestro de Pozos", resp: "Iván/Nahuel", color: "#00A651" },
      { cat: 6, start: "2025-04-20", end: "2025-07-06", name: "Ingesta Perfiles SharePoint → AWS", resp: "Franco", color: "#4CBB17" },
      { cat: 5, start: "2025-05-18", end: "2025-06-29", name: "Pruebas de usuario", resp: "Axel", color: "#005B96" },
      { cat: 4, start: "2025-07-06", end: "2025-07-20", name: "Revisión Seguridad Dev", resp: "Equipo Dev", color: "#7B7B7B" },
      { cat: 3, start: "2025-07-20", end: "2025-08-03", name: "Pasaje MDE a Test", resp: "Nahuel/Eliana", color: "#4A4A4A" },
      { cat: 2, start: "2025-08-03", end: "2025-08-17", name: "Revisión Seguridad Test", resp: "Equipo Dev", color: "#7B7B7B" },
      { cat: 1, start: "2025-08-17", end: "2025-08-31", name: "Pasaje MDE a Prod", resp: "Nahuel/Eliana", color: "#4A4A4A" },
      { cat: 0, start: "2025-08-31", end: "2025-09-14", name: "Revisión Seguridad Prod", resp: "Seguridad Informática", color: "#7B7B7B" }
    ];

    const startDate = new Date("2025-02-01").getTime();
    const endDate = new Date("2025-09-21").getTime();

    function makeData() {
      return tasks.map((t) => ({
        name: t.name,
        value: [t.cat, new Date(t.start).getTime(), new Date(t.end).getTime(), t.resp],
        itemStyle: { color: t.color, borderRadius: 4 }
      }));
    }

    const option = {
      backgroundColor: "transparent",
      tooltip: {
        trigger: "item",
        backgroundColor: "rgba(10, 22, 40, 0.94)",
        borderColor: "rgba(125, 211, 252, 0.3)",
        textStyle: { color: "#eaf6ff", fontSize: 12 },
        formatter: function (params) {
          const v = params.value;
          const start = new Date(v[1]).toLocaleDateString("es-AR", { day: "2-digit", month: "short" });
          const end = new Date(v[2]).toLocaleDateString("es-AR", { day: "2-digit", month: "short" });
          return `<strong>${params.name}</strong><br/>` +
            `${start} → ${end}<br/>` +
            `<span style="color:#94a8b8">Responsable: ${v[3]}</span>`;
        }
      },
      toolbox: {
        right: 12,
        top: 8,
        feature: {
          saveAsImage: { title: "Guardar", pixelRatio: 2 }
        },
        iconStyle: { borderColor: "#7B7B7B" }
      },
      grid: {
        left: 12,
        right: 30,
        top: 20,
        bottom: 40,
        containLabel: true
      },
      dataZoom: [
        { type: "slider", xAxisIndex: 0, bottom: 6, height: 18, borderColor: "rgba(125, 211, 252, 0.2)", fillerColor: "rgba(16, 185, 129, 0.12)" },
        { type: "inside", xAxisIndex: 0 }
      ],
      xAxis: {
        type: "time",
        min: startDate,
        max: endDate,
        axisLabel: {
          color: "#7B7B7B",
          fontSize: 10,
          formatter: function (val) {
            const d = new Date(val);
            const months = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep"];
            return months[d.getMonth()];
          }
        },
        axisLine: { lineStyle: { color: "rgba(125, 211, 252, 0.2)" } },
        splitLine: { show: true, lineStyle: { color: "rgba(125, 211, 252, 0.06)" } }
      },
      yAxis: {
        type: "category",
        data: categories,
        inverse: true,
        axisLabel: { color: "#b4c7d6", fontSize: 11 },
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { show: true, lineStyle: { color: "rgba(125, 211, 252, 0.06)" } }
      },
      series: [{
        type: "custom",
        renderItem: function (params, api) {
          const catIndex = api.value(0);
          const startVal = api.coord([api.value(1), catIndex]);
          const endVal = api.coord([api.value(2), catIndex]);
          const height = api.size([0, 1])[1] * 0.55;

          const rectShape = echarts.graphic.clipRectByRect(
            { x: startVal[0], y: startVal[1] - height / 2, width: endVal[0] - startVal[0], height: height },
            { x: params.coordSys.x, y: params.coordSys.y, width: params.coordSys.width, height: params.coordSys.height }
          );

          return rectShape && {
            type: "rect",
            transition: ["shape"],
            shape: rectShape,
            style: api.style({ fill: api.visual("color") })
          };
        },
        encode: { x: [1, 2], y: 0 },
        data: makeData()
      }]
    };

    chart.setOption(option);

    window.addEventListener("resize", () => chart.resize());
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initGantt);
  } else {
    initGantt();
  }
})();


/* ---- Expand/collapse avance chart ---- */
(function() {
  const btn = document.getElementById("avance-expand-btn");
  if (!btn) return;
  const card = btn.closest(".screen-card--chart");
  if (!card) return;

  btn.addEventListener("click", function() {
    card.classList.toggle("is-fullscreen");
    btn.textContent = card.classList.contains("is-fullscreen") ? "✕" : "⛶";
    // Resize charts after expand
    setTimeout(function() {
      const pie = echarts.getInstanceByDom(document.getElementById("chart-pie-ch-oh"));
      const bar = echarts.getInstanceByDom(document.getElementById("chart-cobertura"));
      if (pie) pie.resize();
      if (bar) bar.resize();
    }, 100);
  });

  // ESC to close
  document.addEventListener("keydown", function(e) {
    if (e.key === "Escape" && card.classList.contains("is-fullscreen")) {
      card.classList.remove("is-fullscreen");
      btn.textContent = "⛶";
      setTimeout(function() {
        var pie = echarts.getInstanceByDom(document.getElementById("chart-pie-ch-oh"));
        var bar = echarts.getInstanceByDom(document.getElementById("chart-cobertura"));
        if (pie) pie.resize();
        if (bar) bar.resize();
      }, 100);
    }
  });
})();


/**
 * Orbit Chart — WellLog Hub como centro con proyectos satélite
 */
(function () {
  "use strict";

  function initOrbitChart() {
    if (typeof echarts === "undefined") {
      setTimeout(initOrbitChart, 200);
      return;
    }

    var dom = document.getElementById("chart-orbit");
    if (!dom) return;
    var chart = echarts.init(dom, null, { renderer: "canvas" });

    var satellites = [
      { name: "SOW", full: "Identificación de Oportunidades", color: "#f59e0b", status: "active", type: "Interpretados" },
      { name: "Asist. Mallas", full: "Diseño de mallas de desarrollo", color: "#f59e0b", status: "future", type: "Interpretados" },
      { name: "VCLAY", full: "Volumen de arcilla automático", color: "#10b981", status: "active", type: "Curvas raw" },
      { name: "Clasificadores", full: "Capas de interés multi-pozo (ML)", color: "#10b981", status: "planned", type: "Curvas raw" },
      { name: "Electrofacies", full: "Clasificación electrofacies ML", color: "#10b981", status: "planned", type: "Curvas raw" },
      { name: "Regionales", full: "Análisis por yacimiento/zona", color: "#10b981", status: "planned", type: "Curvas raw" },
      { name: "OpenWorks", full: "Integración OpenWorks / Petrel", color: "#10b981", status: "future", type: "Curvas raw" },
      { name: "Tableros", full: "Dashboards corporativos", color: "#10b981", status: "active", type: "Curvas raw" },
      { name: "Prov. NQN", full: "Entrega info oficial a Provincia", color: "#f59e0b", status: "future", type: "Interpretados" },
      { name: "SHMIN", full: "Pseudo-esfuerzo mínimo desde GR", color: "#10b981", status: "planned", type: "Curvas raw" },
      { name: "Wireline", full: "Asistente Open/Cased Hole", color: "#10b981", status: "active", type: "Curvas raw" }
    ];

    var angleStep = (2 * Math.PI) / satellites.length;
    var radius = 190;

    var nodes = [{
      name: "WellLog\nHub",
      x: 0, y: 0,
      symbolSize: 85,
      itemStyle: {
        color: "#6366f1",
        shadowBlur: 35,
        shadowColor: "rgba(99,102,241,0.6)",
        borderColor: "rgba(165,180,252,0.5)",
        borderWidth: 3
      },
      label: { show: true, color: "#fff", fontSize: 13, fontWeight: "bold", lineHeight: 17 }
    }];

    var links = [];

    satellites.forEach(function(sat, i) {
      var angle = angleStep * i - Math.PI / 2;
      var x = Math.cos(angle) * radius;
      var y = Math.sin(angle) * radius;
      var size = sat.status === "active" ? 46 : sat.status === "planned" ? 38 : 32;
      var op = sat.status === "future" ? 0.5 : sat.status === "planned" ? 0.7 : 1;

      nodes.push({
        name: sat.name,
        x: x, y: y,
        symbolSize: size,
        itemStyle: {
          color: sat.color,
          opacity: op,
          shadowBlur: sat.status === "active" ? 18 : 6,
          shadowColor: sat.color,
          borderColor: sat.color,
          borderWidth: sat.status === "active" ? 2.5 : 1.5
        },
        label: {
          show: true,
          position: "bottom",
          distance: 10,
          color: "#c8dae8",
          fontSize: 10,
          fontWeight: sat.status === "active" ? "bold" : "normal"
        }
      });

      links.push({
        source: "WellLog\nHub",
        target: sat.name,
        lineStyle: {
          color: sat.color,
          width: sat.status === "active" ? 2.5 : 1.2,
          type: sat.status === "active" ? "solid" : "dashed",
          opacity: op * 0.6,
          curveness: 0.12
        }
      });
    });

    var option = {
      backgroundColor: "transparent",
      tooltip: {
        trigger: "item",
        backgroundColor: "rgba(10, 22, 40, 0.95)",
        borderColor: "rgba(125, 211, 252, 0.3)",
        borderRadius: 10,
        padding: [10, 14],
        textStyle: { color: "#eaf6ff", fontSize: 12 },
        formatter: function(params) {
          if (params.dataType === "node") {
            if (params.name === "WellLog\nHub") {
              return "<strong>WellLog Hub</strong><br/><span style='color:#94a8b8'>Repositorio central<br/>9.584 archivos · 3.574 pozos</span>";
            }
            var sat = null;
            for (var i = 0; i < satellites.length; i++) {
              if (satellites[i].name === params.name) { sat = satellites[i]; break; }
            }
            if (sat) {
              var dot = sat.status === "active" ? "🟢" : sat.status === "planned" ? "🔵" : "⚪";
              var st = sat.status === "active" ? "En curso" : sat.status === "planned" ? "Planificado" : "Futuro";
              return "<strong>" + sat.name + "</strong><br/><span style='color:#94a8b8'>" + sat.full + "</span><br/>" + dot + " " + st + " · <span style='color:" + sat.color + "'>" + sat.type + "</span>";
            }
          }
          return "";
        }
      },
      animationDuration: 2000,
      animationEasingUpdate: "cubicInOut",
      series: [{
        type: "graph",
        layout: "none",
        roam: true,
        animation: true,
        data: nodes,
        links: links,
        emphasis: {
          focus: "adjacency",
          itemStyle: { shadowBlur: 30 },
          lineStyle: { width: 4, opacity: 1 }
        },
        edgeSymbol: ["none", "arrow"],
        edgeSymbolSize: [0, 7]
      }]
    };

    chart.setOption(option);

    // Rotación orbital
    var rotAngle = 0;
    var running = true;

    function animate() {
      if (!running) { requestAnimationFrame(animate); return; }
      rotAngle += 0.002;
      var updated = [nodes[0]];
      for (var i = 0; i < satellites.length; i++) {
        var a = angleStep * i - Math.PI / 2 + rotAngle;
        var pulse = 1 + Math.sin(Date.now() * 0.0015 + i * 0.8) * 0.05;
        var baseSize = satellites[i].status === "active" ? 46 : satellites[i].status === "planned" ? 38 : 32;
        var n = {};
        for (var k in nodes[i + 1]) { n[k] = nodes[i + 1][k]; }
        n.x = Math.cos(a) * radius;
        n.y = Math.sin(a) * radius;
        n.symbolSize = baseSize * pulse;
        updated.push(n);
      }
      chart.setOption({ series: [{ data: updated }] });
      requestAnimationFrame(animate);
    }

    setTimeout(animate, 2500);

    chart.on("mouseover", function() { running = false; });
    chart.on("mouseout", function() { running = true; });

    window.addEventListener("resize", function() { chart.resize(); });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initOrbitChart);
  } else {
    initOrbitChart();
  }
})();
