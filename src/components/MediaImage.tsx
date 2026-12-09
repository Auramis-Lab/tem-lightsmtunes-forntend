import React, { useState } from 'react';

interface MediaImageProps {
  src: string;
  alt: string;
  className?: string;
}

export const MediaImage: React.FC<MediaImageProps> = ({ src, alt, className = '' }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-surface-container-high via-surface-variant to-surface-container text-on-surface-variant ${className}`}
      >
        <span className="material-symbols-outlined text-[24px] opacity-60">movie</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
