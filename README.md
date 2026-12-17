# NEXUS STOP

Jogo de palavras competitivo inspirado na Dedonha/Stop.

## Stack
- React + TypeScript + Vite
- PWA com vite-plugin-pwa
- Supabase JS para conexão com backend e Realtime

## Configuração local
1. Instale o Node.js LTS.
2. Instale as dependências com `npm install`.
3. Copie `.env.example` para `.env.local`.
4. Preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` com os dados do seu projeto Supabase.
5. Inicie com `npm run dev`.

Nunca envie `.env.local` ao GitHub. A chave publishable/anon foi feita para uso no frontend, mas o banco precisa de políticas RLS corretas. Nunca use `service_role` ou chaves secretas no navegador.

## Build
```bash
npm run build
npm run preview
```

## Estado do projeto
A interface inicial e o cliente Supabase estão preparados. O modo individual funciona no navegador. A integração multiplayer ainda precisa ser implementada e testada; criar um projeto Supabase e inserir as credenciais, por si só, não ativa as salas.


## Multiplayer (Supabase)

1. No Supabase Dashboard, abra **SQL Editor** > **New query**.
2. Abra `supabase/nexus-stop-multiplayer.sql` neste repositório, copie todo o conteúdo e execute no SQL Editor.
3. Em **Authentication > Sign In / Providers**, habilite **Anonymous Sign-Ins**.
4. Confirme que os GitHub Actions Secrets `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` estão definidos.
5. Aguarde o GitHub Actions publicar o site.

O multiplayer nesta etapa inclui autenticação anônima, criação/entrada em sala por código, lobby sincronizado e início de rodada com a mesma letra para todos. O envio e a validação de respostas simultâneas será a próxima etapa.
