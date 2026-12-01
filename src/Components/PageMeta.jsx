import { useEffect } from 'react';

export function usePageTitle(title, description) {
  useEffect(() => {
    const fullTitle = title
      ? `${title} | ART SWARAJ FLOWERS SHOP`
      : 'ART SWARAJ FLOWERS SHOP | Luxury Floral Atelier & Bouquets';
    document.title = fullTitle;

    if (description) {
      let meta = document.querySelector('meta[name="description"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.name = 'description';
        document.head.appendChild(meta);
      }
      meta.content = description;
    }
  }, [title, description]);
}
