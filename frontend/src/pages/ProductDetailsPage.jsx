import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Share2 } from 'lucide-react';
import Container from '../components/common/Container.jsx';
import Spinner from '../components/common/Spinner.jsx';
import Toast from '../components/common/Toast.jsx';
import AddToBagButton from '../components/product/AddToBagButton.jsx';
import ProductAccordion from '../components/product/ProductAccordion.jsx';
import ProductColourSelector from '../components/product/ProductColourSelector.jsx';
import ProductGallery from '../components/product/ProductGallery.jsx';
import ProductNotFound from '../components/product/ProductNotFound.jsx';
import ProductPrice from '../components/product/ProductPrice.jsx';
import ProductSizeSelector from '../components/product/ProductSizeSelector.jsx';
import QuantitySelector from '../components/product/QuantitySelector.jsx';
import RelatedProducts from '../components/product/RelatedProducts.jsx';
import SizeGuideModal from '../components/product/SizeGuideModal.jsx';
import StockAvailability from '../components/product/StockAvailability.jsx';
import { useCart } from '../context/CartContext.jsx';
import { getRemainingVariantQuantity, getCartVariantQuantity } from '../services/cartService.js';
import { getAvailableQuantity, getProductBySlug, getProductImages, getProducts } from '../services/productCatalog.js';
import { setPageMetadata, siteBaseUrl } from '../utils/seo.js';

export default function ProductDetailsPage() {
  const { slug } = useParams();
  const { addItem, items: cartItems } = useCart();
  const [product, setProduct] = useState(null);
  const [allProducts, setAllProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedColour, setSelectedColour] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [notice, setNotice] = useState(null);
  const [formError, setFormError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [shareFeedback, setShareFeedback] = useState('');
  const addLock = useRef(false);
  const selectionRef = useRef({ colour: '', size: '' });

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setIsLoading(true);
    setLoadError('');
    Promise.all([getProductBySlug(slug, { signal: controller.signal }), getProducts({ signal: controller.signal })]).then(([item, items]) => {
      if (!active) return;
      setProduct(item);
      setAllProducts(items);
      setSelectedColour('');
      setSelectedSize('');
      selectionRef.current = { colour: '', size: '' };
      setQuantity(1);
      setNotice(null);
      setFormError('');
      setIsLoading(false);
    }).catch((error) => {
      if (active) { setProduct(null); setLoadError(error.message || 'Product information could not be loaded.'); setIsLoading(false); }
    });
    return () => { active = false; controller.abort(); };
  }, [slug]);

  useEffect(() => {
    if (!isLoading && !product) setPageMetadata({ title: 'Product Not Found | House of Bore', description: 'This product is not available.', path: window.location.pathname, noIndex: true });
  }, [isLoading, product]);

  const activeVariants = useMemo(() => (product?.product_variants ?? []).filter((variant) => variant.is_active), [product]);
  const colours = useMemo(() => [...new Set(activeVariants.map((variant) => variant.color).filter(Boolean))], [activeVariants]);

  useEffect(() => {
    if (!colours.length) return;
    if (!selectedColour && colours.length === 1) {
      selectionRef.current = { ...selectionRef.current, colour: colours[0] };
      setSelectedColour(colours[0]);
    }
  }, [colours, selectedColour]);

  const colourVariants = useMemo(() => activeVariants.filter((variant) => !selectedColour || variant.color === selectedColour), [activeVariants, selectedColour]);
  const sizes = useMemo(() => colours.length > 1 && !selectedColour
    ? []
    : [...new Set(colourVariants.map((variant) => variant.size).filter(Boolean))], [colourVariants, colours.length, selectedColour]);
  const selectedVariant = colourVariants.find((variant) => variant.size === selectedSize) ?? null;
  const inventoryQuantity = getAvailableQuantity(selectedVariant);
  const quantityInBag = getCartVariantQuantity(cartItems, selectedVariant?.variant_id);
  const availableQuantity = selectedVariant ? getRemainingVariantQuantity(inventoryQuantity, cartItems, selectedVariant.variant_id) : 0;
  const hasAnyStock = activeVariants.some((variant) => getRemainingVariantQuantity(getAvailableQuantity(variant), cartItems, variant.variant_id) > 0);
  const isComingSoon = Boolean(selectedVariant && !(selectedVariant.inventories ?? []).length);
  const requiresColour = colours.length > 1;
  const requiresSize = sizes.some((size) => size !== 'One size');
  const isFootwear = product?.category === 'Shoes';
  const images = useMemo(() => getProductImages(product, selectedColour), [product, selectedColour]);

  useEffect(() => {
    if (sizes.length === 1 && sizes[0] === 'One size') {
      selectionRef.current = { ...selectionRef.current, size: 'One size' };
      setSelectedSize('One size');
    } else if (selectedSize && !sizes.includes(selectedSize)) {
      selectionRef.current = { ...selectionRef.current, size: '' };
      setSelectedSize('');
    }
    setQuantity(1);
  }, [sizes]);

  useEffect(() => {
    if (selectedVariant && quantity > Math.max(1, availableQuantity)) setQuantity(Math.max(1, availableQuantity));
  }, [selectedVariant, availableQuantity, quantity]);

  useEffect(() => {
    if (!product) return;
    const image = getProductImages(product)[0]?.image_url;
    const base = siteBaseUrl();
    const path = `/product/${product.slug}`;
    const schemas = [];
    if (base) schemas.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${base}/` },
      { '@type': 'ListItem', position: 2, name: 'Shop', item: `${base}/shop` },
      { '@type': 'ListItem', position: 3, name: product.name, item: `${base}${path}` },
    ] });
    const price = Number(product.base_price);
    const verifiedInventory = (product.product_variants ?? []).flatMap((variant) => variant.inventories ?? []).length > 0;
    if (base && !product.is_demo && verifiedInventory && Number.isFinite(price) && price > 0 && image) schemas.push({
      '@context': 'https://schema.org', '@type': 'Product', name: product.name,
      description: product.description || undefined, image: [image], sku: product.product_variants?.[0]?.sku || undefined,
      offers: { '@type': 'Offer', url: `${base}${path}`, priceCurrency: 'KES', price: price.toFixed(2), availability: activeVariants.some((variant) => getAvailableQuantity(variant) > 0) ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', itemCondition: 'https://schema.org/NewCondition' },
    });
    setPageMetadata({ title: `${product.name} | House of Bore`, description: product.description || `Discover ${product.name} at House of Bore.`, path, image, structuredData: schemas });
  }, [product]);

  if (isLoading) return <div className="product-detail-loading"><Spinner label="Loading product details" /><span>Opening the piece...</span></div>;
  if (!product) return <ProductNotFound message={loadError} />;

  const getSizeVariant = (size, colour = selectedColour) => activeVariants.find((variant) => variant.color === colour && variant.size === size);
  const isColourAvailable = (colour) => activeVariants.some((variant) => variant.color === colour && getRemainingVariantQuantity(getAvailableQuantity(variant), cartItems, variant.variant_id) > 0);
  const isSizeAvailable = (size) => {
    const variant = getSizeVariant(size);
    return getRemainingVariantQuantity(getAvailableQuantity(variant), cartItems, variant?.variant_id) > 0;
  };
  const displayQuantity = selectedVariant ? availableQuantity : null;
  const canPurchase = hasAnyStock && !(selectedVariant && availableQuantity < 1);

  const shareProduct = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: product.name, text: `Discover ${product.name} at House of Bore.`, url });
        setShareFeedback('');
        return;
      }
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(url);
      setShareFeedback('Product link copied.');
    } catch (error) {
      if (error?.name === 'AbortError') return;
      try {
        await navigator.clipboard.writeText(url);
        setShareFeedback('Product link copied.');
      } catch {
        setShareFeedback('Sharing is unavailable here. Copy the page address to share this piece.');
      }
    }
  };

  const handleAddToBag = () => {
    if (addLock.current) return;
    setNotice(null);
    const currentColour = selectionRef.current.colour;
    const currentSize = selectionRef.current.size;
    const currentVariant = activeVariants.find((variant) => variant.color === currentColour && variant.size === currentSize) ?? null;
    const currentAvailability = getRemainingVariantQuantity(getAvailableQuantity(currentVariant), cartItems, currentVariant?.variant_id);
    if (requiresColour && !currentColour) { setFormError('Choose a colour before adding this piece to your bag.'); return; }
    if (requiresSize && !currentSize) { setFormError('Choose an available size before adding this piece to your bag.'); return; }
    if (!currentVariant) { setFormError('Choose an available product option first.'); return; }
    if (currentAvailability < 1) { setFormError(product.is_demo ? 'This option is out of stock in the demonstration catalogue.' : 'This option is not currently available.'); return; }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > currentAvailability) { setFormError(product.is_demo ? 'Choose a quantity within the sample availability.' : 'Choose a quantity within the last reported availability. Stock is confirmed at checkout.'); return; }

    addLock.current = true;
    setIsAdding(true);
    setFormError('');
    try {
      const cartResult = addItem({
        product_id: product.product_id,
        variant_id: currentVariant.variant_id,
        available_quantity: getAvailableQuantity(currentVariant),
        sku: currentVariant.sku,
        slug: product.slug,
        name: product.name,
        color: currentVariant.color,
        size: currentVariant.size,
        image: images[0]?.image_url ?? product.image,
        unit_price: currentVariant.price ?? product.base_price,
        original_price: product.original_price,
        quantity,
        is_demo: product.is_demo === true,
      });
      if (!cartResult.ok) {
        setFormError(`Only ${cartResult.available} of this option remain in the sample inventory.`);
        return;
      }
      setNotice({ tone: 'success', title: 'Added to your bag', message: `${product.name} - ${currentVariant.color}, ${currentVariant.size}` });
    } catch {
      setNotice({ tone: 'info', title: 'Could not add this piece', message: 'Please try again.' });
    } finally {
      window.setTimeout(() => { addLock.current = false; setIsAdding(false); }, 220);
    }
  };

  const accordionItems = [
    { title: 'Product description', content: <p>{product.description || 'Product description is not available.'}</p> },
    { title: 'Materials and composition', content: <p>{product.materials ?? 'Composition details have not been supplied for this product.'}</p> },
    { title: 'Care instructions', content: <p>{product.care_instructions ?? 'Care instructions have not been supplied for this product.'}</p> },
    { title: 'Delivery information', content: <p>{product.is_demo ? 'Delivery details are not configured for this demonstration catalogue.' : 'Delivery options and fees are confirmed at checkout for your destination.'}</p> },
    { title: 'Returns and exchanges', content: <p>{product.return_policy ?? 'Contact customer support for the current returns information.'}</p> },
  ];

  return <div className="product-details-page">
    <Container size="wide">
      <nav className="product-breadcrumbs" aria-label="Breadcrumb">
        <Link to="/">Home</Link><span aria-hidden="true">/</span><Link to="/shop">Shop</Link><span aria-hidden="true">/</span><Link to={`/${product.category.toLowerCase()}`}>{product.category}</Link><span aria-hidden="true">/</span><span aria-current="page">{product.name}</span>
      </nav>
      <div className="product-detail-columns">
        <ProductGallery images={images} productName={product.name} />
        <section className="product-information" aria-labelledby="product-name">
          <p className="product-information__category">{product.category}</p>
          <h1 id="product-name">{product.name}</h1>
          <div className="product-sharing"><button type="button" onClick={shareProduct}><Share2 size={16} aria-hidden="true" />Share this piece</button><span role="status" aria-live="polite">{shareFeedback}</span></div>
          <p className="product-information__sku">{selectedVariant?.sku ?? (selectedSize ? 'Selected variant unavailable' : 'Select a size to view sample SKU')}</p>
          <ProductPrice price={selectedVariant?.price ?? product.base_price} originalPrice={product.original_price} />
          {product.is_demo && <p className="product-information__demo">Demonstration product · sample price and stock, not live inventory</p>}
          <p className="product-information__description">{product.description}</p>

          <div className="product-selection">
            <ProductColourSelector colours={colours} selectedColour={selectedColour} onSelect={(colour) => { selectionRef.current = { colour, size: '' }; setSelectedColour(colour); setSelectedSize(''); setQuantity(1); setFormError(''); }} isColourAvailable={isColourAvailable} />
            <ProductSizeSelector sizes={sizes} selectedSize={selectedSize} onSelect={(size) => { selectionRef.current = { ...selectionRef.current, size }; setSelectedSize(size); setQuantity(1); setFormError(''); }} isSizeAvailable={isSizeAvailable} onOpenSizeGuide={() => setSizeGuideOpen(true)} sizeGuideLabel={isFootwear ? 'Shoe size guide' : 'Size guide'} />
          </div>

          <StockAvailability quantity={displayQuantity === null ? null : availableQuantity} comingSoon={isComingSoon} alreadyInBag={quantityInBag > 0 && availableQuantity === 0} isDemo={product.is_demo} />
          {hasAnyStock && <div className="product-purchase-row">
            <QuantitySelector value={quantity} max={Math.max(1, availableQuantity || 1)} onChange={setQuantity} disabled={!selectedVariant || availableQuantity < 1} />
            <AddToBagButton onClick={handleAddToBag} disabled={!canPurchase} isAdding={isAdding} />
          </div>}
          {!hasAnyStock && <p className="product-unavailable-message">{inventoryQuantity > 0 && quantityInBag >= inventoryQuantity ? (product.is_demo ? 'The available sample quantity is already in your bag.' : 'Available quantity has already been added to your bag.') : (product.is_demo ? 'This demonstration product is out of sample stock.' : 'No available product options were returned.')}</p>}
          {formError && <p className="product-form-error" role="alert">{formError}</p>}
          {product.is_demo && <p className="product-information__policy-note">Delivery, materials and return details are not confirmed for this demonstration item.</p>}

          <ProductAccordion items={accordionItems} />
        </section>
      </div>
    </Container>
    <RelatedProducts products={allProducts} product={product} />
    {hasAnyStock && <div className="product-mobile-buy-bar"><ProductPrice price={selectedVariant?.price ?? product.base_price} originalPrice={product.original_price} /><AddToBagButton onClick={handleAddToBag} disabled={!canPurchase} isAdding={isAdding} /></div>}
    <SizeGuideModal open={sizeGuideOpen} onClose={() => setSizeGuideOpen(false)} sizes={sizes} isFootwear={isFootwear} />
    {notice && <div className="product-notice"><Toast tone={notice.tone} title={notice.title} onDismiss={() => setNotice(null)}>{notice.message}</Toast></div>}
  </div>;
}
