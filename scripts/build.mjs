// The release is a single, offline HTML file. Run with Node 22+.
import { readFile, writeFile } from 'node:fs/promises';

const file = name => new URL('../' + name, import.meta.url);
const read = async name => (await readFile(file(name), 'utf8')).replaceAll('\r\n', '\n').trimEnd();
const [template, css, app, art] = await Promise.all([
  read('src/index.template.html'), read('src/styles.css'), read('src/app.js'),
  readFile(file('docs/windowsill.webp'))
]);
const html = template
  .replace('/*__STYLE__*/', () => css.replace('__COVER__', () => 'data:image/webp;base64,' + art.toString('base64')))
  .replace('/*__APP__*/', () => '\n' + app + '\n') + '\n';
if (!html.includes('data:image/webp;base64,') || !html.includes(app)) throw Error('Build markers missing');
await writeFile(file('index.html'), html);
console.log('Built standalone journal:', Buffer.byteLength(html), 'bytes');
