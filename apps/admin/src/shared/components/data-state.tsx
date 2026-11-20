import type { ReactNode } from "react";

export function LoadingState({ label = "A carregar…" }: { label?: string }) {
  return (
    <div
      className="flex items-center gap-3 rounded-xl border border-line bg-white px-5 py-8 text-sm text-ink/60"
      role="status"
    >
      <span
        className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-primary"
        aria-hidden="true"
      />
      {label}
    </div>
  );
}

export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div className="rounded-xl border border-dashed border-line bg-white px-5 py-10 text-center">
      <p className="font-semibold text-ink">{title}</p>
      {description ? <p className="mt-1 text-sm text-ink/60">{description}</p> : null}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="rounded-xl border border-primary/30 bg-primary/5 px-5 py-8" role="alert">
      <p className="font-semibold text-primary">Não foi possível carregar</p>
      <p className="mt-1 text-sm text-ink/70">{message}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 rounded-lg border border-primary px-3 py-2 text-sm font-medium text-primary transition hover:bg-primary hover:text-white"
        >
          Tentar novamente
        </button>
      ) : null}
    </div>
  );
}

export function InlineNotice({
  tone,
  children,
}: {
  tone: "error" | "success";
  children: ReactNode;
}) {
  const style =
    tone === "error"
      ? "border-primary/30 bg-primary/5 text-primary"
      : "border-gold/40 bg-gold/10 text-ink";
  return <p className={`mt-3 rounded-lg border px-3 py-2 text-sm ${style}`}>{children}</p>;
}
