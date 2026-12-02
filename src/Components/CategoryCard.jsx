import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { resolveFloralImage } from '../Data/products';

export default function CategoryCard({ category }) {
  const [hasError, setHasError] = useState(false);
  const primarySrc = resolveFloralImage(category.image, category.name);
  const activeSrc = hasError ? resolveFloralImage('', category.name) : primarySrc;

  useEffect(() => {
    setHasError(false);
  }, [category.image]);

  return (
    <Link
      to={`/shop?category=${encodeURIComponent(category.name)}`}
      className="group relative flex flex-col overflow-hidden rounded-3xl border border-[#F0D6DF]/80 bg-[#FFF9F2] transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-[#D96C91]/10"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden">
        <img
          src={activeSrc}
          alt={category.name}
          loading="lazy"
          onError={() => setHasError(true)}
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-108"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#352A2A]/60 via-[#352A2A]/10 to-transparent" />
        <span className="absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#352A2A] shadow-sm transition-transform duration-300 group-hover:rotate-12 group-hover:bg-[#D96C91] group-hover:text-white">
          <ArrowUpRight className="h-4 w-4" />
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          <h3 className="font-display text-xl font-semibold text-[#352A2A] group-hover:text-[#D96C91] transition-colors">
            {category.name}
          </h3>
          <p className="mt-1 text-xs text-[#6E5B5B] line-clamp-2">{category.tagline}</p>
        </div>
      </div>
    </Link>
  );
}
