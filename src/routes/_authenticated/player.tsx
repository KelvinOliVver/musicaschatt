import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, Copy, Headphones, ListMusic, Plus, Users, Video } from "lucide-react";
import { toast } from "sonner";
import { MusicSidebar } from "@/components/MusicSidebar";
import { RoomSelector } from "@/components/RoomSelector";
import { PlayerPanel } from "@/components/PlayerPanel";
import { QueueList } from "@/components/QueueList";
import { TrackPreview } from "@/components/TrackPreview";
import { ProfileMenu } from "@/components/ProfileMenu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePlayerQueue } from "@/lib/use-player-queue";
import { parseTrackInput } from "@/lib/link-parser";
import { DEFAULT_ROOM, normalizeRoomSlug, roomFromSearch } from "@/lib/room-utils";
import { useProfile } from "@/hooks/use-profile";
import { useDominantColor } from "@/hooks/use-dominant-color";
import { supabase } from "@/integrations/supabase/client";
import type { StageControls } from "@/components/YouTubeStage";
import { parsePlaybackSync, shouldAcceptPlaybackSync, type PlaybackSyncState } from "@/lib/player-sync";

export const Route = createFileRoute("/_authenticated/player")({
  ssr: false,
  head: () => ({ meta: [
    { title: "Minha sala · Junto" },
    { name: "description", content: "Ouça músicas ou assista vídeos em sincronia com seus amigos." },
    { property: "og:title", content: "Sala compartilhada · Junto" },
    { property: "og:description", content: "Entre na sala e escolha o próximo vídeo ou música." },
  ] }),
  component: FriendsRoom,
});

interface OnlineFriend {
  clientId: string;
  username: string;
  avatarUrl: string | null;
  joinedAt: string;
}

function FriendsRoom() {
  const [room, setRoom] = useState(DEFAULT_ROOM);
  const [trackUrl, setTrackUrl] = useState("");
  const [adding, setAdding] = useState(false);
  const [online, setOnline] = useState<OnlineFriend[]>([]);
  const [connected, setConnected] = useState(false);
  const [remoteSync, setRemoteSync] = useState<PlaybackSyncState | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [theaterMode, setTheaterMode] = useState(false);
  const queue = usePlayerQueue(room);
  const { data: profile } = useProfile();
  const accentColor = useDominantColor(queue.current?.thumbnail);

  const clientIdRef = useRef(crypto.randomUUID());
  const joinedAtRef = useRef(new Date().toISOString());
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const controlsRef = useRef<StageControls | null>(null);
  const lastSyncRef = useRef<PlaybackSyncState | null>(null);
  const lastSyncRequestRef = useRef(0);
  const syncSequenceRef = useRef(0);
  const playbackRef = useRef({ time: 0, paused: false, volume: 70, muted: false });
  const trackIdRef = useRef<string | null>(null);
  const hostIdRef = useRef<string | null>(null);
  const isHostRef = useRef(false);
  const lastStartedRef = useRef<string | null>(null);

  trackIdRef.current = queue.current?.id ?? null;

  useEffect(() => {
    const chosen = roomFromSearch(window.location.search);
    setRoom(chosen);
    // The default room is an open welcome room; every user can create their own.
    if (chosen === DEFAULT_ROOM) void supabase.rpc("create_streamer_room", { p_slug: DEFAULT_ROOM });
  }, []);

  const changeRoom = useCallback((raw: string) => {
    const next = normalizeRoomSlug(raw);
    if (!next) { toast.error("Código de sala inválido."); return; }
    setRoom(next);
    setTrackUrl("");
    setOnline([]);
    setRemoteSync(null);
    lastSyncRef.current = null;
    lastStartedRef.current = null;
    joinedAtRef.current = new Date().toISOString();
    const url = new URL(window.location.href);
    url.searchParams.delete("channel");
    url.searchParams.set("room", next);
    window.history.pushState(window.history.state, "", url.toString());
  }, []);

  useEffect(() => {
    const onBack = () => setRoom(roomFromSearch(window.location.search));
    window.addEventListener("popstate", onBack);
    return () => window.removeEventListener("popstate", onBack);
  }, []);

  const { hostId, myId } = useMemo(() => {
    const first = [...online].sort((a,b) => a.joinedAt.localeCompare(b.joinedAt) || a.clientId.localeCompare(b.clientId))[0];
    return { hostId: first?.clientId ?? null, myId: clientIdRef.current };
  }, [online]);
  hostIdRef.current = hostId;
  const isHost = connected && hostId === myId;
  isHostRef.current = isHost;

  const sendSync = useCallback((patch: Partial<typeof playbackRef.current> = {}) => {
    if (!isHostRef.current || !trackIdRef.current) return;
    const snapshot = { ...playbackRef.current, ...patch };
    playbackRef.current = snapshot;
    const packet: PlaybackSyncState = {
      ...snapshot, trackId: trackIdRef.current, senderId: clientIdRef.current,
      sequence: ++syncSequenceRef.current, sentAt: Date.now(),
    };
    void channelRef.current?.send({ type: "broadcast", event: "sync-state", payload: packet });
  }, []);

  useEffect(() => {
    playbackRef.current = {
      ...playbackRef.current,
      time: queue.current?.playbackPosition ?? 0,
      paused: queue.current?.isPaused ?? false,
    };
    lastSyncRef.current = null;
    setRemoteSync(null);
  }, [queue.current?.id]);

  useEffect(() => {
    setConnected(false);
    setOnline([]);
    const channel = supabase.channel("friends-room-" + room, {
      config: { broadcast: { ack: false }, presence: { key: clientIdRef.current } },
    });
    channelRef.current = channel;
    const collectPresence = () => {
      const participants: OnlineFriend[] = [];
      Object.values(channel.presenceState()).forEach((records) => {
        for (const record of records as Array<Record<string, unknown>>) {
          if (typeof record["clientId"] !== "string") continue;
          participants.push({
            clientId: record["clientId"],
            username: typeof record["username"] === "string" ? record["username"] : "Amigo",
            avatarUrl: typeof record["avatarUrl"] === "string" ? record["avatarUrl"] : null,
            joinedAt: typeof record["joinedAt"] === "string" ? record["joinedAt"] : "",
          });
        }
      });
      setOnline(participants);
      // Newly joined friends request the authoritative timestamp from the host.
      if (participants.length > 1 && Date.now() - lastSyncRequestRef.current > 5000) {
        lastSyncRequestRef.current = Date.now();
        void channel.send({ type: "broadcast", event: "sync-request", payload: { from: clientIdRef.current } });
      }
    };
    channel
      .on("presence", { event: "sync" }, collectPresence)
      .on("broadcast", { event: "sync-state" }, ({ payload }) => {
        const state = parsePlaybackSync(payload);
        if (!state || !shouldAcceptPlaybackSync(state, trackIdRef.current, hostIdRef.current, lastSyncRef.current)) return;
        lastSyncRef.current = state;
        setRemoteSync(state);
      })
      .on("broadcast", { event: "sync-request" }, () => {
        if (!isHostRef.current) return;
        sendSync({ time: Math.max(0, controlsRef.current?.getCurrentTime() || playbackRef.current.time) });
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          setConnected(true);
          await channel.track({
            clientId: clientIdRef.current,
            username: profile?.display_name || "Amigo",
            avatarUrl: profile?.avatar_url || null,
            joinedAt: joinedAtRef.current,
          });
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          setConnected(false);
        }
      });
    return () => {
      setConnected(false);
      if (channelRef.current === channel) channelRef.current = null;
      void supabase.removeChannel(channel);
    };
  }, [room, profile?.display_name, profile?.avatar_url, sendSync]);

  const firstWaitingId = queue.queue[0]?.id ?? null;
  useEffect(() => {
    if (!isHost || queue.current || !firstWaitingId) {
      if (queue.current || !firstWaitingId) lastStartedRef.current = null;
      return;
    }
    if (lastStartedRef.current === firstWaitingId) return;
    lastStartedRef.current = firstWaitingId;
    queue.playNow(firstWaitingId);
  }, [isHost, queue.current?.id, firstWaitingId, queue.playNow]);

  const handleAdd = async (event: FormEvent) => {
    event.preventDefault();
    const track = parseTrackInput(trackUrl);
    if (!track) { toast.error("Cole um link válido do YouTube, Instagram ou TikTok."); return; }
    setAdding(true);
    try {
      const added = await queue.addTrack(track, profile?.display_name || "Amigo", null, {priority:true});
      if (added) { toast.success("Adicionado à fila de todos!"); setTrackUrl(""); }
      else toast.error("Não deu para adicionar. O vídeo pode estar indisponível ou já estar na fila.");
    } catch { toast.error("Erro ao adicionar. Tente novamente."); }
    finally { setAdding(false); }
  };
  const copyInvite = async () => {
    const url = new URL("/player", window.location.origin);
    url.searchParams.set("room",room);
    try { await navigator.clipboard.writeText(url.toString()); toast.success("Link copiado!"); }
    catch { toast.error("Não foi possível copiar."); }
  };
  const next = () => { if (isHostRef.current) queue.playNext(); };
  const previous = () => { if (isHostRef.current) queue.playPrevious(); };
  const seek = (time: number) => { if (isHostRef.current) sendSync({ time }); };
  const toggle = (paused: boolean) => {
    if (!isHostRef.current) return;
    const time = controlsRef.current?.getCurrentTime() || playbackRef.current.time;
    sendSync({ paused, time });
  };
  const heartbeat = (time: number, paused: boolean, duration?: number, volume?: number, muted?: boolean) => {
    if (!queue.current || !isHostRef.current) return;
    queue.updatePlaybackHeartbeat(queue.current.id, time, paused, duration);
    sendSync({ time, paused, ...(volume === undefined ? {} : { volume }), ...(muted === undefined ? {} : { muted }) });
  };

  return <div className="music-shell min-h-screen">
    <MusicSidebar active="player" />
    <main className="music-page min-w-0 px-4 pb-16 pt-5 sm:px-8">
      <div className="mx-auto w-full max-w-[1520px] space-y-6">
        <header className="flex flex-wrap items-center gap-3 border-b border-white/10 pb-5">
          <div className="mr-auto">
            <Link to="/" className="text-[11px] font-semibold uppercase tracking-[0.2em] text-violet-300">JUNTO / SALAS</Link>
            <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Sua sala, suas músicas.</h1>
            <p className="mt-1 text-sm text-muted-foreground">Todo mundo pode escolher o próximo play.</p>
          </div>
          <ProfileMenu/>
        </header>

        <section className="rounded-2xl border border-white/10 bg-[#15141b] p-4 sm:p-5" aria-label="Gerenciar salas">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div><p className="text-[11px] font-semibold uppercase tracking-wider text-violet-300">SALA ATUAL</p>
              <h2 className="mt-1 text-lg font-semibold">{room === DEFAULT_ROOM ? "Sala de entrada" : room}</h2></div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className={"size-2 rounded-full " + (connected?"bg-emerald-400":"bg-amber-400")}/>
              {connected ? "Conectados" : "Conectando"} · {online.length} {online.length===1?"pessoa":"pessoas"}
            </div>
          </div>
          <RoomSelector active={room} onSelect={changeRoom}/>
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
            <span className="mr-1 text-xs font-medium text-muted-foreground">Na sala:</span>
            {online.length === 0 ? <span className="text-xs text-muted-foreground">Aguardando conexão…</span> :
              online.map((friend) => <span key={friend.clientId} className="rounded-full border border-violet-300/20 bg-violet-300/10 px-3 py-1 text-xs text-violet-100">
                {friend.clientId===hostId?"★ ":""}{friend.username}
              </span>)}
            <Button size="sm" variant="ghost" onClick={()=>void copyInvite()} className="ml-auto gap-2 text-xs"><Copy className="size-4"/> Convidar amigos</Button>
          </div>
        </section>

        <section className="rounded-2xl border border-violet-300/15 bg-violet-300/[0.04] p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2"><Plus className="size-4 text-violet-300"/><h2 className="font-semibold">Adicionar música ou vídeo</h2></div>
          <form onSubmit={(event)=>void handleAdd(event)} className="flex flex-wrap gap-2">
            <Input className="h-11 min-w-[180px] flex-1 border-white/10 bg-black/25" placeholder="Cole um link do YouTube, Instagram ou TikTok" aria-label="Link da música ou vídeo" value={trackUrl} onChange={(e)=>setTrackUrl(e.target.value)}/>
            <Button className="h-11 gap-2" type="submit" disabled={adding || !trackUrl.trim()}><Plus className="size-4"/>{adding?"Adicionando...":"Adicionar à fila"}</Button>
          </form>
          {trackUrl.trim() && <div className="mt-3"><TrackPreview url={trackUrl}/></div>}
          <p className="mt-2 text-xs text-muted-foreground">Cada amigo pode adicionar links. Quem entra primeiro controla a reprodução; os demais acompanham em sincronia.</p>
        </section>

        <section className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_350px]" aria-label="Reprodução compartilhada">
          <div className="min-w-0 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold"><Video className="size-4 text-violet-300"/> Assistindo juntos</h2>
              <span className="text-xs text-muted-foreground">{isHost?"Você controla o player":hostId?"Reprodução sincronizada pelo anfitrião":"Aguardando anfitrião"}</span>
            </div>
            <PlayerPanel
              current={queue.current} next={queue.queue[0]??null}
              hasPrevious={queue.history.length>0} hasNext={queue.queue.length>0}
              isHost={isHost} onNext={next} onPrevious={previous}
              onAutomaticNext={next} onSeekChange={seek} onTogglePlayChange={toggle}
              onVolumeChange={(volume)=>{if(isHostRef.current)sendSync({volume});}}
              onMuteChange={(muted)=>{if(isHostRef.current)sendSync({muted});}}
              onPlaybackHeartbeat={heartbeat} onPlayingStateChange={setIsPlaying}
              remoteSync={remoteSync} controlsRef={controlsRef}
              theaterMode={theaterMode} onToggleTheaterMode={()=>setTheaterMode((v)=>!v)}
            />
          </div>
          <div className="min-w-0 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-semibold"><ListMusic className="size-4 text-violet-300"/> Playlist do grupo</h2>
              <span className="text-xs text-muted-foreground">{queue.queue.length} na fila</span>
            </div>
            <div className="min-w-0 overflow-hidden rounded-2xl border border-white/10 bg-[#15141b]">
              <QueueList items={queue.queue} history={queue.history} accentColor={accentColor} isPlaying={isPlaying}
                canManage={isHost} onPlayNow={(id)=>{if(isHostRef.current)queue.playNow(id);}}
                onRemove={(id)=>{if(isHostRef.current)queue.removeItem(id);}}
                onClear={()=>{if(isHostRef.current)queue.clearQueue();}}
                onMove={(id,toIndex)=>{if(isHostRef.current)queue.moveItem(id,toIndex);}}/>
            </div>
          </div>
        </section>
        <footer className="flex flex-wrap justify-between gap-2 border-t border-white/10 pt-5 text-xs text-muted-foreground">
          <span><Headphones className="mr-1 inline size-4"/> Junto — música fica melhor com amigos.</span>
          <a href="https://www.youtube.com/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1">Procurar vídeos <ArrowUpRight className="size-3"/></a>
        </footer>
      </div>
    </main>
  </div>;
}