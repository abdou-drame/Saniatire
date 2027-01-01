import { useState } from "react";
import { BrandMark } from "@/components/brand/brand-logo";
import { structureInitials, structureLogoUrl } from "@/lib/structure-identity";
import { cn } from "@/lib/utils";

export interface StructureMarkProps {
  name?: string | null;
  logoPath?: string | null;
  className?: string;
}

/**
 * Signe de la clinique : son logo, sinon ses initiales. Un logo illisible
 * (fichier perdu, réseau) laisse aussi place aux initiales, jamais à une
 * image cassée. Décoratif : le nom est toujours écrit à côté.
 */
export function StructureMark({ name, logoPath, className }: StructureMarkProps) {
  const url = structureLogoUrl(logoPath);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  if (url && url !== failedUrl) {
    // Fond blanc dans les deux thèmes : les logos sont dessinés pour du papier.
    return (
      <span className={cn("inline-flex h-11 shrink-0 items-center rounded-lg border border-border bg-white p-1", className)}>
        <img
          src={url}
          alt=""
          onError={() => setFailedUrl(url)}
          className="h-full w-auto min-w-8 max-w-16 object-contain"
        />
      </span>
    );
  }

  const initials = name ? structureInitials(name) : "";
  if (!initials) return <BrandMark className={className} />;

  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent3-dark font-heading text-sm font-semibold text-white",
        className,
      )}
    >
      {initials}
    </span>
  );
}
