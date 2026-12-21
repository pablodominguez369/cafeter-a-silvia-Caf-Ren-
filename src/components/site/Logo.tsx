import Image from "next/image";
import { brand } from "@/config/brand";
import { cn } from "@/lib/cn";

type Props = { variant?: "mark" | "full"; className?: string; alt: string; priority?: boolean };

/**
 * Renders the ORIGINAL Café René logo (never redesigned).
 * Files live in /public/brand — see src/config/brand.ts.
 */
export function Logo({ variant = "mark", className, alt, priority }: Props) {
  const asset = variant === "mark" ? brand.logoMark : brand.logoFull;
  return (
    <Image
      src={asset.src}
      width={asset.width}
      height={asset.height}
      alt={alt}
      priority={priority}
      className={cn("w-auto object-contain", className)}
    />
  );
}
