import React, { useState } from "react";
import SafeImage from "../SafeImage";
import { getImgUrl } from "../FirebaseOperations";
import { Maximize2 } from "lucide-react";
import MediaLightbox from "./MediaLightbox";

const MediaGallery = ({ images = [] }) => {
  const [lightboxIndex, setLightboxIndex] = useState(null);

  if (!images || images.length === 0) return null;

  const renderCollage = () => {
    const count = images.length;

    if (count === 1) {
      return (
        <div
          className="relative aspect-auto max-h-[600px] overflow-hidden bg-gray-50 dark:bg-gray-800 cursor-pointer"
          onClick={() => setLightboxIndex(0)}
        >
          <SafeImage src={getImgUrl(images[0])} className="w-full h-full object-contain mx-auto transition-transform duration-700 hover:scale-[1.02]" />
        </div>
      );
    }

    const gridClasses = {
      2: "grid-cols-2 h-[300px]",
      3: "grid-cols-2 grid-rows-2 h-[400px]",
      4: "grid-cols-2 grid-rows-2 h-[450px]",
      5: "grid-cols-6 grid-rows-2 h-[450px]"
    };

    return (
      <div className={`grid gap-1.5 overflow-hidden ${gridClasses[count] || "grid-cols-2"}`}>
        {images.map((img, i) => {
          let colSpan = "col-span-1";
          let rowSpan = "row-span-1";

          if (count === 3 && i === 0) colSpan = "col-span-2";
          if (count === 5) {
            if (i < 2) colSpan = "col-span-3";
            else colSpan = "col-span-2";
          }

          return (
            <div
              key={i}
              className={`relative group overflow-hidden bg-gray-100 dark:bg-gray-800 cursor-pointer ${colSpan} ${rowSpan}`}
              onClick={() => setLightboxIndex(i)}
            >
              <SafeImage src={getImgUrl(img)} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
              <div className="absolute inset-0 bg-black/10 group-hover:bg-black/0 transition-all" />
              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/20">
                <div className="p-3 rounded-full bg-white/20 backdrop-blur-md text-white border border-white/20 transform scale-75 group-hover:scale-100 transition-transform">
                  <Maximize2 size={24} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <>
      <div className="relative border-y border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-950/20">
        {renderCollage()}
        {images.length > 1 && (
          <div className="absolute bottom-4 right-4 px-3 py-1.5 bg-black/60 backdrop-blur-md rounded-full text-[10px] font-black text-white   tracking-widest flex items-center gap-2 shadow-lg z-10 pointer-events-none">
            {images.length} Photos
          </div>
        )}
      </div>

      {lightboxIndex !== null && (
        <MediaLightbox
          images={images}
          initialIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </>
  );
};

export default MediaGallery;
