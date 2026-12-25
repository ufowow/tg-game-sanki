import { defineConfig } from 'vite';
// на GitHub Actions base берётся из имени репозитория
const repo = process.env.GITHUB_REPOSITORY?.split('/')[1];
export default defineConfig({ base: repo ? `/${repo}/` : '/' });
