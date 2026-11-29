"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { apiRequest, getErrorMessage, PageRecord } from "@/lib/api";

export default function PublicPageDetail() {
  return (
    <Suspense fallback={<main className="public-detail" aria-busy="true">Chargement de la page…</main>}>
      <PublicPageContent />
    </Suspense>
  );
}

function PublicPageContent() {
  const params = useParams<{ slug: string }>();
  const [page, setPage] = useState<PageRecord | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const result = await apiRequest<PageRecord>(`/pages/${encodeURIComponent(params.slug)}`);
        if (active) setPage(result.data);
      } catch (requestError) {
        if (active) setError(getErrorMessage(requestError));
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [params.slug]);

  return (
    <main className="public-detail">
      <Link className="brand-lockup" href="/"><span className="brand-mark">∿</span><span className="brand-name">Natation</span></Link>
      {loading ? <p aria-busy="true">Chargement de la page…</p> : error ? (
        <div className="notice notice-error" role="alert"><strong>Cette page n’est pas disponible.</strong><span>{error}</span></div>
      ) : page ? (
        <article className="detail-card">
          <span className="eyebrow">INFORMATIONS</span>
          <h1>{page.title}</h1>
          {page.seoDescription && <p>{page.seoDescription}</p>}
          <p className="detail-limitation">Cette page est gérée comme une page de métadonnées par le backend. Aucun contenu éditorial n’est fourni par l’API.</p>
        </article>
      ) : null}
      <Link className="text-link" href="/">← Retour à l’accueil</Link>
    </main>
  );
}
