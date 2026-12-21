"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";

type Props = {
  src: string;
  poster: string;
  label: string;
  playLabel: string;
  pauseLabel: string;
  className?: string;
};

/**
 * Muted looping video that only downloads and plays while visible
 * (preload="none"), respects prefers-reduced-motion and has a pause control.
 */
export function VideoLoop({ src, poster, label, playLabel, pauseLabel, className }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [userPaused, setUserPaused] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !userPaused) {
          video.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
        } else {
          video.pause();
          setPlaying(false);
        }
      },
      { threshold: 0.35 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [userPaused]);

  const toggle = () => {
    const video = ref.current;
    if (!video) return;
    if (video.paused) {
      setUserPaused(false);
      video.play().then(() => setPlaying(true)).catch(() => undefined);
    } else {
      setUserPaused(true);
      video.pause();
      setPlaying(false);
    }
  };

  return (
    <div className={cn("group relative overflow-hidden", className)}>
      <video
        ref={ref}
        className="h-full w-full object-cover"
        poster={poster}
        muted
        loop
        playsInline
        preload="none"
        aria-label={label}
      >
        <source src={src} type="video/mp4" />
      </video>
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? pauseLabel : playLabel}
        className="absolute bottom-4 right-4 inline-flex h-11 w-11 items-center justify-center rounded-full bg-cream-50/85 text-olive-900 shadow-soft backdrop-blur transition hover:bg-white"
      >
        <Icon name={playing ? "pause" : "play"} size={18} />
      </button>
    </div>
  );
}
