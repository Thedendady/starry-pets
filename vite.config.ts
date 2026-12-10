import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

const pkg = JSON.parse(
  fs.readFileSync(new URL('./package.json', import.meta.url), 'utf8'),
) as { version?: string };

const DEFAULT_SUPPORT_EMAIL = 'kwonis@kcindustrial.com';

/** 빌드 시 VITE_SUPPORT_EMAIL이 지정되어 있으면 정적 /privacy HTML의 문의 이메일을 자동 반영 */
function privacyEmailPlugin(supportEmail: string): Plugin {
  return {
    name: 'starry-pets-privacy-email',
    closeBundle() {
      if (!supportEmail || supportEmail === DEFAULT_SUPPORT_EMAIL) return;
      const targets = [
        path.resolve('dist/privacy/index.html'),
        path.resolve('dist/privacy.html'),
      ];
      for (const filePath of targets) {
        if (!fs.existsSync(filePath)) continue;
        const html = fs.readFileSync(filePath, 'utf8');
        fs.writeFileSync(
          filePath,
          html.split(DEFAULT_SUPPORT_EMAIL).join(supportEmail),
          'utf8',
        );
      }
    },
  };
}

/** 한국 시간(KST, UTC+9) 기준 빌드 타임스탬프 (YYMMDD.HHmm) */
function getKstBuildTime(): string {
  const kst = new Date(Date.now() + 9 * 60 * 60 * 1000);
  const yy = String(kst.getUTCFullYear()).slice(-2);
  const mm = String(kst.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(kst.getUTCDate()).padStart(2, '0');
  const hh = String(kst.getUTCHours()).padStart(2, '0');
  const min = String(kst.getUTCMinutes()).padStart(2, '0');
  return `${yy}${mm}${dd}.${hh}${min}`;
}

// Vite + React + Tailwind CSS v4 + 코드 스플리팅 + PWA 오프라인 캐싱 설정
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const supportEmail = (env.VITE_SUPPORT_EMAIL || DEFAULT_SUPPORT_EMAIL).trim();

  return {
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version || '1.0.0'),
    __BUILD_TIME__: JSON.stringify(getKstBuildTime()),
  },
  plugins: [
    react(),
    tailwindcss(),
    privacyEmailPlugin(supportEmail),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['icon-192.png', 'icon-512.png'],
      manifest: {
        name: 'Starry Pets',
        short_name: 'Starry Pets',
        description:
          '학습과 펫 육성, 방 꾸미기, 탑뷰 액션 모험을 함께 즐기는 2D 카툰 교육 게임',
        start_url: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#FFF9EC',
        theme_color: '#FFD15C',
        icons: [
          {
            src: '/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: '/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        // 앱 셸(HTML, JS, CSS)만 프리캐시하고 대용량 음성/이미지 및 정적 /privacy 페이지는 제외
        globPatterns: ['**/*.{js,css,html}'],
        globIgnores: [
          'audio/**',
          'assets/**/*.{png,jpg,jpeg,webp,gif,svg,mp3,wav}',
          'privacy/**',
          'privacy.html',
        ],
        // /privacy, /privacy/, /privacy.html 직접 접속 시 SPA index.html로 가로채지 않도록 제외
        navigateFallbackDenylist: [/^\/privacy(?:\/.*|\.html)?$/],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        runtimeCaching: [
          {
            // 388개 영어 원어민 MP3 오디오 (/audio/en/*.mp3) — CacheFirst, 최대 600개, 90일 보관
            urlPattern: ({ sameOrigin, url }) =>
              sameOrigin &&
              url.pathname.startsWith('/audio/en/') &&
              url.pathname.endsWith('.mp3'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'starry-pets-en-audio',
              expiration: {
                maxEntries: 600,
                maxAgeSeconds: 60 * 60 * 24 * 90,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
              rangeRequests: true,
            },
          },
          {
            // 방 배경·가구·펫·장비 이미지 (/assets/**) — CacheFirst, 최대 600개, 90일 보관
            urlPattern: ({ sameOrigin, url }) =>
              sameOrigin &&
              url.pathname.startsWith('/assets/') &&
              /\.(?:png|jpe?g|webp|gif|svg)$/i.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'starry-pets-assets',
              expiration: {
                maxEntries: 600,
                maxAgeSeconds: 60 * 60 * 24 * 90,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalized = id.replace(/\\/g, '/');

          if (normalized.includes('/node_modules/')) {
            if (
              normalized.includes('/node_modules/react/') ||
              normalized.includes('/node_modules/react-dom/') ||
              normalized.includes('/node_modules/scheduler/')
            ) {
              return 'vendor-react';
            }
            if (normalized.includes('/node_modules/@supabase/')) {
              return 'vendor-supabase';
            }
            if (
              normalized.includes('/node_modules/lucide-react/') ||
              normalized.includes('/node_modules/zustand/')
            ) {
              return 'vendor-ui';
            }
            return 'vendor-misc';
          }

          if (normalized.includes('/src/data/english-recordings.json')) {
            return 'data-audio-map';
          }
          if (normalized.includes('/src/data/quizzes/')) {
            return 'data-quizzes';
          }
          if (normalized.includes('/src/engine/')) {
            return 'engine-adventure';
          }
        },
      },
    },
  },
  };
});
