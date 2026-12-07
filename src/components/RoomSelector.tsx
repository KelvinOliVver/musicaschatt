import { useCallback, useEffect, useState } from "react";
import { Check, Copy, DoorOpen, Plus, Users } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { normalizeRoomSlug } from "@/lib/room-utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface Props { active: string; onSelect: (room: string) => void; }
const RECENTS_KEY = "junto-rooms-recent";

function rememberRoom(slug: string) {
  try {
    const old = JSON.parse(localStorage.getItem(RECENTS_KEY) || "[]") as string[];
    localStorage.setItem(RECENTS_KEY, JSON.stringify([slug, ...old.filter((x)=>x!==slug)].slice(0, 15)));
  } catch { /* private browsing */ }
}

export function RoomSelector({ active, onSelect }: Props) {
  const [rooms, setRooms] = useState<string[]>([]);
  const [newRoom, setNewRoom] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [editing, setEditing] = useState<"create"|"join"|null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data, error } = await supabase.from("streamer_rooms").select("slug").eq("created_by", user.id).order("created_at", { ascending: false });
    if (error) { console.warn("[ROOMS]",error.message); return; }
    let recent: string[] = [];
    try { recent = JSON.parse(localStorage.getItem(RECENTS_KEY) || "[]"); } catch { /* ignore */ }
    setRooms([...new Set([...(data ?? []).map((row)=>row.slug), ...recent.filter((slug)=>normalizeRoomSlug(slug)===slug)])].filter((slug)=>slug!=="roceiraplay"));
  }, []);

  useEffect(()=>{ void refresh(); },[refresh]);
  useEffect(()=>{ rememberRoom(active); },[active]);

  const select = (room: string) => {
    rememberRoom(room);
    onSelect(room);
    void refresh();
  };
  const copyLink = async () => {
    const url = new URL("/player", window.location.origin);
    url.searchParams.set("room", active);
    try { await navigator.clipboard.writeText(url.toString()); toast.success("Convite copiado! Envie aos amigos."); }
    catch { toast.error("Não foi possível copiar o link."); }
  };
  const create = async () => {
    const base = newRoom.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g,"").slice(0,25);
    if (!base) { toast.error("Escreva um nome para a sala."); return; }
    const slug = base + "-" + crypto.randomUUID().slice(0,6);
    setBusy(true);
    try {
      const { data, error } = await supabase.rpc("create_streamer_room", { p_slug: slug });
      if (error || !data) { toast.error("Não foi possível criar a sala", { description: error?.message }); return; }
      select(String(data));
      setEditing(null);setNewRoom("");
      toast.success("Sala criada! Agora copie o link e convide seus amigos.");
    } finally { setBusy(false); }
  };
  const join = async () => {
    let raw = joinCode;
    try {
      const url = new URL(joinCode);
      raw = url.searchParams.get("room") || url.searchParams.get("channel") || "";
    } catch { /* it is a code, not a URL */ }
    const slug = normalizeRoomSlug(raw);
    if (!slug) { toast.error("Informe um código de sala válido."); return; }
    setBusy(true);
    try {
      const { data, error } = await supabase.from("streamer_rooms").select("slug").eq("slug",slug).maybeSingle();
      if (error || !data) { toast.error("Sala não encontrada. Confira o código do convite."); return; }
      select(slug);setEditing(null);setJoinCode("");
    } finally { setBusy(false); }
  };

  return <div className="flex min-w-0 flex-wrap items-center gap-2">
    <label className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
      <Users className="size-4 text-primary" aria-hidden="true"/>
      <span className="sr-only">Sala atual</span>
      <select aria-label="Trocar de sala" value={active} onChange={(e)=>select(e.target.value)}
        className="h-9 max-w-[220px] rounded-lg border border-border bg-background px-2 text-sm text-foreground">
        {!rooms.includes(active)&&<option value={active}>{active}</option>}
        {rooms.map((room)=><option key={room} value={room}>{room}</option>)}
      </select>
    </label>
    <Button type="button" size="sm" variant="secondary" onClick={()=>void copyLink()} className="h-9 gap-1.5"><Copy className="size-4"/> Copiar convite</Button>
    <Button type="button" size="sm" variant="outline" onClick={()=>setEditing(editing==="create"?null:"create")} className="h-9 gap-1.5"><Plus className="size-4"/> Criar sala</Button>
    <Button type="button" size="sm" variant="outline" onClick={()=>setEditing(editing==="join"?null:"join")} className="h-9 gap-1.5"><DoorOpen className="size-4"/> Entrar por código</Button>
    {editing==="create"&&<form className="flex w-full flex-wrap gap-2" onSubmit={(e)=>{e.preventDefault();void create();}}>
      <Input value={newRoom} onChange={(e)=>setNewRoom(e.target.value)} placeholder="Ex.: noite de filmes" aria-label="Nome da nova sala" maxLength={25} className="h-9 max-w-xs flex-1"/>
      <Button type="submit" size="sm" disabled={busy || !newRoom.trim()} className="h-9">{busy?"Criando...":<> <Check className="size-4"/> Criar e entrar </>}</Button>
    </form>}
    {editing==="join"&&<form className="flex w-full flex-wrap gap-2" onSubmit={(e)=>{e.preventDefault();void join();}}>
      <Input value={joinCode} onChange={(e)=>setJoinCode(e.target.value)} placeholder="Cole o link ou código da sala" aria-label="Código de convite da sala" className="h-9 max-w-md flex-1"/>
      <Button type="submit" size="sm" disabled={busy || !joinCode.trim()} className="h-9">Entrar</Button>
    </form>}
  </div>;
}