import { defineConfig, searchForWorkspaceRoot } from 'vite'
import react from '@vitejs/plugin-react'
import mdx from '@mdx-js/rollup'
import rehypeExternalLinks from 'rehype-external-links'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    {
      enforce: 'pre',
      ...mdx({
        // Only `.mdx`: `.md` imports are raw text (`?raw`, e.g. the README for site search)
        mdExtensions: [],
        rehypePlugins: [
          [rehypeExternalLinks, { target: '_blank', rel: ['noopener', 'noreferrer'] }],
        ],
      }),
    },
    react({ include: /\.(jsx|js|mdx|md|tsx|ts)$/ }),
  ],
  resolve: {
    dedupe: ['react', 'react-dom'],
  },
  build: {
    outDir: '../docs',
    emptyOutDir: true,
  },
  server: {
    port: 3752,  // hash("use-kbd") into 3000-9999; ≈unique, avoids Vite's 5173 default
    host: true,
    allowedHosts: true,  // accept any Host; trusted-tailnet dev server, reached by bare MagicDNS name (e.g. m3:3752)
    // The site-search demo indexes the repo's README (`?raw`)
    fs: { allow: [searchForWorkspaceRoot(process.cwd()), '../README.md'] },
  }
})
