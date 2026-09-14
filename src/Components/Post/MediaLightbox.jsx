import React, { useState } from "react";
import { X, ChevronLeft, ChevronRight, Download, Maximize2, Minimize2 } from "lucide-react";
import SafeImage from "../SafeImage";
import { getImgUrl } from "../FirebaseOperations";

const MediaLightbox = ({ images = [], initialIndex = 0, onClose }) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [isZoomed, setIsZoomed] = useState(false);

  const handleNext = (e) => {
    e?.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % images.length);
  };

  const handlePrev = (e) => {
    e?.stopPropagation();
    setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const handleDownload = async (e) => {
    e?.stopPropagation();
    try {
      const url = getImgUrl(images[currentIndex]);
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = `hive_media_${currentIndex}.jpg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error("Download failed", err);
      window.open(getImgUrl(images[currentIndex]), '_blank');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/95 backdrop-blur-xl animate-fade-in"
      onClick={onClose}
    >
      {/* Controls Overlay */}
      <div className="absolute top-0 left-0 right-0 p-6 flex items-center justify-between z-10 bg-gradient-to-b from-black/60 to-transparent">
        <div className="flex items-center gap-4">
          <div className="px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/10 text-[10px] font-black text-white   tracking-widest">
            {currentIndex + 1} / {images.length}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleDownload}
            className="p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-all active:scale-90"
            title="Download"
          >
            <Download size={20} />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); setIsZoomed(!isZoomed); }}
            className="p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-all active:scale-90"
            title={isZoomed ? "Zoom Out" : "Zoom In"}
          >
            {isZoomed ? <Minimize2 size={20} /> : <Maximize2 size={20} />}
          </button>
          <button
            onClick={onClose}
            className="p-3 rounded-full bg-white/10 hover:bg-red-500 text-white transition-all active:scale-90"
            title="Close"
          >
            <X size={20} />
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div
        className={`relative w-full h-full flex items-center justify-center p-4 transition-all duration-500 ${isZoomed ? 'scale-150' : 'scale-100'}`}
        onClick={(e) => e.stopPropagation()}
      >
        <SafeImage
          src={getImgUrl(images[currentIndex])}
          className="max-w-full max-h-full object-contain shadow-2xl rounded-lg"
        />

        {/* Navigation Buttons */}
        {images.length > 1 && (
          <>
            <button
              onClick={handlePrev}
              className="absolute left-6 p-4 rounded-full bg-black/40 hover:bg-white/10 text-white border border-white/10 backdrop-blur-md transition-all active:scale-90 group"
            >
              <ChevronLeft size={32} className="group-hover:-translate-x-1 transition-transform" />
            </button>
            <button
              onClick={handleNext}
              className="absolute right-6 p-4 rounded-full bg-black/40 hover:bg-white/10 text-white border border-white/10 backdrop-blur-md transition-all active:scale-90 group"
            >
              <ChevronRight size={32} className="group-hover:translate-x-1 transition-transform" />
            </button>
          </>
        )}
      </div>

      {/* Thumbnails Strip */}
      {images.length > 1 && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-3 p-3 rounded-3xl bg-white/5 backdrop-blur-xl border border-white/10 max-w-[90vw] overflow-x-auto no-scrollbar">
          {images.map((img, i) => (
            <button
              key={i}
              onClick={(e) => { e.stopPropagation(); setCurrentIndex(i); }}
              className={`relative w-14 h-14 rounded-xl overflow-hidden flex-shrink-0 transition-all ${currentIndex === i ? 'ring-2 ring-emerald-500 scale-110 shadow-lg' : 'opacity-40 hover:opacity-100'}`}
            >
              <SafeImage src={getImgUrl(img)} className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default MediaLightbox;
