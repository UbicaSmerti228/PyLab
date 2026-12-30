const {copyFileSync, readFileSync, writeFileSync} = require('node:fs');
const {join} = require('node:path');
const {buildSync} = require('esbuild');
const upstream = join(__dirname, 'node_modules', 'isomorphic-git');
for (const name of ['index.umd.min.js', 'index.umd.min.js.LICENSE.txt', 'LICENSE.md']) {
  copyFileSync(join(upstream, name), join(__dirname, name));
}
const license = ['buffer', 'base64-js', 'ieee754'].map(name =>
  name + '\n' + readFileSync(join(__dirname, 'node_modules', name, 'LICENSE'), 'utf8')
).join('\n\n');
writeFileSync(join(__dirname, 'buffer-worker.js.LICENSE.txt'), license);
buildSync({
  stdin: {contents: 'globalThis.Buffer = require("buffer/").Buffer;', resolveDir: __dirname},
  platform: 'browser', bundle: true, minify: true,
  banner: {js: '/*! License notices: buffer-worker.js.LICENSE.txt */'},
  outfile: join(__dirname, 'buffer-worker.js')
});
