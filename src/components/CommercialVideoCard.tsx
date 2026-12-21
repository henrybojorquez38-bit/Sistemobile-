const COMMERCIAL_VIDEO_WEBM = "/assets/aistudio/commercial_sxcaneri_silent.webm";
const COMMERCIAL_VIDEO_MP4 = "/assets/aistudio/commercial_sxcaneri_silent.mp4";

interface CommercialVideoCardProps {
  compact?: boolean;
}

export function CommercialVideoCard({ compact: _compact = false }: CommercialVideoCardProps) {
  return (
    <div className="flex justify-center">
      <video
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        aria-label="Video comercial silencioso"
        className="w-[130px] sm:w-[140px] aspect-[9/16] rounded-xl object-cover bg-black block shadow-md"
      >
        <source src={COMMERCIAL_VIDEO_WEBM} type="video/webm" />
        <source src={COMMERCIAL_VIDEO_MP4} type="video/mp4" />
      </video>
    </div>
  );
}
