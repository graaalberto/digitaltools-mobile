import { useCallback, useEffect, useState } from 'react';
import { getFavoriteToolSlugs, setFavoriteToolSlugs } from '@/services/storage';

export function useFavorites(userId: string | undefined) {
  const [favorites, setFavorites] = useState<string[]>([]);

  useEffect(() => {
    if (!userId) {
      setFavorites([]);
      return;
    }
    let active = true;
    getFavoriteToolSlugs(userId).then((slugs) => {
      if (active) setFavorites(slugs);
    });
    return () => {
      active = false;
    };
  }, [userId]);

  const toggleFavorite = useCallback(
    (slug: string) => {
      if (!userId) return;
      setFavorites((prev) => {
        const next = prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug];
        void setFavoriteToolSlugs(userId, next);
        return next;
      });
    },
    [userId],
  );

  const isFavorite = useCallback((slug: string) => favorites.includes(slug), [favorites]);

  return { favorites, toggleFavorite, isFavorite };
}
