// Type definition for a marketplace module
export interface Module {
  id: string;
  originalId?: string; // Original UUID from the API
  title: string;
  description: string;
  price: number;
  isFree: boolean; // New field for free/paid status
  category: string; // Kept for backward compatibility
  projectLink: string;
  categories?: { id: string; name: string }[]; // New field for multiple categories
  tags: string[];
  image: string;
}
