import React, { useState } from 'react';
import { Shield } from 'lucide-react';

interface DispusipLogoProps {
  className?: string;
}

export const DispusipLogo: React.FC<DispusipLogoProps> = ({ className = 'w-10 h-10' }) => {
  const [imgError, setImgError] = useState(false);

  return (
    <span
      className={`relative inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 bg-[#1B3A8A] ring-1 ring-amber-400/50 shadow-[0_2px_12px_rgba(251,191,36,0.2)] ${className}`}
    >
      {!imgError ? (
        <img
          src="/assets/aistudio/image_8535f739.png"
          alt="Logo DISPUSIP Kabupaten Banyuwangi"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover scale-[1.28]"
        />
      ) : (
        <Shield className="w-1/2 h-1/2 text-amber-300" aria-hidden="true" />
      )}
    </span>
  );
};
