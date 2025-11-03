import React from 'react';
import { GeneratedImage } from '../types';
import ImageCard from './ImageCard';

interface ImageGalleryProps {
  images: GeneratedImage[];
  onImageClick: (image: GeneratedImage) => void;
  onShare: (imageUrl: string, dishName: string) => void;
}

const ImageGallery: React.FC<ImageGalleryProps> = ({ images, onImageClick, onShare }) => {
  const handleDownload = (imageUrl: string, dishName: string) => {
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = `${dishName.replace(/\s+/g, '-')}-virtual-photo.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="mt-12">
      <h2 className="text-3xl font-bold text-center mb-8 text-white">Your Virtual Photoshoot</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {images.map((image) => (
          <ImageCard 
            key={image.id} 
            dishName={image.dishName} 
            imageUrl={image.imageUrl} 
            onClick={() => onImageClick(image)}
            onDownload={() => handleDownload(image.imageUrl, image.dishName)}
            onShare={() => onShare(image.imageUrl, image.dishName)}
          />
        ))}
      </div>
    </div>
  );
};

export default ImageGallery;