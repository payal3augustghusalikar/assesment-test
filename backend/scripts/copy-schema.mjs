import { copyFile, mkdir } from 'node:fs/promises'

await mkdir('dist/db', { recursive: true })
await copyFile('src/db/schema.sql', 'dist/db/schema.sql')
