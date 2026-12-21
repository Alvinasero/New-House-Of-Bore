import { AppError } from '../utils/AppError.js';

export function createImageStorage(env) {
  const configured = Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET);
  let cloudinary;
  async function client() {
    if (!configured) throw new AppError(503, 'IMAGE_STORAGE_UNAVAILABLE', 'Image uploads are not configured.');
    if (!cloudinary) {
      const { v2 } = await import('cloudinary');
      v2.config({ cloud_name: env.CLOUDINARY_CLOUD_NAME, api_key: env.CLOUDINARY_API_KEY, api_secret: env.CLOUDINARY_API_SECRET, secure: true });
      cloudinary = v2;
    }
    return cloudinary;
  }
  return {
    configured,
    async upload(buffer, mimeType, productId) {
      const detectedType = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff ? 'image/jpeg'
        : buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ? 'image/png'
          : buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP' ? 'image/webp'
            : buffer.toString('ascii', 4, 12) === 'ftypavif' ? 'image/avif' : null;
      if (!detectedType || detectedType !== mimeType) throw new AppError(400, 'UNSUPPORTED_IMAGE_TYPE', 'The uploaded file does not match a supported image type.');
      const sdk = await client();
      return new Promise((resolve, reject) => {
        const stream = sdk.uploader.upload_stream({ folder: `house-of-bore/products/${productId}`, resource_type: 'image', allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'avif'] }, (error, result) => error ? reject(new AppError(502, 'IMAGE_UPLOAD_FAILED', 'The image could not be uploaded.')) : resolve({ imageUrl: result.secure_url, publicId: result.public_id, mimeType }));
        stream.end(buffer);
      });
    },
    async remove(publicId) { if (!publicId || !configured) return; const sdk = await client(); await sdk.uploader.destroy(publicId, { resource_type: 'image', invalidate: true }); },
  };
}
