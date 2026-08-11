import React from "react";
import { createBrowserRouter } from "react-router";
import { MainLayout } from "./layouts/MainLayout";
import { Dashboard } from "./pages/Dashboard";
import { Transactions } from "./pages/Transactions";
import { PlaceholderPage } from "./pages/PlaceholderPage";
import { SignIn } from "./pages/SignIn";
import { SignUp } from "./pages/SignUp";
import { Onboarding } from "./pages/Onboarding";
import { Setup } from "./pages/Setup";
import { Profile } from "./pages/Profile";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { Budget } from "./pages/Budget";
import { Goals } from "./pages/Goals";
import { Analytics } from "./pages/Analytics";
import { CurrencySetup } from "./pages/CurrencySetup";
import { Settings } from "./pages/Settings";

export const router = createBrowserRouter([
  {
    path: "/welcome",
    element: <Onboarding />,
  },
  {
    path: "/signin",
    element: <SignIn />,
  },
  {
    path: "/signup",
    element: <SignUp />,
  },
  {
    path: "/",
    element: <ProtectedRoute />,
    children: [
      {
        path: "/",
        element: <MainLayout />,
        children: [
          { index: true, element: <Dashboard /> },
          { path: "transactions", element: <Transactions /> },
          { path: "budget", element: <Budget /> },
          { path: "goals", element: <Goals /> },
          { path: "analytics", element: <Analytics /> },
          { path: "profile", element: <Profile /> },
          { path: "settings", element: <Settings /> },
          { path: "*", element: <PlaceholderPage title="Page Not Found" /> },
        ],
      },
      {
        path: "/setup",
        element: <Setup />,
      },
      {
        path: "/currency-setup",
        element: <CurrencySetup />,
      },
    ],
  },
]);