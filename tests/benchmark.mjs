import { performance } from 'node:perf_hooks';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createServer } from 'vite';

function bench(name, iterations, fn) {
  // Warmup
  for (let i = 0; i < Math.min(50, iterations); i += 1) fn(i);
  const start = performance.now();
  for (let i = 0; i < iterations; i += 1) fn(i);
  const totalMs = performance.now() - start;
  const perOpUs = (totalMs * 1000) / iterations;
  return { name, iterations, totalMs: Number(totalMs.toFixed(2)), perOpUs: Number(perOpUs.toFixed(2)) };
}

async function main() {
  const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
  try {
    const geom = await server.ssrLoadModule('/src/core/mathematics/geometry.ts');
    const alg = await server.ssrLoadModule('/src/core/mathematics/algebra.ts');
    const calc = await server.ssrLoadModule('/src/core/mathematics/calculus.ts');
    const prob = await server.ssrLoadModule('/src/core/mathematics/probability.ts');
    const solver = await server.ssrLoadModule('/src/core/solver/equationSolver.ts');
    const prac = await server.ssrLoadModule('/src/features/practice/generators.ts');
    const srch = await server.ssrLoadModule('/src/features/search/search.ts');

    const results = [
      bench('Pythagoras hypotenuse', 50_000, (i) => geom.hypotenuse(3 + (i % 20), 4 + (i % 15))),
      bench('Quadratic solver (numeric)', 50_000, (i) => alg.solveQuadratic(1, -5 - (i % 7), 6)),
      bench('Simpson integration (n=200)', 2_000, () => calc.integrate(Math.sin, 0, Math.PI, 200)),
      bench('Dice simulation (1000 rolls)', 500, (i) => prob.simulateDice(prob.createRng(i + 1), 1000)),
      bench('Step-by-step solver (quadratic)', 500, () => solver.solveEquation('x^2 - 5x + 6 = 0')),
      bench('Practice generator (all 16 topics)', 100, (i) => prac.GENERATORS.forEach((g) => g.generate(i + 1, 2))),
      bench('Global search query', 5_000, () => srch.search('pythagoras triangle')),
    ];

    console.log('\n=== MathLab Core Engine Benchmarks ===');
    console.table(results);

    try {
      const assetsDir = join(process.cwd(), 'dist', 'assets');
      const files = readdirSync(assetsDir).map((f) => ({
        file: f,
        kb: Number((statSync(join(assetsDir, f)).size / 1024).toFixed(2)),
      }));
      const totalJs = files.filter((f) => f.file.endsWith('.js')).reduce((s, f) => s + f.kb, 0);
      const totalCss = files.filter((f) => f.file.endsWith('.css')).reduce((s, f) => s + f.kb, 0);
      const totalFonts = files.filter((f) => /\.(woff2?|ttf)$/.test(f.file)).reduce((s, f) => s + f.kb, 0);
      const entryJs = files.find((f) => /^index-.*\.js$/.test(f.file))?.kb ?? 0;
      console.log('\n=== Production Bundle Summary (dist/assets) ===');
      console.table([
        { metric: 'Initial entry JS (uncompressed)', sizeKB: Number(entryJs.toFixed(2)) },
        { metric: 'Total lazy + entry JS', sizeKB: Number(totalJs.toFixed(2)) },
        { metric: 'Total CSS', sizeKB: Number(totalCss.toFixed(2)) },
        { metric: 'Bundled KaTeX fonts (offline)', sizeKB: Number(totalFonts.toFixed(2)) },
      ]);
    } catch {
      console.log('\n(Run `npm run build` first to include dist/assets bundle sizes.)');
    }
  } finally {
    await server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
