import { GoogleGenAI, Type } from "@google/genai";
import { Dish, PhotoStyle } from '../types';

if (!process.env.API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const getStylePromptSuffix = (style: string): string => {
  switch (style) {
    case PhotoStyle.Rustic:
      return "dark moody food photography, rustic wooden table, dramatic lighting, cinematic, professional food photography, appetizing, high detail";
    case PhotoStyle.Modern:
      return "bright and airy food photography, minimalist white marble background, clean, modern, natural light, professional food photography, appetizing, high detail";
    case PhotoStyle.Social:
      return "top-down flat lay food photography, vibrant colors, popular on instagram, delicious, professional food photography, on a colorful plate, appetizing, high detail";
    default:
      return `${style}, professional food photography, appetizing, high detail`;
  }
};

export const parseMenu = async (menuText: string): Promise<Dish[]> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Parse the following restaurant menu text and extract a list of dishes with their name and description. Ignore categories, prices, and any text that isn't a dish. Menu: """${menuText}"""`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: {
                type: Type.STRING,
                description: 'The name of the dish.',
              },
              description: {
                type: Type.STRING,
                description: 'A brief description of the dish.',
              },
            },
            required: ['name', 'description'],
          },
        },
      },
    });

    const jsonString = response.text.trim();
    let dishes;
    try {
        dishes = JSON.parse(jsonString);
    } catch (e) {
        console.error("Failed to parse JSON from Gemini:", jsonString, e);
        throw new Error("The AI couldn't structure the menu. Please ensure your menu is a simple list of dishes and descriptions, then try again.");
    }
    
    if (!Array.isArray(dishes)) {
        console.error("Parsed menu is not an array:", dishes);
        throw new Error("The AI returned an unexpected format. Please ensure your menu is a clear list of items.");
    }
    return dishes.filter(d => d.name && d.description);
  } catch (error: any) {
    console.error("Error parsing menu:", error);
    if (error.message.includes("structure") || error.message.includes("unexpected format")) {
        throw error; // Re-throw custom, more specific errors
    }
    // This will catch API call errors (e.g., network, API key, safety)
    throw new Error("Failed to communicate with the AI for menu parsing. Please check your network connection and try again.");
  }
};

export const generateFoodImage = async (dish: Dish, style: string): Promise<string> => {
    try {
        const styleSuffix = getStylePromptSuffix(style);
        const prompt = `A single plate of ${dish.name}, ${dish.description}. ${styleSuffix}`;
        
        const response = await ai.models.generateImages({
            model: 'imagen-4.0-generate-001',
            prompt: prompt,
            config: {
                numberOfImages: 1,
                outputMimeType: 'image/jpeg',
                aspectRatio: '4:3',
            },
        });

        if (response.generatedImages && response.generatedImages.length > 0) {
            const base64ImageBytes = response.generatedImages[0].image.imageBytes;
            return `data:image/jpeg;base64,${base64ImageBytes}`;
        } else {
            throw new Error(`The AI did not return an image for "${dish.name}". The dish might be too abstract.`);
        }
    } catch (error: any) {
        console.error(`Error generating image for ${dish.name}:`, error);
        if (error.message && error.message.toLowerCase().includes('safety')) {
            throw new Error(`Image for "${dish.name}" was blocked for safety reasons. Try a different dish description.`);
        }
        if (error.message.includes('did not return an image')) {
            throw error;
        }
        throw new Error(`Could not generate an image for "${dish.name}" due to a network or API issue.`);
    }
};
