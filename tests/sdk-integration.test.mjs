import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { readResult, resolve, status } from '@astra-spec/sdk/node';
import { indexResolvedAnalysis } from '@astra-spec/sdk/reports';
import { analysisUniverses, findingEvidence, outputResult, resultStatus } from '@astra-spec/ui/model';

test('root universes and pinned evidence use the repository revision that owns the output', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'astra-ui-sdk-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
  git('init', '--quiet');

  const stage = join(dir, 'stage');
  await mkdir(join(stage, 'results', 'baseline'), { recursive: true });
  await writeFile(join(stage, 'astra.yaml'), `spec_version: "0.1.0"
decisions:
  method:
    options: {a: {}, b: {}}
outputs:
  fit:
    type: metric
    format: txt
    decisions: [method]
    recipe: {command: "echo {decisions.method} > {output}"}
`);
  const root = `spec_version: "0.1.0"
universes:
  baseline:
    decisions: {stage.method: a}
analyses:
  stage: {path: stage}
`;
  const bytes = join(stage, 'results/baseline/fit.txt');
  await writeFile(bytes, 'historical');
  await writeFile(join(dir, 'astra.yaml'), root);
  git('add', '--force', '.');
  git('-c', 'user.name=ASTRA', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgSign=false', 'commit', '-qm', 'historical analysis');
  const commit = git('rev-parse', 'HEAD');
  await writeFile(bytes, 'current');
  await writeFile(join(dir, 'astra.yaml'), root + `  previous: {path: ., commit: "${commit}"}
findings:
  comparison:
    claim: The comparison uses the previous fit.
    evidence: [{artifact: "previous.stage.fit#baseline"}]
`);

  const offline = { offline: true };
  const document = await resolve(stage, offline);
  const index = indexResolvedAnalysis(document);
  const universes = (key) => analysisUniverses(index, index.analysisByKey.get(key)).map((u) => u.ref);
  assert.deepEqual(universes(''), ['universes.baseline']);
  assert.deepEqual(universes('stage'), ['universes.baseline']);
  assert.deepEqual(universes('previous'), ['previous.universes.baseline']);
  assert.deepEqual(universes('previous.stage'), ['previous.universes.baseline']);

  const [link] = findingEvidence(index, index.analysisByKey.get('').findings[0], 'universes.baseline');
  assert.equal(link.analysis.key, 'previous.stage');
  assert.equal(link.universeRef, 'previous.universes.baseline');
  assert.equal(link.result, outputResult(index, link.output, link.universeRef));
  assert.equal(link.result.id, 'previous.stage.fit#baseline');
  assert.deepEqual(link.result.places, [{
    address: 'fit#baseline',
    file_path: 'stage/results/baseline/fit.txt',
    record_path: 'stage/.astra/records/baseline/fit.txt.json',
  }]);
  assert.equal(new TextDecoder().decode(await readResult(stage, link.result.id, offline)), 'historical');
  assert.equal(resultStatus(await status(stage, offline), link.result).state, 'missing');
});
