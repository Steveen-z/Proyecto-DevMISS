/**
 * Descarga las fotos del sitio (Pexels y Pixabay, licencias de uso libre) a public/images/.
 * Se ejecuta solo antes de `npm run dev` y `npm run build`, o con `npm run imagenes`.
 * - Si una foto ya existe, no la vuelve a descargar.
 * - Si una fuente falla, prueba la alternativa.
 * - Si no hay internet, avisa pero no detiene el proyecto.
 *
 * Para cambiar una foto: reemplaza el archivo .jpg por otro con el mismo nombre.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pexels = (id, w = 1600) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${w}`;

const FOTOS = [
  // Portada (fotos/portada.jpg) y acceso (fotos/acceso.jpg) vienen incluidas en el proyecto.

  // Propiedades de prueba
  { archivo: 'propiedades/casa-1.jpg', urls: [pexels(1396122), pexels(209296)] },
  { archivo: 'propiedades/casa-2.jpg', urls: [pexels(164522), pexels(1396122)] },
  { archivo: 'propiedades/casa-3.jpg', urls: [pexels(209296), pexels(164522)] },
  { archivo: 'propiedades/apartamento-1.jpg', urls: [pexels(2497637), pexels(5721942)] },
  { archivo: 'propiedades/apartamento-2.jpg', urls: [pexels(5721942), pexels(2497637)] },
  { archivo: 'propiedades/terreno-1.jpg', urls: [pexels(732547), pexels(732548)] },
  { archivo: 'propiedades/terreno-2.jpg', urls: [pexels(1867660), pexels(732547)] },
  { archivo: 'propiedades/terreno-3.jpg', urls: [pexels(10059365), pexels(732548)] },
  { archivo: 'propiedades/lote-1.jpg', urls: [pexels(732548), pexels(10059365)] },
  { archivo: 'propiedades/sala-1.jpg', urls: [pexels(6908500), pexels(7060811)] },
  { archivo: 'propiedades/sala-2.jpg', urls: [pexels(7060811), pexels(6908500)] },
  {
    archivo: 'propiedades/dormitorio-1.jpg',
    urls: ['https://cdn.pixabay.com/photo/2018/01/23/06/58/modern-minimalist-bedroom-3100786_1280.jpg'],
  },
  {
    archivo: 'propiedades/dormitorio-2.jpg',
    urls: ['https://cdn.pixabay.com/photo/2014/08/11/21/40/bedroom-416062_1280.jpg'],
  },
];

let descargadas = 0;
let fallidas = 0;

for (const { archivo, urls } of FOTOS) {
  const destino = join(root, 'public', 'images', archivo);
  if (existsSync(destino)) continue;
  mkdirSync(dirname(destino), { recursive: true });
  let ok = false;
  for (const url of urls) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (InmobiSV)' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const type = res.headers.get('content-type') ?? '';
      if (!type.startsWith('image/')) throw new Error(`respuesta no es imagen (${type})`);
      writeFileSync(destino, Buffer.from(await res.arrayBuffer()));
      ok = true;
      break;
    } catch {
      /* probar la siguiente fuente */
    }
  }
  if (ok) {
    descargadas++;
    console.log(`✔ ${archivo}`);
  } else {
    fallidas++;
    console.warn(`⚠ No se pudo descargar ${archivo}. Se mostrará un fondo de color en su lugar.`);
  }
}

if (descargadas) console.log(`Fotos descargadas: ${descargadas}`);
if (fallidas) console.log('Revisa tu conexión a internet y vuelve a ejecutar: npm run imagenes');
