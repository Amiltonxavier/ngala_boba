import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { AdminUser } from "../../shared/api/admin-api";
import { adminApi } from "../../shared/api/admin-api";
import { errorMessage } from "../../shared/api/api-client";
import type { Role } from "../../shared/api/session";
import { CELL_CLASS, DataTable } from "../../shared/components/data-table";
import { EmptyState, ErrorState, LoadingState } from "../../shared/components/data-state";
import { PageHeader } from "../../shared/components/page-header";
import { formatDate } from "../../shared/utils/format";

const ROLE_LABEL: Record<Role, string> = {
  customer: "Cliente",
  provider: "Profissional",
  organization_admin: "Admin. de estabelecimento",
  admin: "Administrador",
};

const ROLES: { value: Role; label: string }[] = [
  { value: "customer", label: "Cliente" },
  { value: "provider", label: "Profissional" },
  { value: "organization_admin", label: "Administrador de estabelecimento" },
  { value: "admin", label: "Administrador" },
];

function RoleEditor({ user }: { user: AdminUser }) {
  const queryClient = useQueryClient();
  const [role, setRole] = useState<Role>(user.role);
  const mutation = useMutation({
    mutationFn: (next: Role) => adminApi.updateUserRole(user.id, next),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin", "users"] }),
  });

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <select
          aria-label={`Perfil de ${user.fullName}`}
          value={role}
          onChange={(event) => setRole(event.target.value as Role)}
          disabled={mutation.isPending}
          className="rounded-lg border border-line bg-white px-2 py-1.5 text-xs"
        >
          {ROLES.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => mutation.mutate(role)}
          disabled={role === user.role || mutation.isPending}
          className="rounded-lg border border-primary px-2 py-1.5 text-xs font-medium text-primary disabled:cursor-not-allowed disabled:opacity-40"
        >
          Guardar
        </button>
      </div>
      {mutation.isError ? (
        <span className="text-xs text-primary">{errorMessage(mutation.error)}</span>
      ) : null}
    </div>
  );
}

export function UsersPage() {
  const query = useQuery({ queryKey: ["admin", "users"], queryFn: adminApi.users });

  return (
    <>
      <PageHeader
        title="Utilizadores"
        description="Contas registadas e respectivos perfis de acesso."
      />

      {query.isPending ? <LoadingState /> : null}
      {query.isError ? (
        <ErrorState message={errorMessage(query.error)} onRetry={() => void query.refetch()} />
      ) : null}
      {query.isSuccess && query.data.length === 0 ? (
        <EmptyState title="Sem utilizadores" description="Ainda não existem contas registadas." />
      ) : null}
      {query.isSuccess && query.data.length > 0 ? (
        <DataTable
          head={[
            "Nome",
            "E-mail",
            "Perfil atual",
            "Verificado",
            "Profissional",
            "Registo",
            "Alterar perfil",
          ]}
        >
          {query.data.map((user) => (
            <tr key={user.id}>
              <td className={`${CELL_CLASS} font-medium`}>{user.fullName}</td>
              <td className={CELL_CLASS}>{user.email}</td>
              <td className={CELL_CLASS}>{ROLE_LABEL[user.role]}</td>
              <td className={CELL_CLASS}>{user.isVerified ? "Sim" : "Não"}</td>
              <td className={CELL_CLASS}>{user.provider?.displayName ?? "—"}</td>
              <td className={`${CELL_CLASS} whitespace-nowrap text-ink/60`}>
                {formatDate(user.createdAt)}
              </td>
              <td className={CELL_CLASS}>
                <RoleEditor user={user} />
              </td>
            </tr>
          ))}
        </DataTable>
      ) : null}
    </>
  );
}
