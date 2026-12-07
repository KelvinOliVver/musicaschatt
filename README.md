# Junto — músicas e vídeos com amigos

Site para criar salas, convidar amigos por link e reproduzir YouTube e outros vídeos compatíveis em sincronia com uma fila compartilhada.

**Site:** https://musicaschatt.lovable.app

## Como usar

1. Entre com Google ou crie sua conta por e-mail.
2. Abra **Salas de música** e clique em **Criar sala**.
3. Envie o link de convite para os amigos. Quem recebe também precisa estar logado.
4. Cada participante pode colar um link de vídeo/música para adicionar à fila.
5. Quem entrou primeiro controla a reprodução. Os demais recebem a posição e o estado de reprodução em tempo real, com compensação para atraso.

## Projeto

- TanStack Start + React, Tailwind CSS
- Supabase Auth, Postgres e Realtime
- Player do YouTube e integrações compatíveis com Instagram/TikTok
- CI com testes e build em `.github/workflows/ci.yml`

O nome público é **Junto**; a URL antiga continua até o domínio ser alterado.

## Escopo

Este produto **não** integra Kick, OBS, RoceiraFX, chat, moderadores de transmissão ou ferramentas de streamer. Os arquivos históricos de migração são preservados para não corromper o banco existente. Os identificadores legados de tabelas/funções permanecem somente enquanto necessários para compatibilidade com dados existentes.

## Desenvolvimento

```sh
bun install --frozen-lockfile
bun run dev
bun test
bun run build
```

O projeto também está conectado ao [Lovable](https://lovable.dev/projects/aecc40e9-1ec1-4996-aa6a-801d11b8557c).
