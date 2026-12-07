import { FillupoWordmark } from './FillupoWordmark';

export const BrandEmblem3D = ({
  size = 'md',
  layout = 'row',
  subtitle = 'Trusted by India',
  onClick,
}: {
  size?: 'sm' | 'md' | 'lg';
  layout?: 'row' | 'col';
  subtitle?: string;
  onClick?: () => void;
}) => {
  const isCol = layout === 'col';
  const markClass = size === 'sm' ? 'w-8 h-8 sm:w-10 sm:h-10' : size === 'md' ? 'w-10 h-10 sm:w-12 sm:h-12' : 'w-16 h-16 sm:w-20 sm:h-20';
  const illupTextClass = size === 'sm' ? 'text-xs sm:text-sm' : size === 'md' ? 'text-sm sm:text-lg' : 'text-xl sm:text-2xl';
  const subtitleClass = size === 'sm' ? 'text-[9px]' : size === 'lg' ? 'text-xs' : 'text-[10px]';
  const isBrandTagline = subtitle === 'Trusted by India';

  return (
    <div
      onClick={onClick}
      className={`flex flex-col ${isCol ? 'items-center text-center gap-2' : 'items-start gap-1'} ${onClick ? 'cursor-pointer' : ''} group select-none`}
    >
      <div className="flex items-center gap-1.5">
        <img src="/icon-512.png" alt="" className={`${markClass} shrink-0 object-contain`} />
        <FillupoWordmark className={`${illupTextClass} leading-none font-black tracking-[0.12em] text-white font-['Poppins',sans-serif]`} />
      </div>
      {subtitle && (
        <p
          className={
            isBrandTagline
              ? `rounded-full bg-[#f58220] px-3 py-1 ${subtitleClass} font-black uppercase tracking-wide text-white`
              : `${subtitleClass} text-cyan-400/90 font-mono tracking-widest uppercase font-bold`
          }
        >
          {subtitle}
        </p>
      )}
    </div>
  );
};
