import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { BrowserRouter, Link, Navigate, Route, Routes } from "react-router-dom";
import { BookingPage } from "./features/bookings/booking-page";
import { CatalogPage } from "./features/catalog/catalog-page";
import { LoginPage } from "./features/auth/login-page";
import { OverviewPage } from "./features/overview/overview-page";
import { ProvidersPage } from "./features/providers/providers-page";
import { SupportPage } from "./features/support/support-page";
import { UsersPage } from "./features/users/users-page";
import { clearSession, readSession } from "./shared/api/session";
import { DashboardLayout } from "./shared/layouts/dashboard-layout";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false, staleTime: 30_000 } },
});

function RequireAdmin({ children }: { children: ReactNode }) {
  const session = readSession();
  if (!session) return <Navigate to="/login" replace />;
  if (session.user.role !== "admin") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
        <div className="rounded-xl border border-line bg-white p-8 text-center">
          <h1 className="text-xl font-semibold">Acesso restrito</h1>
          <p className="mt-2 text-sm text-ink/60">É necessária uma conta de administrador.</p>
          <Link
            to="/login"
            onClick={clearSession}
            className="mt-5 inline-block rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white"
          >
            Iniciar sessão com outra conta
          </Link>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            element={
              <RequireAdmin>
                <DashboardLayout />
              </RequireAdmin>
            }
          >
            <Route index element={<OverviewPage />} />
            <Route path="utilizadores" element={<UsersPage />} />
            <Route path="profissionais" element={<ProvidersPage />} />
            <Route path="catalogo" element={<CatalogPage />} />
            <Route path="reservas" element={<BookingPage />} />
            <Route path="denuncias" element={<SupportPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
