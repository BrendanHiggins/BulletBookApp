import { createSignal, onMount, For, Show } from "solid-js";
import { useNavigate, useLocation } from "@solidjs/router";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/basic";
import { Avatar, Checkbox } from "@/components/ui/controls";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/overlays";
import { BookLoader } from "@/components/book-loader";
import {
  profiles,
  activeProfile,
  createProfile,
  selectProfile,
  deleteProfile,
} from "@/stores/profiles";
import {
  settings,
  updateSetting,
} from "@/stores/settings";
import { dataPath, switchLibraryFile, fileName } from "@/stores/books";
import { sanitizeUsername, MAX_PROFILES } from "@shared/types";
import { Check, Plus, ArrowRight, FolderSync, Loader2, Trash2, AlertTriangle } from "lucide-solid";
import { cn } from "@/lib/utils";

const BulletBookIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 -960 960 960"
    fill="currentColor"
    class="h-8 w-8"
  >
    <path d="M480-160q-48-38-104-59t-116-21q-42 0-82.5 11T100-198q-21 11-40.5-1T40-234v-482q0-11 5.5-21T62-752q46-24 96-36t102-12q58 0 113.5 15T480-740v484q51-32 107-48t113-16q36 0 70.5 6t69.5 18v-480q15 5 29.5 10.5T898-752q11 5 16.5 15t5.5 21v482q0 23-19.5 35t-40.5 1q-37-20-77.5-31T700-240q-60 0-116 21t-104 59Zm80-200v-380l200-200v400L560-360Zm-160 65v-396q-33-14-68.5-21.5T260-720q-37 0-72 7t-68 21v397q35-13 69.5-19t70.5-6q36 0 70.5 6t69.5 19Zm0 0v-396 396Z" />
  </svg>
);

export default function ProfilesPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const [createDialogOpen, setCreateDialogOpen] = createSignal(false);
  const [newUsername, setNewUsername] = createSignal("");
  const [createError, setCreateError] = createSignal("");
  const [isSubmitting, setIsSubmitting] = createSignal(false);
  const [isSwitching, setIsSwitching] = createSignal(false);
  const [isRedirecting, setIsRedirecting] = createSignal(false);
  const [deleteTarget, setDeleteTarget] = createSignal<any | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = createSignal("");
  const [isDeleting, setIsDeleting] = createSignal(false);

  const promptDeleteProfile = (p: any) => {
    setDeleteTarget(p);
    setDeleteConfirmText("");
  };

  const handleConfirmDelete = async () => {
    const target = deleteTarget();
    if (!target || deleteConfirmText().trim() !== "DELETE") return;
    setIsDeleting(true);
    try {
      const ok = await deleteProfile(target.id);
      if (ok) {
        setDeleteTarget(null);
        setDeleteConfirmText("");
      }
    } finally {
      setIsDeleting(false);
    }
  };

  // Auto-skip splash screen if user enabled it and did not manually click with ?force=true
  onMount(() => {
    const isForced = location.search.includes("force=true");
    if (settings.skipSplashScreen && !isForced && activeProfile()) {
      setIsRedirecting(true);
        navigate("/library", { replace: true });
    }
  });

  const handleSelect = async (profileId: string) => {
    setIsRedirecting(true);
    try {
      const res = await selectProfile(profileId);
      if (res.success) {
        navigate("/library", { replace: true });
      } else {
        setIsRedirecting(false);
      }
    } catch {
      setIsRedirecting(false);
    }
  };

  const handleCreateSubmit = async (e: Event) => {
    e.preventDefault();
    setCreateError("");
    const clean = sanitizeUsername(newUsername());
    if (!clean) {
      setCreateError("Username is required (lowercase letters, numbers, hyphens only).");
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await createProfile(clean);
      if (res.success) {
        setCreateDialogOpen(false);
        setNewUsername("");
        navigate("/library", { replace: true });
      } else {
        setCreateError(res.error || "Failed to create profile.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSwitchFile = async () => {
    setIsSwitching(true);
    try {
      await switchLibraryFile();
    } finally {
      setIsSwitching(false);
    }
  };

  const sanitizedPreview = () => sanitizeUsername(newUsername()) || "username";

  return (
    <div class="relative min-h-screen w-full overflow-hidden bg-background select-none">
      <Show when={isRedirecting()}>
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm select-none">
          <BookLoader label="Opening library..." />
        </div>
      </Show>
      <div class="absolute inset-0 bg-grid-slate-800/[0.2] [mask-image:linear-gradient(to_bottom,white_20%,transparent_100%)]" />

      <div class="container relative z-10 mx-auto flex min-h-screen flex-col items-center justify-center px-4 py-10">
        <header class="flex flex-col items-center text-center max-w-2xl mb-8">
          <div class="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg">
            <BulletBookIcon />
          </div>
          <h1 class="font-headline text-4xl font-bold tracking-tight text-foreground md:text-6xl">
            BulletBook
          </h1>
          <p class="mt-2 text-base text-muted-foreground md:text-lg">
            Personal desktop book journal. Multi-profile local storage.
          </p>
        </header>

        {/* Profile Selection / Creation Section */}
        <Show
          when={profiles().length > 0}
          fallback={
            /* First-time onboarding: Create first profile */
            <div class="w-full max-w-md bg-card/70 backdrop-blur-md border rounded-xl p-6 shadow-xl space-y-4">
              <div class="text-center space-y-1">
                <h2 class="font-headline text-xl font-bold text-foreground">
                  Welcome! Create Your Profile
                </h2>
                <p class="text-xs text-muted-foreground">
                  Set a username to create your dedicated local database and reading journal.
                </p>
              </div>

              <form onSubmit={handleCreateSubmit} class="space-y-4">
                <div class="space-y-1.5">
                  <Label>Username (one word, lowercase)</Label>
                  <Input
                    placeholder="e.g. brendan"
                    value={newUsername()}
                    onInput={(e) => setNewUsername(sanitizeUsername(e.currentTarget.value))}
                    maxLength={20}
                    class="font-mono text-sm select-text"
                    autofocus
                  />
                  <p class="text-[11px] text-muted-foreground">
                    Only lowercase letters, numbers, and hyphens. No spaces.
                  </p>
                </div>

                <Show when={createError()}>
                  <p class="text-xs text-destructive font-medium">{createError()}</p>
                </Show>

                <div class="rounded-lg border bg-muted/40 p-3 text-[11px] font-mono text-muted-foreground space-y-1">
                  <p class="font-semibold text-foreground font-sans">
                    Files generated for this profile:
                  </p>
                  <div class="truncate text-primary">
                    📁 bulletbook_{sanitizedPreview()}_app_database.json
                  </div>
                  <div class="truncate text-primary">
                    📁 bulletbook_{sanitizedPreview()}_book_data.json
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={isSubmitting() || !newUsername().trim()}
                  class="w-full gap-2 font-semibold"
                >
                  <Show when={isSubmitting()} fallback={<ArrowRight class="h-4 w-4" />}>
                    <Loader2 class="h-4 w-4 animate-spin" />
                  </Show>
                  Create Profile &amp; Enter Library
                </Button>
              </form>
            </div>
          }
        >
          {/* Multi-profile Selector Grid */}
          <div class="w-full max-w-3xl space-y-6">
            <div class="text-center space-y-1">
              <h2 class="text-lg font-semibold text-foreground">Select a Profile</h2>
              <p class="text-xs text-muted-foreground">
                Up to {MAX_PROFILES} profiles supported with isolated local databases and reading lists.
              </p>
            </div>

            {/* Profile Grid */}
            <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              <For each={profiles()}>
                {(p) => {
                  const isActive = () => activeProfile()?.id === p.id;
                  return (
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => handleSelect(p.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          handleSelect(p.id);
                        }
                      }}
                      class={cn(
                        "relative flex flex-col items-center justify-center p-4 rounded-xl border bg-card/60 backdrop-blur-sm transition-all duration-200 cursor-pointer text-center group select-none",
                        "hover:bg-accent/40 hover:border-primary/50 hover:shadow-md hover:-translate-y-0.5",
                        isActive() && "border-primary ring-1 ring-primary/40 bg-card/90"
                      )}
                    >
                      {/* Delete Profile Trashcan Button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          promptDeleteProfile(p);
                        }}
                        class="absolute top-2 right-2 p-1.5 rounded-lg text-muted-foreground/60 hover:text-destructive hover:bg-destructive/10 opacity-70 group-hover:opacity-100 transition-all duration-150 z-10"
                        title={`Delete profile ${p.username}`}
                      >
                        <Trash2 class="h-4 w-4" />
                      </button>

                      <div class="relative mb-2.5">
                        <Avatar
                          src={p.photo}
                          alt={p.username}
                          fallback={p.username.charAt(0).toUpperCase()}
                          class="h-16 w-16 border-2 border-border group-hover:border-primary transition-colors shadow-sm"
                          fallbackClass="bg-primary/10 text-primary text-xl font-bold font-headline"
                        />
                        <Show when={isActive()}>
                          <div
                            class="absolute -bottom-1 -right-1 bg-primary text-primary-foreground p-1 rounded-full shadow-sm"
                            title="Active Profile"
                          >
                            <Check class="h-3 w-3 stroke-[3]" />
                          </div>
                        </Show>
                      </div>

                      <span class="font-semibold text-sm text-foreground truncate max-w-full font-mono">
                        {p.username}
                      </span>
                      <span class="text-[11px] text-muted-foreground mt-0.5">
                        {typeof p.bookCount === "number" ? `${p.bookCount} books` : "Ready"}
                      </span>
                    </div>
                  );
                }}
              </For>

              {/* Add Profile Card */}
              <Show when={profiles().length < MAX_PROFILES}>
                <button
                  type="button"
                  onClick={() => {
                    setCreateError("");
                    setNewUsername("");
                    setCreateDialogOpen(true);
                  }}
                  class="flex flex-col items-center justify-center p-4 rounded-xl border-2 border-dashed border-muted-foreground/30 bg-muted/10 hover:bg-muted/30 hover:border-primary/50 transition-all duration-200 cursor-pointer text-center group min-h-[136px]"
                >
                  <div class="h-12 w-12 rounded-full border border-dashed border-muted-foreground/40 flex items-center justify-center text-muted-foreground group-hover:text-primary group-hover:border-primary transition-colors mb-2">
                    <Plus class="h-6 w-6" />
                  </div>
                  <span class="text-xs font-semibold text-muted-foreground group-hover:text-foreground transition-colors">
                    Add Profile
                  </span>
                  <span class="text-[10px] text-muted-foreground">
                    ({profiles().length}/{MAX_PROFILES} used)
                  </span>
                </button>
              </Show>
            </div>

            {/* Primary Enter Library Action */}
            <Show when={activeProfile()}>
              <div class="flex justify-center pt-2">
                <Button
                  size="lg"
                  onClick={() => handleSelect(activeProfile()!.id)}
                  class="gap-2 px-8 font-semibold shadow-md hover:shadow-lg transition-all"
                >
                  <span>Open Library ({activeProfile()?.username})</span>
                  <ArrowRight class="h-4 w-4" />
                </Button>
              </div>
            </Show>

            {/* Skip Splash Option */}
            <div class="flex flex-col items-center gap-2 pt-2">
              <Checkbox
                checked={settings.skipSplashScreen}
                onChange={(checked) => updateSetting("skipSplashScreen", checked)}
              >
                Skip splash screen on next launch (loads last active profile)
              </Checkbox>
            </div>

            {/* Current Profile File Path Bar */}
            <Show when={activeProfile()}>
              <div class="mt-6 flex flex-col sm:flex-row items-center gap-3 text-xs text-muted-foreground bg-card/60 backdrop-blur-sm border rounded-lg px-4 py-3 max-w-xl mx-auto w-full shadow-sm">
                <span class="font-semibold shrink-0 text-foreground">
                  Active file ({activeProfile()?.username}):
                </span>
                <span class="font-mono truncate flex-1 text-muted-foreground text-center sm:text-left" title={dataPath()}>
                  {fileName(dataPath()) || `bulletbook_${activeProfile()?.username}_book_data.json`}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleSwitchFile}
                  disabled={isSwitching()}
                  class="shrink-0 h-8 text-xs gap-1.5 w-full sm:w-auto"
                >
                  <Show when={isSwitching()} fallback={<FolderSync class="h-3.5 w-3.5 text-primary" />}>
                    <Loader2 class="h-3.5 w-3.5 animate-spin" />
                  </Show>
                  <span>Switch File</span>
                </Button>
              </div>
            </Show>
          </div>
        </Show>

        {/* Dialog for Adding a New Profile */}
        <Dialog open={createDialogOpen()} onOpenChange={setCreateDialogOpen}>
          <DialogContent class="sm:max-w-md">
            <DialogHeader>
              <DialogTitle class="font-headline text-xl">Create New Profile</DialogTitle>
              <DialogDescription class="text-xs">
                Creates an independent profile with dedicated database and book files (up to {MAX_PROFILES} total).
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleCreateSubmit} class="space-y-4 pt-2">
              <div class="space-y-1.5">
                <Label>Username (one word, lowercase)</Label>
                <Input
                  placeholder="e.g. alex"
                  value={newUsername()}
                  onInput={(e) => setNewUsername(sanitizeUsername(e.currentTarget.value))}
                  maxLength={20}
                  class="font-mono text-sm select-text"
                  autofocus
                />
                <p class="text-[11px] text-muted-foreground">
                  No spaces or uppercase letters. E.g., &ldquo;brendan&rdquo;, &ldquo;sarah&rdquo;, &ldquo;reader1&rdquo;.
                </p>
              </div>

              <Show when={createError()}>
                <p class="text-xs text-destructive font-medium">{createError()}</p>
              </Show>

              <div class="rounded-lg border bg-muted/40 p-3 text-[11px] font-mono text-muted-foreground space-y-1">
                <p class="font-semibold text-foreground font-sans">Files created for this profile:</p>
                <div class="truncate text-primary">📁 bulletbook_{sanitizedPreview()}_app_database.json</div>
                <div class="truncate text-primary">📁 bulletbook_{sanitizedPreview()}_book_data.json</div>
              </div>

              <DialogFooter class="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCreateDialogOpen(false)}
                  disabled={isSubmitting()}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting() || !newUsername().trim()} class="gap-1.5">
                  <Show when={isSubmitting()}>
                    <Loader2 class="h-4 w-4 animate-spin" />
                  </Show>
                  Create Profile
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Delete Profile Confirmation Dialog */}
        <Dialog
          open={deleteTarget() !== null}
          onOpenChange={(open) => {
            if (!open) {
              setDeleteTarget(null);
              setDeleteConfirmText("");
            }
          }}
        >
          <DialogContent class="sm:max-w-md">
            <DialogHeader>
              <div class="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                <AlertTriangle class="h-6 w-6" />
              </div>
              <DialogTitle class="font-headline text-xl text-center">Are you sure?</DialogTitle>
              <DialogDescription class="text-xs text-center space-y-1">
                <span>
                  This will permanently delete profile <strong class="text-foreground font-mono">{deleteTarget()?.username}</strong> along with its local database and reading list. This action cannot be undone.
                </span>
              </DialogDescription>
            </DialogHeader>

            <div class="space-y-3 py-2">
              <Label class="text-xs">
                To confirm, type <span class="font-mono font-bold text-destructive">DELETE</span> in the box below:
              </Label>
              <Input
                placeholder="DELETE"
                value={deleteConfirmText()}
                onInput={(e) => setDeleteConfirmText(e.currentTarget.value)}
                class="font-mono text-center tracking-widest text-sm"
                autofocus
              />
            </div>

            <DialogFooter class="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setDeleteTarget(null);
                  setDeleteConfirmText("");
                }}
                disabled={isDeleting()}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={deleteConfirmText().trim() !== "DELETE" || isDeleting()}
                onClick={handleConfirmDelete}
                class="gap-1.5 font-semibold"
              >
                <Show when={isDeleting()} fallback={<Trash2 class="h-4 w-4" />}>
                  <Loader2 class="h-4 w-4 animate-spin" />
                </Show>
                <span>Yes, Delete Profile</span>
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
