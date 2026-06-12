import { generateTemplateThumbnails } from '../lib/generate-thumbnails.mjs';

const count = await generateTemplateThumbnails();
console.log(`✓ ${count} template thumbnail(s)`);
