"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ArrowRight, FolderSync, Loader2, Plus, UserPlus, BookOpen, Check, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useBooks } from "@/hooks/use-books";
import { useSettings } from "@/context/settings-provider";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { BookLoader } from "@/components/ui/book-loader";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { ProfileItem } from "@/types";

const BulletBookIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    viewBox="0 -960 960 960" 
    fill="currentColor" 
    {...props}
  >
    <path d="M480-160q-48-38-104-59t-116-21q-42 0-82.5 11T100-198q-21 11-40.5-1T40-234v-482q0-11 5.5-21T62-752q46-24 96-36t102-12q58 0 113.5 15T480-740v484q51-32 107-48t113-16q36 0 70.5 6t69.5 18v-480q15 5 29.5 10.5T898-752q11 5 16.5 15t5.5 21v482q0 23-19.5 35t-40.5 1q-37-20-77.5-31T700-240q-60 0-116 21t-104 59Zm80-200v-380l200-200v400L560-360Zm-160 65v-396q-33-14-68.5-21.5T260-720q-37 0-72 7t-68 21v397q35-13 69.5-19t70.5-6q36 0 70.5 6t69.5 19Zm0 0v-396 396Z"/>
  </svg>
);

export default function Home() {
  const router = useRouter();
  const { dataPath, switchLibraryFile, loading: booksLoading } = useBooks();
  const { 
    profiles, 
    activeProfile, 
    selectProfile, 
    createProfile, 
    skipSplashScreen, 
    setSkipSplashScreen,
    appDatabasePath,
    isMounted,
  } = useSettings();

  const [isRedirecting, setIsRedirecting] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newUsername, setNewUsername] = useState("");
  const [createError, setCreateError] = useState("");

  // Auto-skip splash screen if user enabled it and did not manually click "View Splash" with ?force=true
  useEffect(() => {
    if (typeof window !== "undefined") {
      const isForced = window.location.search.includes("force=true");
      if (skipSplashScreen && !isForced && activeProfile) {
        setIsRedirecting(true);
        router.replace("/library");
      }
    }
  }, [skipSplashScreen, activeProfile, router]);

  // Safety fallback if client router navigation stalls in custom protocol
  useEffect(() => {
    if (!isRedirecting) return;
    const timer = setTimeout(() => {
      if (typeof window !== "undefined" && !window.location.pathname.includes("/library")) {
        window.location.href = "/library/";
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [isRedirecting]);

  const sanitizeInput = (val: string) => {
    return val.toLowerCase().replace(/[^a-z0-9_-]/g, "");
  };

  const handleSelect = async (profileId: string) => {
    setIsRedirecting(true);
    const res = await selectProfile(profileId);
    if (res.success) {
      router.replace("/library");
    } else {
      setIsRedirecting(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError("");
    const sanitized = sanitizeInput(newUsername);
    if (!sanitized) {
      setCreateError("Username is required (lowercase letters, numbers, hyphens only).");
      return;
    }
    if (sanitized.length > 20) {
      setCreateError("Username must be 20 characters or fewer.");
      return;
    }
    if (profiles.some((p) => p.username === sanitized)) {
      setCreateError(`Profile "${sanitized}" already exists.`);
      return;
    }
    if (profiles.length >= 6) {
      setCreateError("Maximum limit of 6 profiles reached.");
      return;
    }

    setIsCreating(true);
    try {
      const res = await createProfile(sanitized);
      if (res.success && res.profile) {
        setCreateDialogOpen(false);
        setNewUsername("");
        setIsRedirecting(true);
        router.replace("/library");
      } else {
        setCreateError(res.error || "Failed to create profile.");
      }
    } finally {
      setIsCreating(false);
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

  if (!isMounted || isRedirecting) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background select-none">
        <BookLoader label={isRedirecting ? "Opening library..." : "Loading profiles..."} />
      </div>
    );
  }

  const sanitizedPreview = sanitizeInput(newUsername) || "username";

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-background select-none">
      <div className="absolute inset-0 bg-grid-slate-800/[0.2] [mask-image:linear-gradient(to_bottom,white_20%,transparent_100%)]"></div>
      
      <div className="container relative z-10 mx-auto flex min-h-screen flex-col items-center justify-center px-4 py-10">
        <header className="flex flex-col items-center text-center max-w-2xl mb-8">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg">
            <BulletBookIcon className="h-8 w-8" />
          </div>
          <h1 className="font-headline text-4xl font-bold tracking-tight text-foreground md:text-6xl">
            BulletBook
          </h1>
          <p className="mt-2 text-base text-muted-foreground md:text-lg">
            Personal desktop book journal. Multi-profile local storage.
          </p>
        </header>

        {/* Profile Selection / Creation Section */}
        {profiles.length === 0 ? (
          /* First-time onboarding: Create first profile */
          <div className="w-full max-w-md bg-card/70 backdrop-blur-md border rounded-xl p-6 shadow-xl space-y-4">
            <div className="text-center space-y-1">
              <h2 className="font-headline text-xl font-bold text-foreground">Welcome! Create Your Profile</h2>
              <p className="text-xs text-muted-foreground">
                Set a username to create your dedicated local database and reading journal.
              </p>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="init-username" className="text-xs font-semibold text-foreground">
                  Username (one word, lowercase)
                </label>
                <Input
                  id="init-username"
                  placeholder="e.g. brendan"
                  value={newUsername}
                  onChange={(e) => setNewUsername(sanitizeInput(e.target.value))}
                  onInput={(e) => setNewUsername(sanitizeInput((e.target as HTMLInputElement).value))}
                  maxLength={20}
                  className="font-mono text-sm select-text"
                  autoFocus
                />
                <p className="text-[11px] text-muted-foreground">
                  Only lowercase letters, numbers, and hyphens. No spaces.
                </p>
              </div>

              {createError && (
                <p className="text-xs text-destructive font-medium">{createError}</p>
              )}

              <div className="rounded-lg border bg-muted/40 p-3 text-[11px] font-mono text-muted-foreground space-y-1">
                <p className="font-semibold text-foreground font-sans">Files generated for this profile:</p>
                <div className="truncate text-primary">📁 bulletbook_{sanitizedPreview}_app_database.json</div>
                <div className="truncate text-primary">📁 bulletbook_{sanitizedPreview}_book_data.json</div>
              </div>

              <Button type="submit" disabled={isCreating || !newUsername.trim()} className="w-full gap-2 font-semibold">
                {isCreating ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                Create Profile & Enter Library
              </Button>
            </form>
          </div>
        ) : (
          /* Multi-profile Selector Grid */
          <div className="w-full max-w-3xl space-y-6">
            <div className="text-center space-y-1">
              <h2 className="text-lg font-semibold text-foreground">Select a Profile</h2>
              <p className="text-xs text-muted-foreground">
                Up to 6 profiles supported with isolated local databases and reading lists.
              </p>
            </div>

            {/* Profile Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {profiles.map((p) => {
                const isActive = activeProfile?.id === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelect(p.id)}
                    className={cn(
                      "flex flex-col items-center justify-center p-4 rounded-xl border bg-card/60 backdrop-blur-sm transition-all duration-200 cursor-pointer text-center group",
                      "hover:bg-accent/40 hover:border-primary/50 hover:shadow-md hover:-translate-y-0.5",
                      isActive && "border-primary ring-1 ring-primary/40 bg-card/90"
                    )}
                  >
                    <div className="relative mb-2.5">
                      <Avatar className="h-16 w-16 border-2 border-border group-hover:border-primary transition-colors shadow-sm">
                        {p.photo ? (
                          <AvatarImage src={p.photo} alt={p.username} className="object-cover" />
                        ) : null}
                        <AvatarFallback className="bg-primary/10 text-primary text-xl font-bold font-headline">
                          {p.username.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      {isActive && (
                        <div className="absolute -bottom-1 -right-1 bg-primary text-primary-foreground p-1 rounded-full shadow-sm" title="Active Profile">
                          <Check className="h-3 w-3 stroke-[3]" />
                        </div>
                      )}
                    </div>

                    <span className="font-semibold text-sm text-foreground truncate max-w-full font-mono">
                      {p.username}
                    </span>
                    <span className="text-[11px] text-muted-foreground mt-0.5">
                      {typeof p.bookCount === "number" ? `${p.bookCount} books` : "Ready"}
                    </span>
                  </button>
                );
              })}

              {/* Add Profile Card */}
              {profiles.length < 6 && (
                <button
                  type="button"
                  onClick={() => {
                    setCreateError("");
                    setNewUsername("");
                    setCreateDialogOpen(true);
                  }}
                  className="flex flex-col items-center justify-center p-4 rounded-xl border-2 border-dashed border-muted-foreground/30 bg-muted/10 hover:bg-muted/30 hover:border-primary/50 transition-all duration-200 cursor-pointer text-center group min-h-[136px]"
                >
                  <div className="h-12 w-12 rounded-full border border-dashed border-muted-foreground/40 flex items-center justify-center text-muted-foreground group-hover:text-primary group-hover:border-primary transition-colors mb-2">
                    <Plus className="h-6 w-6" />
                  </div>
                  <span className="text-xs font-semibold text-muted-foreground group-hover:text-foreground transition-colors">
                    Add Profile
                  </span>
                  <span className="text-[10px] text-muted-foreground">
                    ({profiles.length}/6 used)
                  </span>
                </button>
              )}
            </div>

            {/* Skip Splash Option */}
            <div className="flex flex-col items-center gap-2 pt-2">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="skip-splash"
                  checked={skipSplashScreen}
                  onCheckedChange={(checked) => setSkipSplashScreen(Boolean(checked))}
                />
                <label
                  htmlFor="skip-splash"
                  className="text-xs text-muted-foreground select-none cursor-pointer hover:text-foreground transition-colors"
                >
                  Skip splash screen on next launch (loads last active profile)
                </label>
              </div>
            </div>

            {/* Current Profile File Path Bar */}
            {activeProfile && (
              <div className="mt-6 flex flex-col sm:flex-row items-center gap-3 text-xs text-muted-foreground bg-card/60 backdrop-blur-sm border rounded-lg px-4 py-3 max-w-xl mx-auto w-full shadow-sm">
                <span className="font-semibold shrink-0 text-foreground">
                  Active file ({activeProfile.username}):
                </span>
                <span className="font-mono truncate flex-1 text-muted-foreground text-center sm:text-left" title={dataPath}>
                  {booksLoading ? "Loading..." : (dataPath ? dataPath.split(/[/\\]/).pop() : `bulletbook_${activeProfile.username}_book_data.json`)}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleSwitchFile}
                  disabled={isSwitching}
                  className="shrink-0 h-8 text-xs gap-1.5 w-full sm:w-auto"
                >
                  {isSwitching ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <FolderSync className="h-3.5 w-3.5 text-primary" />
                  )}
                  <span>Switch File</span>
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Dialog for Adding a New Profile */}
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="font-headline text-xl">Create New Profile</DialogTitle>
              <DialogDescription className="text-xs">
                Creates an independent profile with dedicated database and book files (up to 6 total).
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleCreateSubmit} className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <label htmlFor="modal-username" className="text-xs font-semibold text-foreground">
                  Username (one word, lowercase)
                </label>
                <Input
                  id="modal-username"
                  placeholder="e.g. alex"
                  value={newUsername}
                  onChange={(e) => setNewUsername(sanitizeInput(e.target.value))}
                  onInput={(e) => setNewUsername(sanitizeInput((e.target as HTMLInputElement).value))}
                  maxLength={20}
                  className="font-mono text-sm select-text"
                  autoFocus
                />
                <p className="text-[11px] text-muted-foreground">
                  No spaces or uppercase letters. E.g., &ldquo;brendan&rdquo;, &ldquo;sarah&rdquo;, &ldquo;reader1&rdquo;.
                </p>
              </div>

              {createError && (
                <p className="text-xs text-destructive font-medium">{createError}</p>
              )}

              <div className="rounded-lg border bg-muted/40 p-3 text-[11px] font-mono text-muted-foreground space-y-1">
                <p className="font-semibold text-foreground font-sans">Files created for this profile:</p>
                <div className="truncate text-primary">📁 bulletbook_{sanitizedPreview}_app_database.json</div>
                <div className="truncate text-primary">📁 bulletbook_{sanitizedPreview}_book_data.json</div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCreateDialogOpen(false)}
                  disabled={isCreating}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isCreating || !newUsername.trim()} className="gap-1.5">
                  {isCreating && <Loader2 className="h-4 w-4 animate-spin" />}
                  Create Profile
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
