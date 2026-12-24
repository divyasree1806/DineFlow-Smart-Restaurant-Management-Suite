import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

/**
 * Reusable HTML5 ambient background video component.
 * - Uses autoPlay, muted, loop, playsInline, object-cover
 * - Respects prefers-reduced-motion accessibility preference
 * - Supports lazy loading for below-the-fold sections
 * - Gracefully falls back to an animated Ken Burns photograph when the MP4 is missing or fails
 */
function AmbientVideoBackground({
  src,
  fallbackImage,
  alt = "",
  lazy = false,
  overlayClassName = "bg-gradient-to-b from-charcoal-950/85 via-charcoal-950/65 to-charcoal-950/90",
  subtleZoom = true,
  className = "",
}) {
  const containerRef = useRef(null);
  const [shouldLoadVideo, setShouldLoadVideo] = useState(!lazy);
  const [videoFailed, setVideoFailed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = (e) => setReducedMotion(e.matches);
    if (mq.addEventListener) mq.addEventListener("change", handler);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", handler);
    };
  }, []);

  useEffect(() => {
    if (!lazy || shouldLoadVideo || !containerRef.current) return undefined;
    if (typeof IntersectionObserver === "undefined") {
      setShouldLoadVideo(true);
      return undefined;
    }

    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoadVideo(true);
          obs.disconnect();
        }
      },
      { rootMargin: "150px" }
    );
    obs.observe(containerRef.current);
    return () => obs.disconnect();
  }, [lazy, shouldLoadVideo]);

  const showVideo = Boolean(src) && shouldLoadVideo && !videoFailed && !reducedMotion;

  return (
    <div
      ref={containerRef}
      className={`absolute inset-0 overflow-hidden pointer-events-none select-none ${className}`}
      aria-hidden="true"
    >
      {showVideo ? (
        <video
          className="w-full h-full object-cover scale-[1.03]"
          autoPlay
          muted
          loop
          playsInline
          preload={lazy ? "none" : "auto"}
          poster={fallbackImage}
          onError={() => setVideoFailed(true)}
        >
          <source src={src} type="video/mp4" onError={() => setVideoFailed(true)} />
        </video>
      ) : reducedMotion || !subtleZoom ? (
        <img
          src={fallbackImage}
          alt={alt}
          className="w-full h-full object-cover"
          loading={lazy ? "lazy" : "eager"}
        />
      ) : (
        <motion.img
          src={fallbackImage}
          alt={alt}
          className="w-full h-full object-cover"
          initial={{ scale: 1.04 }}
          animate={{ scale: 1.12 }}
          transition={{
            duration: 20,
            repeat: Infinity,
            repeatType: "reverse",
            ease: "easeInOut",
          }}
        />
      )}

      {/* Readability overlay */}
      <div className={`absolute inset-0 ${overlayClassName}`} />
    </div>
  );
}

export default AmbientVideoBackground;
