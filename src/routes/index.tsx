import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, Headphones, Link2, ListMusic, Play, Users, Video } from "lucide-react";
import { MusicSidebar } from "@/components/MusicSidebar";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Junto — músicas e vídeos com seus amigos" },
    { name: "description", content: "Crie uma sala, compartilhe o convite e curta músicas e vídeos em sincronia com seus amigos." },
    { property: "og:title", content: "Junto — dê o play com seus amigos" },
    { property: "og:description", content: "Salas compartilhadas para ouvir música e assistir vídeos juntos." },
    { property: "og:type", content: "website" },
  ] }),
  component: HomePage,
});

const bars = [18, 30, 13, 37, 52, 24, 44, 63, 32, 57, 77, 43, 25, 58, 85, 46, 60, 27, 40, 72, 35, 53, 17, 41, 64, 29, 48, 21];

function HomePage() {
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    let active = true;
    const followPendingInvite = () => {
      let invited: string | null = null;
      try {
        invited = sessionStorage.getItem("junto-pending-room");
        if (invited) sessionStorage.removeItem("junto-pending-room");
      } catch { /* storage unavailable */ }
      if (invited && /^[a-z0-9_-]{1,40}$/.test(invited)) {
        window.location.assign("/player?room=" + encodeURIComponent(invited));
      }
    };
    void supabase.auth.getSession().then(({ data }) => {
      if (active) { setSignedIn(Boolean(data.session)); if (data.session) followPendingInvite(); }
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) { setSignedIn(Boolean(session)); if (session) followPendingInvite(); }
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  const destination = signedIn ? "/player" : "/auth";

  return <div className="music-shell music-home-shell">
    <MusicSidebar active="home" signedIn={signedIn} />
    <main className="music-page music-home-page music-home-v2">
      <header className="music-topbar music-home-topbar">
        <div className="music-home-topline">
          <span className="music-edition-number">JUNTO / 001</span>
          <span className="music-topbar-title">Seu lugar para dar play em companhia.</span>
        </div>
        <Link to={destination} className="music-topbar-action">
          {signedIn ? "Minhas salas" : "Entrar ou criar conta"} <ArrowUpRight size={16} aria-hidden />
        </Link>
      </header>

      <section className="music-hero music-hero-v2" aria-labelledby="hero-title">
        <div className="music-hero-content">
          <div className="music-eyebrow">
            <span className="music-live-indicator" aria-hidden />
            A MESMA MÚSICA, O MESMO MOMENTO
          </div>
          <h1 id="hero-title">Juntos no play.<br /><em>Mesmo de longe.</em></h1>
          <p>Crie uma sala, envie o link para seus amigos e ouçam músicas ou assistam vídeos sincronizados. Cada um pode adicionar algo à fila.</p>
          <div className="music-hero-actions">
            <Link to={destination} className="music-hero-cta">
              <span>{signedIn ? "Abrir minhas salas" : "Criar uma sala grátis"}</span>
              <ArrowUpRight size={17} aria-hidden />
            </Link>
            <Link to={destination} className="music-hero-secondary">
              Entrar numa sala <ArrowRight size={15} aria-hidden />
            </Link>
          </div>
          <div className="music-home-hero-platforms" aria-label="Tipos de mídia">
            <span>YOUTUBE</span><span>YOUTUBE MUSIC</span><span>VÍDEOS</span><span>PLAYLIST COMPARTILHADA</span>
          </div>
        </div>

        <div className="music-home-display" aria-hidden="true">
          <div className="music-display-top"><span><Headphones size={14} /> SALA COM AMIGOS</span><span>JUNTO / PLAY</span></div>
          <div className="music-display-art">
            <div className="music-record"><div className="music-record-center"><Play size={26} strokeWidth={1.6}/></div></div>
            <div className="music-waveform">{bars.map((h,i)=><i key={i} style={{ height: h+"%" }} />)}</div>
          </div>
          <div className="music-display-bottom"><span><span className="music-display-light" /> UM PLAY PARA TODO MUNDO</span><span>01 / 03</span></div>
        </div>
        <div className="music-hero-caption" aria-hidden="true">
          <span>AMIGOS + MÚSICAS + VÍDEOS</span><span>SALAS SINCRONIZADAS</span>
        </div>
      </section>

      <section className="music-home-section" aria-labelledby="discover-title">
        <div className="music-section-heading">
          <div><span className="music-section-overline">SEU ESPAÇO / 02</span><h2 id="discover-title">A diversão é compartilhada.</h2></div>
          <p>Sem complicação. Só vocês e o próximo play.</p>
        </div>
        <div className="music-home-grid">
          <Link to={destination} className="music-session music-session-featured music-feature-card">
            <span className="music-session-index">01 / SUA SALA</span>
            <div className="music-feature-decoration" aria-hidden="true"><div className="music-feature-signal">{bars.slice(0,12).map((h,i)=><i key={i} style={{height:Math.max(18,h)+"%"}} />)}</div><Users size={50} strokeWidth={1.1}/></div>
            <div className="music-session-copy"><small><span className="music-feature-dot" /> ENTRE COM SEUS AMIGOS</small><h3>Crie ou entre em uma sala</h3><p>Compartilhe um link. Todos acompanham a mesma reprodução.</p></div>
            <span className="music-session-play" aria-hidden="true"><ArrowUpRight size={18}/></span>
          </Link>
          <Link to={destination} className="music-session music-session-community music-feature-card">
            <span className="music-session-index">02 / FILA COLABORATIVA</span>
            <div className="music-feature-chat-visual" aria-hidden="true"><Video size={42} strokeWidth={1.25}/><div><span/><span/><span/></div></div>
            <div className="music-session-copy"><small>MÚSICAS E VÍDEOS</small><h3>Todo mundo escolhe</h3><p>Cole um link do YouTube e adicione à playlist do grupo.</p></div>
            <span className="music-session-play" aria-hidden="true"><ListMusic size={20}/></span>
          </Link>
        </div>
      </section>

      <section className="music-how-it-works" aria-label="Como funciona">
        <div className="music-how-intro"><span className="music-section-overline">SIMPLES ASSIM / 03</span><strong>Três passos.<br/>Muita companhia.</strong></div>
        <div className="music-how-step"><span>01</span><p><Users size={15} aria-hidden/> Crie uma sala.</p></div>
        <div className="music-how-step"><span>02</span><p><Link2 size={15} aria-hidden/> Convide seus amigos.</p></div>
        <div className="music-how-step"><span>03</span><p><Headphones size={15} aria-hidden/> Curtam juntos.</p></div>
      </section>
      <footer className="music-home-footer">
        <span><Headphones size={14} aria-hidden/> MELHOR COM AMIGOS</span>
        <span>Junto © 2026 · Salas para compartilhar música</span>
        <Link to={destination}>Começar <ArrowRight size={14} aria-hidden/></Link>
      </footer>
    </main>
  </div>;
}