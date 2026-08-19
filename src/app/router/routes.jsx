import { ApplicationLayout } from "../layouts/ApplicationLayout.jsx";
import { PublicLayout } from "../layouts/PublicLayout.jsx";
import { AppPlaceholderPage } from "../../features/foundation/pages/AppPlaceholderPage.jsx";
import { LoginPage } from "../../features/auth/pages/LoginPage.jsx";
import { RegisterPage } from "../../features/auth/pages/RegisterPage.jsx";
import { HomePage } from "../../features/foundation/pages/HomePage.jsx";
import { NotFoundPage } from "../../features/foundation/pages/NotFoundPage.jsx";
import { ProtectedRoute } from "./ProtectedRoute.jsx";
import { SettingsPage } from "../../features/settings/pages/SettingsPage.jsx";

const applicationPages = {
  dashboard: {
    title: "Dashboard",
    description: "The future home for a clear view of focus progress and recent activity.",
    phase: "Phase 13",
  },
  focus: {
    title: "Focus",
    description: "The future home for reliable stopwatch, countdown, custom, and Pomodoro sessions.",
    phase: "Phases 6–8",
  },
  subjects: {
    title: "Subjects",
    description: "The future home for organizing areas of study and focused work.",
    phase: "Phase 4",
  },
  tasks: {
    title: "Tasks",
    description: "The future home for subject-based work with priorities and focus estimates.",
    phase: "Phase 5",
  },
  activity: {
    title: "Activity",
    description: "The future home for inspecting and managing recorded focus sessions.",
    phase: "Phase 10",
  },
  analytics: {
    title: "Analytics",
    description: "The future home for session-derived insights without duplicated counters.",
    phase: "Phase 12",
  },
  goals: {
    title: "Goals",
    description: "The future home for daily, weekly, monthly, and yearly focus targets.",
    phase: "Phase 11",
  },
};

export const appRoutes = [
  {
    element: <PublicLayout />,
    children: [
      { path: "/", element: <HomePage /> },
      { path: "/login", element: <LoginPage /> },
      { path: "/register", element: <RegisterPage /> },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <ApplicationLayout />,
        children: [
          ...Object.entries(applicationPages).map(([path, page]) => ({
            path: `/${path}`,
            element: <AppPlaceholderPage {...page} />,
          })),
          { path: "/settings", element: <SettingsPage /> },
        ],
      },
    ],
  },
  { path: "*", element: <NotFoundPage /> },
];
