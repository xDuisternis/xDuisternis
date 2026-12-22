// Genera src/config/perfil.generated.json a partir de tu perfil privado o, si no existe, del ejemplo.
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const local = join(root, 'config/perfil.local.json');
const from = existsSync(local) ? local : join(root, 'config/perfil.example.json');
mkdirSync(join(root, 'src/config'), { recursive: true });
copyFileSync(from, join(root, 'src/config/perfil.generated.json'));
console.log(`Perfil inicial: ${from === local ? 'config/perfil.local.json (privado)' : 'config/perfil.example.json (ejemplo)'}`);
