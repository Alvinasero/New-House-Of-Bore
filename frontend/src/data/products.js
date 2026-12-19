// Demonstration catalogue only. Every price, image association, variant and
// inventory quantity below is sample content and must be replaced by API data.
const image = (id, alt, displayOrder = 1) => ({
  image_id: `demo-image-${id}-${displayOrder}`,
  product_id: `demo-${id}`,
  image_url: '', // Assigned by demoProduct from the supplied fashion photograph.
  public_id: `demo/${id}`,
  is_primary: displayOrder === 1,
  display_order: displayOrder,
  alt,
});

function demoProduct({
  id, name, category, description, price, photo, alt, color, colors, sizes = ['S', 'M', 'L'],
  quantity = 4, newArrival = false, originalPrice, createdAt, featuredRank = 99,
}) {
  const photoUrl = `https://images.unsplash.com/${photo}?auto=format&fit=crop&w=1000&q=85`;
  const colorOptions = colors?.length ? colors : [{ name: color, photo, alt }];
  const images = colorOptions.map((option, index) => ({
    ...image(id, option.alt ?? alt, index + 1),
    image_url: `https://images.unsplash.com/${option.photo ?? photo}?auto=format&fit=crop&w=1000&q=85`,
    color: option.name,
  }));
  const categoryId = `demo-category-${category.toLowerCase()}`;
  const variants = colorOptions.flatMap((option, colorIndex) => sizes.map((size, sizeIndex) => {
    const variantId = `demo-variant-${id}-${option.name.toLowerCase()}-${size.toLowerCase().replace(/\s+/g, '-')}`;
    return {
      variant_id: variantId,
      product_id: `demo-${id}`,
      sku: `DEMO-${id.toUpperCase()}-${option.name.toUpperCase()}-${size.toUpperCase().replace(/\s+/g, '-')}`,
      size,
      color: option.name,
      price,
      is_active: true,
      inventories: [{
        inventory_id: `demo-inventory-${id}-${colorIndex + 1}-${sizeIndex + 1}`,
        variant_id: variantId,
        quantity_available: Math.max(0, quantity - (sizeIndex % 3) - colorIndex),
        quantity_reserved: 0,
      }],
    };
  }));

  return {
    product_id: `demo-${id}`,
    category_id: categoryId,
    created_by: 'demo-admin',
    name,
    slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
    base_price: price,
    is_active: true,
    created_at: createdAt,
    description,
    category,
    is_new: newArrival,
    original_price: originalPrice ?? null,
    featured_rank: featuredRank,
    product_images: images,
    product_variants: variants,
    // Compatibility fields for the homepage's existing product-card component.
    id: `demo-${id}`,
    priceKes: price,
    image: images.find((item) => item.is_primary)?.image_url ?? photoUrl,
    alt,
  };
}

const products = [
  demoProduct({ id: '01', name: 'The Everyday Overshirt', category: 'Men', description: 'A softly structured cotton overshirt for easy layering and everyday wear.', price: 6800, originalPrice: 8200, photo: 'photo-1754577060025-9b0831bdc554', alt: 'Editorial portrait in a tailored cocoa-brown outfit', color: 'Brown', colors: [{ name: 'Brown', photo: 'photo-1754577060025-9b0831bdc554', alt: 'Editorial portrait in a tailored cocoa-brown outfit' }, { name: 'Olive', photo: 'photo-1630697550133-94d69d4a7f7a', alt: 'Man in a relaxed grey shirt and neutral trousers on a city street' }], sizes: ['S', 'M', 'L', 'XL'], quantity: 5, newArrival: true, createdAt: '2026-11-18', featuredRank: 1 }),
  demoProduct({ id: '02', name: 'The Soft Structure Tote', category: 'Accessories', description: 'A clean-lined carryall with considered proportions for work and weekends.', price: 4800, photo: 'photo-1774259479601-69a44c70bed1', alt: 'Minimal white leather handbag with a silver clasp', color: 'White', sizes: ['One size'], quantity: 3, newArrival: true, createdAt: '2026-11-12', featuredRank: 2 }),
  demoProduct({ id: '03', name: 'The Texture Knit', category: 'Women', description: 'Soft neutral knitwear with tactile texture and an easy relaxed shape.', price: 3900, photo: 'photo-1588601081900-d38db461be8d', alt: 'Woman wearing a soft beige knit sweater', color: 'Beige', sizes: ['XS', 'S', 'M', 'L', 'XL'], quantity: 4, createdAt: '2026-10-27', featuredRank: 3 }),
  demoProduct({ id: '04', name: 'The City Sneaker', category: 'Shoes', description: 'A versatile low-profile sneaker in an understated dark finish.', price: 5200, photo: 'photo-1543508282-6319a3e2621f', alt: 'Black leather sneaker photographed on a pale studio surface', color: 'Black', sizes: ['40', '41', '42', '43'], quantity: 4, newArrival: true, createdAt: '2026-11-22', featuredRank: 4 }),
  demoProduct({ id: '05', name: 'The Relaxed Linen Shirt', category: 'Men', description: 'A breathable linen-blend shirt in a warm natural shade.', price: 5600, photo: 'photo-1630697550133-94d69d4a7f7a', alt: 'Man in a relaxed grey shirt and neutral trousers on a city street', color: 'Olive', sizes: ['S', 'M', 'L', 'XL', 'XXL'], quantity: 0, createdAt: '2026-09-30', featuredRank: 5 }),
  demoProduct({ id: '06', name: 'The Daylight Dress', category: 'Women', description: 'A fluid day-to-evening dress with a calm, minimal silhouette.', price: 7400, photo: 'photo-1768825159293-222e85f3ec05', alt: 'Woman in a refined cream outfit framed by a warm doorway', color: 'White', sizes: ['XS', 'S', 'M', 'L'], quantity: 3, newArrival: true, createdAt: '2026-11-08', featuredRank: 6 }),
  demoProduct({ id: '07', name: 'The Sculpted Crossbody', category: 'Accessories', description: 'A compact, hands-free bag for the essentials with a soft curved profile.', price: 3900, photo: 'photo-1774259479601-69a44c70bed1', alt: 'Sculptural white leather handbag with refined hardware', color: 'Beige', sizes: ['One size'], quantity: 2, createdAt: '2026-08-20', featuredRank: 7 }),
  demoProduct({ id: '08', name: 'The Court Low-Top', category: 'Shoes', description: 'A simple everyday court shoe made for comfortable city wear.', price: 6100, originalPrice: 6900, photo: 'photo-1525966222134-fcfa99b8ae77', alt: 'Minimal low-top sneaker in a neutral studio setting', color: 'White', sizes: ['39', '40', '41', '42'], quantity: 3, createdAt: '2026-10-02', featuredRank: 8 }),
  demoProduct({ id: '09', name: 'The Soft Tailored Trouser', category: 'Women', description: 'A softly tailored trouser designed to pair with crisp shirts and fine knits.', price: 6200, photo: 'photo-1697663426683-530277eb4fbd', alt: 'Woman in a considered neutral tailored outfit', color: 'Brown', sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'], quantity: 5, createdAt: '2026-09-14', featuredRank: 9 }),
  demoProduct({ id: '10', name: 'The Weekend Knit Polo', category: 'Men', description: 'A lightweight textured polo with a relaxed fit and versatile finish.', price: 4400, photo: 'photo-1773880374017-bfcbec581dc6', alt: 'Man in contemporary understated casual fashion', color: 'Black', sizes: ['S', 'M', 'L', 'XL'], quantity: 2, newArrival: true, createdAt: '2026-11-16', featuredRank: 10 }),
  demoProduct({ id: '11', name: 'The Everyday Belt', category: 'Accessories', description: 'A considered leather belt in a warm brown tone for daily use.', price: 2600, photo: 'photo-1754577060025-9b0831bdc554', alt: 'Close editorial detail of a refined brown outfit', color: 'Brown', sizes: ['S', 'M', 'L'], quantity: 4, createdAt: '2026-07-18', featuredRank: 11 }),
  demoProduct({ id: '12', name: 'The Weekend Slide', category: 'Shoes', description: 'An easy slip-on sandal with a clean profile and versatile neutral colour.', price: 3500, photo: 'photo-1608231387042-66d1773070a5', alt: 'Neutral everyday footwear photographed in a clean studio', color: 'Beige', sizes: ['39', '40', '41', '42', '43'], quantity: 0, createdAt: '2026-08-04', featuredRank: 12 }),
];

export default products;
