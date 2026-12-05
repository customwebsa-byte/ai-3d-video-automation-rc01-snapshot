import {Config} from '@remotion/cli/config';
import {realpathSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';

const proof = process.env.STUDIO_PICTURE_DEPENDENCIES;
if (proof) {
  const key = (file: string) => process.platform === 'win32' ? file.toLowerCase() : file;
  const directionFiles = new Set(['direction.json', 'src/direction.json'].flatMap(name => {
    const file = resolve(name);
    return [key(file), key(realpathSync.native(file))];
  }));
  Config.overrideWebpackConfig(config => ({
    ...config,
    plugins: [...(config.plugins ?? []), {
      apply(compiler) {
        compiler.hooks.afterCompile.tap('StudioPictureInputs', compilation => {
          const used = [...compilation.fileDependencies].some(file => directionFiles.has(key(resolve(file))));
          writeFileSync(proof, used ? 'uses-checked-packet' : 'independent');
        });
      },
    }],
  }));
}
