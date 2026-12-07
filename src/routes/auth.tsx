import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { normalizeRoomSlug } from "@/lib/room-utils";
import heroImage from "@/assets/hero-bg.jpg";
import logo from "@/assets/logo-icon.jpg.asset.json";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Entrar · Junto" },
      {
        name: "description",
        content: "Crie sua conta para compartilhar músicas e vídeos em salas com seus amigos.",
      },
      { property: "og:title", content: "Entrar · Junto" },
      {
        property: "og:description",
        content: "Crie sua conta para compartilhar músicas e vídeos em salas com seus amigos.",
      },
    ],
  }),
  errorComponent: () => (
    <main className="flex min-h-screen items-center justify-center px-4">
      <p className="text-sm text-muted-foreground">
        Não foi possível carregar a página de acesso. Recarregue para tentar de novo.
      </p>
    </main>
  ),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const goToRoom = () => {
    let invited: string | null = null;
    try {
      invited = normalizeRoomSlug(sessionStorage.getItem("junto-pending-room") || "");
      sessionStorage.removeItem("junto-pending-room");
    } catch { /* private browsing */ }
    if (invited) {
      window.location.assign("/player?room=" + encodeURIComponent(invited));
    } else {
      navigate({ to: "/player", replace: true });
    }
  };

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active && data.session) goToRoom();
    });
    return () => {
      active = false;
    };
  }, [navigate]);

  async function handleEmailSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);

    if (mode === "signup") {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: window.location.origin },
      });
      setBusy(false);
      if (error) {
        toast.error("Não deu para criar a conta", { description: error.message });
        return;
      }
      toast.success("Conta criada", {
        description: "Confirme pelo link enviado no seu e-mail para entrar.",
      });
      setMode("signin");
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) {
      toast.error("Não foi possível entrar", { description: error.message });
      return;
    }
    goToRoom();
  }

  async function handleGoogle() {
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      setBusy(false);
      toast.error("Falha no login com Google");
      return;
    }
    if (result.redirected) return;
    goToRoom();
  }

  return (
    <main className="music-auth flex min-h-screen items-center justify-center px-4 py-24">
      <img src={heroImage} alt="" className="music-auth-backdrop" />
      <Button asChild variant="ghost" className="auth-back"><Link to="/"><ArrowLeft /> Junto</Link></Button>
      <div className="auth-form w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <img src={logo.url} alt="Junto" className="auth-logo" width={48} height={48} />
          <h1 className="text-2xl font-bold">
            {mode === "signup" ? "Criar seu acesso" : "Entrar no Junto"}
          </h1>
          <p className="text-sm text-muted-foreground">
            Crie salas, convide amigos e dê play no mesmo momento.
          </p>
        </div>

        <div className="panel flex flex-col gap-5 p-6">
          <Button
            type="button"
            variant="secondary"
            className="w-full"
            onClick={() => void handleGoogle()}
            disabled={busy}
          >
            Continuar com Google
          </Button>

          <div className="flex items-center gap-3">
            <Separator className="flex-1" />
            <span className="text-xs uppercase tracking-widest text-muted-foreground">ou</span>
            <Separator className="flex-1" />
          </div>

          <form onSubmit={handleEmailSubmit} className="flex flex-col gap-4">
            <div className="grid gap-2">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                minLength={6}
                required
              />
            </div>
            <Button type="submit" disabled={busy} className="w-full">
              {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
              {mode === "signup" ? "Criar conta" : "Entrar"}
            </Button>
          </form>

            <Button
              variant="ghost"
              type="button"
              onClick={() => setMode((value) => (value === "signin" ? "signup" : "signin"))}
              className="text-center text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
            >
              {mode === "signin"
                ? "Ainda não tem conta? Criar conta"
                : "Já tenho conta, quero entrar"}
            </Button>
        </div>
      </div>
    </main>
  );
}
