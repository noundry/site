import { defineConfig } from 'vite';
import { resolve } from 'path';
import { readFileSync, readdirSync, existsSync, cpSync } from 'fs';

// Read template files
const headTemplate = readFileSync(resolve(process.cwd(), 'templates/head.html'), 'utf-8');
const headerTemplate = readFileSync(resolve(process.cwd(), 'templates/header.html'), 'utf-8');
const footerTemplate = readFileSync(resolve(process.cwd(), 'templates/footer.html'), 'utf-8');

// Read docs-specific templates (with ../ prefixed paths for subdirectory)
const docsHeadTemplate = existsSync(resolve(process.cwd(), 'templates/docs-head.html'))
  ? readFileSync(resolve(process.cwd(), 'templates/docs-head.html'), 'utf-8')
  : headTemplate;
const docsHeaderTemplate = existsSync(resolve(process.cwd(), 'templates/docs-header.html'))
  ? readFileSync(resolve(process.cwd(), 'templates/docs-header.html'), 'utf-8')
  : headerTemplate;
const docsFooterTemplate = existsSync(resolve(process.cwd(), 'templates/docs-footer.html'))
  ? readFileSync(resolve(process.cwd(), 'templates/docs-footer.html'), 'utf-8')
  : footerTemplate;

// Custom plugin to inject templates using string replacement
const injectTemplatesPlugin = () => {
  return {
    name: 'inject-templates',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        let result = html;
        const isDocsPage = ctx.filename && ctx.filename.replace(/\\/g, '/').includes('/docs/');

        if (isDocsPage) {
          result = result.replace(/<%= head %>/g, docsHeadTemplate);
          result = result.replace(/<%= header %>/g, docsHeaderTemplate);
          result = result.replace(/<%= footer %>/g, docsFooterTemplate);
        } else {
          result = result.replace(/<%= head %>/g, headTemplate);
          result = result.replace(/<%= header %>/g, headerTemplate);
          result = result.replace(/<%= footer %>/g, footerTemplate);
        }
        return result;
      }
    }
  };
};

// Auto-discover all HTML files in the root directory
const htmlFiles = readdirSync(process.cwd())
  .filter(f => f.endsWith('.html'))
  .reduce((entries, file) => {
    const name = file.replace('.html', '');
    entries[name] = resolve(process.cwd(), file);
    return entries;
  }, {});

// Discover docs/ subdirectory HTML files
const docsDir = resolve(process.cwd(), 'docs');
if (existsSync(docsDir)) {
  readdirSync(docsDir)
    .filter(f => f.endsWith('.html'))
    .forEach(file => {
      const name = `docs/${file.replace('.html', '')}`;
      htmlFiles[name] = resolve(docsDir, file);
    });
}

// Plugin to copy static directories and files to dist after build
const copyStaticPlugin = (dirs, files = []) => {
  return {
    name: 'copy-static',
    closeBundle() {
      for (const dir of dirs) {
        const src = resolve(process.cwd(), dir);
        const dest = resolve(process.cwd(), 'dist', dir);
        if (existsSync(src)) {
          cpSync(src, dest, { recursive: true });
        }
      }
      for (const file of files) {
        const src = resolve(process.cwd(), file);
        const dest = resolve(process.cwd(), 'dist', file);
        if (existsSync(src)) {
          cpSync(src, dest);
        }
      }
    }
  };
};

export default defineConfig({
  plugins: [
    injectTemplatesPlugin(),
    copyStaticPlugin(['schema', 'assets'], ['sitemap.xml', 'robots.txt', 'llm.txt'])
  ],
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: htmlFiles
    }
  },
  server: {
    open: false
  }
});
