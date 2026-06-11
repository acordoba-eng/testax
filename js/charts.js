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
      "Pasaje a Prod",
      "Revisión Seguridad Test",
      "Pasaje a Test",
      "Revisión Seguridad Dev",
      "Pruebas de usuario",
      "Ingesta parcial Perfiles → MDE",
      "Integración Maestro Pozos y SOR",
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
      { cat: 9, start: "2025-03-16", end: "2025-06-01", name: "Desarrollo aplicación MVP", resp: "Equipo Dev", color: "#00A651" },
      { cat: 8, start: "2025-03-23", end: "2025-05-04", name: "Config. e Infraestructura", resp: "Equipo Dev", color: "#4CBB17" },
      { cat: 7, start: "2025-04-06", end: "2025-05-25", name: "Integración Maestro Pozos y SOR", resp: "Equipo Dev", color: "#00A651" },
      { cat: 6, start: "2025-04-20", end: "2025-06-08", name: "Ingesta parcial Perfiles → MDE", resp: "Equipo Dev", color: "#4CBB17" },
      { cat: 5, start: "2025-05-18", end: "2025-06-15", name: "Pruebas de usuario", resp: "Axel", color: "#005B96" },
      { cat: 4, start: "2025-06-08", end: "2025-06-22", name: "Revisión Seguridad Dev", resp: "Seguridad", color: "#7B7B7B" },
      { cat: 3, start: "2025-06-22", end: "2025-07-06", name: "Pasaje a Test", resp: "DevOps", color: "#4A4A4A" },
      { cat: 2, start: "2025-07-06", end: "2025-07-20", name: "Revisión Seguridad Test", resp: "Seguridad", color: "#7B7B7B" },
      { cat: 1, start: "2025-07-20", end: "2025-08-03", name: "Pasaje a Prod", resp: "DevOps", color: "#4A4A4A" },
      { cat: 0, start: "2025-08-03", end: "2025-08-17", name: "Revisión Seguridad Prod", resp: "Seguridad", color: "#7B7B7B" }
    ];

    const startDate = new Date("2025-02-01").getTime();
    const endDate = new Date("2025-09-01").getTime();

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

    const dom = document.getElementById("chart-orbit");
    if (!dom) return;
    const chart = echarts.init(dom, null, { renderer: "canvas" });

    const satellites = [
      { name: "SOW\nOportunidades", color: "#f59e0b", status: "active", desc: "Interpretados" },
      { name: "Asistente\nde Mallas", color: "#f59e0b", status: "future", desc: "Interpretados" },
      { name: "VCLAY\nAutomático", color: "#10b981", status: "active", desc: "Curvas raw" },
      { name: "Clasificadores\nde Capas", color: "#10b981", status: "planned", desc: "Curvas raw" },
      { name: "Electrofacies\nML", color: "#10b981", status: "planned", desc: "Curvas raw" },
      { name: "Análisis\nRegionales", color: "#10b981", status: "planned", desc: "Curvas raw" },
      { name: "OpenWorks\nPetrel", color: "#10b981", status: "future", desc: "Curvas raw" },
      { name: "Tableros\nCorporativos", color: "#10b981", status: "active", desc: "Curvas raw" },
      { name: "Prov. NQN\nEntrega oficial", color: "#f59e0b", status: "future", desc: "Interpretados" },
      { name: "SHMIN\nPseudo-esfuerzo", color: "#10b981", status: "planned", desc: "Curvas raw" },
      { name: "Asistente\nWireline", color: "#10b981", status: "active", desc: "Curvas raw" },
    ];

    const nodes = [
      {
        name: "WellLog Hub",
        x: 0, y: 0,
        symbolSize: 80,
        itemStyle: { color: "#6366f1", shadowBlur: 30, shadowColor: "rgba(99,102,241,0.5)" },
        label: { show: true, color: "#fff", fontSize: 13, fontWeight: "bold" }
      }
    ];

    const links = [];
    const angleStep = (2 * Math.PI) / satellites.length;
    const radius = 220;

    satellites.forEach((sat, i) => {
      const angle = angleStep * i - Math.PI / 2;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;

      const size = sat.status === "active" ? 50 : 38;
      const opacity = sat.status === "future" ? 0.5 : sat.status === "planned" ? 0.7 : 1;

      nodes.push({
        name: sat.name,
        x: x, y: y,
        symbolSize: size,
        itemStyle: { color: sat.color, opacity: opacity, borderColor: sat.color, borderWidth: 2 },
        label: {
          show: true,
          position: "bottom",
          distance: 8,
          color: "#b4c7d6",
          fontSize: 10,
          formatter: function(p) { return p.name.split("\n")[0]; }
        }
      });

      links.push({
        source: "WellLog Hub",
        target: sat.name,
        lineStyle: {
          color: sat.color,
          width: sat.status === "active" ? 2 : 1.2,
          type: sat.status === "active" ? "solid" : "dashed",
          opacity: opacity,
          curveness: 0.1
        }
      });
    });

    const option = {
      backgroundColor: "transparent",
      tooltip: {
        trigger: "item",
        backgroundColor: "rgba(10, 22, 40, 0.94)",
        borderColor: "rgba(125, 211, 252, 0.3)",
        textStyle: { color: "#eaf6ff", fontSize: 12 },
        formatter: function(params) {
          if (params.dataType === "node") {
            if (params.name === "WellLog Hub") return "<strong>WellLog Hub</strong><br/>Repositorio central de perfiles estandarizados";
            const sat = satellites.find(s => s.name === params.name);
            if (sat) {
              const statusLabel = sat.status === "active" ? "🟢 En curso" : sat.status === "planned" ? "🔵 Planificado" : "⚪ Futuro";
              return `<strong>${params.name.replace("\n", " ")}</strong><br/>${sat.desc}<br/>${statusLabel}`;
            }
          }
          return "";
        }
      },
      animationDuration: 1500,
      animationEasingUpdate: "quinticInOut",
      series: [{
        type: "graph",
        layout: "none",
        roam: true,
        animation: true,
        data: nodes,
        links: links,
        emphasis: {
          focus: "adjacency",
          lineStyle: { width: 4 }
        },
        edgeSymbol: ["none", "arrow"],
        edgeSymbolSize: [0, 8],
      }]
    };

    chart.setOption(option);

    // Animación de rotación suave
    let rotationAngle = 0;
    function animateOrbit() {
      rotationAngle += 0.003;
      const updatedNodes = [nodes[0]];
      satellites.forEach((sat, i) => {
        const angle = angleStep * i - Math.PI / 2 + rotationAngle;
        updatedNodes.push({
          ...nodes[i + 1],
          x: Math.cos(angle) * radius,
          y: Math.sin(angle) * radius
        });
      });
      chart.setOption({ series: [{ data: updatedNodes }] });
      requestAnimationFrame(animateOrbit);
    }

    // Iniciar animación después de que el chart se renderice
    setTimeout(animateOrbit, 2000);

    window.addEventListener("resize", () => chart.resize());
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initOrbitChart);
  } else {
    initOrbitChart();
  }
})();
