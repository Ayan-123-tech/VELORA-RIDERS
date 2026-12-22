export const money = (p: number | null) => (p == null ? 'Price on request' : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(p));
