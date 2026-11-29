import { Suspense } from "react";
import { headers } from "next/headers";
import PublicSite from "@/components/public-site";
import { getBrandForHost } from "@/lib/brands";

export default async function HomePage() {
  return (
    <Suspense fallback={<div className="public-loading" aria-busy="true">Un instant, on arrive…</div>}>
      <ResolvedHomePage />
    </Suspense>
  );
}

async function ResolvedHomePage() {
  const requestHeaders = await headers();
  const brand = getBrandForHost(requestHeaders.get("host"));
  return <PublicSite brand={brand} />;
}
