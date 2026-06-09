import { generateDataManifest } from '../lib/manifest.mjs';
import { generateTemplateManifest } from '../lib/template-manifest.mjs';

await generateDataManifest();
await generateTemplateManifest();
