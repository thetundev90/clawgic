// Changes the app's name, and its bundle id if given. node tools/set-app.js "New Name" [bundle.id]
// The bundle id must not change after the first upload to Apple.
const fs = require('fs'), path = require('path'), at = f => path.join(__dirname, '..', f);
const edit = (f, pairs) => { let s = fs.readFileSync(at(f), 'utf8'); for (const [a, b] of pairs) { if (!a.test(s)) throw new Error(f + ' has no ' + a); s = s.replace(a, b); } fs.writeFileSync(at(f), s); };
const [name, id] = process.argv.slice(2), config = JSON.parse(fs.readFileSync(at('capacitor.config.json')));
if (!name || /[<>&"\\$]/.test(name) || id && !/^[a-zA-Z0-9.-]+$/.test(id)) throw new Error('Usage: node tools/set-app.js "New Name" [bundle.id]');
config.appName = name; if (id) config.appId = id;
fs.writeFileSync(at('capacitor.config.json'), JSON.stringify(config, null, 2) + '\n');
edit('ios/App/App/Info.plist', [[/(CFBundleDisplayName<\/key>\s*<string>)[^<]*/, '$1' + name]]);
if (id) edit('ios/App/App.xcodeproj/project.pbxproj', [[/PRODUCT_BUNDLE_IDENTIFIER = [^;]+?(?=(\.Clip(UITests)?)?;)/g, 'PRODUCT_BUNDLE_IDENTIFIER = ' + id]]);
edit('site/index.html', [[/<title>[^<]*/, '<title>' + name], [/<h1>[^<]*/, '<h1>' + name], [/(claude:search" content=")\S+(?= is )/, '$1' + name]]);
console.log(name, config.appId);
