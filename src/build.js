// node build.js <출력 폴더>  →  index.html 과 404.html (같은 내용) 을 만든다.
const fs = require('fs');
const path = require('path');
const here = __dirname;
const out = process.argv[2] || path.join(here, '..', 'dist');
fs.mkdirSync(out, { recursive: true });
const read = (f) => fs.readFileSync(path.join(here, f), 'utf8');
const favicon = read('favicon.svg');
const fav = 'data:image/svg+xml,' + encodeURIComponent(favicon);
const js = ['words.js', 'house.js', 'scene.js', 'app.js'].map(read).join('\n').replace(/<\/script/gi, '<\\/script');
const html = read('template.html')
  .replace('__FAVICON__', fav)
  .replace('__CSS__', () => read('style.css'))
  .replace('__JS__', () => js);
fs.writeFileSync(path.join(out, 'index.html'), html);
fs.writeFileSync(path.join(out, '404.html'), html);
fs.writeFileSync(path.join(out, 'favicon.svg'), favicon);
console.log('built', out, (html.length / 1024).toFixed(1) + 'KB');
