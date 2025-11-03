
import React from 'react';

interface MenuInputProps {
  value: string;
  onChange: (value: string) => void;
}

const MenuInput: React.FC<MenuInputProps> = ({ value, onChange }) => (
  <div>
    <label htmlFor="menu-input" className="block text-lg font-medium text-gray-300 mb-2">
      1. Paste Your Menu
    </label>
    <textarea
      id="menu-input"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      rows={10}
      placeholder="e.g.,&#10;Margherita Pizza - Fresh mozzarella, San Marzano tomatoes, basil.&#10;Spaghetti Carbonara - Pancetta, egg yolk, pecorino cheese."
      className="w-full p-4 bg-gray-900 border-2 border-gray-700 rounded-lg text-brand-light focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-colors duration-300"
    />
  </div>
);

export default MenuInput;
