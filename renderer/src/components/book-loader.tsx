import { Show } from "solid-js";
import { cn } from "@/lib/utils";

interface BookLoaderProps {
  class?: string;
  label?: string;
}

export function BookLoader(props: BookLoaderProps) {
  return (
    <div class={cn("flex flex-col items-center justify-center gap-3 select-none", props.class)}>
      <svg
        id="animated-book-icon"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 320 320"
        width="220"
        height="220"
        fill="none"
        class="w-40 h-40 sm:w-52 sm:h-52 overflow-visible drop-shadow-2xl"
        aria-label={props.label || "Loading"}
      >
        <style>{`
          #animated-book-icon .flip-page-1 {
            transform-origin: 160px 150px;
            animation: animated-book-icon-turn 2s cubic-bezier(0.42, 0, 0.58, 1) infinite both;
            animation-play-state: running;
          }
          #animated-book-icon .flip-page-2 {
            transform-origin: 160px 150px;
            animation: animated-book-icon-turn 2s cubic-bezier(0.42, 0, 0.58, 1) -1.00s infinite both;
            animation-play-state: running;
          }

          /* Pure horizontal page flip anchored at the central spine crease (x=160) with zero vertical jump */
          @keyframes animated-book-icon-turn {
            0% {
              opacity: 0;
              transform: scaleX(1);
            }
            6% {
              opacity: 1;
              transform: scaleX(1);
            }
            50% {
              opacity: 1;
              transform: scaleX(0);
            }
            94% {
              opacity: 1;
              transform: scaleX(-1);
            }
            100% {
              opacity: 0;
              transform: scaleX(-1);
            }
          }
        `}</style>

        {/* Steady, level book group (0 deg rotation) */}
        <g>
          {/* Outer Back Cover with bottom spine curved notch */}
          <path
            d="M 48 82 H 272 A 6 6 0 0 1 278 88 V 242 A 6 6 0 0 1 272 248 H 184 C 178 265, 142 265, 136 248 H 48 A 6 6 0 0 1 42 242 V 88 A 6 6 0 0 1 48 82 Z"
            fill="#ffffff"
            stroke="#000000"
            stroke-width="16"
            stroke-linecap="round"
            stroke-linejoin="round"
          />

          {/* Lower Page Stack Edge (visible page block thickness beneath open pages) */}
          <path
            d="M 70 198 V 222 H 138 C 146 222, 155 225, 160 230 C 165 225, 174 222, 182 222 H 250 V 198"
            fill="#ffffff"
            stroke="#000000"
            stroke-width="16"
            stroke-linecap="round"
            stroke-linejoin="round"
          />

          {/* Left Open Page */}
          <path
            d="M 160 80 C 160 66, 146 58, 128 58 L 76 58 A 6 6 0 0 0 70 64 V 198 L 128 198 C 146 198, 160 207, 160 222 Z"
            fill="#ffffff"
            stroke="#000000"
            stroke-width="16"
            stroke-linecap="round"
            stroke-linejoin="round"
          />

          {/* Right Open Page */}
          <path
            d="M 160 80 C 160 66, 174 58, 192 58 L 244 58 A 6 6 0 0 1 250 64 V 198 L 192 198 C 174 198, 160 207, 160 222 Z"
            fill="#ffffff"
            stroke="#000000"
            stroke-width="16"
            stroke-linecap="round"
            stroke-linejoin="round"
          />

          {/* Animated Flipping Page Leaf 1 (open 3-sided path anchored strictly at spine (160,80) and (160,222)) */}
          <path
            class="flip-page-1"
            d="M 160 80 C 160 66, 174 58, 192 58 L 244 58 A 6 6 0 0 1 250 64 V 198 L 192 198 C 174 198, 160 207, 160 222"
            fill="#ffffff"
            stroke="#000000"
            stroke-width="16"
            stroke-linecap="round"
            stroke-linejoin="round"
          />

          {/* Animated Flipping Page Leaf 2 (staggered by half cycle for continuous flow) */}
          <path
            class="flip-page-2"
            d="M 160 80 C 160 66, 174 58, 192 58 L 244 58 A 6 6 0 0 1 250 64 V 198 L 192 198 C 174 198, 160 207, 160 222"
            fill="#ffffff"
            stroke="#000000"
            stroke-width="16"
            stroke-linecap="round"
            stroke-linejoin="round"
          />

          {/* Central Spine Crease Line (drawn on top to anchor the binding) */}
          <line
            x1="160"
            y1="80"
            x2="160"
            y2="222"
            stroke="#000000"
            stroke-width="16"
            stroke-linecap="round"
          />
        </g>
      </svg>

      <Show when={props.label}>
        <span class="text-sm font-medium text-foreground tracking-wide animate-pulse">
          {props.label}
        </span>
      </Show>
    </div>
  );
}
