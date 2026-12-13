const fs = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');
const root = path.resolve(__dirname, '..');
const license = fs.readFileSync(path.resolve(require.resolve('three'), '../../LICENSE'), 'utf8');
esbuild.buildSync({
  entryPoints: [path.join(root, 'tools/props.mjs')],
  bundle: true, minify: true, format: 'iife', target: 'es2020',
  legalComments: 'none', banner: {js: '/*! ' + license + ' */'},
  outfile: path.join(root, 'cake.js')
});
