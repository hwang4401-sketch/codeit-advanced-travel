import { mkdirSync, copyFileSync } from 'node:fs';
mkdirSync(new URL('../dist/prisma/', import.meta.url), { recursive: true });
copyFileSync(new URL('../src/prisma/contract.json', import.meta.url), new URL('../dist/prisma/contract.json', import.meta.url));
