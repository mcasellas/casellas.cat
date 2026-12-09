// Generat per scripts/photo-keywords.ts.
declare module 'virtual:photo-keywords' {
  const keywords: Record<string, string>;
  export default keywords;
}

// Generat per scripts/recent-photos.ts.
declare module 'virtual:recent-photos' {
  const photos: { category: string; subcategory?: string; filename: string; date: string }[];
  export default photos;
}
