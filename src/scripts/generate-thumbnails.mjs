import { generateTemplateThumbnails } from '../lib/templates/generate-thumbnails.mjs';

const count = await generateTemplateThumbnails();
console.log(`✓ ${count} template thumbnail(s)`);
