import { BRAND_NAME } from "@/components/brand/brand-logo";
import { StructureMark } from "@/components/brand/structure-mark";
import { useStructureLogo } from "@/hooks/use-structure-logo";
import { useTheme } from "@/hooks/use-theme";

export interface SidebarIdentityProps {
  /** Nom de la clinique ; la marque Saliha Health prend sa place s'il manque. */
  name?: string | null;
  logoPath?: string | null;
}

function IdentityText({ name }: { name?: string | null }) {
  return (
    <>
      <p className="line-clamp-2 text-balance break-words font-heading text-sm font-semibold leading-snug text-text">
        {name || BRAND_NAME}
      </p>
      {name && <p className="text-xs text-text-muted">{BRAND_NAME}</p>}
    </>
  );
}

/* Marge à droite : place du bouton « Fermer » dans le tiroir. */
function InitialsIdentity({ name }: { name?: string | null }) {
  return (
    <div className="relative flex items-center gap-2.5 pr-6 lg:pr-0">
      <StructureMark name={name} />
      <div className="min-w-0">
        <IdentityText name={name} />
      </div>
    </div>
  );
}

/**
 * Le logo est posé à même le menu, sans cadre, et en grand : beaucoup
 * contiennent un texte, illisible dans une simple pastille.
 */
function LogoIdentity({ name, logoPath }: { name?: string | null; logoPath: string }) {
  const { theme } = useTheme();
  const { data: logo, isError } = useStructureLogo(logoPath);

  if (isError) return <InitialsIdentity name={name} />;

  return (
    <div className="relative">
      <div className="mb-2.5 h-[72px] pr-8 lg:pr-0">
        {logo && <img src={logo[theme]} alt="" className="h-full max-w-full object-contain object-left" />}
      </div>
      <IdentityText name={name} />
    </div>
  );
}

/** En-tête du menu : la clinique d'abord, Saliha Health en second. */
export function SidebarIdentity({ name, logoPath }: SidebarIdentityProps) {
  return (
    <div className="glow-accent relative border-b border-border px-5 py-4">
      {logoPath ? <LogoIdentity name={name} logoPath={logoPath} /> : <InitialsIdentity name={name} />}
    </div>
  );
}
