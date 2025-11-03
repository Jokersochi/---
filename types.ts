export interface Dish {
  name: string;
  description: string;
}

export enum PhotoStyle {
  Rustic = 'Rustic/Dark',
  Modern = 'Bright/Modern',
  Social = 'Social Media',
  Custom = 'Custom',
}

export interface GeneratedImage {
  id: string;
  dishName: string;
  imageUrl: string;
}