import { generateDataManifest } from '../lib/build/manifest.mjs';
import { generateTemplateManifest } from '../lib/templates/template-manifest.mjs';

await generateDataManifest();
await generateTemplateManifest();
