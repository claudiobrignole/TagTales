import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { isResizable, mediaImgProps } from '../utils/mediaUrl';
import { getBustedUrl, isImagePreloaded, markImagePreloaded } from '../utils/cacheManager';

interface LazyImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  className?: string;
  wrapperClassName?: string;
  /** cover = fill box (default); natural = keep intrinsic aspect ratio */
  fit?: 'cover' | 'natural';
}

export default function LazyImage({
  src,
  alt,
  className = '',
  wrapperClassName = '',
  loading = 'lazy',
  fit = 'cover',
  ...props
}: LazyImageProps) {
  const { t } = useTranslation();
  const [original, setOriginal] = useState(false);
  const light = !original && isResizable(src);
  const imgProps = light ? mediaImgProps(src, 'none', loading === 'eager' ? 'eager' : 'lazy') : { src: getBustedUrl(src) };
  const bustedSrc = imgProps.src;
  const alreadyPreloaded = src ? isImagePreloaded(bustedSrc) : false;

  const [isLoaded, setIsLoaded] = useState(alreadyPreloaded);
  const [error, setError] = useState(false);

  useEffect(() => {
    setIsLoaded(isImagePreloaded(bustedSrc));
    setError(false);
  }, [bustedSrc]);

  if (!src) return null;

  if (error) {
    return (
      <div className={`flex items-center justify-center bg-[#EAE3D9]/30 text-[#59554E] min-h-[100px] ${className}`}>
        <span className="text-[10px] font-bold font-['Karla'] uppercase tracking-widest opacity-60">{t("publicExtra.imageNotFound", "Immagine non trovata")}</span>
      </div>
    );
  }

  const handleLoad = () => {
    markImagePreloaded(bustedSrc);
    setIsLoaded(true);
  };

  const handleError = () => {
    // Se la versione leggera non arriva si prova l'originale.
    if (light) setOriginal(true);
    else setError(true);
  };

  const natural = fit === 'natural';

  return (
    <div className={`relative overflow-hidden ${wrapperClassName || (natural ? 'w-full h-auto' : 'w-full h-full')}`}>
      {/* Elegant fade-out placeholder */}
      {!isLoaded && (
        <div className={`absolute inset-0 z-[1] flex animate-pulse items-center justify-center bg-[#EAE3D9]/50 transition-opacity duration-300 ${natural ? 'min-h-[120px]' : ''}`}>
          <div className="w-6 h-6 border-2 border-t-[#FF4F00] border-[#FF4F00]/20 rounded-full animate-spin opacity-40" />
        </div>
      )}

      <img
        loading={loading}
        {...imgProps}
        alt={alt}
        className={`${natural ? 'block w-full h-auto object-contain' : 'w-full h-full object-cover'} transition-all duration-700 ease-out select-none ${
          isLoaded ? 'opacity-100 scale-100 filter-none' : 'opacity-0 scale-105 blur-sm'
        } ${className}`}
        onLoad={handleLoad}
        onError={handleError}
        referrerPolicy="no-referrer"
        {...props}
      />
    </div>
  );
}
