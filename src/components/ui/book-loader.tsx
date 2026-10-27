"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface BookLoaderProps {
  className?: string;
  label?: string;
}

export function BookLoader({ className, label }: BookLoaderProps) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-2", className)}>
      <svg
        viewBox="0 0 120 90"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-16 w-20 text-primary overflow-visible"
        aria-label={label || "Loading"}
      >
        <style>{`
          @keyframes bulletbook-page-turn {
            0% {
              transform: scaleX(1) skewY(0deg);
              opacity: 0.3;
            }
            10% {
              opacity: 1;
            }
            25% {
              transform: scaleX(0.55) skewY(-8deg);
            }
            50% {
              transform: scaleX(0.01) skewY(-14deg);
            }
            75% {
              transform: scaleX(-0.55) skewY(8deg);
            }
            90% {
              opacity: 1;
            }
            100% {
              transform: scaleX(-1) skewY(0deg);
              opacity: 0.3;
            }
          }
          .bb-turning-page-1 {
            animation: bulletbook-page-turn 1.8s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite;
          }
          .bb-turning-page-2 {
            animation: bulletbook-page-turn 1.8s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite;
            animation-delay: -0.6s;
          }
          .bb-turning-page-3 {
            animation: bulletbook-page-turn 1.8s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite;
            animation-delay: -1.2s;
          }
        `}</style>

        {/* Book Outer Cover / Backing */}
        <path
          d="M 14 26 C 28 22, 46 24, 60 29 C 74 24, 92 22, 106 26 L 106 74 C 92 70, 74 72, 60 77 C 46 72, 28 70, 14 74 Z"
          className="fill-primary/15 stroke-primary"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {/* Static Left Page */}
        <path
          d="M 18 22 C 32 18, 48 20, 60 25 L 60 73 C 48 68, 32 66, 18 70 Z"
          className="fill-card stroke-primary"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Left Page Text Lines */}
        <path
          d="M 25 32 C 34 30, 45 31, 53 34 M 25 41 C 34 39, 45 40, 53 43 M 25 50 C 34 48, 45 49, 53 52 M 25 59 C 32 57, 40 58, 46 60"
          className="stroke-primary/35"
          strokeWidth="1.75"
          strokeLinecap="round"
        />

        {/* Static Right Page */}
        <path
          d="M 102 22 C 88 18, 72 20, 60 25 L 60 73 C 72 68, 88 66, 102 70 Z"
          className="fill-card stroke-primary"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Right Page Text Lines */}
        <path
          d="M 67 34 C 75 31, 86 30, 95 32 M 67 43 C 75 40, 86 39, 95 41 M 67 52 C 75 49, 86 48, 95 50 M 67 60 C 73 58, 81 57, 88 59"
          className="stroke-primary/35"
          strokeWidth="1.75"
          strokeLinecap="round"
        />

        {/* Animated Turning Pages anchored at the Spine (x = 60) */}
        <g transform="translate(60, 0)">
          {[1, 2, 3].map((idx) => (
            <g key={idx} className={`bb-turning-page-${idx}`}>
              <path
                d="M 0 25 C 12 20, 28 18, 42 22 L 42 70 C 28 66, 12 68, 0 73 Z"
                className="fill-card stroke-primary"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <path
                d="M 7 34 C 15 31, 26 30, 35 32 M 7 43 C 15 40, 26 39, 35 41 M 7 52 C 15 49, 26 48, 35 50"
                className="stroke-primary/45"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </g>
          ))}
        </g>

        {/* Center Spine Highlight */}
        <line
          x1="60"
          y1="25"
          x2="60"
          y2="77"
          className="stroke-primary"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>

      {label && (
        <span className="text-xs font-medium text-muted-foreground animate-pulse">
          {label}
        </span>
      )}
    </div>
  );
}
