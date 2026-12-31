// Makes www/, the copy of the game that goes inside the iPhone app, with everything it needs to work offline. npm run build
const fs = require('fs'), path = require('path'), at = (...p) => path.join(__dirname, '..', ...p);
fs.rmSync(at('www'), { recursive: true, force: true }); fs.mkdirSync(at('www/fonts'), { recursive: true });
for (const f of ['engine.js', 'puzzles.js', 'plush.js', 'sound.js', 'game.js', 'phone.js', 'ads.js', 'shop-items.js', 'shop.js', 'style.css']) fs.copyFileSync(at('site', f), at('www', f));
fs.copyFileSync(at('node_modules/@capacitor/core/dist/capacitor.js'), at('www/capacitor.js'));
let css = '';
for (const [pkg, family, weights] of [['chango', 'Chango', [400]], ['albert-sans', 'Albert Sans', [500, 700, 800]]]) for (const w of weights) {
  const f = `${pkg}-latin-${w}-normal.woff2`;
  fs.copyFileSync(at('node_modules/@fontsource', pkg, 'files', f), at('www/fonts', f));
  css += `@font-face{font-family:"${family}";font-weight:${w};src:url(fonts/${f}) format("woff2")}\n`;
}
fs.writeFileSync(at('www/fonts.css'), css);
let html = fs.readFileSync(at('site/index.html'), 'utf8');
const swap = (a, b) => { if (!html.match(a)) throw new Error('index.html changed, cannot find ' + a); html = html.replace(a, b); };
swap(/<link rel="stylesheet" href="https:\/\/fonts[^>]+>/, '<link rel="stylesheet" href="fonts.css">');
swap(/<meta name="claude:search"[^>]+>\n/, '');
swap('initial-scale=1', 'initial-scale=1,maximum-scale=1');
swap('<script src="game.js"></script>', ['capacitor.js', 'app-config.js', 'ads.js', 'shop-items.js', 'shop.js', 'phone.js'].map(f => `<script src="${f}"></script>`).join('\n') + '\n<script>Phone.start();</script>');
fs.writeFileSync(at('www/index.html'), html);
require('./use-ads')();
console.log('www/ is ready');
