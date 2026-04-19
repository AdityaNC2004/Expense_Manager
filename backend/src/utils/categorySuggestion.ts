const categoryKeywords: Record<string, string[]> = {
  Food: ['pizza', 'burger', 'cafe', 'coffee', 'restaurant', 'lunch', 'dinner', 'groceries', 'swiggy', 'zomato'],
  Travel: ['uber', 'ola', 'flight', 'fuel', 'gas', 'taxi', 'train', 'bus', 'metro', 'parking'],
  Bills: ['rent', 'electricity', 'water', 'internet', 'wifi', 'phone', 'subscription', 'insurance', 'bill'],
  Shopping: ['amazon', 'flipkart', 'mall', 'clothes', 'shopping', 'shoes', 'gift'],
  Entertainment: ['movie', 'netflix', 'spotify', 'game', 'concert', 'theatre', 'party'],
  Health: ['pharmacy', 'doctor', 'hospital', 'medicine', 'gym', 'health'],
};

export const suggestCategory = (notes?: string | null) => {
  if (!notes) {
    return 'Other';
  }

  const normalized = notes.toLowerCase();

  for (const [category, keywords] of Object.entries(categoryKeywords)) {
    if (keywords.some((keyword) => normalized.includes(keyword))) {
      return category;
    }
  }

  return 'Other';
};
