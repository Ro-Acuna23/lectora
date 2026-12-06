"use client";

import { FormEvent, useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  BookOpen,
  Check,
  Eye,
  EyeOff,
  Headphones,
  LibraryBig,
  LockKeyhole,
  Mail,
  Sparkles,
} from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { LibraryDashboard } from "@/components/library-dashboard";
import type { AuthChangeEvent, Session } from "@supabase/supabase-js";

type AuthMode = "signin" | "signup";

export default function Home() {
  const [mode, setMode] = useState<AuthMode>("signin");
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [session, setSession] = useState<{ userId: string; email: string } | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [configurationError, setConfigurationError] = useState(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    try {
      const supabase = getSupabaseBrowserClient();
      supabase.auth.getSession().then(({ data }: { data: { session: Session | null } }) => {
        const user = data.session?.user;
        if (user) setSession({ userId: user.id, email: user.email ?? "" });
        setCheckingSession(false);
      }).catch(() => setCheckingSession(false));
      const { data: listener } = supabase.auth.onAuthStateChange((_event: AuthChangeEvent, nextSession: Session | null) => {
        const user = nextSession?.user;
        setSession(user ? { userId: user.id, email: user.email ?? "" } : null);
      });
      unsubscribe = () => listener.subscription.unsubscribe();
    } catch {
      setConfigurationError(true);
      setCheckingSession(false);
    }
    return () => unsubscribe?.();
  }, []);

  if (configurationError) return <main className="auth-page"><section className="config-card"><span className="wordmark-icon"><BookOpen size={19} /></span><h1>Falta conectar Supabase</h1><p>Agrega <code>NEXT_PUBLIC_SUPABASE_URL</code> y <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> en las variables de entorno de Vercel y vuelve a desplegar.</p></section></main>;
  if (checkingSession) return <main className="auth-page"><div className="loading-mark"><span className="wordmark-icon"><BookOpen size={19} /></span> Cargando Lectora…</div></main>;
  if (session) return <LibraryDashboard userId={session.userId} email={session.email} onSignOut={() => { void getSupabaseBrowserClient().auth.signOut(); }} />;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");

    try {
      const supabase = getSupabaseBrowserClient();

      if (mode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
          },
        });
        if (authError) throw authError;
        setNotice(
          data.session
            ? "Tu cuenta está lista. Ya puedes empezar a preparar tu biblioteca."
            : "Cuenta creada. Revisa tu correo para confirmar el registro.",
        );
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (authError) throw authError;
        setNotice("Sesión iniciada. Cargando tu biblioteca…");
      }
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo completar la solicitud. Inténtalo nuevamente.",
      );
    } finally {
      setBusy(false);
    }
  }

  const enterMotion = reduceMotion
    ? { initial: false as const, animate: { opacity: 1 } }
    : { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 } };

  return (
    <main className="auth-page">
      <motion.section
        className="auth-shell"
        {...enterMotion}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="auth-panel">
          <a className="wordmark" href="/" aria-label="Lectora, inicio">
            <span className="wordmark-icon"><BookOpen size={19} strokeWidth={2.2} /></span>
            <span>lectora<span className="wordmark-period">.</span></span>
          </a>

          <div className="auth-content">
            <div className="eyebrow"><Sparkles size={14} /> TU ESPACIO DE LECTURA</div>
            <h1>{mode === "signin" ? "Vuelve a tu" : "Tu próxima"}<br /><span>historia.</span></h1>
            <p className="auth-intro">
              {mode === "signin"
                ? "Tus libros y el lugar donde los dejaste, siempre contigo."
                : "Crea tu cuenta y lleva tu biblioteca a todas partes."}
            </p>

            <div className="auth-tabs" role="tablist" aria-label="Acceso a Lectora">
              <button
                className={mode === "signin" ? "auth-tab active" : "auth-tab"}
                type="button"
                role="tab"
                aria-selected={mode === "signin"}
                onClick={() => { setMode("signin"); setError(""); setNotice(""); }}
              >Iniciar sesión</button>
              <button
                className={mode === "signup" ? "auth-tab active" : "auth-tab"}
                type="button"
                role="tab"
                aria-selected={mode === "signup"}
                onClick={() => { setMode("signup"); setError(""); setNotice(""); }}
              >Crear cuenta</button>
            </div>

            <form className="auth-form" onSubmit={handleSubmit}>
              <label className="field-label" htmlFor="email">Correo electrónico</label>
              <div className="input-wrap">
                <Mail size={17} aria-hidden="true" />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="tu@correo.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </div>

              <div className="password-heading">
                <label className="field-label" htmlFor="password">Contraseña</label>
                {mode === "signin" && <button className="text-button" type="button" onClick={() => setNotice("La recuperación de contraseña estará disponible al completar la configuración de correo.")}>¿La olvidaste?</button>}
              </div>
              <div className="input-wrap">
                <LockKeyhole size={17} aria-hidden="true" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={mode === "signin" ? "current-password" : "new-password"}
                  placeholder="Al menos 8 caracteres"
                  minLength={8}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
                <button className="icon-button" type="button" aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"} onClick={() => setShowPassword(!showPassword)}>
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>

              {error && <p className="form-message error" role="alert">{error}</p>}
              {notice && <p className="form-message success" role="status"><Check size={16} />{notice}</p>}

              <button className="submit-button" type="submit" disabled={busy}>
                <span>{busy ? "Un momento…" : mode === "signin" ? "Entrar a mi biblioteca" : "Crear mi cuenta"}</span>
                <ArrowRight size={18} />
              </button>
            </form>

            <p className="privacy-note">Al continuar, tus libros permanecerán privados en tu cuenta.</p>
          </div>

          <footer className="auth-footer">© 2026 Lectora <span>·</span> Un lugar para tus historias</footer>
        </div>

        <aside className="story-panel" aria-label="Características de Lectora">
          <div className="story-topline"><span className="live-dot" /> TU RINCÓN PERSONAL</div>
          <div className="book-art" aria-hidden="true">
            <div className="book-shadow" />
            <motion.div className="book-cover cover-back" animate={reduceMotion ? undefined : { y: [0, -5, 0], rotate: [8, 9, 8] }} transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}>
              <span className="cover-lines" /><span className="cover-title small">THE<br />SILENT<br />SEA</span><span className="cover-author">M. ROWE</span>
            </motion.div>
            <motion.div className="book-cover cover-front" animate={reduceMotion ? undefined : { y: [0, 7, 0], rotate: [-5, -4, -5] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}>
              <span className="cover-sun" /><span className="cover-title">Los días<br />que vienen</span><span className="cover-author">M A R Í A  S O L</span>
              <span className="cover-mark">L.</span>
            </motion.div>
            <div className="reading-chip"><span className="chip-icon"><BookOpen size={15} /></span><span><strong>Tu siguiente capítulo</strong><small>te está esperando</small></span><ArrowRight size={15} /></div>
          </div>

          <div className="story-copy">
            <p className="story-kicker">LEE A TU MANERA</p>
            <h2>Una biblioteca.<br />Todos tus momentos.</h2>
            <p className="story-description">Tu ritmo, tu espacio y tus libros sincronizados entre dispositivos.</p>
          </div>

          <div className="feature-row">
            <div className="feature-item"><span><LibraryBig size={16} /></span><small>Tu biblioteca</small></div>
            <div className="feature-item"><span><Headphones size={16} /></span><small>A tu ritmo</small></div>
            <div className="feature-item"><span><Check size={16} /></span><small>Siempre al día</small></div>
          </div>
          <div className="panel-glow" />
        </aside>
      </motion.section>
    </main>
  );
}
