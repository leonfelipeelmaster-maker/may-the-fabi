// Renders the app icons from the in-game heroine. Usage: npx vite --port 5199, then node tools/icons.cjs
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  await p.goto('http://localhost:5199/');
  for (const [name, size, zoom] of [['icon-192', 192, 1], ['icon-512', 512, 1], ['maskable-512', 512, 0.8]]) {
    const url = await p.evaluate(async ([size, zoom]) => {
      const A = await import('/src/adventure/art.ts'), c = document.createElement('canvas'); c.width = c.height = size;
      const g = c.getContext('2d'), u = size / 512; g.scale(u, u);
      const q = g.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, '#2c4390'); q.addColorStop(1, '#8f86d0'); g.fillStyle = q; g.fillRect(0, 0, 512, 512);
      const r = g.createRadialGradient(256, 240, 40, 256, 240, 270); r.addColorStop(0, 'rgba(255,222,140,.75)'); r.addColorStop(1, 'rgba(255,222,140,0)'); g.fillStyle = r; g.fillRect(0, 0, 512, 512);
      for (const [x, y, s] of [[52, 90, 7], [455, 62, 9], [472, 300, 6], [36, 330, 8], [120, 34, 5], [390, 28, 5]]) A.ell(g, x, y, s, s, '#fff');
      g.translate(256, 262); g.scale(20.5 * zoom, 20.5 * zoom);
      A.hero(g, 0, 22, { dx: 0, dy: 1, walk: 0, swing: 0, t: 1, lit: true, portrait: true });
      return c.toDataURL('image/png');
    }, [size, zoom]);
    require('fs').writeFileSync(`${__dirname}/../public/icons/${name}.png`, Buffer.from(url.split(',')[1], 'base64'));
  }
  await b.close();
})();
