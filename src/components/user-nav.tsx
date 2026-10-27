"use client";

import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Settings, Info, BookOpen, Home, Users } from "lucide-react";
import Link from "next/link";
import { AboutModal } from "@/components/about-modal";
import { useSettings } from "@/context/settings-provider";

export function UserNav() {
  const [aboutOpen, setAboutOpen] = useState(false);
  const { username, profilePhoto } = useSettings();

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full hover:bg-secondary/60">
            <Avatar className="h-8 w-8">
              {profilePhoto ? (
                <AvatarImage src={profilePhoto} alt={username} className="object-cover" />
              ) : null}
              <AvatarFallback className="bg-primary/20 text-primary">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -960 960 960" fill="currentColor" className="h-4 w-4">
                  <path d="M480-160q-48-38-104-59t-116-21q-42 0-82.5 11T100-198q-21 11-40.5-1T40-234v-482q0-11 5.5-21T62-752q46-24 96-36t102-12q58 0 113.5 15T480-740v484q51-32 107-48t113-16q36 0 70.5 6t69.5 18v-480q15 5 29.5 10.5T898-752q11 5 16.5 15t5.5 21v482q0 23-19.5 35t-40.5 1q-37-20-77.5-31T700-240q-60 0-116 21t-104 59Zm80-200v-380l200-200v400L560-360Zm-160 65v-396q-33-14-68.5-21.5T260-720q-37 0-72 7t-68 21v397q35-13 69.5-19t70.5-6q36 0 70.5 6t69.5 19Zm0 0v-396 396Z"/>
                </svg>
              </AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-44" align="end" sideOffset={8}>
          <DropdownMenuItem asChild>
            <Link href="/?force=true" className="flex items-center gap-2 cursor-pointer w-full">
              <Users className="h-4 w-4 text-muted-foreground" />
              <span>Switch Profile</span>
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/settings" className="flex items-center gap-2 cursor-pointer w-full">
              <Settings className="h-4 w-4 text-muted-foreground" />
              <span>Settings</span>
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem 
            onSelect={() => setAboutOpen(true)}
            className="flex items-center gap-2 cursor-pointer w-full"
          >
            <Info className="h-4 w-4 text-muted-foreground" />
            <span>About</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AboutModal open={aboutOpen} onOpenChange={setAboutOpen} />
    </>
  );
}
