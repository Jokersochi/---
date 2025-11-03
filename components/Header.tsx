
import React from 'react';

const Header: React.FC = () => (
  <header className="text-center">
    <h1 className="text-4xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-brand-primary to-brand-secondary">
      Virtual Food Photographer
    </h1>
    <p className="mt-3 text-lg md:text-xl text-gray-400 max-w-2xl mx-auto">
      Turn your menu into a masterpiece. AI-powered photography for every dish on your menu.
    </p>
  </header>
);

export default Header;
