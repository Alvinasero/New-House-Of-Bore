import { Router } from 'express';
import multer from 'multer';
import { authenticateAdmin, requireAdminRoles } from '../middleware/auth.js';
import { adminCatalogue, publicCatalogue } from '../controllers/catalogueController.js';
import { createImageStorage } from '../services/imageStorage.js';
import { AppError } from '../utils/AppError.js';

const productManagers = requireAdminRoles('product_manager');
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 }, fileFilter(_req, file, done) { if (!['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.mimetype)) return done(new AppError(400, 'UNSUPPORTED_IMAGE_TYPE', 'Use a JPEG, PNG, WebP, or AVIF image.')); done(null, true); } });

export function createCatalogueRoutes(prisma, env) {
  const router = Router(); const imageStorage = createImageStorage(env); const publicApi = publicCatalogue(prisma); const adminApi = adminCatalogue(prisma, imageStorage);

  router.get('/categories', publicApi.categories);
  router.get('/categories/:id', publicApi.category);
  router.get('/products', publicApi.products);
  router.get('/products/:id', publicApi.product);
  router.get('/products/:productId/variants', adminApi.publicVariants);
  router.get('/products/:productId/images', adminApi.listImages);

  router.use('/admin', authenticateAdmin, productManagers, (req, res, next) => { if (['POST','PATCH','PUT','DELETE'].includes(req.method)) res.on('finish', () => { if (res.statusCode < 400) req.log?.info({ event: 'admin.catalogue_action', admin_id: req.admin.adminId, method: req.method, route: req.route?.path ?? req.path, status: res.statusCode, request_id: req.id }, 'Administrator catalogue action completed'); }); next(); });
  router.get('/admin/categories', adminApi.listCategories);
  router.post('/admin/categories', adminApi.createCategory);
  router.get('/admin/categories/:id', adminApi.getCategory);
  router.patch('/admin/categories/:id', adminApi.updateCategory);
  router.post('/admin/categories/:id/:action', adminApi.categoryAction);

  router.get('/admin/products', adminApi.listProducts);
  router.post('/admin/products', adminApi.createProduct);
  router.get('/admin/products/image-storage', adminApi.imageStorageStatus);
  router.get('/admin/products/:id', adminApi.getProduct);
  router.patch('/admin/products/:id', adminApi.updateProduct);
  router.post('/admin/products/:id/:action', adminApi.productAction);
  router.get('/admin/products/:productId/variants', adminApi.listVariants);
  router.post('/admin/products/:productId/variants', adminApi.createVariant);
  router.get('/admin/products/:productId/variants/:variantId', adminApi.getVariant);
  router.patch('/admin/products/:productId/variants/:variantId', adminApi.updateVariant);
  router.get('/admin/products/:productId/images', adminApi.listImages);
  router.post('/admin/products/:productId/images', upload.single('image'), adminApi.createImage);
  router.patch('/admin/products/:productId/images/:imageId', adminApi.updateImage);
  router.delete('/admin/products/:productId/images/:imageId', adminApi.deleteImage);
  return router;
}
