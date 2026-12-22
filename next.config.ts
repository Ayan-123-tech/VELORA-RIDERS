import type { NextConfig } from 'next';
const c: NextConfig = { serverExternalPackages: ['@electric-sql/pglite', 'pg'], outputFileTracingIncludes: { '/**': ['./node_modules/@electric-sql/pglite/dist/*.wasm', './node_modules/@electric-sql/pglite/dist/*.data', './node_modules/@electric-sql/pglite/dist/*.js'] }, outputFileTracingExcludes: { '/**': ['./data/**', './.env*'] }, poweredByHeader: false, turbopack: { root: __dirname } };
export default c;
