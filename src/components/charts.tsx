"use client";

import { Bar, BarChart, Cell, Line, LineChart, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import {
  ChartContainer,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from "@/components/ui/chart";
import { useMemo } from "react";
import { useSettings } from "@/context/settings-provider";

interface ChartData {
  name: string;
  count?: number;
  pages?: number;
  avgRating?: number;
  fill?: string;
}

interface ChartsProps {
  chartType: "genres" | "formats" | "statuses" | "pagesAndBooksPerYear" | "avgRatingByGenre" | "booksByAuthor";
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

export function Charts({ chartType, data, themeOverride }: ChartsProps) {
  const { theme: contextTheme } = useSettings();
  const activeTheme = themeOverride || contextTheme;

  const chartData = useMemo(() => {
    return data.map((item, index) => {
      const fill = getThemeShade(activeTheme, index, data.length);
      return { ...item, fill };
    });
  }, [data, activeTheme]);

  const chartConfig = useMemo(() => {
     const config: any = {};
     if (chartType === 'pagesAndBooksPerYear') {
        config.pages = { label: 'Pages', color: "hsl(var(--accent))" };
        config.count = { label: 'Books', color: "hsl(var(--primary))" };
     } else if (chartType === 'avgRatingByGenre') {
        chartData.forEach(item => {
            config[item.name] = { label: item.name, color: item.fill };
        });
        config.avgRating = { label: 'Avg Rating' };
     } else if (chartType === 'booksByAuthor') {
        chartData.forEach(item => {
            config[item.name] = { label: item.name, color: item.fill };
        });
        config.count = { label: 'Book Count' };
     } else {
        chartData.forEach(item => {
            config[item.name] = { label: item.name, color: item.fill };
        });
     }
     return config;
  }, [chartData, chartType]);
  
  if (!data || data.length === 0) {
    return <div className="flex h-[250px] items-center justify-center text-muted-foreground">No data to display.</div>;
  }

  if (chartType === "pagesAndBooksPerYear") {
    return (
        <ChartContainer config={chartConfig} className="h-[250px] w-full">
            <LineChart data={data} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis yAxisId="left" orientation="left" stroke="hsl(var(--accent))" />
                <YAxis yAxisId="right" orientation="right" stroke="hsl(var(--primary))" />
                <Tooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Line yAxisId="left" type="monotone" dataKey="pages" stroke="hsl(var(--accent))" strokeWidth={2} dot={{ r: 4, fill: "hsl(var(--accent))" }} name="Pages" />
                <Line yAxisId="right" type="monotone" dataKey="count" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 4, fill: "hsl(var(--primary))" }} name="Books" />
            </LineChart>
        </ChartContainer>
    )
  }

  if (chartType === 'avgRatingByGenre' || chartType === 'booksByAuthor') {
    const dataKey = chartType === 'avgRatingByGenre' ? 'avgRating' : 'count';
    return (
      <ChartContainer config={chartConfig} className="h-[250px] w-full">
        <BarChart 
          accessibilityLayer 
          data={chartData} 
          layout="horizontal" 
          margin={{ left: 10, right: 20, top: 10, bottom: 20 }}
        >
          <XAxis
            dataKey="name"
            type="category"
            tickLine={false}
            tickMargin={10}
            axisLine={false}
            angle={-45}
            textAnchor="end"
            height={60}
            tickFormatter={(value) => value.slice(0, 15)}
            stroke="hsl(var(--foreground))"
          />
          <YAxis dataKey={dataKey} type="number" stroke="hsl(var(--foreground))" domain={chartType === 'avgRatingByGenre' ? [0, 5] : undefined} />
          <Tooltip cursor={{ fill: "hsl(var(--muted))" }} content={<ChartTooltipContent />} />
          <Bar dataKey={dataKey} radius={5}>
             {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.fill} />
            ))}
          </Bar>
        </BarChart>
      </ChartContainer>
    );
  }

  return (
    <ChartContainer config={chartConfig} className="h-[250px] w-full">
      <BarChart 
        accessibilityLayer 
        data={chartData} 
        layout="vertical" 
        margin={{ left: 10, right: 10, top: 10, bottom: 10 }}
      >
        <YAxis
          dataKey="name"
          type="category"
          tickLine={false}
          tickMargin={10}
          axisLine={false}
          tickFormatter={(value) => value.slice(0, 15)}
          stroke="hsl(var(--foreground))"
        />
        <XAxis dataKey="count" type="number" hide />
        <Tooltip cursor={{ fill: "hsl(var(--muted))" }} content={<ChartTooltipContent />} />
        <Bar dataKey="count" radius={5}>
           {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.fill} />
          ))}
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}
