/**
 * Reduce una foto antes de subirla: las de celular pesan 3-5 MB (3000x4000 px) y
 * tardan mucho en mostrarse. Se escala a MAX_LADO px por el lado mayor y se guarda
 * como JPEG. Si algo falla, o la foto ya es pequeña, se sube la original.
 */
const MAX_LADO = 1600;
const CALIDAD = 0.82;
const YA_PEQUENA_BYTES = 400 * 1024;
const TIPOS = ['image/jpeg', 'image/png', 'image/webp'];

export async function compressImage(file: File): Promise<File> {
  if (typeof window === 'undefined' || !TIPOS.includes(file.type) || file.size <= YA_PEQUENA_BYTES) return file;
  try {
    // 'from-image' respeta la orientación EXIF (fotos verticales de celular).
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const escala = Math.min(1, MAX_LADO / Math.max(bitmap.width, bitmap.height));
    const ancho = Math.round(bitmap.width * escala);
    const alto = Math.round(bitmap.height * escala);

    const canvas = document.createElement('canvas');
    canvas.width = ancho;
    canvas.height = alto;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    // Fondo blanco: un PNG con transparencia no queda negro al pasar a JPEG.
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, ancho, alto);
    ctx.drawImage(bitmap, 0, 0, ancho, alto);
    bitmap.close();

    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', CALIDAD));
    if (!blob || blob.size >= file.size) return file;
    const nombre = file.name.replace(/\.[^.]+$/, '') + '.jpg';
    return new File([blob], nombre, { type: 'image/jpeg', lastModified: file.lastModified });
  } catch {
    return file;
  }
}
