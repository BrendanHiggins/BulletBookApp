import { onCleanup, createEffect } from "solid-js";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  BarController,
  LineController,
  DoughnutController,
  Filler,
} from "chart.js";
import { settings } from "@/stores/settings";
import { hexToHsl } from "@/lib/color";
import { getMasterTheme } from "@/lib/themes";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  BarController,
  LineController,
  DoughnutController,
  Filler
);

export interface ChartData {
  name: string;
  count?: number;
  pages?: number;
  avgRating?: number;
  books?: number;
}

export interface ChartsProps {
  chartType:
    | "genres"
    | "formats"
    | "statuses"
    | "pagesAndBooksPerYear"
    | "avgRatingByGenre"
    | "booksByAuthor";
  data: ChartData[];
  themeOverride?: string;
}

function getThemeShade(
  base: { h: number; s: number; l: number },
  index: number,
  total: number
): string {
  const count = Math.max(total, 1);
  if (count === 1) {
    return `hsl(${base.h}, ${base.s}%, ${base.l}%)`;
  }
  const startL = Math.min(base.l + 12, 75);
  const endL = Math.max(base.l - 18, 25);
  const step = (endL - startL) / (count - 1);
  const lightness = Math.round(startL + index * step);
  return `hsl(${base.h}, ${base.s}%, ${lightness}%)`;
}

export function Charts(props: ChartsProps) {
  let canvasRef!: HTMLCanvasElement;
  let chartInstance: ChartJS | null = null;

  const renderChart = () => {
    if (!canvasRef) return;
    if (chartInstance) {
      chartInstance.destroy();
      chartInstance = null;
    }

    const theme = getMasterTheme(props.themeOverride || settings.themePreset || settings.theme);
    const labels = props.data.map((d) => d.name);
    const total = props.data.length;

    const isDark = !theme.isLight;
    const textColor = isDark ? "#94a3b8" : "#64748b";
    const gridColor = isDark
      ? "rgba(255, 255, 255, 0.08)"
      : "rgba(0, 0, 0, 0.08)";
    const ringBorderColor = theme.surface.card;

    // 1. Format Breakdown - Donut / Ring chart
    if (props.chartType === "formats") {
      const colors = [
        theme.primary,
        theme.accent,
        theme.nonFiction,
        theme.status.reading,
        theme.status.tbr,
      ];
      chartInstance = new ChartJS(canvasRef, {
        type: "doughnut",
        data: {
          labels,
          datasets: [
            {
              data: props.data.map((d) => d.count ?? 0),
              backgroundColor: colors.slice(0, Math.max(total, 1)),
              borderColor: ringBorderColor,
              borderWidth: 2,
              hoverOffset: 6,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: "66%",
          plugins: {
            legend: {
              display: true,
              position: "bottom",
              labels: {
                boxWidth: 12,
                boxHeight: 12,
                borderRadius: 3,
                useBorderRadius: true,
                padding: 12,
                color: textColor,
                font: { size: 12 },
              },
            },
            tooltip: {
              callbacks: {
                label: (item) => {
                  const val = Number(item.raw) || 0;
                  const dataArr = item.dataset.data as number[];
                  const sum = dataArr.reduce((a, b) => a + Number(b), 0);
                  const pct = sum > 0 ? ((val / sum) * 100).toFixed(1) : "0";
                  return ` ${item.label}: ${val} books (${pct}%)`;
                },
              },
            },
          },
        },
      });
      return;
    }

    // 2. Status Breakdown - Donut / Ring chart with theme semantic colors
    if (props.chartType === "statuses") {
      const colors = props.data.map((d) => {
        const s = d.name.toLowerCase();
        if (s.includes("finish") || s === "read") return theme.status.finished;
        if (s.includes("reading") || s.includes("current")) return theme.status.reading;
        if (s.includes("to read") || s.includes("tbr") || s.includes("want")) return theme.status.tbr;
        if (s.includes("dnf") || s.includes("dropped")) return theme.status.dnf;
        return "#94a3b8";
      });

      chartInstance = new ChartJS(canvasRef, {
        type: "doughnut",
        data: {
          labels,
          datasets: [
            {
              data: props.data.map((d) => d.count ?? 0),
              backgroundColor: colors,
              borderColor: ringBorderColor,
              borderWidth: 2,
              hoverOffset: 6,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: "66%",
          plugins: {
            legend: {
              display: true,
              position: "bottom",
              labels: {
                boxWidth: 12,
                boxHeight: 12,
                borderRadius: 3,
                useBorderRadius: true,
                padding: 12,
                color: textColor,
                font: { size: 12 },
              },
            },
            tooltip: {
              callbacks: {
                label: (item) => {
                  const val = Number(item.raw) || 0;
                  const dataArr = item.dataset.data as number[];
                  const sum = dataArr.reduce((a, b) => a + Number(b), 0);
                  const pct = sum > 0 ? ((val / sum) * 100).toFixed(1) : "0";
                  return ` ${item.label}: ${val} books (${pct}%)`;
                },
              },
            },
          },
        },
      });
      return;
    }

    // 3. Pages & Books Per Year - Smooth Area (Pages) + Line (Books)
    if (props.chartType === "pagesAndBooksPerYear") {
      const { h, s, l } = hexToHsl(theme.primary);
      chartInstance = new ChartJS(canvasRef, {
        type: "line",
        data: {
          labels,
          datasets: [
            {
              type: "line",
              label: "Pages Read",
              data: props.data.map((d) => d.pages ?? 0),
              fill: "origin",
              backgroundColor: `hsla(${h}, ${s}%, ${l}%, 0.22)`,
              borderColor: theme.primary,
              borderWidth: 2,
              tension: 0.35,
              pointRadius: 4,
              pointHoverRadius: 6,
              pointBackgroundColor: theme.primary,
              yAxisID: "y",
            },
            {
              type: "line",
              label: "Books Read",
              data: props.data.map((d) => d.count ?? d.books ?? 0),
              borderColor: theme.nonFiction,
              backgroundColor: theme.nonFiction,
              borderWidth: 2,
              tension: 0.35,
              pointRadius: 4,
              pointHoverRadius: 6,
              yAxisID: "y1",
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              display: true,
              position: "top",
              labels: {
                boxWidth: 12,
                color: textColor,
                padding: 10,
              },
            },
            tooltip: { mode: "index", intersect: false },
          },
          scales: {
            x: {
              grid: { color: gridColor },
              ticks: { color: textColor },
            },
            y: {
              type: "linear",
              position: "left",
              grid: { color: gridColor },
              ticks: { color: textColor },
              title: { display: true, text: "Pages", color: textColor },
            },
            y1: {
              type: "linear",
              position: "right",
              grid: { drawOnChartArea: false },
              ticks: { color: textColor, precision: 0 },
              title: { display: true, text: "Books", color: textColor },
            },
          },
        },
      });
      return;
    }

    // 4. Average Rating by Genre - Horizontal Scorecard in theme.starColor
    if (props.chartType === "avgRatingByGenre") {
      const values = props.data.map((d) => d.avgRating ?? 0);

      chartInstance = new ChartJS(canvasRef, {
        type: "bar",
        data: {
          labels,
          datasets: [
            {
              label: "Average Rating",
              data: values,
              backgroundColor: theme.starColor,
              borderRadius: { topRight: 6, bottomRight: 6 },
            },
          ],
        },
        options: {
          indexAxis: "y",
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: (item) => ` ${item.raw} ★ average rating`,
              },
            },
          },
          scales: {
            y: {
              grid: { display: false },
              ticks: { color: textColor, font: { size: 12 } },
            },
            x: {
              min: 0,
              max: 5.0,
              grid: { color: gridColor },
              ticks: {
                stepSize: 1,
                color: textColor,
                callback: (v) => `${v} ★`,
              },
            },
          },
        },
      });
      return;
    }

    // 5. Ranked Horizontal Bars for Top Genres and Top Authors
    const isAuthors = props.chartType === "booksByAuthor";
    const colors = props.data.map((_, i) =>
      getThemeShade(hexToHsl(theme.primary), i, total)
    );
    const datasetValues = props.data.map((d) => d.count ?? 0);

    chartInstance = new ChartJS(canvasRef, {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: isAuthors ? "Finished Books" : "Books",
            data: datasetValues,
            backgroundColor: colors,
            borderRadius: { topRight: 6, bottomRight: 6 },
          },
        ],
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (item) =>
                ` ${item.raw} book${Number(item.raw) === 1 ? "" : "s"}`,
            },
          },
        },
        scales: {
          y: {
            grid: { display: false },
            ticks: {
              color: textColor,
              font: { size: 12 },
              autoSkip: false,
            },
          },
          x: {
            grid: { color: gridColor },
            ticks: { color: textColor, precision: 0 },
            beginAtZero: true,
          },
        },
      },
    });
  };

  createEffect(() => {
    // Re-render when data or theme changes
    const _data = props.data;
    const _theme = props.themeOverride || settings.themePreset || settings.theme;
    renderChart();
  });

  onCleanup(() => {
    if (chartInstance) {
      chartInstance.destroy();
      chartInstance = null;
    }
  });

  return (
    <div class="h-full w-full">
      <canvas ref={canvasRef} />
    </div>
  );
}
