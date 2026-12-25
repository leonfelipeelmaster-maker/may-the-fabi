# May the Fabi be with you (web)

Installable web app (PWA): virtual pet, daily message, two minigames and a small Christmas adventure.
TypeScript + Canvas, no game engine. The original Flutter app at the repository root is untouched.

```bash
npm install
npm run dev      # local server
npm test         # rules, puzzle, map reachability, music
npm run build    # static site in dist/
```

`dist/` uses relative paths, so it can be hosted anywhere static (HTTPS is needed to install it).

- `src/adventure/world.ts`: map, puzzle and collisions
- `src/adventure/art.ts`: all adventure artwork, drawn in code
- `src/adventure/game.ts`: hero, enemies, boss, camera, controls
- `src/core/pet.ts`: pet rules; save codes are compatible with the Flutter app
- `src/core/audio.ts`: original music and effects, synthesised live

## Cloudflare

Both `wrangler.jsonc` files (repository root and here) build this folder and serve `dist/`.
Leave the dashboard build command empty and use `npx wrangler deploy` to deploy. The `web/` folder at the root is only the Flutter template and shows a blank page if served directly.

## Minigames

`src/games/`: frogs (level 3), Rompehielos (level 4, `bricks-logic.ts`), Taller de regalos (level 6, `gifts-logic.ts`) and El trineo de Grogu (level 8, `sled-logic.ts`). Rules live in the `*-logic.ts` files without any drawing, and `test/` plays whole games against them. Grogu's needs are paused in every game except frogs, which lasts one minute.
