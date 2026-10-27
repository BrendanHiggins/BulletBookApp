import { onMount, onCleanup, createEffect } from "solid-js";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  BarController,
  LineController,
} from "chart.js";
import { settings } from "@/stores/settings";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  BarController,
  LineController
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

function getThemeShade(themeName: string, index: number, total: number): string {
  const base = THEME_HSL[themeName?.toLowerCase()] || THEME_HSL.indigo;
  const count = Math.max(total, 1);
  if (count === 1) {
    return `hsl(${base.h}, ${base.s}%, ${base.l}%)`;
  }
  const startL = Math.min(base.l + 14, 80);
  const endL = Math.max(base.l - 20, 25);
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

    const themeName = props.themeOverride || settings.theme || "indigo";
    const labels = props.data.map((d) => d.name);
    const total = props.data.length;
    const colors = props.data.map((_, i) => getThemeShade(themeName, i, total));

    const isDark = true;
    const textColor = isDark ? "#94a3b8" : "#64748b";
    const gridColor = isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.08)";

    if (props.chartType === "pagesAndBooksPerYear") {
      chartInstance = new ChartJS(canvasRef, {
        type: "bar",
        data: {
          labels,
          datasets: [
            {
              label: "Pages Read",
              data: props.data.map((d) => d.pages ?? 0),
              backgroundColor: getThemeShade(themeName, 0, 2),
              borderRadius: 6,
              yAxisID: "y",
            },
            {
              type: "line",
              label: "Books Read",
              data: props.data.map((d) => d.count ?? d.books ?? 0),
              borderColor: "#f97316",
              backgroundColor: "#f97316",
              tension: 0.3,
              yAxisID: "y1",
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { labels: { color: textColor } },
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
              ticks: { color: textColor },
              title: { display: true, text: "Books", color: textColor },
            },
          },
        },
      });
      return;
    }

    const metricKey =
      props.chartType === "avgRatingByGenre" ? "avgRating" : "count";
    const datasetValues = props.data.map((d) =>
      metricKey === "avgRating" ? (d.avgRating ?? 0) : (d.count ?? 0)
    );
    const metricLabel =
      props.chartType === "avgRatingByGenre" ? "Average Rating" : "Books";

    chartInstance = new ChartJS(canvasRef, {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: metricLabel,
            data: datasetValues,
            backgroundColor: colors,
            borderRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (item) => {
                const val = item.raw;
                return metricKey === "avgRating" ? `${val} ★` : `${val} books`;
              },
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: textColor },
          },
          y: {
            grid: { color: gridColor },
            ticks: { color: textColor },
            max: props.chartType === "avgRatingByGenre" ? 5 : undefined,
            beginAtZero: true,
          },
        },
      },
    });
  };

  createEffect(() => {
    // Re-render when data or theme changes
    const _data = props.data;
    const _theme = props.themeOverride || settings.theme;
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
