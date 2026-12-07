import { Link } from "@tanstack/react-router";
import { ArrowUpRight, AudioLines, CircleUserRound, Headphones, Home, Users } from "lucide-react";

interface Props {
  active: "home" | "player" | "account";
  signedIn?: boolean;
}

export function MusicSidebar({ active, signedIn = true }: Props) {
  const room = signedIn ? "/player" : "/auth";
  const account = signedIn ? "/conta" : "/auth";
  return <aside className="music-sidebar music-sidebar-v2" aria-label="Menu do Junto">
    <Link to="/" className="music-brand music-brand-v2" aria-label="Junto — Início">
      <span className="music-brand-symbol" aria-hidden="true"><AudioLines size={24} strokeWidth={2.1}/></span>
      <span className="music-brand-text"><strong>jun<span className="music-brand-accent">to.</span></strong><span className="music-brand-caption">MÚSICA COM AMIGOS</span></span>
    </Link>
    <div className="music-sidebar-main">
      <nav className="music-nav music-nav-v2" aria-label="Navegação principal">
        <span className="music-nav-label">SEU ESPAÇO</span>
        <Link to="/" className={"music-nav-link"+(active==="home"?" is-active":"")} aria-current={active==="home"?"page":undefined}>
          <Home size={18} aria-hidden="true"/><span>Início</span>{active==="home"&&<span className="music-nav-current" aria-hidden="true"/>}
        </Link>
        <Link to={room} className={"music-nav-link"+(active==="player"?" is-active":"")} aria-current={active==="player"?"page":undefined}>
          <Headphones size={18} aria-hidden="true"/><span>Salas de música</span>{active==="player"&&<span className="music-nav-current" aria-hidden="true"/>}
        </Link>
        <Link to={account} className={"music-nav-link"+(active==="account"?" is-active":"")} aria-current={active==="account"?"page":undefined}>
          <CircleUserRound size={18} aria-hidden="true"/><span>Minha conta</span>{active==="account"&&<span className="music-nav-current" aria-hidden="true"/>}
        </Link>
      </nav>
      <div className="music-sidebar-room">
        <span className="music-section-label">COMPARTILHE BONS MOMENTOS</span>
        <Link to={room} className="music-room-link" title="Ver ou criar salas">
          <span className="music-room-icon"><Users size={18} aria-hidden="true"/></span>
          <span className="music-room-text"><strong>Ouvir juntos</strong><small><span className="music-room-dot" aria-hidden="true"/>Salas com link de convite</small></span>
          <ArrowUpRight className="music-room-arrow" aria-hidden="true"/>
        </Link>
      </div>
    </div>
    <div className="music-sidebar-footer"><div className="music-sidebar-status"><Headphones size={15} aria-hidden="true"/><span>Uma playlist. Todo mundo junto.</span></div><div className="music-sidebar-copyright"><span>Junto</span><span>© 2026</span></div></div>
  </aside>;
}