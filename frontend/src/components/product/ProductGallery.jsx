import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Expand } from 'lucide-react';
import Modal from '../common/Modal.jsx';
import Spinner from '../common/Spinner.jsx';

const fallbackImage = 'https://images.unsplash.com/photo-1630697550133-94d69d4a7f7a?auto=format&fit=crop&w=1200&q=85';

export default function ProductGallery({ images = [], productName }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [imageLoading, setImageLoading] = useState(true);
  const [usingFallback, setUsingFallback] = useState(false);
  const [imageUnavailable, setImageUnavailable] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const currentImage = images[activeIndex] ?? images[0];

  useEffect(() => {
    setActiveIndex(0);
    setImageLoading(true);
    setUsingFallback(false);
    setImageUnavailable(false);
  }, [images]);

  useEffect(() => {
    setImageLoading(true);
    setUsingFallback(false);
    setImageUnavailable(false);
  }, [activeIndex]);

  const move = (direction) => setActiveIndex((index) => (index + direction + images.length) % images.length);
  const handleTouchStart = (event) => { event.currentTarget.dataset.touchStart = String(event.touches[0].clientX); };
  const handleTouchEnd = (event) => {
    const start = Number(event.currentTarget.dataset.touchStart);
    const distance = event.changedTouches[0].clientX - start;
    if (Math.abs(distance) > 45 && images.length > 1) move(distance < 0 ? 1 : -1);
  };

  return (
    <div className="product-gallery">
      <div className="product-gallery__stage" onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
        {imageLoading && currentImage && !imageUnavailable && <span className="product-gallery__loading"><Spinner label="Loading product photograph" /></span>}
        {currentImage && !imageUnavailable
          ? <img key={`${currentImage.image_id}-${usingFallback}`} className="product-gallery__image" src={usingFallback ? fallbackImage : currentImage.image_url} alt={currentImage.alt || productName} onLoad={() => setImageLoading(false)} onError={() => {
            if (!usingFallback) { setUsingFallback(true); setImageLoading(true); }
            else { setImageUnavailable(true); setImageLoading(false); }
          }} />
          : <div className="product-gallery__unavailable" role="img" aria-label={`Photograph unavailable for ${productName}`}>Product photograph unavailable</div>}
        {images.length > 1 && <>
          <button type="button" className="product-gallery__arrow product-gallery__arrow--previous" onClick={() => move(-1)} aria-label="Previous product image"><ArrowLeft size={19} /></button>
          <button type="button" className="product-gallery__arrow product-gallery__arrow--next" onClick={() => move(1)} aria-label="Next product image"><ArrowRight size={19} /></button>
        </>}
        {currentImage && <button type="button" className="product-gallery__zoom" onClick={() => setZoomOpen(true)} aria-label="Enlarge product image"><Expand size={17} /></button>}
        {images.length > 1 && <span className="product-gallery__counter" aria-live="polite">{activeIndex + 1} / {images.length}</span>}
      </div>
      {images.length > 1 && <div className="product-gallery__thumbnails" aria-label="Product images">
        {images.map((image, index) => <button key={image.image_id} type="button" className={`product-gallery__thumbnail ${activeIndex === index ? 'is-active' : ''}`} onClick={() => setActiveIndex(index)} aria-label={`Show product image ${index + 1}`} aria-pressed={activeIndex === index}>
          <img src={image.image_url} alt="" loading="lazy" onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = fallbackImage; }} />
        </button>)}
      </div>}
      <Modal open={zoomOpen} onClose={() => setZoomOpen(false)} title={`${productName} - image view`} labelledBy="product-image-modal-title">
        {currentImage && <img className="product-gallery__zoom-image" src={usingFallback ? fallbackImage : currentImage.image_url} alt={currentImage.alt || productName} />}
      </Modal>
    </div>
  );
}
