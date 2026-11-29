import { Suspense } from "react";
import { BackOfficeApp } from "@/components/back-office";

export default function BackOfficeSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  return (
    <Suspense fallback={<main className="backoffice-loading" aria-busy="true">Chargement de l’espace…</main>}>
      <ResolvedSection params={params} />
    </Suspense>
  );
}

async function ResolvedSection({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  return <BackOfficeApp section={section} />;
}
