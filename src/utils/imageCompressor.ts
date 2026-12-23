/**
 * Compresión adaptativa de imágenes en el navegador antes de enviarlas al backend.
 * Reduce fotos de cámara (3 MB - 12 MB) a ~60 KB - 150 KB manteniendo nitidez
 * para evidencias de campo (techos, muros, entregas y donaciones), evitando errores HTTP 413.
 */

export interface CompressImageOptions {
  maxDimension?: number;
  initialQuality?: number;
  targetMaxBytes?: number;
}

const DEFAULT_MAX_DIMENSION = 1280;
const DEFAULT_INITIAL_QUALITY = 0.72;
const DEFAULT_TARGET_MAX_BYTES = 140 * 1024; // ~140 KB en binario (~185 KB en base64)

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('No se pudo leer el archivo como imagen.'));
    };
    reader.onerror = () => reject(reader.error || new Error('Error leyendo archivo.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function estimateBase64Bytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  const b64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  return Math.floor((b64.length * 3) / 4);
}

function renderCanvasJpeg(
  img: HTMLImageElement,
  maxDimension: number,
  quality: number
): string {
  let { naturalWidth: width, naturalHeight: height } = img;
  if (!width || !height) {
    width = img.width || maxDimension;
    height = img.height || maxDimension;
  }

  if (width > maxDimension || height > maxDimension) {
    const ratio = Math.min(maxDimension / width, maxDimension / height);
    width = Math.max(1, Math.round(width * ratio));
    height = Math.max(1, Math.round(height * ratio));
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Contexto 2D no disponible.');
  }

  // Fondo blanco para evitar fondos negros al convertir PNG con transparencia a JPEG
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);

  return canvas.toDataURL('image/jpeg', quality);
}

export async function compressImageToDataUrl(
  file: File,
  options: CompressImageOptions = {}
): Promise<string> {
  const maxDimension = options.maxDimension ?? DEFAULT_MAX_DIMENSION;
  const initialQuality = options.initialQuality ?? DEFAULT_INITIAL_QUALITY;
  const targetMaxBytes = options.targetMaxBytes ?? DEFAULT_TARGET_MAX_BYTES;

  // Si no es imagen, retornar lectura directa como fallback
  if (!file.type.startsWith('image/')) {
    return readFileAsDataUrl(file);
  }

  // Si ya es muy liviana (<= 90 KB) y es JPEG/WebP, no degradar innecesariamente
  if (file.size <= 90 * 1024 && (file.type === 'image/jpeg' || file.type === 'image/webp')) {
    return readFileAsDataUrl(file);
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(objectUrl);

    // Pasos progresivos de compresión manteniendo buena calidad visual
    const attempts: Array<{ dim: number; q: number }> = [
      { dim: maxDimension, q: initialQuality },
      { dim: maxDimension, q: 0.58 },
      { dim: Math.min(maxDimension, 1024), q: 0.50 },
      { dim: Math.min(maxDimension, 860), q: 0.42 },
    ];

    let bestDataUrl = '';
    for (const step of attempts) {
      bestDataUrl = renderCanvasJpeg(img, step.dim, step.q);
      if (estimateBase64Bytes(bestDataUrl) <= targetMaxBytes) {
        break;
      }
    }

    return bestDataUrl;
  } catch {
    // Fallback seguro si el formato no puede decodificarse en canvas
    return readFileAsDataUrl(file);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
