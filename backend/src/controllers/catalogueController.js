import { z } from 'zod';
import { AppError } from '../utils/AppError.js';
import { categoryDto, imageDto, productDto, slugify, translateUnique, uniqueSlug, variantDto } from '../services/catalogueService.js';

const id = z.string().uuid();
const isUuid = (value) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
const requireId = (value) => { if (!isUuid(value)) throw new AppError(400, 'INVALID_ID', 'A valid record ID is required.'); return value; };
const price = z.union([z.string(), z.number()]).transform(String).refine((value) => /^\d{1,10}(?:\.\d{1,2})?$/.test(value), 'Enter a non-negative price with up to two decimal places.');
const categorySchema = z.object({ name: z.string().trim().min(1).max(120), slug: z.string().trim().min(1).max(150).optional(), description: z.string().max(10000).nullable().optional(), parent_category_id: id.nullable().optional(), is_active: z.boolean().optional() }).strict();
const productSchema = z.object({ name: z.string().trim().min(1).max(180), slug: z.string().trim().min(1).max(200).optional(), description: z.string().max(20000).nullable().optional(), category_id: id, base_price: price, is_active: z.boolean().optional() }).strict();
const variantSchema = z.object({ sku: z.string().trim().min(1).max(80).transform((value) => value.toUpperCase()), attributes: z.record(z.string(), z.unknown()).default({}), price: price.nullable().optional(), is_active: z.boolean().optional() }).strict();
const imageSchema = z.object({ image_url: z.string().url().max(5000), cloudinary_public_id: z.string().max(255).nullable().optional(), alt_text: z.string().max(255).nullable().optional(), display_order: z.coerce.number().int().min(0).max(10000).optional(), is_primary: z.boolean().optional() }).strict();
const imageUpdateSchema = z.object({ alt_text: z.string().max(255).nullable().optional(), display_order: z.coerce.number().int().min(0).max(10000).optional(), is_primary: z.boolean().optional() }).strict();

function input(schema, body) { const result = schema.safeParse(body); if (!result.success) throw new AppError(400, 'VALIDATION_ERROR', 'Please check the submitted fields.', { fields: result.error.issues.map((item) => ({ field: item.path.join('.'), message: item.message })) }); return result.data; }
function pageParams(query) { const page = Math.max(1, Number.parseInt(query.page, 10) || 1); const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 24)); return { page, limit, skip: (page - 1) * limit }; }
const pageMeta = (page, limit, total) => ({ page, limit, total, total_pages: Math.ceil(total / limit) });
const withChildren = { category: true, images: { orderBy: [{ isPrimary: 'desc' }, { displayOrder: 'asc' }] }, variants: { where: { isActive: true }, orderBy: { createdAt: 'asc' }, include: { inventory: true } } };
const adminProductInclude = { category: true, creator: { select: { adminId: true, fullName: true } }, images: { orderBy: [{ isPrimary: 'desc' }, { displayOrder: 'asc' }] }, variants: { orderBy: { createdAt: 'asc' }, include: { inventory: true } } };

export function publicCatalogue(prisma) {
  return {
    categories: async (req, res) => {
      const rows = await prisma.category.findMany({ where: { isActive: true, ...(req.query.roots === 'true' ? { parentCategoryId: null } : {}) }, include: { children: { where: { isActive: true }, orderBy: { name: 'asc' } } }, orderBy: [{ parentCategoryId: 'asc' }, { name: 'asc' }] });
      res.json({ success: true, data: { categories: rows.map((row) => categoryDto(row, true)) } });
    },
    category: async (req, res) => {
      const where = isUuid(req.params.id) ? { categoryId: req.params.id } : { slug: req.params.id };
      const row = await prisma.category.findFirst({ where: { ...where, isActive: true }, include: { children: { where: { isActive: true }, orderBy: { name: 'asc' } } } });
      if (!row) throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Category was not found.');
      res.json({ success: true, data: { category: categoryDto(row, true) } });
    },
    products: async (req, res) => {
      const { page, limit, skip } = pageParams(req.query);
      const where = { isActive: true, category: { isActive: true } };
      const search = String(req.query.search ?? req.query.q ?? '').trim();
      if (search) where.OR = [{ name: { contains: search, mode: 'insensitive' } }, { description: { contains: search, mode: 'insensitive' } }];
      if (req.query.category_id) { if (!isUuid(String(req.query.category_id))) throw new AppError(400, 'INVALID_CATEGORY_ID', 'A valid category ID is required.'); where.categoryId = String(req.query.category_id); }
      if (req.query.category) where.category = { isActive: true, slug: String(req.query.category) };
      if (req.query.min_price !== undefined || req.query.max_price !== undefined) {
        const min = req.query.min_price === undefined ? undefined : Number(req.query.min_price);
        const max = req.query.max_price === undefined ? undefined : Number(req.query.max_price);
        if ((min !== undefined && (!Number.isFinite(min) || min < 0)) || (max !== undefined && (!Number.isFinite(max) || max < 0)) || (min !== undefined && max !== undefined && min > max)) throw new AppError(400, 'INVALID_PRICE_FILTER', 'Price filters must be non-negative and minimum cannot exceed maximum.');
        where.basePrice = { ...(min !== undefined ? { gte: min } : {}), ...(max !== undefined ? { lte: max } : {}) };
      }
      const sort = String(req.query.sort ?? 'newest');
      const orderBy = sort === 'price-asc' ? { basePrice: 'asc' } : sort === 'price-desc' ? { basePrice: 'desc' } : sort === 'name' || sort === 'name-asc' ? { name: 'asc' } : sort === 'name-desc' ? { name: 'desc' } : { createdAt: 'desc' };
      if (!['newest', 'featured', 'price-asc', 'price-desc', 'name', 'name-asc', 'name-desc'].includes(sort)) throw new AppError(400, 'INVALID_SORT', 'The selected product sort is not supported.');
      const slug = typeof req.query.slug === 'string' ? req.query.slug : null;
      if (slug) where.slug = slug;
      const [rows, total] = await Promise.all([prisma.product.findMany({ where, orderBy: [orderBy, { productId: 'asc' }], skip, take: limit, include: withChildren }), prisma.product.count({ where })]);
      res.json({ success: true, data: { products: rows.map((row) => productDto(row)), pagination: pageMeta(page, limit, total) } });
    },
    product: async (req, res) => {
      const where = isUuid(req.params.id) ? { productId: req.params.id } : { slug: req.params.id };
      const row = await prisma.product.findFirst({ where: { ...where, isActive: true, category: { isActive: true } }, include: withChildren });
      if (!row) throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product was not found.');
      res.json({ success: true, data: { product: productDto(row) } });
    },
  };
}

export function adminCatalogue(prisma, imageStorage) {
  const assertCategory = async (categoryId) => { const row = await prisma.category.findUnique({ where: { categoryId } }); if (!row) throw new AppError(400, 'CATEGORY_NOT_FOUND', 'Selected category does not exist.'); };
  const ensureNoCycle = async (categoryId, parentId) => {
    if (!parentId) return;
    if (categoryId === parentId) throw new AppError(400, 'CATEGORY_CYCLE', 'A category cannot be its own parent.');
    let cursor = parentId; const seen = new Set();
    while (cursor) {
      if (cursor === categoryId || seen.has(cursor)) throw new AppError(400, 'CATEGORY_CYCLE', 'The selected parent would create a category cycle.');
      seen.add(cursor);
      const parent = await prisma.category.findUnique({ where: { categoryId: cursor }, select: { parentCategoryId: true } });
      if (!parent) throw new AppError(400, 'PARENT_CATEGORY_NOT_FOUND', 'Selected parent category does not exist.');
      cursor = parent.parentCategoryId;
    }
  };
  return {
    listCategories: async (req, res) => {
      const { page, limit, skip } = pageParams(req.query); const search = String(req.query.search ?? '').trim();
      const where = search ? { OR: [{ name: { contains: search, mode: 'insensitive' } }, { slug: { contains: search, mode: 'insensitive' } }] } : {};
      const [rows, total] = await Promise.all([prisma.category.findMany({ where, orderBy: { name: 'asc' }, skip, take: limit }), prisma.category.count({ where })]);
      res.json({ success: true, data: { items: rows.map((row) => categoryDto(row)), pagination: pageMeta(page, limit, total), permissions: { create: true, update: true }, actions: [{ key: 'deactivate', label: 'Deactivate' }, { key: 'activate', label: 'Activate' }], fields: [{ name: 'name', required: true }, { name: 'slug', help: 'Optional; generated from name when empty.' }, { name: 'description', type: 'textarea' }, { name: 'parent_category_id' }, { name: 'is_active', type: 'checkbox', default: true }] } });
    },
    getCategory: async (req, res) => { const row = await prisma.category.findUnique({ where: { categoryId: req.params.id }, include: { children: true } }); if (!row) throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Category was not found.'); res.json({ success: true, data: { category: categoryDto(row, true) } }); },
    createCategory: async (req, res) => {
      const data = input(categorySchema, req.body); await ensureNoCycle(null, data.parent_category_id);
      try { const row = await prisma.category.create({ data: { name: data.name, slug: await uniqueSlug(prisma.category, data.slug || data.name), description: data.description ?? null, parentCategoryId: data.parent_category_id ?? null, isActive: data.is_active ?? true } }); res.status(201).json({ success: true, data: { category: categoryDto(row) } }); }
      catch (error) { translateUnique(error, 'Category slug already exists.'); }
    },
    updateCategory: async (req, res) => {
      const data = input(categorySchema.partial(), req.body); const old = await prisma.category.findUnique({ where: { categoryId: req.params.id } }); if (!old) throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Category was not found.');
      const parentId = data.parent_category_id === undefined ? old.parentCategoryId : data.parent_category_id; await ensureNoCycle(old.categoryId, parentId);
      try { const row = await prisma.category.update({ where: { categoryId: old.categoryId }, data: { ...(data.name !== undefined ? { name: data.name } : {}), ...(data.slug !== undefined || data.name !== undefined ? { slug: await uniqueSlug(prisma.category, data.slug || data.name || old.name, old.categoryId) } : {}), ...(data.description !== undefined ? { description: data.description } : {}), ...(data.parent_category_id !== undefined ? { parentCategoryId: data.parent_category_id } : {}), ...(data.is_active !== undefined ? { isActive: data.is_active } : {}) } }); res.json({ success: true, data: { category: categoryDto(row) } }); }
      catch (error) { translateUnique(error, 'Category slug already exists.'); }
    },
    categoryAction: async (req, res) => { if (!['activate', 'deactivate'].includes(req.params.action)) throw new AppError(404, 'ACTION_NOT_FOUND', 'Category action was not found.'); const row = await prisma.category.update({ where: { categoryId: req.params.id }, data: { isActive: req.params.action === 'activate' } }); res.json({ success: true, data: { category: categoryDto(row) } }); },
    listProducts: async (req, res) => {
      const { page, limit, skip } = pageParams(req.query); const search = String(req.query.search ?? '').trim();
      const where = search ? { OR: [{ name: { contains: search, mode: 'insensitive' } }, { slug: { contains: search, mode: 'insensitive' } }] } : {};
      const [rows, total, cats] = await Promise.all([prisma.product.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take: limit, include: adminProductInclude }), prisma.product.count({ where }), prisma.category.findMany({ orderBy: { name: 'asc' }, select: { categoryId: true, name: true } })]);
      res.json({ success: true, data: { items: rows.map((row) => productDto(row)), pagination: pageMeta(page, limit, total), permissions: { create: true, update: true }, actions: [{ key: 'deactivate', label: 'Deactivate' }, { key: 'activate', label: 'Activate' }], fields: [{ name: 'name', required: true }, { name: 'slug', help: 'Optional; generated from name when empty.' }, { name: 'description', type: 'textarea' }, { name: 'category_id', type: 'select', required: true, options: cats.map((c) => ({ value: c.categoryId, label: c.name })) }, { name: 'base_price', type: 'number', min: 0, step: '0.01', required: true }, { name: 'is_active', type: 'checkbox', default: true }] } });
    },
    getProduct: async (req, res) => { const row = await prisma.product.findUnique({ where: { productId: req.params.id }, include: adminProductInclude }); if (!row) throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product was not found.'); res.json({ success: true, data: { product: productDto(row) } }); },
    createProduct: async (req, res) => {
      const data = input(productSchema, req.body); await assertCategory(data.category_id);
      try { const row = await prisma.product.create({ data: { name: data.name, slug: await uniqueSlug(prisma.product, data.slug || data.name), description: data.description ?? null, categoryId: data.category_id, basePrice: data.base_price, isActive: data.is_active ?? true, createdBy: req.admin.adminId }, include: adminProductInclude }); res.status(201).json({ success: true, data: { product: productDto(row) } }); }
      catch (error) { translateUnique(error, 'Product slug already exists.'); }
    },
    updateProduct: async (req, res) => {
      const data = input(productSchema.partial(), req.body); const old = await prisma.product.findUnique({ where: { productId: req.params.id } }); if (!old) throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product was not found.'); if (data.category_id) await assertCategory(data.category_id);
      try { const row = await prisma.product.update({ where: { productId: old.productId }, data: { ...(data.name !== undefined ? { name: data.name } : {}), ...(data.slug !== undefined || data.name !== undefined ? { slug: await uniqueSlug(prisma.product, data.slug || data.name || old.name, old.productId) } : {}), ...(data.description !== undefined ? { description: data.description } : {}), ...(data.category_id !== undefined ? { categoryId: data.category_id } : {}), ...(data.base_price !== undefined ? { basePrice: data.base_price } : {}), ...(data.is_active !== undefined ? { isActive: data.is_active } : {}) }, include: adminProductInclude }); res.json({ success: true, data: { product: productDto(row) } }); }
      catch (error) { translateUnique(error, 'Product slug already exists.'); }
    },
    productAction: async (req, res) => { if (!['activate', 'deactivate'].includes(req.params.action)) throw new AppError(404, 'ACTION_NOT_FOUND', 'Product action was not found.'); const row = await prisma.product.update({ where: { productId: req.params.id }, data: { isActive: req.params.action === 'activate' }, include: adminProductInclude }); res.json({ success: true, data: { product: productDto(row) } }); },
    listVariants: async (req, res) => { const rows = await prisma.productVariant.findMany({ where: { productId: req.params.productId }, orderBy: { createdAt: 'asc' }, include: { product: { select: { basePrice: true } }, inventory: true } }); res.json({ success: true, data: { variants: rows.map((row) => variantDto(row, true)) } }); },
    createVariant: async (req, res) => { const data = input(variantSchema, req.body); const product = await prisma.product.findUnique({ where: { productId: req.params.productId } }); if (!product) throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product was not found.'); try { const row = await prisma.productVariant.create({ data: { productId: product.productId, sku: data.sku, attributes: data.attributes, price: data.price ?? null, isActive: data.is_active ?? true }, include: { product: { select: { basePrice: true } }, inventory: true } }); res.status(201).json({ success: true, data: { variant: variantDto(row, true) } }); } catch (error) { translateUnique(error, 'SKU already exists.'); } },
    updateVariant: async (req, res) => { const data = input(variantSchema.partial(), req.body); const old = await prisma.productVariant.findFirst({ where: { variantId: req.params.variantId, productId: req.params.productId } }); if (!old) throw new AppError(404, 'VARIANT_NOT_FOUND', 'Variant was not found.'); try { const row = await prisma.productVariant.update({ where: { variantId: old.variantId }, data: { ...(data.sku !== undefined ? { sku: data.sku } : {}), ...(data.attributes !== undefined ? { attributes: data.attributes } : {}), ...(data.price !== undefined ? { price: data.price } : {}), ...(data.is_active !== undefined ? { isActive: data.is_active } : {}) }, include: { product: { select: { basePrice: true } }, inventory: true } }); res.json({ success: true, data: { variant: variantDto(row, true) } }); } catch (error) { translateUnique(error, 'SKU already exists.'); } },
    getVariant: async (req, res) => { const row = await prisma.productVariant.findFirst({ where: { variantId: req.params.variantId, productId: req.params.productId }, include: { product: { select: { basePrice: true } }, inventory: true } }); if (!row) throw new AppError(404, 'VARIANT_NOT_FOUND', 'Variant was not found.'); res.json({ success: true, data: { variant: variantDto(row, true) } }); },
    publicVariants: async (req, res) => { const rows = await prisma.productVariant.findMany({ where: { productId: req.params.productId, isActive: true, product: { isActive: true, category: { isActive: true } } }, orderBy: { createdAt: 'asc' }, include: { product: { select: { basePrice: true } }, inventory: true } }); res.json({ success: true, data: { variants: rows.map((row) => variantDto(row, true)) } }); },
    listImages: async (req, res) => { const rows = await prisma.productImage.findMany({ where: { productId: req.params.productId, ...(req.admin ? {} : { product: { isActive: true, category: { isActive: true } } }) }, orderBy: [{ isPrimary: 'desc' }, { displayOrder: 'asc' }] }); res.json({ success: true, data: { images: rows.map(imageDto) } }); },
    createImage: async (req, res) => {
      const product = await prisma.product.findUnique({ where: { productId: req.params.productId } }); if (!product) throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product was not found.');
      const uploaded = req.file ? await imageStorage.upload(req.file.buffer, req.file.mimetype, product.productId) : null;
      const multipart = req.file ? { ...req.body, ...(req.body.is_primary === undefined ? {} : { is_primary: req.body.is_primary === 'true' }), ...(req.body.display_order === undefined ? {} : { display_order: Number(req.body.display_order) }) } : req.body;
      let data;
      try { data = input(imageSchema, { ...(multipart ?? {}), ...(uploaded ? { image_url: uploaded.imageUrl, cloudinary_public_id: uploaded.publicId } : {}) }); }
      catch (error) { if (uploaded) try { await imageStorage.remove(uploaded.publicId); } catch {} throw error; }
      try { const row = await prisma.$transaction(async (tx) => { if (data.is_primary) await tx.productImage.updateMany({ where: { productId: product.productId, isPrimary: true }, data: { isPrimary: false } }); return tx.productImage.create({ data: { productId: product.productId, imageUrl: data.image_url, cloudinaryPublicId: data.cloudinary_public_id ?? null, altText: data.alt_text ?? null, displayOrder: data.display_order ?? 0, isPrimary: data.is_primary ?? false } }); }); res.status(201).json({ success: true, data: { image: imageDto(row) } }); }
      catch (error) { if (uploaded) try { await imageStorage.remove(uploaded.publicId); } catch {} translateUnique(error, 'A primary image already exists. Try again.'); }
    },
    updateImage: async (req, res) => { const data = input(imageUpdateSchema, req.body); const old = await prisma.productImage.findFirst({ where: { imageId: req.params.imageId, productId: req.params.productId } }); if (!old) throw new AppError(404, 'IMAGE_NOT_FOUND', 'Product image was not found.'); try { const row = await prisma.$transaction(async (tx) => { if (data.is_primary) await tx.productImage.updateMany({ where: { productId: old.productId, isPrimary: true, imageId: { not: old.imageId } }, data: { isPrimary: false } }); return tx.productImage.update({ where: { imageId: old.imageId }, data: { ...(data.alt_text !== undefined ? { altText: data.alt_text } : {}), ...(data.display_order !== undefined ? { displayOrder: data.display_order } : {}), ...(data.is_primary !== undefined ? { isPrimary: data.is_primary } : {}) } }); }); res.json({ success: true, data: { image: imageDto(row) } }); } catch (error) { translateUnique(error, 'A primary image already exists. Try again.'); } },
    deleteImage: async (req, res) => { const image = await prisma.productImage.findFirst({ where: { imageId: req.params.imageId, productId: req.params.productId } }); if (!image) throw new AppError(404, 'IMAGE_NOT_FOUND', 'Product image was not found.'); await prisma.productImage.delete({ where: { imageId: image.imageId } }); if (image.cloudinaryPublicId) try { await imageStorage.remove(image.cloudinaryPublicId); } catch { /* DB deletion is committed; remote cleanup can be retried operationally. */ } res.json({ success: true, data: { deleted: true } }); },
    imageStorageStatus: (_req, res) => res.json({ success: true, data: { uploads_enabled: imageStorage.configured, provider: imageStorage.configured ? 'cloudinary' : null, max_upload_bytes: 5 * 1024 * 1024, accepted_types: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'] } }),
  };
}
