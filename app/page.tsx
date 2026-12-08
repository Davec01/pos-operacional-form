import { Suspense } from "react";
import PosOperacionalForm from "@/components/pos-operacional-form";

// 👇 Evita que Next intente prerender la ruta "/"
export const dynamic = "force-dynamic";
// (opcional, aún más estricto)
// export const revalidate = 0;
// export const fetchCache = "force-no-store";

export default function Home() {
  return (
    <main className="min-h-[var(--tg-viewport-stable-height,100dvh)] w-full bg-vt-bg">
      <Suspense fallback={<p className="p-6 text-center text-sm text-vt-muted">Cargando…</p>}>
        <PosOperacionalForm />
      </Suspense>
    </main>
  );
}
