
import React from 'react';
import { PhotoStyle } from '../types';

interface StyleSelectorProps {
  selectedStyle: PhotoStyle;
  onStyleChange: (style: PhotoStyle) => void;
  customStyle: string;
  onCustomStyleChange: (value: string) => void;
}

const styles = [
  { 
    name: PhotoStyle.Modern, 
    description: "Bright, clean, and minimalist",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l4 4m0 0l-4 4m4-4H8m4 10l4-4m0 0l-4-4m4 4H8" />
      </svg>
    )
  },
  { 
    name: PhotoStyle.Rustic, 
    description: "Dark, moody, and dramatic",
    icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
        </svg>
    )
  },
  { 
    name: PhotoStyle.Social, 
    description: "Vibrant, top-down, and eye-catching",
    icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
    )
  },
  { 
    name: PhotoStyle.Custom, 
    description: "Describe your own unique vision",
    icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.536L15.232 5.232z" />
        </svg>
    )
  }
];

const StyleSelector: React.FC<StyleSelectorProps> = ({ selectedStyle, onStyleChange, customStyle, onCustomStyleChange }) => (
  <div>
    <label className="block text-lg font-medium text-gray-300 mb-3">
      2. Choose an Aesthetic
    </label>
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {styles.map((style) => (
        <button
          key={style.name}
          onClick={() => onStyleChange(style.name)}
          className={`p-4 rounded-lg border-2 text-left transition-all duration-300 ease-in-out transform hover:-translate-y-1 ${
            selectedStyle === style.name
              ? 'bg-brand-secondary/20 border-brand-secondary'
              : 'bg-gray-900 border-gray-700 hover:border-gray-500'
          }`}
        >
          <div className="flex items-center space-x-4">
            <div className={`p-2 rounded-full ${ selectedStyle === style.name ? 'text-white' : 'text-gray-400' }`}>
              {style.icon}
            </div>
            <div>
              <p className="font-semibold text-white">{style.name}</p>
              <p className="text-sm text-gray-400">{style.description}</p>
            </div>
          </div>
        </button>
      ))}
    </div>
    {selectedStyle === PhotoStyle.Custom && (
      <div className="mt-4">
        <label htmlFor="custom-style-input" className="block text-sm font-medium text-gray-400 mb-2">
          Describe your custom style:
        </label>
        <textarea
          id="custom-style-input"
          value={customStyle}
          onChange={(e) => onCustomStyleChange(e.target.value)}
          rows={3}
          placeholder="e.g., 80s diner aesthetic, neon lights, close-up with steam..."
          className="w-full p-3 bg-gray-900 border-2 border-gray-700 rounded-lg text-brand-light focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-colors duration-300"
        />
      </div>
    )}
  </div>
);

export default StyleSelector;
