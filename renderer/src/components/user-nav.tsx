import { createSignal } from "solid-js";
import { Avatar } from "@/components/ui/controls";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/overlays";
import { Settings, Info, Users } from "lucide-solid";
import { useNavigate } from "@solidjs/router";
import { AboutModal } from "@/components/about-modal";
import { settings } from "@/stores/settings";

export function UserNav() {
  const [aboutOpen, setAboutOpen] = createSignal(false);
  const navigate = useNavigate();

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger>
          <Button variant="ghost" size="icon" class="h-9 w-9 rounded-full hover:bg-secondary/60">
            <Avatar
              src={settings.profilePhoto}
              alt={settings.username}
              fallback={settings.username?.charAt(0).toUpperCase() || "U"}
              class="h-8 w-8"
              fallbackClass="bg-primary/20 text-primary font-bold text-xs"
            />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent class="w-44">
          <DropdownMenuItem onSelect={() => navigate("/?force=true")}>
            <Users class="h-4 w-4 text-muted-foreground" />
            <span>Switch Profile</span>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => navigate("/settings")}>
            <Settings class="h-4 w-4 text-muted-foreground" />
            <span>Settings</span>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setAboutOpen(true)}>
            <Info class="h-4 w-4 text-muted-foreground" />
            <span>About</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AboutModal open={aboutOpen()} onOpenChange={setAboutOpen} />
    </>
  );
}
