import {
  BrickWall, Building2, Calculator, Droplets, Fan, Flame, Hammer, HardHat, House,
  LayoutGrid, PaintRoller, Ruler, Sofa, Wrench, Zap, type LucideIcon,
} from "lucide-react";

// One consistent set of line icons for the trades (no emoji).
const ICONS: Record<string, LucideIcon> = {
  plumber: Droplets,
  electrician: Zap,
  mason: BrickWall,
  carpenter: Hammer,
  welder: Flame,
  painter: PaintRoller,
  tiler: LayoutGrid,
  roofer: House,
  "hvac-technician": Fan,
  architect: Ruler,
  engineer: HardHat,
  "quantity-surveyor": Calculator,
  "interior-worker": Sofa,
  "general-contractor": Building2,
};

export function TradeIcon({ slug, size = 20, className }: { slug: string; size?: number; className?: string }) {
  const Icon = ICONS[slug] ?? Wrench;
  return <Icon size={size} strokeWidth={1.75} className={className} aria-hidden="true" />;
}
