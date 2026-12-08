/**
 * Bottom tab sets per role. Kept outside `design.tsx` so routes and labels can
 * be asserted in unit tests without loading React Native.
 */
export const tabSets = {
  C: [
    { code: "C07", icon: "home", label: "Início" },
    { code: "C25", icon: "calendar", label: "Reservas" },
    { code: "C19", icon: "plus", label: "Publicar pedido", highlight: true },
    { code: "C22", icon: "grid", label: "Pedidos" },
    { code: "C29", icon: "user", label: "Perfil" },
  ],
  P: [
    { code: "P06", icon: "home", label: "Início" },
    { code: "P14", icon: "calendar", label: "Agenda" },
    { code: "P07", icon: "plus", label: "Adicionar serviço", highlight: true },
    { code: "P10", icon: "grid", label: "Pedidos" },
    { code: "P20", icon: "user", label: "Perfil" },
  ],
  A: [
    { code: "A01", icon: "home", label: "Resumo" },
    { code: "A06", icon: "shield", label: "Verificações" },
    { code: "A02", icon: "grid", label: "Gestão" },
    { code: "A11", icon: "sliders", label: "Relatórios" },
  ],
} as const;

/** Tab set for a screen code (`C29` → the client tabs). */
export function tabSetFor(code: string) {
  return tabSets[code[0].toUpperCase() as keyof typeof tabSets];
}
