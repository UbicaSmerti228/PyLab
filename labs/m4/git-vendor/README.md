# Git runtime

The runtime uses the official browser UMD bundle from npm `isomorphic-git@1.47.2`
(MIT). The npm integrity and transitive versions are pinned in `package-lock.json`.
Both the package license and the notices for bundled components are included.
The official JavaScript bundle is unchanged. Its optional debugging source map
is omitted. The classic worker loads a Buffer polyfill built from `buffer@6.0.3`
and its pinned dependencies with `esbuild@0.28.2`. Their notices are included
in `buffer-worker.js.LICENSE.txt`.

To reproduce the checked-in assets, run `npm ci --ignore-scripts` and
`npm run build` from this directory. `npm audit --omit=dev` reported zero
known vulnerabilities at vendoring. The lab exposes a finite command grammar and
uses a per-run JavaScript memory filesystem. It exposes no network transports,
host files, hooks, user JavaScript, or persistent credential store.

## Upstream source revisions

The npm version manifests identify these commits for the runtime dependencies.
The lockfile contains the registry integrity hashes for the complete build.

| Package | Source revision | License | Browser artifact |
| --- | --- | --- | --- |
| isomorphic-git 1.47.2 | [a267e92](https://github.com/isomorphic-git/isomorphic-git/commit/a267e927decb06559640bc15e0df2cf51bc270b5) | MIT | index.umd.min.js |
| buffer 6.0.3 | [f52dffd](https://github.com/feross/buffer/commit/f52dffd9df0445b93c0c9065c2f8f0f46b2c729a) | MIT | buffer-worker.js |
| base64-js 1.5.1 | [88957c9](https://github.com/beatgammit/base64-js/commit/88957c9943c7e2a0f03cdf73e71d579e433627d3) | MIT | buffer-worker.js |
| ieee754 1.2.1 | [b60d148](https://github.com/feross/ieee754/commit/b60d148be9cad718f9ff007c211c2427cdc180a4) | BSD-3-Clause | buffer-worker.js |
