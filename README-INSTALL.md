# Monster Quest v1.0 — Emerald Isles

Juego web tipo *monster catcher* (estilo Pokémon pero original) para iPhone/iPad vía Safari (PWA).

## Novedades v1.0
- **56 criaturas** originales, 4 tipos: NATURA, ASCUA, AQUA, VOLTA.
- **4 líderes de gimnasio** (Liana, Brine, Volt, Pyra) con sus emblemas.
- **Historia principal**: MineralCorp quiere extraer el Cristal del Equilibrio del volcán Ígneo. Detén al Director Voss.
- **Mapa grande** con 5 zonas: Ciudad, Bosque, Costa, Cueva y Volcán.
- **NPCs** de curación y tienda, diálogos de consejos.
- **Batallas por turnos**, XP, subida de nivel y **evolución** para varias criaturas.
- **Economía simple**: gana monedas por combate, compra cápsulas/pociones.
- **Música WebAudio** (procedural) para mundo y batalla.
- **PWA lista** (manifest + service worker).

## Cómo publicarlo en GitHub Pages (rápido)
1. Crea un repo llamado `monster-quest-v1` en GitHub.
2. Sube **todos** estos archivos a la raíz del repo.
3. En **Settings → Pages**: “Deploy from a branch” → `main`.
4. Abre la URL que te da GitHub Pages (https). En iPhone, **Compartir → Agregar a pantalla de inicio**.

## Datos útiles
- Guardado en `localStorage` con versión (`mq_save_v1`). Esto permite **futuras migraciones** sin romper partidas.
- Puedes editar criaturas en `data/monsters.json` y diálogos/gimnasios en `data/*.json`.

## Créditos
Hecho con HTML5/JS puro. Sprites y música son generados/procedurales, sin material con copyright.
