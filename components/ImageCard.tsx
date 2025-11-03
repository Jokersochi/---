import React from 'react';

interface ImageCardProps {
  dishName: string;
  imageUrl: string;
  onClick: () => void;
  onDownload: () => void;
  onShare: () => void;
}

const ImageCard: React.FC<ImageCardProps> = ({ dishName, imageUrl, onClick, onDownload, onShare }) => {
  const handleDownloadClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDownload();
  };

  const handleShareClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onShare();
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      onClick();
    }
  };

  return (
    <div className="group relative bg-gray-800 rounded-xl overflow-hidden shadow-lg transform hover:scale-105 transition-transform duration-300 focus-within:ring-2 focus-within:ring-brand-primary">
      <div
        onClick={onClick}
        onKeyPress={handleKeyPress}
        role="button"
        tabIndex={0}
        aria-label={`Edit image of ${dishName}`}
        className="cursor-pointer"
      >
        <div className="aspect-w-4 aspect-h-3">
            <img
                src={imageUrl}
                alt={`AI-generated photo of ${dishName}`}
                className="w-full h-full object-cover"
            />
        </div>
        <div className="p-4">
          <h3 className="font-bold text-lg text-white truncate group-hover:text-brand-primary transition-colors">{dishName}</h3>
        </div>
      </div>
      
      <div className="absolute top-3 right-3 z-10 flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
        <button
          onClick={handleShareClick}
          className="bg-black/50 text-white p-2 rounded-full hover:bg-black/75 focus:opacity-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-brand-secondary"
          aria-label={`Share image of ${dishName}`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12s-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.368a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z" />
          </svg>
        </button>
        <button
          onClick={handleDownloadClick}
          className="bg-black/50 text-white p-2 rounded-full hover:bg-black/75 focus:opacity-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-brand-secondary"
          aria-label={`Download image of ${dishName}`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default ImageCard;