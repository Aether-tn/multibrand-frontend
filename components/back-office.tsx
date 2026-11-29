"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  apiRequest,
  ApiError,
  CurrentUser,
  getErrorMessage,
} from "@/lib/api";

type Section =
  | "overview"
  | "pages"
  | "media"
  | "courses"
  | "leads"
  | "audit-logs"
  | "staff"
  | "roles"
  | "customers"
  | "brand-settings";

const sectionInfo: Record<Section, { label: string; endpoint: string; roles: CurrentUser["role"][] }> = {
  overview: { label: "Vue d’ensemble", endpoint: "", roles: ["SUPER_ADMIN", "BRAND_MANAGER", "EDITOR", "STAFF"] },
  pages: { label: "Pages", endpoint: "/pages", roles: ["SUPER_ADMIN", "BRAND_MANAGER", "EDITOR"] },
  media: { label: "Médias", endpoint: "/media", roles: ["SUPER_ADMIN", "BRAND_MANAGER", "EDITOR"] },
  courses: { label: "Cours", endpoint: "/courses", roles: ["SUPER_ADMIN", "BRAND_MANAGER"] },
  leads: { label: "Demandes", endpoint: "/leads", roles: ["SUPER_ADMIN", "BRAND_MANAGER", "STAFF"] },
  "audit-logs": { label: "Journal d’audit", endpoint: "/audit-logs", roles: ["SUPER_ADMIN", "BRAND_MANAGER"] },
  staff: { label: "Équipe", endpoint: "/staff", roles: ["SUPER_ADMIN"] },
  roles: { label: "Rôles", endpoint: "/roles", roles: ["SUPER_ADMIN"] },
  customers: { label: "Clients", endpoint: "/customers", roles: ["SUPER_ADMIN"] },
  "brand-settings": { label: "Marques", endpoint: "/brands", roles: ["SUPER_ADMIN"] },
};

const roleLabels: Record<CurrentUser["role"], string> = {
  SUPER_ADMIN: "Administration plateforme",
  BRAND_MANAGER: "Responsable de marque",
  EDITOR: "Édition",
  STAFF: "Équipe",
  CUSTOMER: "Client",
};

function isSection(value: string): value is Section {
  return value in sectionInfo;
}

function readToken() {
  return window.sessionStorage.getItem("swim-access-token");
}

function formatValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function getId(row: Record<string, unknown>, index: number) {
  return String(row.id ?? row.slug ?? index);
}

export function BackOfficeApp({ section: sectionParam }: { section: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const section: Section = isSection(sectionParam) ? sectionParam : "overview";
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [token, setToken] = useState("");
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState("");
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    let active = true;
    async function authenticate() {
      const currentToken = readToken();
      if (!currentToken) {
        if (active) {
          setAuthError("Connectez-vous pour accéder à l’espace équipe.");
          setAuthLoading(false);
        }
        return;
      }
      setToken(currentToken);
      try {
        const result = await apiRequest<CurrentUser>("/auth/me", { token: currentToken });
        if (active) setUser(result.data);
      } catch (error) {
        if (active) {
          setAuthError(getErrorMessage(error));
          if (error instanceof ApiError && error.status === 401) {
            window.sessionStorage.removeItem("swim-access-token");
          }
        }
      } finally {
        if (active) setAuthLoading(false);
      }
    }
    void authenticate();
    return () => { active = false; };
  }, []);

  const loadRows = useCallback(async () => {
    if (!user || !token || !sectionInfo[section].endpoint) return;
    setLoading(true);
    setLoadError("");
    try {
      const result = await apiRequest<unknown>(sectionInfo[section].endpoint, { token });
      const data = result.data;
      const list = Array.isArray(data)
        ? data
        : data && typeof data === "object"
          ? Object.values(data as Record<string, unknown>).find(Array.isArray) as unknown[] | undefined
          : undefined;
      setRows((list ?? (data && typeof data === "object" ? [data] : [])) as Record<string, unknown>[]);
    } catch (error) {
      setLoadError(getErrorMessage(error));
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [section, token, user]);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) void loadRows();
    });
    return () => { active = false; };
  }, [loadRows]);

  const allowedSections = useMemo(
    () => Object.entries(sectionInfo).filter(([, info]) => user && info.roles.includes(user.role)),
    [user],
  );

  function signOut() {
    window.sessionStorage.removeItem("swim-access-token");
    router.push("/sign-in");
  }

  async function createRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    const formData = new FormData(event.currentTarget);
    let body: Record<string, unknown>;
    if (section === "pages") {
      body = {
        title: String(formData.get("title") ?? "").trim(),
        slug: String(formData.get("slug") ?? "").trim(),
        seoTitle: String(formData.get("seoTitle") ?? "").trim(),
        seoDescription: String(formData.get("seoDescription") ?? "").trim(),
        status: "DRAFT",
      };
    } else {
      try {
        body = JSON.parse(String(formData.get("payload") ?? "")) as Record<string, unknown>;
        if (!body || Array.isArray(body) || typeof body !== "object") throw new Error("Un objet JSON est requis.");
      } catch (error) {
        setNotice(error instanceof Error ? error.message : "Le JSON est invalide.");
        return;
      }
    }

    setCreating(true);
    setNotice("");
    try {
      await apiRequest(sectionInfo[section].endpoint, { method: "POST", body, token });
      setNotice("Les modifications ont bien été enregistrées.");
      setCreateOpen(false);
      await loadRows();
    } catch (error) {
      setNotice(getErrorMessage(error));
    } finally {
      setCreating(false);
    }
  }

  async function updateStatus(id: string, status: string) {
    setNotice("");
    try {
      const endpoint = sectionInfo[section].endpoint;
      const method = section === "pages" ? "PATCH" : "PATCH";
      await apiRequest(`${endpoint}/${encodeURIComponent(id)}`, {
        method,
        body: { status },
        token,
      });
      setNotice("Le statut a bien été mis à jour.");
      await loadRows();
    } catch (error) {
      setNotice(getErrorMessage(error));
    }
  }

  async function updateBrand(id: string, body: Record<string, unknown>): Promise<boolean> {
    setNotice("");
    try {
      await apiRequest(`/brands/${encodeURIComponent(id)}`, { method: "PATCH", body, token });
      setNotice("La marque a bien été mise à jour.");
      await loadRows();
      return true;
    } catch (error) {
      setNotice(getErrorMessage(error));
      return false;
    }
  }

  if (authLoading) {
    return <main className="backoffice-loading" aria-busy="true"><span className="loading-dot"></span> Vérification de votre session…</main>;
  }
  if (!user) {
    return (
      <main className="auth-required">
        <Link className="brand-lockup" href="/"><span className="brand-mark">∿</span><span className="brand-name">Natation</span></Link>
        <div className="auth-required-card">
          <span className="eyebrow">ESPACE SÉCURISÉ</span>
          <h1>Connexion requise</h1>
          <p role="alert">{authError || "Une session valide est nécessaire pour accéder à cette page."}</p>
          <Link className="button button-brand" href="/sign-in">Se connecter <span aria-hidden="true">↗</span></Link>
        </div>
      </main>
    );
  }

  const currentSection = sectionInfo[section];
  if (!currentSection.roles.includes(user.role)) {
    return (
      <BackOfficeFrame
        allowedSections={allowedSections}
        onSignOut={signOut}
        pathname={pathname}
        section={section}
        user={user}
      >
        <div className="access-denied">
          <span className="access-denied-icon">↗</span>
          <span className="eyebrow">ACCÈS RESTREINT</span>
          <h1>Cette section n’est pas disponible pour votre rôle.</h1>
          <p>Les autorisations sont également vérifiées par le serveur.</p>
        </div>
      </BackOfficeFrame>
    );
  }

  return (
    <BackOfficeFrame
      allowedSections={allowedSections}
      onSignOut={signOut}
      pathname={pathname}
      section={section}
      user={user}
    >
      {section === "overview" ? (
        <Overview user={user} allowedSections={allowedSections} />
      ) : (
        <section className="management-panel">
          <div className="management-heading">
            <div>
              <span className="eyebrow">ESPACE DE GESTION</span>
              <h1>{currentSection.label}</h1>
            </div>
            <div className="management-actions">
              <button className="button button-soft" onClick={() => void loadRows()} type="button">Actualiser <span aria-hidden="true">↻</span></button>
              {["pages", "media", "courses", "staff"].includes(section) && (
                <button className="button button-brand" onClick={() => { setNotice(""); setCreateOpen((open) => !open); }} type="button">
                  {createOpen ? "Fermer" : section === "pages" ? "Créer une page" : "Ajouter"} <span aria-hidden="true">{createOpen ? "−" : "+"}</span>
                </button>
              )}
            </div>
          </div>
          {notice && <p className="inline-notice" role="status">{notice}</p>}
          {createOpen && (
            <form className="record-form" onSubmit={createRecord}>
              <div className="record-form-title">
                <div><span className="eyebrow">NOUVELLE ENTRÉE</span><h2>{section === "pages" ? "Créer une page" : `Ajouter — ${currentSection.label.toLowerCase()}`}</h2></div>
                <button className="icon-button" onClick={() => setCreateOpen(false)} type="button" aria-label="Fermer">×</button>
              </div>
              {section === "pages" ? (
                <div className="form-grid">
                  <label>Titre<input name="title" required /></label>
                  <label>Slug<input name="slug" required /></label>
                  <label>SEO — titre<input name="seoTitle" /></label>
                  <label>SEO — description<input name="seoDescription" /></label>
                  <p className="form-hint">Les pages contiennent uniquement des métadonnées et des associations médias. Le contenu riche n’est pas pris en charge par l’API.</p>
                </div>
              ) : (
                <>
                  <label className="json-label" htmlFor="record-payload">Métadonnées JSON</label>
                  <textarea id="record-payload" name="payload" rows={6} required defaultValue="{}" spellCheck="false" />
                  {section === "media" && <p className="form-hint">Cette action enregistre des métadonnées uniquement. Aucun fichier n’est téléversé.</p>}
                </>
              )}
              <button className="button button-brand" disabled={creating} type="submit">{creating ? "Enregistrement…" : "Enregistrer"} <span aria-hidden="true">↗</span></button>
            </form>
          )}
          {loading ? (
            <div className="table-loading" aria-busy="true"><span className="loading-dot"></span> Chargement des données…</div>
          ) : loadError ? (
            <div className="notice notice-error" role="alert"><strong>Impossible de charger {currentSection.label.toLowerCase()}.</strong><span>{loadError}</span></div>
          ) : rows.length === 0 ? (
            <div className="admin-empty">
              <span className="empty-wave" aria-hidden="true">〜</span>
              <strong>Aucune donnée à afficher</strong>
              <span>Cette liste est vide ou aucune entrée ne correspond à votre périmètre.</span>
            </div>
          ) : (
            <DataTable
              rows={rows}
              section={section}
              user={user}
              onStatusChange={updateStatus}
              onUpdateBrand={updateBrand}
            />
          )}
          <p className="backend-note">Les autorisations de l’API restent la source de vérité pour toutes les opérations.</p>
        </section>
      )}
    </BackOfficeFrame>
  );
}

function BackOfficeFrame({
  allowedSections,
  onSignOut,
  pathname,
  section,
  user,
  children,
}: {
  allowedSections: [string, { label: string; endpoint: string; roles: CurrentUser["role"][] }][];
  onSignOut: () => void;
  pathname: string;
  section: Section;
  user: CurrentUser;
  children: React.ReactNode;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <main className="admin-shell">
      <aside className={`admin-sidebar${menuOpen ? " sidebar-open" : ""}`}>
        <Link className="admin-brand" href="/">
          <span className="brand-mark"><svg viewBox="0 0 38 38" fill="none" aria-hidden="true"><path d="M5 22c4.2 0 4.2-4 8.4-4s4.2 4 8.4 4 4.2-4 8.4-4 4.2 4 8.4 4" /><path d="M5 29c4.2 0 4.2-4 8.4-4s4.2 4 8.4 4 4.2-4 8.4-4 4.2 4 8.4 4" /></svg></span>
          <span><strong>La Piscine</strong><small>ESPACE DE GESTION</small></span>
        </Link>
        <span className="sidebar-label">MENU</span>
        <nav className="admin-nav" aria-label="Navigation de gestion">
          {allowedSections.map(([key, info]) => (
            <Link
              aria-current={section === key ? "page" : undefined}
              className={section === key ? "active" : ""}
              href={key === "overview" ? "/back-office" : `/back-office/${key}`}
              key={key}
              onClick={() => setMenuOpen(false)}
            >
              <span className={`nav-icon nav-icon-${key}`} aria-hidden="true">{navGlyph(key as Section)}</span>
              {info.label}
              {key === "leads" && <span className="nav-indicator" aria-hidden="true"></span>}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <Link className="sidebar-public-link" href="/"><span aria-hidden="true">↗</span> Voir le site public</Link>
          <button className="sidebar-user" onClick={onSignOut} type="button">
            <span className="user-avatar">{(user.name || user.email).slice(0, 1).toUpperCase()}</span>
            <span className="user-label"><strong>{user.name || user.email}</strong><small>{roleLabels[user.role]}</small></span>
            <span className="signout-icon" aria-hidden="true">↗</span>
          </button>
        </div>
      </aside>
      <div className="admin-main">
        <header className="admin-topbar">
          <button className="mobile-menu-button" onClick={() => setMenuOpen((open) => !open)} type="button" aria-label="Ouvrir le menu">☰</button>
          <div className="breadcrumb"><span>La Piscine</span><span aria-hidden="true">/</span><strong>{sectionInfo[section].label}</strong></div>
          <div className="topbar-right"><span className="connection-indicator"></span><span>Connecté</span><Link href="/account">Mon profil</Link></div>
        </header>
        <div className="admin-content" key={pathname}>{children}</div>
      </div>
    </main>
  );
}

function navGlyph(section: Section) {
  const glyphs: Record<Section, string> = {
    overview: "⌂",
    pages: "▤",
    media: "▧",
    courses: "◉",
    leads: "↗",
    "audit-logs": "◷",
    staff: "♧",
    roles: "⚑",
    customers: "♙",
    "brand-settings": "◈",
  };
  return glyphs[section];
}

function Overview({
  user,
  allowedSections,
}: {
  user: CurrentUser;
  allowedSections: [string, { label: string; endpoint: string; roles: CurrentUser["role"][] }][];
}) {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Bonjour" : hour < 18 ? "Bon après-midi" : "Bonsoir";
  return (
    <section className="overview-panel">
      <div className="overview-welcome">
        <span className="eyebrow">VOTRE ESPACE DE TRAVAIL</span>
        <h1>{greeting}{user.name ? `, ${user.name.split(" ")[0]}` : ""} <span aria-hidden="true">✳</span></h1>
        <p>Retrouvez ici les outils de gestion accessibles selon votre rôle.</p>
      </div>
      <div className="overview-banner">
        <div><span className="banner-label">UNE PETITE PAUSE ?</span><h2>Le site public est juste là.</h2><p>Prévisualisez l’expérience de vos futurs nageurs.</p></div>
        <Link className="button button-light" href="/">Voir le site <span aria-hidden="true">↗</span></Link>
        <div className="banner-ripples" aria-hidden="true"><i></i><i></i><i></i></div>
      </div>
      <div className="overview-title"><div><span className="eyebrow">VOS OUTILS</span><h2>Accès rapide</h2></div><span className="role-pill">{roleLabels[user.role]}</span></div>
      <div className="module-grid">
        {allowedSections.filter(([key]) => key !== "overview").map(([key, info]) => (
          <Link className="module-card" href={`/back-office/${key}`} key={key}>
            <span className={`module-icon module-${key}`} aria-hidden="true">{navGlyph(key as Section)}</span>
            <span><strong>{info.label}</strong><small>Consulter et gérer</small></span>
            <span className="module-arrow" aria-hidden="true">↗</span>
          </Link>
        ))}
      </div>
      <div className="scope-note"><span className="scope-icon" aria-hidden="true">i</span><p><strong>Vos accès sont protégés.</strong> Les permissions visibles tiennent compte de votre rôle. Chaque opération est également vérifiée par le backend.</p></div>
    </section>
  );
}

function DataTable({
  rows,
  section,
  user,
  onStatusChange,
  onUpdateBrand,
}: {
  rows: Record<string, unknown>[];
  section: Section;
  user: CurrentUser;
  onStatusChange: (id: string, status: string) => Promise<void>;
  onUpdateBrand: (id: string, body: Record<string, unknown>) => Promise<boolean>;
}) {
  const [editingId, setEditingId] = useState("");
  const [editingValue, setEditingValue] = useState("");
  const [editingError, setEditingError] = useState("");
  const columns = useMemo(() => {
    const preferred: Record<Section, string[]> = {
      overview: [],
      pages: ["title", "slug", "status", "updatedAt"],
      media: ["title", "filename", "altText", "mimeType"],
      courses: ["title", "name", "level", "status"],
      leads: ["name", "email", "phone", "status", "createdAt"],
      "audit-logs": ["action", "actor", "resource", "createdAt"],
      staff: ["name", "email", "role", "status"],
      roles: ["name", "description"],
      customers: ["name", "email", "createdAt"],
      "brand-settings": ["name", "domain", "status"],
    };
    const allKeys = Array.from(new Set(rows.flatMap((row) => Object.keys(row))));
    const chosen = preferred[section].filter((key) => allKeys.includes(key));
    return [...chosen, ...allKeys.filter((key) => !chosen.includes(key) && !["id", "brandId", "updatedAt"].includes(key))].slice(0, 5);
  }, [rows, section]);
  const mayPublish = user.role === "SUPER_ADMIN" || user.role === "BRAND_MANAGER";
  const canUpdateLead = ["SUPER_ADMIN", "BRAND_MANAGER", "STAFF"].includes(user.role);
  const statuses = section === "pages"
    ? ["DRAFT", "REVIEW", ...(mayPublish ? ["PUBLISHED"] : []), "ARCHIVED"]
    : section === "leads"
      ? ["NEW", "IN_PROGRESS", "WON", "LOST"]
      : [];
  return (
    <div className="data-table-wrap">
      <table className="data-table">
        <thead><tr>{columns.map((column) => <th key={column}>{columnLabel(column)}</th>)}{(statuses.length > 0 || section === "brand-settings") && <th>Action</th>}</tr></thead>
        <tbody>
          {rows.map((row, index) => {
            const id = getId(row, index);
            return (
              <tr key={id}>
                {columns.map((column) => (
                  <td key={column}>
                    {column === "status" ? <span className={`status-pill status-${String(row[column]).toLowerCase()}`}>{formatValue(row[column])}</span> : formatValue(row[column])}
                  </td>
                ))}
                {statuses.length > 0 && (
                  <td>
                    <label className="sr-only" htmlFor={`status-${id}`}>Modifier le statut de {formatValue(row.title ?? row.name)}</label>
                    <select
                      defaultValue={String(row.status ?? statuses[0])}
                      disabled={section === "leads" && !canUpdateLead}
                      id={`status-${id}`}
                      onChange={(event) => void onStatusChange(id, event.target.value)}
                    >
                      {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
                    </select>
                  </td>
                )}
                {section === "brand-settings" && (
                  <td>
                    {editingId === id ? (
                      <form
                        className="brand-edit-form"
                        onSubmit={async (event) => {
                          event.preventDefault();
                          try {
                            const parsed = JSON.parse(editingValue) as Record<string, unknown>;
                            if (!parsed || Array.isArray(parsed) || typeof parsed !== "object") throw new Error("Un objet JSON est requis.");
                            const body = { ...parsed };
                            delete body.id;
                            if (await onUpdateBrand(id, body)) {
                              setEditingId("");
                              setEditingError("");
                            }
                          } catch (error) {
                            setEditingError(getErrorMessage(error));
                          }
                        }}
                      >
                        <label className="sr-only" htmlFor={`brand-json-${id}`}>Métadonnées de la marque</label>
                        <textarea id={`brand-json-${id}`} onChange={(event) => setEditingValue(event.target.value)} rows={3} value={editingValue} />
                        {editingError && <p className="form-error" role="alert">{editingError}</p>}
                        <button className="button button-brand" type="submit">Enregistrer</button>
                        <button className="text-link" onClick={() => setEditingId("")} type="button">Annuler</button>
                      </form>
                    ) : (
                      <button className="table-action" onClick={() => { setEditingId(id); setEditingError(""); setEditingValue(JSON.stringify(row, null, 2)); }} type="button">Modifier</button>
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
      <details className="raw-data-details">
        <summary>Voir les données complètes</summary>
        <pre>{JSON.stringify(rows, null, 2)}</pre>
      </details>
    </div>
  );
}

function columnLabel(key: string) {
  const labels: Record<string, string> = {
    title: "Titre",
    name: "Nom",
    slug: "Slug",
    status: "Statut",
    updatedAt: "Mis à jour",
    createdAt: "Créé le",
    filename: "Fichier",
    altText: "Texte alternatif",
    mimeType: "Type",
    level: "Niveau",
    email: "E-mail",
    phone: "Téléphone",
    action: "Action",
    actor: "Utilisateur",
    resource: "Ressource",
    role: "Rôle",
    description: "Description",
    domain: "Domaine",
    audience: "Public",
  };
  return labels[key] ?? key;
}
