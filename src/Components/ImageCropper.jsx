import React, { useState, useCallback } from 'react'
import Cropper from 'react-easy-crop'
import { X, Check, ZoomIn, Maximize2 } from 'lucide-react'

export default function ImageCropper({ 
  image, 
  onCropComplete, 
  onCancel, 
  aspect = 1, 
  title = "Crop Image",
  cropShape = "rect" 
}) {
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null)

  const onCropChange = (crop) => setCrop(crop)
  const onZoomChange = (zoom) => setZoom(zoom)

  const onCropCompleteInternal = useCallback((_croppedArea, croppedAreaPixels) => {
    setCroppedAreaPixels(croppedAreaPixels)
  }, [])

  const handleDone = async () => {
    try {
      const croppedImage = await getCroppedImg(image, croppedAreaPixels)
      onCropComplete(croppedImage)
    } catch (e) {
      console.error(e)
    }
  }

  return (
    <div className="fixed inset-0 z-[1000] bg-black/90 flex items-center justify-center p-2 sm:p-4 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-xl bg-gray-900 border border-white/10 rounded-xl overflow-hidden shadow-2xl flex flex-col my-auto max-h-[98vh]">
        {/* Compact Header */}
        <header className="px-4 py-3 border-b border-white/5 flex items-center justify-between shrink-0">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Maximize2 size={16} className="text-emerald-500" />
            {title}
          </h3>
          <button onClick={onCancel} className="p-1.5 hover:bg-white/10 rounded-lg text-white/50 transition-all">
            <X size={18} />
          </button>
        </header>

        {/* Flexible Cropper Area */}
        <div className="relative flex-1 bg-black min-h-[200px] sm:min-h-[350px]">
          <Cropper
            image={image}
            crop={crop}
            zoom={zoom}
            aspect={aspect}
            cropShape={cropShape}
            showGrid={cropShape === 'rect'}
            onCropChange={onCropChange}
            onCropComplete={onCropCompleteInternal}
            onZoomChange={onZoomChange}
            classes={{
              containerClassName: "bg-black",
              mediaClassName: "max-w-none"
            }}
          />
        </div>

        {/* Ultra-Compact Footer */}
        <footer className="p-4 bg-gray-900/95 shrink-0 border-t border-white/5">
          <div className="flex items-center gap-4 mb-4">
            <div className="flex items-center gap-2 flex-1">
              <ZoomIn size={14} className="text-white/30" />
              <input
                type="range"
                value={zoom}
                min={1}
                max={3}
                step={0.01}
                onChange={(e) => setZoom(parseFloat(e.target.value))}
                className="flex-1 accent-emerald-500 h-1 bg-white/10 rounded-full appearance-none cursor-pointer"
              />
            </div>
            <span className="text-[10px] font-bold text-emerald-500 w-8">{Math.round(zoom * 100)}%</span>
          </div>

          <div className="flex gap-2">
            <button 
              onClick={onCancel} 
              className="flex-1 py-2 px-4 border border-white/10 text-white text-xs font-bold rounded-lg hover:bg-white/5 transition-all active:scale-95"
            >
              Cancel
            </button>
            <button 
              onClick={handleDone} 
              className="flex-1 py-2 px-4 bg-emerald-600 text-white text-xs font-bold rounded-lg hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-500/20 active:scale-95 flex items-center justify-center gap-1.5"
            >
              <Check size={16} /> Apply
            </button>
          </div>
        </footer>
      </div>
    </div>
  )
}

async function getCroppedImg(imageSrc, pixelCrop) {
  const image = await createImage(imageSrc)
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')

  canvas.width = pixelCrop.width
  canvas.height = pixelCrop.height

  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    pixelCrop.width,
    pixelCrop.height
  )

  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) return;
      blob.name = 'cropped.jpg';
      resolve(blob)
    }, 'image/jpeg', 0.95)
  })
}

function createImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.addEventListener('load', () => resolve(image))
    image.addEventListener('error', (error) => reject(error))
    image.setAttribute('crossOrigin', 'anonymous')
    image.src = url
  })
}
