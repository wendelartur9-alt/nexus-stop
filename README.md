# NEXUS STOP

Jogo de palavras competitivo inspirado na Dedonha/Stop.

## Stack
- React + TypeScript + Vite
- PWA com vite-plugin-pwa
- Supabase (preparado para autenticação, banco e realtime)

## Desenvolvimento
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
npm run preview
```

## Supabase
Copie `.env.example` para `.env.local` e informe a URL do projeto e a chave pública (anon/publishable). Nunca coloque service_role ou segredos no frontend.

**Estado atual:** modo individual funcional no navegador; interface de salas multiplayer criada, integração Supabase ainda depende das credenciais e das políticas/tabelas do projeto.
