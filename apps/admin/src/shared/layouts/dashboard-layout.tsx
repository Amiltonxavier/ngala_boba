import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { clearSession, readSession } from "../api/session";

const NAV_ITEMS = [
  { to: "/", label: "Visão geral", end: true },
  { to: "/utilizadores", label: "Utilizadores", end: false },
  { to: "/profissionais", label: "Profissionais", end: false },
  { to: "/catalogo", label: "Categorias e serviços", end: false },
  { to: "/reservas", label: "Reservas", end: false },
  { to: "/denuncias", label: "Denúncias", end: false },
] as const;

function Brand() {
  return (
    <div className="flex items-center gap-2">
      <span className="h-8 w-8 rounded-lg bg-primary" aria-hidden="true" />
      <div>
        <p className="font-semibold leading-tight">Ngala boba</p>
        <p className="text-xs text-ink/50">Administração</p>
      </div>
    </div>
  );
}

function NavItems({ compact = false }: { compact?: boolean }) {
  return (
    <>
      {NAV_ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) =>
            compact
              ? `whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium ${
                  isActive ? "bg-primary/10 text-primary" : "text-ink/70 hover:bg-canvas"
                }`
              : `rounded-lg px-3 py-2.5 text-sm font-medium ${
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-ink/70 hover:bg-canvas hover:text-ink"
                }`
          }
        >
          {item.label}
        </NavLink>
      ))}
    </>
  );
}

export function DashboardLayout() {
  const session = readSession();
  const navigate = useNavigate();

  function logout() {
    clearSession();
    navigate("/login", { replace: true });
  }

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-line bg-white px-4 py-6 lg:flex">
        <Brand />
        <nav aria-label="Navegação principal" className="mt-8 flex flex-1 flex-col gap-1">
          <NavItems />
        </nav>
        <div className="border-t border-line pt-4">
          <p className="truncate text-sm font-medium">{session?.user.fullName}</p>
          <p className="truncate text-xs text-ink/50">{session?.user.email}</p>
          <button
            type="button"
            onClick={logout}
            className="mt-3 w-full rounded-lg border border-line px-3 py-2 text-sm font-medium text-ink/70 transition hover:border-primary hover:text-primary"
          >
            Terminar sessão
          </button>
        </div>
      </aside>

      <div className="lg:hidden">
        <header className="flex items-center justify-between border-b border-line bg-white px-4 py-3">
          <Brand />
          <button
            type="button"
            onClick={logout}
            className="rounded-lg border border-line px-3 py-2 text-sm font-medium text-ink/70"
          >
            Sair
          </button>
        </header>
        <nav
          aria-label="Navegação principal"
          className="flex gap-2 overflow-x-auto border-b border-line bg-white px-3 py-2"
        >
          <NavItems compact />
        </nav>
      </div>

      <main className="px-4 py-6 sm:px-6 lg:ml-64 lg:px-10 lg:py-8">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
