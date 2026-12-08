// Portada d'una categoria o subcategoria de fotos: la imatge neta i, a sota,
// el nom i el nombre de fotos. Es posa dins d'un <Link>.
export const AlbumCard = ({ thumb, label, count, aspect }: { thumb?: string; label: string; count: number; aspect: string }) => (
  <div className="group">
    <div className={`relative bg-[#161616] overflow-hidden ${aspect}`}>
      {thumb && (
        <img
          src={thumb}
          alt={label}
          loading="lazy"
          className="absolute inset-0 w-full h-full object-cover opacity-80 transition-all duration-700 ease-in-out group-hover:opacity-100 group-hover:scale-105"
        />
      )}
    </div>
    <div className="mt-3 flex items-baseline justify-between gap-3">
      <h2 className="font-light text-2xl md:text-3xl text-white transition-colors group-hover:text-[#FFCC00] group-hover:italic group-active:text-[#FFCC00]">
        {label}
      </h2>
      <span className="text-sm text-[#aaa] tabular-nums">{count}</span>
    </div>
  </div>
);

export const AlbumCardSkeleton = ({ aspect }: { aspect: string }) => (
  <div>
    <div className={`bg-[#161616] ${aspect}`} />
    <div className="mt-3 h-7 w-1/3 bg-[#161616]" />
  </div>
);
