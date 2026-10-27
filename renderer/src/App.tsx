import { createEffect } from "solid-js";
import { HashRouter, Route } from "@solidjs/router";
import { applyThemeClass } from "@/stores/settings";
import { DynamicBackground } from "@/components/dynamic-background";
import { Toaster } from "@/components/toaster";
import { AppLayout } from "@/components/layout";

import ProfilesPage from "@/pages/Profiles";
import LibraryPage from "@/pages/Library";
import DashboardPage from "@/pages/Dashboard";
import AchievementsPage from "@/pages/Achievements";
import SettingsPage from "@/pages/Settings";

export default function App() {
  createEffect(() => {
    applyThemeClass();
  });

  return (
    <>
      <DynamicBackground />
      <HashRouter>
        <Route path="/" component={ProfilesPage} />
        <Route
          path="/library"
          component={() => (
            <AppLayout>
              <LibraryPage />
            </AppLayout>
          )}
        />
        <Route
          path="/dashboard"
          component={() => (
            <AppLayout>
              <DashboardPage />
            </AppLayout>
          )}
        />
        <Route
          path="/achievements"
          component={() => (
            <AppLayout>
              <AchievementsPage />
            </AppLayout>
          )}
        />
        <Route
          path="/settings"
          component={() => (
            <AppLayout>
              <SettingsPage />
            </AppLayout>
          )}
        />
        <Route path="*" component={ProfilesPage} />
      </HashRouter>
      <Toaster />
    </>
  );
}
