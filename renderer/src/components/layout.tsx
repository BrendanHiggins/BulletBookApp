import { onCleanup, onMount, type ParentProps } from "solid-js";
import { Button } from "@/components/ui/button";
import { UserNav } from "@/components/user-nav";
import { Library, LayoutDashboard, Trophy } from "lucide-solid";
import { A, useLocation, useNavigate } from "@solidjs/router";
import { cn } from "@/lib/utils";
import { switchLibraryFile } from "@/stores/books";

export function AppLayout(props: ParentProps) {
  const location = useLocation();
  const navigate = useNavigate();

  const handleKeyDown = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement;
    const isInput =
      target &&
      (target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable);
    const isMod = e.ctrlKey || e.metaKey;

    if (isMod && e.key.toLowerCase() === "n") {
      e.preventDefault();
      window.dispatchEvent(new CustomEvent("bulletbook:add-book"));
      if (location.pathname !== "/library") {
        navigate("/library?add=true");
      }
      return;
    }

    if (isMod && e.key.toLowerCase() === "o") {
      e.preventDefault();
      switchLibraryFile();
      return;
    }

    if (isMod && e.key === ",") {
      e.preventDefault();
      navigate("/settings");
      return;
    }

    if (isMod && e.key === "1") {
      e.preventDefault();
      navigate("/library");
      return;
    }

    if (isMod && e.key === "2") {
      e.preventDefault();
      navigate("/dashboard");
      return;
    }

    if (isMod && e.key === "3") {
      e.preventDefault();
      navigate("/achievements");
      return;
    }

    if ((isMod && e.key.toLowerCase() === "f") || (!isInput && e.key === "/")) {
      e.preventDefault();
      if (location.pathname !== "/library") {
        navigate("/library?search=true");
      } else {
        window.dispatchEvent(new CustomEvent("bulletbook:focus-search"));
      }
      return;
    }
  };

  onMount(() => {
    window.addEventListener("keydown", handleKeyDown);
  });
  onCleanup(() => {
    window.removeEventListener("keydown", handleKeyDown);
  });

  const navItems = [
    { label: "Library", href: "/library", icon: Library },
    { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { label: "Achievements", href: "/achievements", icon: Trophy },
  ];

  return (
    <div class="flex min-h-screen w-full flex-col">
      <header class="sticky top-0 z-20 flex h-14 w-full items-center justify-between border-b bg-background/95 px-4 backdrop-blur-sm sm:px-6">
        <div class="flex items-center gap-6">
          <A href="/library" class="flex items-center gap-2.5 group">
            <div class="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm transition group-hover:scale-105">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 -960 960 960"
                fill="currentColor"
                class="h-4 w-4"
              >
                <path d="M480-160q-48-38-104-59t-116-21q-42 0-82.5 11T100-198q-21 11-40.5-1T40-234v-482q0-11 5.5-21T62-752q46-24 96-36t102-12q58 0 113.5 15T480-740v484q51-32 107-48t113-16q36 0 70.5 6t69.5 18v-480q15 5 29.5 10.5T898-752q11 5 16.5 15t5.5 21v482q0 23-19.5 35t-40.5 1q-37-20-77.5-31T700-240q-60 0-116 21t-104 59Zm80-200v-380l200-200v400L560-360Zm-160 65v-396q-33-14-68.5-21.5T260-720q-37 0-72 7t-68 21v397q35-13 69.5-19t70.5-6q36 0 70.5 6t69.5 19Zm0 0v-396 396Z" />
              </svg>
            </div>
            <div class="flex flex-col">
              <span class="font-headline text-base font-bold tracking-tight leading-tight">
                BulletBook
              </span>
              <span class="text-[10px] text-muted-foreground uppercase tracking-wider font-mono leading-none">
                Desktop
              </span>
            </div>
          </A>

          <nav class="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = () => location.pathname === item.href;
              return (
                <A
                  href={item.href}
                  class={cn(
                    "inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer",
                    isActive()
                      ? "bg-secondary text-secondary-foreground"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  )}
                >
                  <Icon class="h-4 w-4" />
                  {item.label}
                </A>
              );
            })}
          </nav>
        </div>

        <div class="flex items-center gap-2">
          <div class="md:hidden flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = () => location.pathname === item.href;
              return (
                <A
                  href={item.href}
                  class={cn(
                    "p-2 rounded-md transition-colors",
                    isActive()
                      ? "bg-secondary text-secondary-foreground"
                      : "text-muted-foreground hover:bg-accent"
                  )}
                >
                  <Icon class="h-4 w-4" />
                </A>
              );
            })}
          </div>

          <UserNav />
        </div>
      </header>

      <main class="flex-1 p-4 sm:p-6">{props.children}</main>
    </div>
  );
}
