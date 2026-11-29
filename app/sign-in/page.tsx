"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest, CurrentUser, getErrorMessage } from "@/lib/api";

type LoginResponse = { token?: string; accessToken?: string; user?: CurrentUser };

export default function SignInPage() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const formData = new FormData(event.currentTarget);
    try {
      const response = await apiRequest<LoginResponse>("/auth/login", {
        method: "POST",
        body: {
          email: String(formData.get("email") ?? "").trim(),
          password: String(formData.get("password") ?? ""),
        },
      });
      const token = response.data.token ?? response.data.accessToken;
      if (!token) throw new Error("La réponse de connexion ne contient pas de jeton d’accès.");
      window.sessionStorage.setItem("swim-access-token", token);
      const current = response.data.user
        ? response.data.user
        : (await apiRequest<CurrentUser>("/auth/me", { token })).data;
      router.push(current.role === "CUSTOMER" ? "/account" : "/back-office");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="signin-page">
      <div className="signin-visual">
        <Link className="brand-lockup" href="/"><span className="brand-mark">∿</span><span className="brand-name">La Piscine</span></Link>
        <div className="signin-visual-copy">
          <span className="eyebrow">ENSEMBLE, DANS LE GRAND BAIN</span>
          <h1>Tout commence<br />par une <em>rencontre.</em></h1>
          <p>Un espace partagé pour prendre soin de nos écoles et de celles et ceux qui les font vivre.</p>
        </div>
        <div className="signin-watermark" aria-hidden="true">∿</div>
        <span className="signin-visual-foot">ÉCOLES DE NATATION · ESPACE ÉQUIPE</span>
      </div>
      <div className="signin-panel">
        <Link className="signin-back" href="/">← Retour au site</Link>
        <div className="signin-form-wrap">
          <span className="eyebrow">BON RETOUR PARMI NOUS</span>
          <h2>Se connecter</h2>
          <p className="signin-intro">Accédez à votre espace de travail sécurisé.</p>
          <form className="signin-form" onSubmit={signIn}>
            <label htmlFor="signin-email">Adresse e-mail</label>
            <input autoComplete="email" id="signin-email" name="email" placeholder="vous@exemple.fr" required type="email" />
            <label htmlFor="signin-password">Mot de passe</label>
            <input autoComplete="current-password" id="signin-password" name="password" placeholder="Votre mot de passe" required type="password" />
            {error && <div className="notice notice-error signin-error" role="alert">{error}</div>}
            <button className="button button-brand signin-submit" disabled={busy} type="submit">
              {busy ? "Connexion…" : "Se connecter"} <span aria-hidden="true">↗</span>
            </button>
          </form>
          <p className="signin-help">Un problème de connexion ? Contactez l’administrateur de votre école.</p>
          <p className="signin-customer">Vous êtes client·e ? <Link href="/account">Accéder à mon profil</Link></p>
        </div>
        <span className="signin-copyright">Un espace partagé, quatre identités.</span>
      </div>
    </main>
  );
}
