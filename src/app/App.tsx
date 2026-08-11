import React from "react";
import { RouterProvider } from "react-router";
import { router } from "./routes";
import { AuthProvider } from "./context/AuthContext";
import { CurrencyProvider } from "./context/CurrencyContext";
import { NotificationsProvider } from "./context/NotificationsContext";
import { FinanceProvider } from "./context/FinanceContext";
import { BudgetProvider } from "./context/BudgetContext";
import { GoalsProvider } from "./context/GoalsContext";
import { NotificationWatcher } from "./components/NotificationWatcher";
import { Toaster } from "sonner";

export default function App() {
  return (
    <AuthProvider>
      {/* CurrencyProvider wraps everything so useCurrency() is available app-wide */}
      <CurrencyProvider>
        {/* NotificationsProvider sits above Finance/Budget/Goals so they can consume it */}
        <NotificationsProvider>
          <FinanceProvider>
            <BudgetProvider>
              <GoalsProvider>
                {/* Null-render bridge — watches all contexts and fires notifications */}
                <NotificationWatcher />
                <RouterProvider router={router} />
                <Toaster
                  position="bottom-center"
                  theme="light"
                  toastOptions={{
                    style: {
                      borderRadius: '14px',
                      fontSize: '14px',
                      background: '#ffffff',
                      color: '#0f172a',
                      border: '1px solid #e9d5ff',
                      boxShadow: '0 4px 20px rgba(105,0,253,0.08)',
                    },
                  }}
                />
              </GoalsProvider>
            </BudgetProvider>
          </FinanceProvider>
        </NotificationsProvider>
      </CurrencyProvider>
    </AuthProvider>
  );
}
