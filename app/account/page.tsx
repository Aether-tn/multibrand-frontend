"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest, CurrentUser, getErrorMessage } from "@/lib/api";

type CustomerProfile = Record<string, unknown> & { id?: string; name?: string; email?: string; phone?: string };

export default function AccountPage() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadProfile() {
      const currentToken = window.sessionStorage.getItem("swim-access-token");
      if (!currentToken) {
        setError("Connectez-vous pour consulter votre profil.");
        setLoading(false);
        return;
      }
      setToken(currentToken);
      try {
        const [userResult, profileResult] = await Promise.all([
          apiRequest<CurrentUser>("/auth/me", { token: currentToken }),
          apiRequest<CustomerProfile>("/customers/me", { token: currentToken }),
        ]);
        if (active) {
          setUser(userResult.data);
          setProfile(profileResult.data);
        }
      } catch (requestError) {
        if (active) setError(getErrorMessage(requestError));
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadProfile();
    return () => { active = false; };
  }, []);

  async function updateProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    setSaving(true);
    setError("");
    setSaved(false);
    const formData = new FormData(event.currentTarget);
    const body = {
      name: String(formData.get("name") ?? "").trim(),
      email: String(formData.get("email") ?? "").trim(),
      phone: String(formData.get("phone") ?? "").trim(),
    };
    try {
      const result = await apiRequest<CustomerProfile>("/customers/me", {
        method: "PATCH",
        body,
        token,
      });
      setProfile(result.data);
      setSaved(true);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <main className="account-page"><div className="table-loading" aria-busy="true">Chargement de votre profil…</div></main>;
  if (!profile || !user) {
    return (
      <main className="account-page">
        <div className="account-error"><span className="eyebrow">ESPACE CLIENT</span><h1>Votre profil</h1><p role="alert">{error}</p><Link className="button button-brand" href="/sign-in">Se connecter <span aria-hidden="true">↗</span></Link></div>
      </main>
    );
  }
  if (user.role !== "CUSTOMER") {
    return (
      <main className="account-page">
        <div className="account-error"><span className="eyebrow">ESPACE CLIENT</span><h1>Profil client non disponible</h1><p>Ce compte n’a pas le rôle client nécessaire pour consulter cette page.</p><Link href="/back-office">Accéder à mon espace équipe <span aria-hidden="true">↗</span></Link></div>
      </main>
    );
  }
  return (
    <main className="account-page">
      <header className="account-header">
        <Link className="brand-lockup" href="/"><span className="brand-mark">∿</span><span className="brand-name">La Piscine</span></Link>
        <Link className="signin-back" href="/">← Retour au site</Link>
      </header>
      <section className="account-card">
        <span className="eyebrow">ESPACE CLIENT</span>
        <h1>Mon profil</h1>
        <p>Consultez et mettez à jour les informations de votre compte.</p>
        {saved && <p className="inline-notice" role="status">Votre profil a bien été mis à jour.</p>}
        {error && <div className="notice notice-error" role="alert">{error}</div>}
        <form className="account-form" onSubmit={updateProfile}>
          <label htmlFor="profile-name">Nom<input autoComplete="name" defaultValue={String(profile.name ?? "")} id="profile-name" name="name" required /></label>
          <label htmlFor="profile-email">Adresse e-mail<input autoComplete="email" defaultValue={String(profile.email ?? user.email)} id="profile-email" name="email" required type="email" /></label>
          <label htmlFor="profile-phone">Téléphone<input autoComplete="tel" defaultValue={String(profile.phone ?? "")} id="profile-phone" name="phone" type="tel" /></label>
          <button className="button button-brand" disabled={saving} type="submit">{saving ? "Enregistrement…" : "Enregistrer mes informations"} <span aria-hidden="true">↗</span></button>
        </form>
        <button className="account-signout" onClick={() => { window.sessionStorage.removeItem("swim-access-token"); router.push("/sign-in"); }} type="button">Se déconnecter</button>
      </section>
    </main>
  );
}
