import React, { useState, useRef } from 'react';
import ReactCrop, { type Crop, type PixelCrop } from 'react-image-crop';
import { GeneratedImage } from '../types';

interface ImageEditorModalProps {
  image: GeneratedImage;
  onClose: () => void;
  onSave: (updatedImage: GeneratedImage) => void;
  onShare: (imageUrl: string, dishName: string) => void;
}

const ImageEditorModal: React.FC<ImageEditorModalProps> = ({ image, onClose, onSave, onShare }) => {
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [crop, setCrop] = useState<Crop>();
  const [completedCrop, setCompletedCrop] = useState<PixelCrop>();
  const imgRef = useRef<HTMLImageElement>(null);

  const applyEdits = (sourceImage: HTMLImageElement): string => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get canvas context');

    const scaleX = sourceImage.naturalWidth / sourceImage.width;
    const scaleY = sourceImage.naturalHeight / sourceImage.height;
    
    const cropData = completedCrop || { x: 0, y: 0, width: sourceImage.naturalWidth, height: sourceImage.naturalHeight };
    
    if (completedCrop) {
        canvas.width = cropData.width;
        canvas.height = cropData.height;
    } else {
        canvas.width = sourceImage.naturalWidth;
        canvas.height = sourceImage.naturalHeight;
    }

    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%)`;

    ctx.drawImage(
      sourceImage,
      cropData.x * scaleX,
      cropData.y * scaleY,
      cropData.width * scaleX,
      cropData.height * scaleY,
      0,
      0,
      cropData.width,
      cropData.height
    );

    return canvas.toDataURL('image/jpeg', 0.9);
  };

  const handleSave = () => {
    if (!imgRef.current) return;
    const editedImageUrl = applyEdits(imgRef.current);
    onSave({ ...image, imageUrl: editedImageUrl });
    onClose();
  };
  
  const handleDownload = () => {
    if (!imgRef.current) return;
    const dataUrl = applyEdits(imgRef.current);
    const link = document.createElement('a');
    link.download = `${image.dishName}-edited.jpg`;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleShare = () => {
    if (!imgRef.current) return;
    const editedImageUrl = applyEdits(imgRef.current);
    onShare(editedImageUrl, image.dishName);
  };


  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-gray-900 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="p-4 border-b border-gray-700 flex justify-between items-center">
          <h2 className="text-xl font-bold text-white">Edit: {image.dishName}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white">&times;</button>
        </div>

        <div className="flex-grow p-4 overflow-y-auto">
          <div className="flex justify-center items-center bg-black/50 rounded-lg">
            <ReactCrop crop={crop} onChange={c => setCrop(c)} onComplete={c => setCompletedCrop(c)}>
              <img
                ref={imgRef}
                src={image.imageUrl}
                alt={`Editing ${image.dishName}`}
                style={{
                  filter: `brightness(${brightness}%) contrast(${contrast}%)`,
                  maxHeight: '50vh',
                  objectFit: 'contain'
                }}
                crossOrigin="anonymous" 
              />
            </ReactCrop>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
            <div>
              <label htmlFor="brightness" className="block text-sm font-medium text-gray-300">Brightness: {brightness}%</label>
              <input id="brightness" type="range" min="50" max="200" value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-brand-primary" />
            </div>
            <div>
              <label htmlFor="contrast" className="block text-sm font-medium text-gray-300">Contrast: {contrast}%</label>
              <input id="contrast" type="range" min="50" max="200" value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-brand-primary" />
            </div>
          </div>
        </div>
        
        <div className="p-4 border-t border-gray-700 flex flex-col sm:flex-row justify-end space-y-2 sm:space-y-0 sm:space-x-3">
          <button onClick={handleShare} className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors">Share</button>
          <button onClick={handleDownload} className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors">Download</button>
          <button onClick={onClose} className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors">Cancel</button>
          <button onClick={handleSave} className="px-4 py-2 bg-gradient-to-r from-brand-primary to-brand-secondary text-white font-bold rounded-lg hover:opacity-90 transition-opacity">Save Changes</button>
        </div>
      </div>
    </div>
  );
};

export default ImageEditorModal;