import { useEffect, useRef, useState } from "react";
import {
  Crown,
  Clapperboard,
  ExternalLink,
  Maximize2,
  Minimize2,
  Music2,
  Keyboard,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  RefreshCw,
  Activity,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { YouTubeStage, type StageControls } from "@/components/YouTubeStage";
import { Equalizer } from "@/components/Equalizer";
import { SocialStage } from "@/components/SocialStage";
import { InstagramCleanStage } from "@/components/InstagramCleanStage";
import { SourceIcon } from "@/components/SourceIcon";
import { isSocialSource, sourceLabel } from "@/lib/social-video";
import { useDominantColor } from "@/hooks/use-dominant-color";
import type { QueueItem } from "@/lib/types";
import { projectedPlaybackTime, type PlaybackSyncState } from "@/lib/player-sync";

const VOLUME_KEY = "musicas-chat-volume";
const DRIFT_THRESHOLD_SECONDS = 1.5;

interface PlayerPanelProps {
  current: QueueItem | null;
  next: QueueItem | null;
  hasPrevious: boolean;
  hasNext: boolean;
  isHost?: boolean;
  forceMuted?: boolean;
  onNext: () => void;
  onAutomaticNext?: () => void;
  onPrevious: () => void;
  remoteSync?: PlaybackSyncState | null;
  onSeekChange?: (time: number) => void;
  onTogglePlayChange?: (paused: boolean) => void;
  onVolumeChange?: (volume: number) => void;
  onMuteChange?: (muted: boolean) => void;
  externalCommand?: { seq: number; action: "pause" | "resume" | "volume" | "mute"; value?: number } | null;
  onPlaybackHeartbeat?: (position: number, paused: boolean, duration?: number, volume?: number, muted?: boolean) => void;
  controlsRef?: React.MutableRefObject<StageControls | null>;
  onPlayingStateChange?: (isPlaying: boolean) => void;
  /** Enlarge the embedded video while leaving the shared queue beside it. */
  theaterMode?: boolean;
  automaticRecovery?: boolean;
  onToggleTheaterMode?: () => void;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0:00";
  const total = Math.floor(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function hslToHex(hsl: string, lightnessOffset = 0): string {
  const match = hsl.match(/hsl\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)%\s*,\s*(\d+(?:\.\d+)?)%\s*\)/i);
  if (!match) return "#22c55e";

  const h = ((Number(match[1]) % 360) + 360) % 360;
  const s = Math.max(0, Math.min(100, Number(match[2]))) / 100;
  const l = Math.max(0, Math.min(100, Number(match[3]) + lightnessOffset)) / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r1, g1, b1] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];

  const toHex = (value: number) => Math.round((value + m) * 255).toString(16).padStart(2, "0");
  return `#${toHex(r1)}${toHex(g1)}${toHex(b1)}`;
}

export function PlayerPanel({
  current,
  next,
  hasPrevious,
  hasNext,
  isHost = true,
  forceMuted = false,
  onNext,
  onAutomaticNext,
  onPrevious,
  remoteSync,
  onSeekChange,
  onTogglePlayChange,
  onVolumeChange,
  onMuteChange,
  externalCommand,
  onPlaybackHeartbeat,
  onPlayingStateChange,
  controlsRef: externalControlsRef,
  theaterMode = false,
  automaticRecovery = true,
  onToggleTheaterMode,
}: PlayerPanelProps) {
  const [volume, setVolume] = useState(() => {
    if (typeof window === "undefined") return 70;
    try {
      const saved = window.localStorage.getItem(VOLUME_KEY);
      if (saved === null) return 70;

      const stored = Number(saved);
      return Number.isFinite(stored) && stored >= 0 && stored <= 100 ? stored : 70;
    } catch {
      // Private browsing or disabled storage must not crash the player.
      return 70;
    }
  });
  const [muted, setMuted] = useState(forceMuted);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState({ current: 0, duration: 0 });
  const [health, setHealth] = useState<"loading" | "playing" | "recovering" | "stalled">("loading");
  const [recoveryKey, setRecoveryKey] = useState(0);
  const recoveryAttemptRef = useRef(0);
  const lastProgressRef = useRef({ time: 0, seenAt: Date.now() });
  const handleProgress = (currentTime: number, duration: number) => {
    setProgress({ current: currentTime, duration });
    if (currentTime > lastProgressRef.current.time + 0.45) {
      lastProgressRef.current = { time: currentTime, seenAt: Date.now() };
      setHealth("playing");
    }
  };
  useEffect(() => {
    recoveryAttemptRef.current = 0;
    lastProgressRef.current = { time: 0, seenAt: Date.now() };
    setHealth("loading");
    setRecoveryKey(0);
  }, [current?.id]);
  useEffect(() => {
    if (!current || paused || !isHost) return;
    lastProgressRef.current.seenAt = Date.now();
    const timer = window.setInterval(() => {
      if (Date.now() - lastProgressRef.current.seenAt < 22000) return;
      if (automaticRecovery && recoveryAttemptRef.current < 1 && current.source !== "instagram") {
        recoveryAttemptRef.current++;
        lastProgressRef.current.seenAt = Date.now();
        setHealth("recovering");
        setRecoveryKey((key) => key + 1);
      } else setHealth("stalled");
    }, 4000);
    return () => clearInterval(timer);
  }, [current?.id, paused, automaticRecovery, isHost]);
  useEffect(() => {
    if (!isHost || !externalCommand) return;
    if (externalCommand.action === "pause") setPaused(true);
    else if (externalCommand.action === "resume") setPaused(false);
    else if (externalCommand.action === "volume" && typeof externalCommand.value === "number") {
      setVolume(externalCommand.value);
      if (externalCommand.value > 0) setMuted(false);
    } else if (externalCommand.action === "mute") setMuted(externalCommand.value === 1);
  }, [externalCommand?.seq, isHost]);
  const [scrubbing, setScrubbing] = useState<number | null>(null);

  const internalControlsRef = useRef<StageControls | null>(null);
  const controlsRef = externalControlsRef || internalControlsRef;
  const progressRef = useRef(progress);
  progressRef.current = progress;

  // Apply a single host snapshot atomically. Ignore packets from an older
  // queue item and never let a viewer overwrite the shared host timeline.
  useEffect(() => {
    if (isHost || !current || !remoteSync || remoteSync.trackId !== current.id) return;
    setPaused(remoteSync.paused);
    setVolume(remoteSync.volume);
    setMuted(forceMuted || remoteSync.muted);
    const expectedTime = projectedPlaybackTime(remoteSync);
    const localTime = controlsRef.current?.getCurrentTime();
    if (Number.isFinite(localTime) && Math.abs((localTime as number) - expectedTime) > DRIFT_THRESHOLD_SECONDS) {
      controlsRef.current?.seekTo(expectedTime);
    }
  }, [remoteSync, current?.id, isHost, forceMuted, controlsRef]);

  useEffect(() => {
    try { window.localStorage.setItem(VOLUME_KEY, String(volume)); } catch { /* storage indisponível */ }
  }, [volume]);

  useEffect(() => {
    if (!current) { setProgress({ current: 0, duration: 0 }); return; }
    setProgress({ current: 0, duration: 0 });
    const elapsedSinceHeartbeat = current.isPaused ? 0 : (Date.now() - current.stateUpdatedAt) / 1000;
    const target = current.playbackPosition + elapsedSinceHeartbeat;
    if (target > 1) controlsRef.current?.seekTo(target);
    setPaused(current.isPaused);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.id]);

  useEffect(() => {
    if (!isHost || !current) return;
    const interval = setInterval(() => {
      const time = controlsRef.current?.getCurrentTime();
      if (typeof time === "number" && time > 0) {
        const duration = progressRef.current.duration;
        onPlaybackHeartbeat?.(time, paused, duration > 0 ? duration : undefined, volume, muted);
      }
    }, 4000);
    return () => clearInterval(interval);
  }, [isHost, current?.id, paused, volume, muted, onPlaybackHeartbeat, controlsRef]);

  useEffect(() => {
    function handleVisibilityChange() {
      if (!isHost) return;
      if (document.visibilityState === "visible" && current && progress.duration > 0 && progress.current >= progress.duration - 1) (onAutomaticNext ?? onNext)();
    }
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [current, progress, onNext, onAutomaticNext, isHost]);

  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.setActionHandler("nexttrack", () => onNext());
    navigator.mediaSession.setActionHandler("previoustrack", () => onPrevious());
    navigator.mediaSession.setActionHandler("play", () => { setPaused(false); onTogglePlayChange?.(false); });
    navigator.mediaSession.setActionHandler("pause", () => { setPaused(true); onTogglePlayChange?.(true); });
    return () => {
      try {
        navigator.mediaSession.setActionHandler("nexttrack", null);
        navigator.mediaSession.setActionHandler("previoustrack", null);
        navigator.mediaSession.setActionHandler("play", null);
        navigator.mediaSession.setActionHandler("pause", null);
      } catch { /* Ignora se não suportado */ }
    };
  }, [onNext, onPrevious, onTogglePlayChange]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (
        target?.closest("input, textarea, select, button, a, [contenteditable='true'], [role='slider'], [role='textbox']") ||
        event.metaKey || event.ctrlKey || event.altKey || event.repeat
      ) return;

      if (event.code === "Space") {
        if (!current || current.source === "instagram") return;
        event.preventDefault();
        setPaused((value) => {
          const nextValue = !value;
          onTogglePlayChange?.(nextValue);
          return nextValue;
        });
      } else if (event.shiftKey && event.code === "ArrowRight") {
        event.preventDefault();
        onNext();
      } else if (event.shiftKey && event.code === "ArrowLeft") {
        event.preventDefault();
        onPrevious();
      } else if (current && current.source !== "instagram" && ["ArrowLeft", "ArrowRight", "KeyJ", "KeyL"].includes(event.code)) {
        event.preventDefault();
        const backwards = event.code === "ArrowLeft" || event.code === "KeyJ";
        const position = controlsRef.current?.getCurrentTime() ?? progressRef.current.current;
        const duration = progressRef.current.duration;
        if (!Number.isFinite(position)) return;
        const nextPosition = Math.max(0, Math.min(
          duration > 0 ? duration : Number.MAX_SAFE_INTEGER,
          position + (backwards ? -5 : 5),
        ));
        controlsRef.current?.seekTo(nextPosition);
        setProgress((value) => ({ ...value, current: nextPosition }));
        onSeekChange?.(nextPosition);
      } else if (event.code === "KeyM" && !forceMuted && current?.source !== "instagram") {
        const nextMuted = !muted;
        setMuted(nextMuted);
        if (isHost) onMuteChange?.(nextMuted);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current?.id, controlsRef, onNext, onPrevious, onSeekChange, onTogglePlayChange, isHost, muted, onMuteChange, forceMuted]);

  const shown = scrubbing ?? progress.current;
  const isInstagramVideo = current?.source === "instagram";
  const [videoOpacity, setVideoOpacity] = useState(1);
  const previousTrackIdRef = useRef<string | undefined>(current?.id);
  useEffect(() => {
    if (previousTrackIdRef.current === current?.id) return;
    previousTrackIdRef.current = current?.id;
    setVideoOpacity(0);
    const timer = setTimeout(() => setVideoOpacity(1), 220);
    return () => clearTimeout(timer);
  }, [current?.id]);

  useEffect(() => {
    if (!("mediaSession" in navigator) || typeof MediaMetadata === "undefined") return;
    if (!current) {
      navigator.mediaSession.metadata = null;
      return;
    }
    navigator.mediaSession.metadata = new MediaMetadata({
      title: current.title ?? "Music Chat",
      artist: current.author ?? `Pedido por ${current.requestedBy}`,
      album: "Music Chat · Ao vivo",
      artwork: current.thumbnail ? [{ src: current.thumbnail, sizes: "512x512" }] : [],
    });
    return () => { navigator.mediaSession.metadata = null; };
  }, [current?.id, current?.title, current?.author, current?.thumbnail, current?.requestedBy]);

  const accentColor = useDominantColor(current?.thumbnail);
  useEffect(() => { onPlayingStateChange?.(Boolean(current) && !paused); }, [current, paused, onPlayingStateChange]);

  const fullscreenContainerRef = useRef<HTMLDivElement | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  useEffect(() => {
    function handleFullscreenChange() { setIsFullscreen(document.fullscreenElement === fullscreenContainerRef.current); }
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  function toggleFullscreen() {
    if (!fullscreenContainerRef.current) return;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else fullscreenContainerRef.current.requestFullscreen().catch(() => {});
  }

  const [controlsVisible, setControlsVisible] = useState(true);
  const hideControlsTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  function showControlsTemporarily() {
    setControlsVisible(true);
    if (hideControlsTimerRef.current) clearTimeout(hideControlsTimerRef.current);
    if (isFullscreen) hideControlsTimerRef.current = setTimeout(() => setControlsVisible(false), 2500);
  }
  useEffect(() => {
    if (!isFullscreen) { setControlsVisible(true); if (hideControlsTimerRef.current) clearTimeout(hideControlsTimerRef.current); return; }
    showControlsTemporarily();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFullscreen]);

  const overlayControlsOpacity = isFullscreen ? controlsVisible ? "opacity-100" : "opacity-0" : "opacity-0 group-hover:opacity-100";

  return (
    <div className="music-player-stage relative z-0">
      <section className="panel relative z-0 overflow-hidden" style={accentColor ? ({ ["--track-accent" as any]: accentColor }) : undefined}>
        <div className="music-stage-label">
          <span><span className="music-stage-live-dot" aria-hidden /> REPRODUÇÃO / 01</span>
          <div className="music-stage-actions">
            {current && (
              <span role="status" className={`hidden items-center gap-1.5 text-[10px] normal-case tracking-normal sm:inline-flex ${health === "stalled" ? "text-amber-400" : "text-muted-foreground"}`}>
                <Activity className="size-3.5" aria-hidden />
                {health === "recovering" ? "Recuperando vídeo..." : health === "stalled" ? "Vídeo sem progresso" : health === "loading" ? "Carregando..." : "Reproduzindo"}
                {isHost && health === "stalled" && <button type="button" className="ml-1 inline-flex items-center gap-1 text-primary hover:underline"
                  onClick={() => { lastProgressRef.current.seenAt = Date.now(); setRecoveryKey((v)=>v+1); setHealth("recovering"); }}>
                  <RefreshCw className="size-3" /> Recarregar
                </button>}
              </span>
            )}
            <span className="music-session-caption">SESSÃO COMPARTILHADA</span>
            {onToggleTheaterMode && (
              <Button
                type="button"
                size="sm"
                variant={theaterMode ? "secondary" : "ghost"}
                className="music-theater-toggle h-8 gap-2 px-2.5 text-[11px] font-semibold normal-case tracking-normal"
                onClick={onToggleTheaterMode}
                aria-pressed={theaterMode}
                aria-label={theaterMode ? "Voltar ao tamanho normal do player" : "Ampliar player para assistir em modo cinema"}
                title={theaterMode ? "Voltar ao layout normal" : "Assistir com player maior"}
              >
                {theaterMode ? <Minimize2 className="size-4" aria-hidden /> : <Clapperboard className="size-4" aria-hidden />}
                {theaterMode ? "Tamanho normal" : "Modo cinema"}
              </Button>
            )}
          </div>
        </div>
        <div className="player-content relative z-10 flex flex-col">
          <div ref={fullscreenContainerRef} onMouseMove={showControlsTemporarily} className="player-video group relative overflow-hidden transition-opacity duration-300" style={{ opacity: videoOpacity }}>
            {current ? (
              <>
                {current.source === "instagram" ? (
                  <InstagramCleanStage
                    key={`${current.id}-${recoveryKey}`}
                    trackId={current.trackId}
                    originalUrl={current.url}
                    muted={muted}
                    volume={volume}
                    paused={paused}
                    onEnded={() => { if (isHost) (onAutomaticNext ?? onNext)(); }}
                    onProgress={handleProgress}
                    onPlayingChange={(playing) => {
                      const newPaused = !playing;
                      setPaused(newPaused);
                      if (isHost) onTogglePlayChange?.(newPaused);
                    }}
                    controlsRef={controlsRef}
                  />
                ) : isSocialSource(current.source) ? (
                  <SocialStage
                    key={`${current.id}-${recoveryKey}`}
                    source={current.source}
                    autoRecover={automaticRecovery}
                    trackId={current.trackId}
                    originalUrl={current.url}
                    muted={muted}
                    volume={volume}
                    onMuteChange={(next) => { setMuted(next); if (isHost) onMuteChange?.(next); }}
                    paused={paused}
                    onEnded={() => { if (isHost) (onAutomaticNext ?? onNext)(); }}
                    onProgress={handleProgress}
                    onPlayingChange={(playing) => {
                      const newPaused = !playing;
                      setPaused(newPaused);
                      if (isHost) onTogglePlayChange?.(newPaused);
                    }}
                    controlsRef={controlsRef}
                  />
                ) : (
                <YouTubeStage
                  key={`${current.id}-${recoveryKey}`}
                  videoId={current.trackId}
                  remoteSeek={!isHost && remoteSync?.trackId === current.id
                    ? projectedPlaybackTime(remoteSync) : undefined}
                  initialSeek={current.playbackPosition + (current.isPaused ? 0
                    : Math.max(0, (Date.now() - current.stateUpdatedAt) / 1000))}
                  volume={volume}
                  muted={muted}
                  paused={paused}
                  onEnded={() => { if (isHost) (onAutomaticNext ?? onNext)(); }}
                  onPlayingChange={(playing) => { const newPaused = !playing; setPaused(newPaused); onTogglePlayChange?.(newPaused); }}
                  onProgress={handleProgress}
                  controlsRef={controlsRef}
                />
                )}
                {!isSocialSource(current.source) && <Button variant="ghost" type="button" onClick={() => setPaused((value) => { const nextVal = !value; onTogglePlayChange?.(nextVal); return nextVal; })} className="absolute inset-0 h-full w-full rounded-none hover:bg-media-background/20" aria-label={paused ? "Tocar" : "Pausar"}>
                  <span className={`flex size-14 items-center justify-center rounded-full bg-media-background/60 text-hero-foreground backdrop-blur-sm transition-opacity ${overlayControlsOpacity}`}>
                    {paused ? <Play className="size-6 translate-x-0.5" aria-hidden /> : <Pause className="size-6" aria-hidden />}
                  </span>
                </Button>}
                <Button variant="ghost" size="icon" type="button" onClick={(event) => { event.stopPropagation(); toggleFullscreen(); }} className={`absolute right-2 top-2 z-10 flex size-9 items-center justify-center rounded-full bg-media-background/60 text-hero-foreground backdrop-blur-sm transition-opacity hover:bg-media-background/80 focus-visible:opacity-100 ${overlayControlsOpacity}`} aria-label={isFullscreen ? "Sair da tela cheia" : "Tela cheia"}>
                  {isFullscreen ? <Minimize2 className="size-4" aria-hidden /> : <Maximize2 className="size-4" aria-hidden />}
                </Button>
              </>
            ) : (
              <div className="player-empty relative flex aspect-video w-full flex-col items-center justify-center overflow-hidden rounded-lg border border-white/[0.06] bg-[#0b0a10] px-6 text-center">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_42%,rgba(161,122,224,0.09),transparent_53%)]" aria-hidden />
                <div className="relative flex size-16 items-center justify-center rounded-2xl border border-primary/15 bg-primary/[0.06] text-primary">
                  <Music2 className="size-7" aria-hidden />
                </div>
                <h2 className="relative mt-5 text-lg font-semibold tracking-tight text-foreground">Pronto para o próximo play</h2>
                <p className="relative mt-2 max-w-xs text-sm text-muted-foreground">Aguardando uma música ou vídeo do grupo.</p>
                <div className="relative mt-6 flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground/60">
                  <span className="size-1.5 rounded-full bg-primary" aria-hidden />
                  Fila em espera
                </div>
              </div>
            )}
          </div>

          <div className="min-h-14">
            {current ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  {current.priority && <span className="bg-gradient-vip inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-vip-foreground"><Crown className="size-3" aria-hidden /> VIP</span>}
                  <SourceIcon source={current.source} className="size-4" />
                  {!paused && <Equalizer bars={4} className="h-3" />}
                  {current.title ? <h2 className="min-w-0 flex-1 player-title text-2xl font-semibold">{current.title}</h2> : <h2 className={`min-w-0 flex-1 player-title text-2xl font-semibold text-muted-foreground ${isSocialSource(current.source) ? "" : "animate-pulse"}`}>{isSocialSource(current.source) ? `Vídeo do ${sourceLabel(current.source)}` : `Tocando ${current.trackId}`}</h2>}
                  <ExternalLinkButton url={current.url} label={`Abrir no ${sourceLabel(current.source)}`} />
                </div>
                <p className="mt-1.5 text-sm text-muted-foreground">Pedido por <span className="font-medium text-foreground" style={current.requesterColor ? { color: current.requesterColor } : undefined}>{current.requestedBy}</span>{current.author ? ` · ${current.author}` : ""}</p>
              </>
            ) : <p className="text-sm text-muted-foreground">Fila vazia — aguardando um novo pedido.</p>}
          </div>

          {isInstagramVideo ? (
            <div className="social-player-native-controls flex flex-wrap items-center justify-between gap-3 border-t border-border/70 py-3">
              <span className="text-xs text-muted-foreground">
                O player tenta reproduzir o vídeo diretamente, sem abrir o cartão do Instagram.
              </span>
              <div className="flex items-center gap-2">
                <Button type="button" size="sm" variant="secondary" onClick={onPrevious} disabled={!isHost || !hasPrevious} className="gap-2">
                  <SkipBack className="size-4" aria-hidden /> Anterior
                </Button>
                <Button type="button" size="sm" onClick={onNext} className="gap-2">
                  Próximo pedido <SkipForward className="size-4" aria-hidden />
                </Button>
              </div>
            </div>
          ) : (
            <>
            <div className="flex items-center gap-3.5 py-0.5">
              <span className="player-time-readout w-10 shrink-0 text-xs tabular-nums">{formatTime(shown)}</span>
              <Slider className="progress-slider text-primary" value={[Math.min(shown, progress.duration || 0)]} max={progress.duration || 100} step={1} disabled={!isHost || !current || progress.duration <= 0} onValueChange={([value]) => setScrubbing(value ?? 0)} onValueCommit={([value]) => { const targetTime = value ?? 0; if (isHost) { controlsRef.current?.seekTo(targetTime); onSeekChange?.(targetTime); } setScrubbing(null); }} aria-label="Progresso da música" />
              <span className="player-time-readout w-10 shrink-0 text-right text-xs tabular-nums">{formatTime(progress.duration)}</span>
            </div>
  
            <div className="player-controls flex flex-wrap items-center gap-5">
              <div className="flex items-center gap-2">
                <Button size="icon" variant="secondary" className="size-10 rounded-full bg-transparent hover:bg-secondary" onClick={onPrevious} disabled={!isHost || !hasPrevious} aria-label="Música anterior"><SkipBack className="size-4" aria-hidden /></Button>
                <Button size="icon" className="size-12 rounded-full bg-primary text-primary-foreground hover:scale-105" onClick={() => setPaused((value) => { const nextVal = !value; onTogglePlayChange?.(nextVal); return nextVal; })} disabled={!isHost || !current} aria-label={paused ? "Tocar" : "Pausar"}>{paused ? <Play className="size-5" aria-hidden /> : <Pause className="size-5" aria-hidden />}</Button>
                <Button size="icon" variant="secondary" className="size-10 rounded-full bg-transparent hover:bg-secondary" onClick={onNext} disabled={!isHost || (!hasNext && !current)} aria-label="Próxima música"><SkipForward className="size-4" aria-hidden /></Button>
              </div>
  
              <div className="player-volume flex flex-1 items-center gap-2">
                <Button size="icon" variant="ghost" className="size-8 shrink-0 rounded-full transition-colors duration-200 hover:bg-secondary" onClick={() => { const nextMuted = !muted; setMuted(nextMuted); if (isHost) onMuteChange?.(nextMuted); }} aria-label={muted ? "Tirar do mudo" : "Deixar mudo"}>{muted ? <VolumeX className="size-4 text-muted-foreground" aria-hidden /> : <Volume2 className="size-4 text-muted-foreground" aria-hidden />}</Button>
                <Slider className="volume-slider text-primary" value={[muted ? 0 : volume]} onValueChange={([value]) => { const newVol = value ?? 0; setVolume(newVol); if (newVol > 0) setMuted(false); }} onValueCommit={([value]) => { if (!isHost) return; const next = value ?? 0; onVolumeChange?.(next); if (next > 0) onMuteChange?.(false); }} max={100} step={1} aria-label="Volume" />
                <span className="volume-readout w-8 shrink-0 text-right text-xs tabular-nums">{muted ? 0 : volume}</span>
              </div>
            </div>
            </>
          )}

          <div className="player-up-next flex items-center justify-between gap-2 text-muted-foreground">
            <span className="truncate">{next ? <>A seguir: <span className="text-foreground">{next.title ?? (isSocialSource(next.source) ? `Vídeo do ${sourceLabel(next.source)}` : next.trackId)}</span></> : "Fila vazia — adicione uma música ou vídeo para começar."}</span>
          </div>
          {!isInstagramVideo && <div className="music-player-shortcuts flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-muted-foreground/80" aria-label="Atalhos de teclado">
            <Keyboard className="size-3.5" aria-hidden />
            <span><kbd>Espaço</kbd> pausa</span>
            <span><kbd>←</kbd> <kbd>→</kbd> ±5s</span>
            <span><kbd>Shift</kbd> + <kbd>←</kbd> <kbd>→</kbd> anterior/próxima</span>
            <span><kbd>M</kbd> mudo</span>
          </div>}
        </div>
      </section>
    </div>
  );
}

function ExternalLinkButton({ url, label }: { url: string; label: string }) {
  return <a href={url} target="_blank" rel="noreferrer" className="text-muted-foreground transition-colors hover:text-primary" aria-label={label}><ExternalLink className="size-4" aria-hidden /></a>;
}
