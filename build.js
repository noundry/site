import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync, cpSync, rmSync } from 'fs';
import { resolve, join } from 'path';

console.log('🏗️  Building site...\n');

// Clean dist directory
try {
  if (existsSync('dist')) {
    rmSync('dist', { recursive: true, force: true });
  }
} catch (e) {
  console.log('⚠️  Could not clean dist/ (may be locked). Overwriting files in place.');
}
mkdirSync('dist', { recursive: true });

// Read templates
const headTemplate = readFileSync('templates/head.html', 'utf-8');
const headerTemplate = readFileSync('templates/header.html', 'utf-8');
const footerTemplate = readFileSync('templates/footer.html', 'utf-8');

// Read docs-specific templates (use ../ prefixed paths for subdirectory)
const docsHeadTemplate = existsSync('templates/docs-head.html')
  ? readFileSync('templates/docs-head.html', 'utf-8')
  : headTemplate;
const docsHeaderTemplate = existsSync('templates/docs-header.html')
  ? readFileSync('templates/docs-header.html', 'utf-8')
  : headerTemplate;
const docsFooterTemplate = existsSync('templates/docs-footer.html')
  ? readFileSync('templates/docs-footer.html', 'utf-8')
  : footerTemplate;

// Process HTML files with template injection
function processHtmlFile(filePath, outputPath, head, header, footer) {
  let content = readFileSync(filePath, 'utf-8');

  if (content.includes('<%= head %>') ||
      content.includes('<%= header %>') ||
      content.includes('<%= footer %>')) {
    content = content.replace(/<%= head %>/g, head);
    content = content.replace(/<%= header %>/g, header);
    content = content.replace(/<%= footer %>/g, footer);
    console.log(`✓ ${filePath} (with templates)`);
  } else {
    console.log(`✓ ${filePath} (no templates)`);
  }

  writeFileSync(outputPath, content, 'utf-8');
}

let processedCount = 0;

// Process root HTML files
const htmlFiles = readdirSync('.').filter(f => f.endsWith('.html'));
console.log(`📄 Processing ${htmlFiles.length} root HTML files...\n`);

htmlFiles.forEach(file => {
  try {
    processHtmlFile(file, join('dist', file), headTemplate, headerTemplate, footerTemplate);
    processedCount++;
  } catch (error) {
    console.error(`✗ Error processing ${file}:`, error.message);
  }
});

// Process docs HTML files
if (existsSync('docs')) {
  const docsFiles = readdirSync('docs').filter(f => f.endsWith('.html'));
  if (docsFiles.length > 0) {
    mkdirSync('dist/docs', { recursive: true });
    console.log(`\n📄 Processing ${docsFiles.length} docs HTML files...\n`);

    docsFiles.forEach(file => {
      try {
        processHtmlFile(join('docs', file), join('dist', 'docs', file), docsHeadTemplate, docsHeaderTemplate, docsFooterTemplate);
        processedCount++;
      } catch (error) {
        console.error(`✗ Error processing docs/${file}:`, error.message);
      }
    });
  }
}

// Copy assets directory
if (existsSync('assets')) {
  console.log('\n📦 Copying assets...');
  cpSync('assets', 'dist/assets', { recursive: true });
  console.log('✓ Assets copied');
}

// Copy schema directory
if (existsSync('schema')) {
  console.log('📦 Copying schema...');
  cpSync('schema', 'dist/schema', { recursive: true });
  console.log('✓ Schema copied');
}

// Copy static root files (sitemap, robots)
const staticFiles = ['sitemap.xml', 'robots.txt', 'llm.txt'];
console.log('📦 Copying static files...');
staticFiles.forEach(file => {
  if (existsSync(file)) {
    cpSync(file, join('dist', file));
    console.log(`✓ ${file} copied`);
  }
});

console.log(`\n✅ Build complete! ${processedCount} files processed.`);
console.log(`📁 Output directory: dist/`);
console.log(`\n🚀 Ready to deploy to Netlify!`);
