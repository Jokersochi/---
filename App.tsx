import React, { useState, useCallback } from 'react';
import { PhotoStyle, Dish, GeneratedImage } from './types';
import { parseMenu, generateFoodImage } from './services/geminiService';
import Header from './components/Header';
import MenuInput from './components/MenuInput';
import StyleSelector from './components/StyleSelector';
import ImageGallery from './components/ImageGallery';
import Loader from './components/Loader';
import ImageEditorModal from './components/ImageEditorModal';

const App: React.FC = () => {
  const [menuText, setMenuText] = useState('');
  const [selectedStyle, setSelectedStyle] = useState<PhotoStyle>(PhotoStyle.Modern);
  const [customStyle, setCustomStyle] = useState('');
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [editingImage, setEditingImage] = useState<GeneratedImage | null>(null);

  const handleGenerate = useCallback(async () => {
    if (!menuText.trim()) {
      setError('Please enter a menu to get started.');
      return;
    }
    if (selectedStyle === PhotoStyle.Custom && !customStyle.trim()) {
      setError('Please describe your custom style.');
      return;
    }
    setError(null);
    setWarning(null);
    setIsLoading(true);
    setGeneratedImages([]);

    try {
      setLoadingMessage('Parsing your menu...');
      const dishes: Dish[] = await parseMenu(menuText);
      if (dishes.length === 0) {
        throw new Error("No dishes could be parsed from your menu. Please check that it's a simple list of items with descriptions.");
      }

      setLoadingMessage(`Found ${dishes.length} dishes. Generating images...`);
      
      const styleToGenerate = selectedStyle === PhotoStyle.Custom ? customStyle : selectedStyle;
      
      const imagePromises = dishes.map(dish => 
        generateFoodImage(dish, styleToGenerate).then(imageUrl => ({
          id: crypto.randomUUID(),
          dishName: dish.name,
          imageUrl: imageUrl,
        }))
      );

      const settledImages = await Promise.allSettled(imagePromises);
      
      const successfulImages: GeneratedImage[] = [];
      const failedMessages: string[] = [];
      settledImages.forEach((result) => {
        if (result.status === 'fulfilled') {
          successfulImages.push(result.value);
        } else {
          const reason = result.reason as Error;
          failedMessages.push(reason.message || 'An unknown error occurred for an item.');
        }
      });
      
      setGeneratedImages(successfulImages);

      if (failedMessages.length > 0) {
          const uniqueMessages = [...new Set(failedMessages)];
          const warningMessage = `Some images couldn't be generated:\n• ${uniqueMessages.join('\n• ')}`;
          setWarning(warningMessage);
      }

      if (successfulImages.length === 0) {
        throw new Error("Could not generate any images. Please try a different menu or style, or check the notice above for details.");
      }

    } catch (err: any) {
      setError(err.message || 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  }, [menuText, selectedStyle, customStyle]);

  const handleUpdateImage = (updatedImage: GeneratedImage) => {
    setGeneratedImages(prevImages => 
      prevImages.map(img => img.id === updatedImage.id ? updatedImage : img)
    );
  };

  const handleShare = async (imageUrl: string, dishName: string) => {
    if (!navigator.share) {
      alert("Sharing is not supported on your browser. Please download the image to share it.");
      return;
    }

    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const file = new File([blob], `${dishName}.jpg`, { type: blob.type });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: dishName,
          text: `Check out this AI-generated photo of ${dishName}!`,
        });
      } else {
        throw new Error("Cannot share this file.");
      }
    } catch (error: any) {
      // Fail silently if the user cancels the share dialog
      if (error.name !== 'AbortError') {
        console.error('Share failed:', error);
        alert(`Sharing failed. Please try downloading the image instead.\nError: ${error.message}`);
      }
    }
  };

  return (
    <div className="min-h-screen bg-brand-dark text-brand-light font-sans">
      <div className="container mx-auto px-4 py-8 md:py-12">
        <Header />

        <main className="mt-8 md:mt-12">
          <div className="max-w-4xl mx-auto bg-gray-800/50 rounded-2xl shadow-2xl p-6 md:p-8 backdrop-blur-sm border border-gray-700">
            <div className="grid grid-cols-1 gap-8">
              <MenuInput value={menuText} onChange={setMenuText} />
              <StyleSelector
                selectedStyle={selectedStyle}
                onStyleChange={setSelectedStyle}
                customStyle={customStyle}
                onCustomStyleChange={setCustomStyle}
              />

              <div>
                <button
                  onClick={handleGenerate}
                  disabled={isLoading}
                  className="w-full bg-gradient-to-r from-brand-primary to-brand-secondary text-white font-bold py-3 px-6 rounded-lg shadow-lg hover:shadow-xl transition-all duration-300 ease-in-out transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:scale-100"
                >
                  {isLoading ? 'Generating...' : 'Generate Food Photos'}
                </button>
              </div>
            </div>
          </div>
          
          {error && (
            <div className="mt-8 max-w-4xl mx-auto text-left bg-red-900/50 border border-red-700 text-red-300 p-4 rounded-lg">
              <p className="font-bold mb-2">Error</p>
              <p className="whitespace-pre-line">{error}</p>
            </div>
          )}

          {warning && !error && !isLoading && (
            <div className="mt-8 max-w-4xl mx-auto text-left bg-yellow-900/50 border border-yellow-700 text-yellow-300 p-4 rounded-lg">
                <p className="font-bold mb-2">Notice</p>
                <p className="whitespace-pre-line">{warning}</p>
            </div>
          )}

          {isLoading ? (
            <Loader message={loadingMessage} />
          ) : (
            generatedImages.length > 0 && 
            <ImageGallery 
              images={generatedImages} 
              onImageClick={setEditingImage}
              onShare={handleShare}
            />
          )}

        </main>
        
        {editingImage && (
          <ImageEditorModal
            image={editingImage}
            onClose={() => setEditingImage(null)}
            onSave={handleUpdateImage}
            onShare={handleShare}
          />
        )}

      </div>
    </div>
  );
};

export default App;