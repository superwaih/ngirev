import sharp from 'sharp';

export type EvidenceMime = 'image/jpeg' | 'image/png';
export type StampedEvidence = {
  bytes: Buffer;
  mime: 'image/jpeg';
};

export function detectEvidenceMime(bytes: Uint8Array): EvidenceMime | null {
  const isJpeg =
    bytes.length >= 4 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff &&
    bytes[bytes.length - 2] === 0xff &&
    bytes[bytes.length - 1] === 0xd9;
  if (isJpeg) return 'image/jpeg';

  const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  const isPng =
    bytes.length >= pngSignature.length &&
    pngSignature.every((value, index) => bytes[index] === value);
  return isPng ? 'image/png' : null;
}

export async function validateEvidenceImage(
  bytes: Uint8Array,
  declaredMime: string,
): Promise<EvidenceMime | null> {
  const detectedMime = detectEvidenceMime(bytes);
  if (!detectedMime || detectedMime !== declaredMime) return null;
  try {
    const metadata = await sharp(bytes, {
      failOn: 'error',
      limitInputPixels: 40_000_000,
    }).metadata();
    const decodedMime =
      metadata.format === 'jpeg' ? 'image/jpeg'
        : metadata.format === 'png' ? 'image/png'
          : null;
    if (
      decodedMime !== detectedMime ||
      !metadata.width ||
      !metadata.height ||
      metadata.width * metadata.height > 40_000_000
    ) {
      return null;
    }
    return decodedMime;
  } catch {
    return null;
  }
}

function escapeXml(value: string): string {
  return value.replace(/[<>&'"]/g, character => ({
    '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;',
  })[character]!);
}

/**
 * Produces the only copy of incident evidence retained by the server. The
 * footer is rasterised into the JPEG pixels, rather than relying on mutable
 * database metadata when the image is later viewed.
 */
export async function stampIncidentEvidence(
  source: Uint8Array,
  metadata: {
    capturedAt: Date;
    locationCapturedAt: Date;
    latitude: number;
    longitude: number;
    accuracy: number;
    receivedAt: Date;
  },
): Promise<StampedEvidence> {
  const lines = [
    'DEVICE GPS CAPTURE',
    `Captured: ${metadata.capturedAt.toISOString()}`,
    `Location fix: ${metadata.locationCapturedAt.toISOString()}`,
    `Latitude: ${metadata.latitude}  Longitude: ${metadata.longitude}`,
    `Accuracy: ${metadata.accuracy} m`,
    `Server received: ${metadata.receivedAt.toISOString()}`,
  ].map(escapeXml);

  const render = async (maxDimension: number, quality: number): Promise<Buffer> => {
    const base = await sharp(source, { failOn: 'error', limitInputPixels: 40_000_000 })
      .rotate()
      .resize({
        width: maxDimension,
        height: maxDimension,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .jpeg({ quality, mozjpeg: true })
      .toBuffer();
    const imageMetadata = await sharp(base).metadata();
    if (!imageMetadata.width || !imageMetadata.height) throw new Error('Unable to size evidence image');
    const footerHeight = Math.min(
      imageMetadata.height,
      Math.min(150, Math.max(105, Math.round(imageMetadata.height * 0.18))),
    );
    const text = lines.map((line, index) =>
      `<text x="20" y="${24 + index * 18}" font-family="Arial,sans-serif" font-size="14" fill="white">${line}</text>`,
    ).join('');
    const footer = Buffer.from(
      `<svg width="${imageMetadata.width}" height="${footerHeight}" xmlns="http://www.w3.org/2000/svg">`
        + `<rect width="100%" height="100%" fill="#111827" fill-opacity="0.94"/>${text}</svg>`,
    );
    return sharp(base)
      .composite([{ input: footer, gravity: 'south' }])
      .jpeg({ quality, mozjpeg: true })
      .toBuffer();
  };

  // Lower quality and dimensions only when necessary; the stored version is
  // always bounded even where a highly detailed source compresses poorly.
  for (const [dimension, quality] of [[1600, 85], [1600, 70], [1350, 70], [1100, 65]]) {
    const bytes = await render(dimension, quality);
    if (bytes.byteLength <= 2.5 * 1024 * 1024) return { bytes, mime: 'image/jpeg' };
  }
  throw new Error('Stamped evidence exceeds maximum storage size');
}