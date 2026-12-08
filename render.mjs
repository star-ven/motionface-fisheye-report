import {mkdir} from 'node:fs/promises';
import {dirname, join, resolve} from 'node:path';
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';

const root = import.meta.dirname;
const id = process.argv[2] ?? 'FisheyeStudy';
const output = resolve(root, process.argv[3] ?? join('out', id + '.mp4'));
const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE;
const serveUrl = await bundle({
  entryPoint: join(root, 'src', 'index.tsx'),
  publicDir: join(root, 'public'),
  outDir: join(root, 'build', 'bundle-' + id),
});
const browser = {serveUrl, browserExecutable, timeoutInMilliseconds: 90000};
const composition = await selectComposition({...browser, id});
await mkdir(dirname(output), {recursive: true});
await renderMedia({
  ...browser,
  composition,
  codec: 'h264',
  pixelFormat: 'yuv420p',
  muted: true,
  concurrency: 2,
  crf: 17,
  outputLocation: output,
});
console.log(composition.id, composition.durationInFrames, composition.fps, output);
