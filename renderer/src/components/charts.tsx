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
import { hexToHsl, isValidHex } from "@/lib/color";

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

const THEME_HSL: Record<string, { h: number; s: number; l: number }> = {
  red: { h: 355, s: 85, l: 55 },
  pink: { h: 330, s: 80, l: 60 },
  fuchsia: { h: 290, s: 75, l: 55 },
  purple: { h: 270, s: 70, l: 60 },
  violet: { h: 255, s: 65, l: 62 },
  indigo: { h: 235, s: 70, l: 60 },
  blue: { h: 210, s: 80, l: 55 },
  azure: { h: 195, s: 85, l: 50 },
  cyan: { h: 185, s: 85, l: 45 },
  jade: { h: 165, s: 75, l: 40 },
  green: { h: 140, s: 65, l: 45 },
  lime: { h: 90, s: 75, l: 45 },
  yellow: { h: 45, s: 90, l: 50 },
  amber: { h: 35, s: 90, l: 50 },
  pumpkin: { h: 25, s: 90, l: 50 },
  orange: { h: 15, s: 90, l: 55 },
  sand: { h: 35, s: 25, l: 55 },
  grey: { h: 210, s: 10, l: 55 },
  zinc: { h: 240, s: 5, l: 55 },
  slate: { h: 215, s: 20, l: 55 },
};

function getBaseHsl(themeOverride?: string): { h: number; s: number; l: number } {
  if (themeOverride && THEME_HSL[themeOverride.toLowerCase()]) {
    return THEME_HSL[themeOverride.toLowerCase()];
  }
  if (
    settings.theme === "custom" &&
    settings.customThemeColor &&
    isValidHex(settings.customThemeColor)
  ) {
    return hexToHsl(settings.customThemeColor);
  }
  const key = (settings.theme || "indigo").toLowerCase();
  return THEME_HSL[key] || THEME_HSL.indigo;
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

function getFormatColors(
  base: { h: number; s: number; l: number },
  total: number
): string[] {
  const palette = [
    `hsl(${base.h}, ${base.s}%, ${base.l}%)`,
    `hsl(${(base.h + 40) % 360}, ${Math.max(base.s - 5, 50)}%, ${Math.min(base.l + 5, 65)}%)`,
    `hsl(${(base.h + 155) % 360}, ${Math.max(base.s - 10, 45)}%, ${base.l}%)`,
    `hsl(${(base.h + 205) % 360}, ${Math.max(base.s - 10, 45)}%, ${Math.max(base.l - 5, 40)}%)`,
    `hsl(${(base.h + 285) % 360}, ${Math.max(base.s - 10, 45)}%, ${base.l}%)`,
  ];
  return Array.from({ length: total }, (_, i) => palette[i % palette.length]);
}

function getStatusColor(
  statusName: string,
  base: { h: number; s: number; l: number }
): string {
  const s = statusName.toLowerCase().trim();
  if (s.includes("finish") || s === "read" || s === "completed") {
    return "#10b981"; // Emerald green
  }
  if (s.includes("reading") || s.includes("current") || s === "in progress") {
    return `hsl(${base.h}, ${base.s}%, ${base.l}%)`; // Theme accent
  }
  if (
    s.includes("to read") ||
    s.includes("tbr") ||
    s.includes("want") ||
    s.includes("queued")
  ) {
    return "#f59e0b"; // Amber gold
  }
  if (
    s.includes("dnf") ||
    s.includes("did not") ||
    s.includes("dropped") ||
    s.includes("abandoned")
  ) {
    return "#f43f5e"; // Rose
  }
  return "#94a3b8"; // Slate fallback
}

function getRatingColor(rating: number): string {
  if (rating >= 4.5) return "#10b981"; // Emerald
  if (rating >= 3.8) return "#f59e0b"; // Amber gold
  if (rating >= 3.0) return "#38bdf8"; // Sky blue
  return "#f43f5e"; // Rose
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

    const baseHsl = getBaseHsl(props.themeOverride);
    const labels = props.data.map((d) => d.name);
    const total = props.data.length;

    const isDark = true;
    const textColor = isDark ? "#94a3b8" : "#64748b";
    const gridColor = isDark
      ? "rgba(255, 255, 255, 0.08)"
      : "rgba(0, 0, 0, 0.08)";
    const ringBorderColor = isDark ? "#1e293b" : "#f1f5f9";

    // 1. Format Breakdown - Donut / Ring chart
    if (props.chartType === "formats") {
      const colors = getFormatColors(baseHsl, total);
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

    // 2. Status Breakdown - Donut / Ring chart with semantic colors
    if (props.chartType === "statuses") {
      const colors = props.data.map((d) => getStatusColor(d.name, baseHsl));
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
              backgroundColor: `hsla(${baseHsl.h}, ${baseHsl.s}%, ${baseHsl.l}%, 0.22)`,
              borderColor: `hsl(${baseHsl.h}, ${baseHsl.s}%, ${baseHsl.l}%)`,
              borderWidth: 2,
              tension: 0.35,
              pointRadius: 4,
              pointHoverRadius: 6,
              pointBackgroundColor: `hsl(${baseHsl.h}, ${baseHsl.s}%, ${baseHsl.l}%)`,
              yAxisID: "y",
            },
            {
              type: "line",
              label: "Books Read",
              data: props.data.map((d) => d.count ?? d.books ?? 0),
              borderColor: "#f97316",
              backgroundColor: "#f97316",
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

    // 4. Average Rating by Genre - Horizontal Rating Scorecard
    if (props.chartType === "avgRatingByGenre") {
      const values = props.data.map((d) => d.avgRating ?? 0);
      const barColors = values.map((v) => getRatingColor(v));

      chartInstance = new ChartJS(canvasRef, {
        type: "bar",
        data: {
          labels,
          datasets: [
            {
              label: "Average Rating",
              data: values,
              backgroundColor: barColors,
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
    const colors = props.data.map((_, i) => getThemeShade(baseHsl, i, total));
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
    const _theme = props.themeOverride || settings.theme || settings.customThemeColor;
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
