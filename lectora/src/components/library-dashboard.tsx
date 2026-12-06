"use client";

import { ChangeEvent, useEffect, useRef, useState } from "react";
import { BookOpen, Flame, LibraryBig, LogOut, Pencil, Plus, Search, Settings2, UserRound, X } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type LibraryBook = { id: string; title: string; file_name: string; file_type: "epub" | "pdf"; file_size: number; storage_path: string; created_at: string };
type Profile = { display_name: string | null; avatar_path: string | null };

function getErrorMessage(cause: unknown, fallback: string) {
  if (cause instanceof Error) return cause.message;
  if (typeof cause === "object" && cause !== null && "message" in cause && typeof cause.message === "string") {
    return cause.message;
  }
  return fallback;
}

export function LibraryDashboard({ userId, email, onSignOut }: { userId: string; email: string; onSignOut: () => void }) {
  const [books, setBooks] = useState<LibraryBook[]>([]);
  const [profile, setProfile] = useState<Profile>({ display_name: null, avatar_path: null });
  const [avatarUrl, setAvatarUrl] = useState("");
  const [name, setName] = useState("");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [showProfile, setShowProfile] = useState(false);
  const uploadRef = useRef<HTMLInputElement>(null);
  const avatarRef = useRef<HTMLInputElement>(null);
  const supabase = getSupabaseBrowserClient();

  async function loadLibrary() {
    const [{ data: bookRows, error: bookError }, { data: profileRow }] = await Promise.all([
      supabase.from("books").select("id,title,file_name,file_type,file_size,storage_path,created_at").order("created_at", { ascending: false }),
      supabase.from("profiles").select("display_name,avatar_path").eq("id", userId).maybeSingle(),
    ]);
    if (bookError) throw bookError;
    setBooks((bookRows ?? []) as LibraryBook[]);
    const nextProfile = (profileRow ?? { display_name: null, avatar_path: null }) as Profile;
    setProfile(nextProfile);
    setName(nextProfile.display_name ?? "");
    if (nextProfile.avatar_path) {
      const { data } = await supabase.storage.from("avatars").createSignedUrl(nextProfile.avatar_path, 3600);
      setAvatarUrl(data?.signedUrl ?? "");
    }
  }

  useEffect(() => {
    loadLibrary().catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "No pudimos cargar la biblioteca."));
    // Initial load is tied to the authenticated account.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  async function uploadBook(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const extension = file.name.split(".").pop()?.toLowerCase();
    if (extension !== "epub" && extension !== "pdf") { setError("Elige un archivo EPUB o PDF."); return; }
    if (file.size > 50 * 1024 * 1024) { setError("El archivo supera el límite de 50 MB del proyecto."); return; }
    setBusy(true); setError(""); setMessage("");
    const id = crypto.randomUUID();
    const path = `${userId}/${id}/${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    try {
      const { error: uploadError } = await supabase.storage.from("library").upload(path, file, { contentType: extension === "pdf" ? "application/pdf" : "application/epub+zip", upsert: false });
      if (uploadError) throw uploadError;
      const { error: rowError } = await supabase.from("books").insert({ id, user_id: userId, title: file.name.replace(/\.(epub|pdf)$/i, ""), file_name: file.name, file_type: extension, file_size: file.size, storage_path: path });
      if (rowError) {
        await supabase.storage.from("library").remove([path]);
        throw rowError;
      }
      await loadLibrary();
      setMessage("Libro agregado a tu biblioteca.");
    } catch (cause) { setError(getErrorMessage(cause, "No se pudo subir el libro.")); }
    finally { setBusy(false); }
  }

  async function uploadAvatar(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) { setError("Elige una imagen de hasta 5 MB."); return; }
    setBusy(true); setError("");
    try {
      const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `${userId}/profile.${extension}`;
      const { error: uploadError } = await supabase.storage.from("avatars").upload(path, file, { upsert: true, contentType: file.type });
      if (uploadError) throw uploadError;
      const { error: rowError } = await supabase.from("profiles").upsert({ id: userId, display_name: name.trim() || null, avatar_path: path });
      if (rowError) throw rowError;
      await loadLibrary(); setMessage("Foto de perfil actualizada.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudo guardar la foto."); }
    finally { setBusy(false); }
  }

  async function saveProfile() {
    setBusy(true); setError("");
    try {
      const { error: saveError } = await supabase.from("profiles").upsert({ id: userId, display_name: name.trim() || null, avatar_path: profile.avatar_path });
      if (saveError) throw saveError;
      setProfile({ ...profile, display_name: name.trim() || null }); setShowProfile(false); setMessage("Perfil guardado.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudo guardar el perfil."); }
    finally { setBusy(false); }
  }

  const filteredBooks = books.filter((book) => book.title.toLowerCase().includes(query.toLowerCase()));
  const displayName = profile.display_name || email.split("@")[0];

  return (
    <main className="library-page">
      <header className="library-header">
        <a className="wordmark" href="/"><span className="wordmark-icon"><BookOpen size={19} /></span><span>lectora<span className="wordmark-period">.</span></span></a>
        <nav className="library-nav"><span className="nav-current"><LibraryBig size={16} /> Mi biblioteca</span></nav>
        <div className="user-actions">
          <button className="profile-trigger" onClick={() => setShowProfile(true)}><span className="avatar">{avatarUrl ? <img src={avatarUrl} alt="" /> : <UserRound size={17} />}</span><span className="user-name">{displayName}</span><Pencil size={14} /></button>
          <button className="logout-button" onClick={onSignOut} aria-label="Cerrar sesión"><LogOut size={17} /></button>
        </div>
      </header>
      <section className="library-main">
        <div className="library-heading"><div><p className="library-kicker">TU ESPACIO PERSONAL</p><h1>Hola, {displayName}<span className="heading-dot">.</span></h1><p className="library-subtitle">Cada página te acerca a una nueva historia.</p></div><div className="streak-card"><span className="streak-icon"><Flame size={20} /></span><div><strong>0 días</strong><small>Racha de lectura</small></div></div></div>
        <div className="library-toolbar"><div><h2>Tu biblioteca <span>{books.length}</span></h2><p>Todos tus libros, en un solo lugar.</p></div><div className="toolbar-actions"><label className="search-box"><Search size={17} /><input placeholder="Buscar un libro" value={query} onChange={(event) => setQuery(event.target.value)} /></label><button className="upload-button" onClick={() => uploadRef.current?.click()} disabled={busy}><Plus size={18} />{busy ? "Subiendo…" : "Subir libro"}</button><input ref={uploadRef} className="visually-hidden" type="file" accept=".epub,.pdf,application/pdf,application/epub+zip" onChange={uploadBook} /></div></div>
        {(error || message) && <p className={error ? "dashboard-notice error" : "dashboard-notice"} role={error ? "alert" : "status"}>{error || message}<button onClick={() => { setError(""); setMessage(""); }} aria-label="Cerrar aviso"><X size={15} /></button></p>}
        {filteredBooks.length ? <div className="book-grid">{filteredBooks.map((book, index) => <article className={`library-book cover-tone-${index % 4}`} key={book.id}><div className="library-cover"><span className="library-cover-mark">L.</span><BookOpen size={34} strokeWidth={1.15} /><span className="library-cover-title">{book.title}</span><span className="library-cover-type">{book.file_type.toUpperCase()}</span></div><h3>{book.title}</h3><p>{book.file_type.toUpperCase()} · {(book.file_size / 1024 / 1024).toFixed(1)} MB</p></article>)}</div> : <div className="empty-library"><span className="empty-icon"><BookOpen size={25} /></span><h3>{query ? "No encontramos ese libro" : "Tu biblioteca empieza aquí"}</h3><p>{query ? "Prueba con otro título." : "Sube un EPUB o PDF para verlo en tu biblioteca."}</p>{!query && <button className="upload-button" onClick={() => uploadRef.current?.click()}><Plus size={18} />Subir mi primer libro</button>}</div>}
      </section>
      {showProfile && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowProfile(false); }}><section className="profile-modal" role="dialog" aria-modal="true" aria-labelledby="profile-title"><div className="modal-title-row"><div><p className="library-kicker">TU CUENTA</p><h2 id="profile-title">Perfil personal</h2></div><button className="modal-close" onClick={() => setShowProfile(false)} aria-label="Cerrar"><X size={19} /></button></div><div className="profile-photo-row"><span className="avatar large">{avatarUrl ? <img src={avatarUrl} alt="Foto de perfil" /> : <UserRound size={26} />}</span><div><strong>Tu foto</strong><small>JPG, PNG o WEBP · máximo 5 MB</small></div><button className="photo-button" onClick={() => avatarRef.current?.click()}><Pencil size={14} />Cambiar</button><input ref={avatarRef} className="visually-hidden" type="file" accept="image/*" onChange={uploadAvatar} /></div><label className="field-label" htmlFor="display-name">Nombre para mostrar</label><input className="profile-input" id="display-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="¿Cómo te llamamos?" /><label className="field-label" htmlFor="profile-email">Correo electrónico</label><input className="profile-input readonly" id="profile-email" value={email} readOnly /><div className="modal-actions"><button className="cancel-button" onClick={() => setShowProfile(false)}>Cancelar</button><button className="upload-button" onClick={saveProfile} disabled={busy}><Settings2 size={16} />Guardar perfil</button></div></section></div>}
    </main>
  );
}
