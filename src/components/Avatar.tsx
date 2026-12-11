import React from "react";
import { cn } from "@/lib/utils";

export interface AvatarProps {
  photo?: string;
  initials: string;
  name: string;
  className?: string;
}

/** Profile photo when set, otherwise the initials on the brand colour. */
export function Avatar({ photo, initials, name, className }: AvatarProps) {
  return (
    <span
      className={cn(
        "rounded-full overflow-hidden bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary inline-flex items-center justify-center shrink-0 font-label",
        className
      )}
    >
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt={`${name} profile photo`} className="w-full h-full object-cover" />
      ) : (
        <span aria-hidden="true">{initials}</span>
      )}
    </span>
  );
}
