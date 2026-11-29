"use client";

import Link from "next/link";
import { CSSProperties, FormEvent, useEffect, useState } from "react";
import { apiRequest, CourseRecord, getErrorMessage, PageRecord } from "@/lib/api";
import type { Brand } from "@/lib/brands";

function Logo({ brand }: { brand: Brand }) {
  return (
    <Link className="brand-lockup" href="/" aria-label={`${brand.name}, accueil`}>
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 38 38" fill="none">
          <path d="M5 22c4.2 0 4.2-4 8.4-4s4.2 4 8.4 4 4.2-4 8.4-4 4.2 4 8.4 4" />
          <path d="M5 29c4.2 0 4.2-4 8.4-4s4.2 4 8.4 4 4.2-4 8.4-4 4.2 4 8.4 4" />
          <circle cx="19" cy="10" r="4" />
        </svg>
      </span>
      <span className="brand-name">{brand.name}</span>
    </Link>
  );
}

export default function PublicSite({ brand }: { brand: Brand }) {
  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [pages, setPages] = useState<PageRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [courseError, setCourseError] = useState("");
  const [pageError, setPageError] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadPublicContent() {
      setLoading(true);
      setCourseError("");
      setPageError("");
      try {
        const [courseResult, pageResult] = await Promise.allSettled([
          apiRequest<CourseRecord[]>("/courses?status=ACTIVE"),
          apiRequest<PageRecord[]>("/pages?status=PUBLISHED"),
        ]);
        if (active) {
          if (courseResult.status === "fulfilled") {
            setCourses(courseResult.value.data);
          } else {
            setCourseError(getErrorMessage(courseResult.reason));
          }
          if (pageResult.status === "fulfilled") {
            setPages(pageResult.value.data);
          } else {
            setPageError(getErrorMessage(pageResult.reason));
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadPublicContent();
    return () => {
      active = false;
    };
  }, []);

  async function submitLead(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setSubmitting(true);
    const form = event.currentTarget;
    const formData = new FormData(form);
    try {
      await apiRequest("/leads", {
        method: "POST",
        body: {
          name: String(formData.get("name") ?? "").trim(),
          email: String(formData.get("email") ?? "").trim(),
          phone: String(formData.get("phone") ?? "").trim(),
        },
      });
      setSubmitted(true);
      form.reset();
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  const bookingUrl = process.env.NEXT_PUBLIC_SPORTIGO_URL;

  return (
    <main
      className="public-site"
      style={
        {
          "--brand": brand.accent,
          "--brand-dark": brand.accentDark,
          "--brand-tint": brand.tint,
        } as CSSProperties
      }
    >
      <div className="topline">
        <span>{brand.tagline}</span>
        <span className="topline-note">Des cours pour tous les niveaux</span>
      </div>
      <header className="site-header">
        <div className="site-header-inner">
          <Logo brand={brand} />
          <nav className="main-nav" aria-label="Navigation principale">
            {brand.navigation.map((item) => (
              <a href={item.href} key={item.href}>{item.label}</a>
            ))}
          </nav>
          <div className="header-actions">
            <Link href="/sign-in" className="staff-link">Espace équipe</Link>
            <a className="button button-small button-brand" href="#contact">
              Nous contacter <span aria-hidden="true">↗</span>
            </a>
          </div>
          <details className="mobile-nav">
            <summary aria-label="Ouvrir la navigation"><span></span><span></span></summary>
            <nav aria-label="Navigation mobile">
              {brand.navigation.map((item) => (
                <a href={item.href} key={item.href}>{item.label}</a>
              ))}
              <Link href="/sign-in">Espace équipe</Link>
            </nav>
          </details>
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow"><span className="eyebrow-dot"></span>{brand.label}</span>
          <h1>{brand.headline}</h1>
          <p>{brand.description}</p>
          <div className="hero-actions">
            <a className="button button-brand" href="#cours">
              Découvrir nos cours <span aria-hidden="true">↗</span>
            </a>
            <a className="quiet-link" href="#approche">
              Notre approche <span aria-hidden="true">↓</span>
            </a>
          </div>
          <div className="hero-caption">
            <span className="caption-line"></span>
            <span>Chaque progrès commence par un premier plongeon.</span>
          </div>
        </div>
        <div className="hero-art" aria-label="Illustration graphique d'une piscine" role="img">
          <div className="sun-disc"></div>
          <div className="pool-ring ring-one"></div>
          <div className="pool-ring ring-two"></div>
          <div className="pool-water">
            <svg viewBox="0 0 600 460" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
              <path d="M-45 234c50-34 91-34 141 0s91 34 141 0 91-34 141 0 91 34 141 0 91-34 141 0" />
              <path d="M-45 288c50-34 91-34 141 0s91 34 141 0 91-34 141 0 91 34 141 0 91-34 141 0" />
              <path d="M-45 342c50-34 91-34 141 0s91 34 141 0 91-34 141 0 91 34 141 0 91-34 141 0" />
            </svg>
          </div>
          <div className="float-note note-top"><span className="note-icon">✳</span><span>À votre rythme<br /><strong>et en confiance</strong></span></div>
          <div className="float-note note-bottom"><span className="note-number">01</span><span>Un premier pas<br /><strong>dans le grand bain</strong></span></div>
          <div className="art-label">L’EAU NOUS RASSEMBLE</div>
        </div>
      </section>

      <div className="proof-bar" aria-label="Notre approche">
        <span><span className="proof-check">✳</span> Un accompagnement attentif</span>
        <span><span className="proof-check">✳</span> Des cours adaptés à chacun</span>
        <span><span className="proof-check">✳</span> Le plaisir d’apprendre ensemble</span>
      </div>

      <section className="section courses-section" id="cours">
        <div className="section-heading">
          <div>
            <span className="eyebrow">TROUVEZ VOTRE RYTHME</span>
            <h2>Un cours qui vous ressemble.</h2>
          </div>
          <a className="text-link" href="#contact">Parlons de votre projet <span aria-hidden="true">↗</span></a>
        </div>
        {loading ? (
          <div className="course-grid" aria-label="Chargement des cours" aria-busy="true">
            {[1, 2, 3].map((item) => <div className="course-skeleton" key={item}></div>)}
          </div>
        ) : courseError ? (
          <div className="notice notice-error" role="alert">
            <strong>Les cours ne sont pas disponibles pour le moment.</strong>
            <span>{courseError}</span>
          </div>
        ) : courses.length === 0 ? (
          <div className="empty-state">
            <span className="empty-wave" aria-hidden="true">〜</span>
            <strong>Les prochains cours arrivent bientôt.</strong>
            <span>Contactez-nous pour que nous trouvions ensemble le cours qui vous convient.</span>
            <a className="text-link" href="#contact">Nous écrire <span aria-hidden="true">↗</span></a>
          </div>
        ) : (
          <div className="course-grid">
            {courses.slice(0, 3).map((course, index) => (
              <article className={`course-card course-card-${index + 1}`} key={course.id}>
                <div className="course-card-top">
                  <span className="course-index">0{index + 1}</span>
                  <span className="course-arrow" aria-hidden="true">↗</span>
                </div>
                <h3>{course.title || course.name || "Cours de natation"}</h3>
                {(course.description || course.level || course.audience) && (
                  <p>{course.description || [course.level, course.audience].filter(Boolean).join(" · ")}</p>
                )}
                <a href="#contact" className="course-cta">En savoir plus <span aria-hidden="true">→</span></a>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="approach-section" id="approche">
        <div className="approach-art">
          <div className="approach-orbit"></div>
          <div className="approach-number">L’EAU<br />CHANGE<br /><em>tout.</em></div>
          <span className="approach-spark spark-a">✳</span>
          <span className="approach-spark spark-b">✳</span>
          <div className="approach-caption">APPRENDRE ENSEMBLE, TOUT SIMPLEMENT</div>
        </div>
        <div className="approach-copy">
          <span className="eyebrow">NOTRE APPROCHE</span>
          <h2>Le bon geste, au bon moment. Le vôtre.</h2>
          <p>
            Il n’y a pas une seule façon d’apprendre à nager. Nous partons de là où vous en êtes,
            avec une attention particulière au confort, à la confiance et au plaisir de progresser.
          </p>
          <div className="approach-points">
            <div><span>01</span><p><strong>On fait connaissance</strong><br />Vos envies et votre expérience guident les premiers pas.</p></div>
            <div><span>02</span><p><strong>On avance ensemble</strong><br />Des repères simples, à votre rythme, sans pression.</p></div>
          </div>
          <a className="button button-outline" href="#contact">Faire le premier pas <span aria-hidden="true">↗</span></a>
        </div>
      </section>

      <section className="published-section">
        <div className="section-heading">
          <div><span className="eyebrow">À DÉCOUVRIR</span><h2>Quelques mots de plus.</h2></div>
          <span className="published-note">Les informations de nos pages sont mises à jour par notre équipe.</span>
        </div>
        {pages.length > 0 ? (
          <div className="published-links">
            {pages.slice(0, 4).map((page) => (
              <Link className="published-link" href={`/pages/${encodeURIComponent(page.slug)}`} key={page.id}>
                <span>{page.title}</span><span aria-hidden="true">↗</span>
              </Link>
            ))}
          </div>
        ) : !loading && !pageError ? (
          <p className="muted-copy">Aucune page publique n’est disponible pour le moment.</p>
        ) : pageError ? (
          <div className="notice notice-error" role="alert">
            <strong>Les pages ne sont pas disponibles pour le moment.</strong>
            <span>{pageError}</span>
          </div>
        ) : null}
      </section>

      <section className="contact-section" id="contact">
        <div className="contact-copy">
          <span className="eyebrow">ON SE LANCE ?</span>
          <h2>On fait le premier pas ensemble ?</h2>
          <p>Laissez-nous vos coordonnées. Notre équipe reviendra vers vous pour échanger sur vos envies.</p>
          <span className="contact-decoration" aria-hidden="true">À bientôt<br />dans l’eau <span>↘</span></span>
        </div>
        <div className="contact-form-wrap">
          {submitted ? (
            <div className="success-panel" role="status">
              <span className="success-mark">✓</span>
              <h3>Merci pour votre message.</h3>
              <p>Votre demande a bien été transmise. Notre équipe vous recontactera.</p>
              <button className="text-link" onClick={() => setSubmitted(false)} type="button">Envoyer un autre message</button>
            </div>
          ) : (
            <form className="contact-form" onSubmit={submitLead}>
              <label htmlFor="lead-name">Votre nom</label>
              <input autoComplete="name" id="lead-name" name="name" placeholder="Camille Martin" required />
              <label htmlFor="lead-email">Votre adresse e-mail</label>
              <input autoComplete="email" id="lead-email" name="email" placeholder="camille@exemple.fr" required type="email" />
              <label htmlFor="lead-phone">Votre téléphone</label>
              <input autoComplete="tel" id="lead-phone" name="phone" placeholder="06 00 00 00 00" required type="tel" />
              {formError && <p className="form-error" role="alert">{formError}</p>}
              <button className="button button-brand form-submit" disabled={submitting} type="submit">
                {submitting ? "Envoi en cours…" : "Envoyer ma demande"} <span aria-hidden="true">↗</span>
              </button>
              <p className="form-privacy">En envoyant ce formulaire, vous acceptez d’être recontacté au sujet de votre demande.</p>
            </form>
          )}
        </div>
      </section>

      <footer className="site-footer">
        <Logo brand={brand} />
        <p>{brand.tagline}</p>
        <div className="footer-links">
          {pages.slice(0, 3).map((page) => (
            <Link href={`/pages/${encodeURIComponent(page.slug)}`} key={page.id}>{page.title}</Link>
          ))}
          <Link href="/sign-in">Espace équipe</Link>
          {bookingUrl && <a href={bookingUrl} rel="noreferrer" target="_blank">Accéder aux réservations <span aria-hidden="true">↗</span></a>}
        </div>
        <span className="footer-copyright">© {new Date().getFullYear()} {brand.name}</span>
      </footer>
    </main>
  );
}
