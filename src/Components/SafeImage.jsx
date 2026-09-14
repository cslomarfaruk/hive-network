import React, { useState, useEffect } from 'react';

const SafeImage = ({ src, fallback, alt, className, ...props }) => {
  const defaultFallback = "/title-logo.png";
  const [imgSrc, setImgSrc] = useState(src || fallback || defaultFallback);
  const [errorCount, setErrorCount] = useState(0);

  useEffect(() => {
    // If src is null/undefined, immediately use fallback
    if (!src) {
      setImgSrc(fallback || defaultFallback);
    } else {
      setImgSrc(src);
    }
    setErrorCount(0);
  }, [src, fallback]);

  const handleError = () => {
    const targetFallback = fallback || defaultFallback;
    console.warn(`SafeImage: Failed to load ${imgSrc}. Swapping to fallback.`);
    
    // Increment error count to prevent infinite loops
    if (errorCount < 3) {
      setTimeout(() => {
        setImgSrc(targetFallback);
        setErrorCount(prev => prev + 1);
      }, 500); // Small delay to allow for network blips
    }
  };

  // Check if imgSrc is a component (like a Lucide icon)
  if (typeof imgSrc !== 'string') {
    const FallbackIcon = imgSrc;
    return (
      <div className={`${className} flex items-center justify-center bg-slate-100 dark:bg-white/5`}>
        {FallbackIcon && typeof FallbackIcon === 'function' || typeof FallbackIcon === 'object' ? (
          <FallbackIcon size={20} strokeWidth={1.5} className="opacity-40" />
        ) : null}
      </div>
    );
  }

  return (
    <img
      src={imgSrc}
      alt={alt || "Image"}
      className={className}
      onError={handleError}
      loading="lazy"
      {...props}
    />
  );
};

export default SafeImage;
