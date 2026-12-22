import type { NextConfig } from 'next';
const c: NextConfig = { serverExternalPackages: ['@electric-sql/pglite'], poweredByHeader: false, turbopack: { root: __dirname } };
export default c;
