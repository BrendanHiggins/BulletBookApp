"use client";

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ExternalLink, Coffee, BookOpen } from "lucide-react";

interface AboutModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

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

export function AboutModal({ open, onOpenChange }: AboutModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="items-center text-center space-y-3">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md">
            <BulletBookIcon className="h-9 w-9" />
          </div>
          <div>
            <DialogTitle className="font-headline text-2xl font-bold tracking-tight">
              BulletBook Desktop
            </DialogTitle>
            <DialogDescription className="text-xs font-mono text-muted-foreground mt-0.5">
              Version 1.0.0 · Local &amp; Private
            </DialogDescription>
          </div>
        </DialogHeader>

        <div className="space-y-4 text-sm text-muted-foreground leading-relaxed">
          <p>
            Designed for minimalist, no-frills book tracking. Inspired by bullet journals, stored securely in a local JSON file on your machine. No accounts, no cloud sync, no tracking. Free.
          </p>

          <div className="rounded-lg border bg-muted/40 p-3 space-y-2 text-xs">
            <p className="font-semibold text-foreground">Desktop Keyboard Shortcuts</p>
            <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px]">
              <div><kbd className="px-1.5 py-0.5 rounded bg-muted border">Ctrl+N</kbd> Add Book</div>
              <div><kbd className="px-1.5 py-0.5 rounded bg-muted border">Ctrl+F</kbd> Search</div>
              <div><kbd className="px-1.5 py-0.5 rounded bg-muted border">Ctrl+O</kbd> Switch File</div>
              <div><kbd className="px-1.5 py-0.5 rounded bg-muted border">Ctrl+,</kbd> Settings</div>
              <div><kbd className="px-1.5 py-0.5 rounded bg-muted border">Ctrl+1</kbd> Library</div>
              <div><kbd className="px-1.5 py-0.5 rounded bg-muted border">Ctrl+2</kbd> Dashboard</div>
              <div><kbd className="px-1.5 py-0.5 rounded bg-muted border">Ctrl+3</kbd> Badges</div>
              <div><kbd className="px-1.5 py-0.5 rounded bg-muted border">Esc</kbd> Close Modal</div>
            </div>
          </div>

          <div className="rounded-lg border bg-muted/40 p-3 space-y-1.5 text-xs">
            <p className="font-semibold text-foreground">Our Philosophy</p>
            <p>
              This app follows the principles of &ldquo;Worse is better&rdquo; and &ldquo;Less is more.&rdquo; Everything is done by hand to foster an intentional and personal connection with your reading list. No subscriptions, no cloud tracking, no distraction.
            </p>
          </div>

          <div className="flex flex-col items-center gap-2 pt-1 text-center text-xs">
            <p className="text-muted-foreground">
              BulletBook is free and open-source.
            </p>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs"
            >
              <a
                href="https://www.buymeacoffee.com/bhiggins"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Coffee className="h-3.5 w-3.5 text-amber-500" />
                <span>Buy me a coffee</span>
                <ExternalLink className="h-3 w-3 text-muted-foreground" />
              </a>
            </Button>

            <div className="pt-2 flex flex-col items-center gap-1.5">
              <span className="text-[11px] text-muted-foreground">Support in another way</span>
              <Button
                asChild
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs"
              >
                <a
                  href="https://www.amazon.com/dp/B0H9WMHP96"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <BookOpen className="h-3.5 w-3.5 text-primary" />
                  <span>Purchase my book <em>The Arbiter</em></span>
                  <ExternalLink className="h-3 w-3 text-muted-foreground" />
                </a>
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
