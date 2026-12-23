import {
  Armchair,
  Ban,
  BatteryMedium,
  Briefcase,
  CalendarDays,
  Camera,
  Car,
  CircleCheck,
  CircleHelp,
  ClipboardList,
  CloudFog,
  Cog,
  CreditCard,
  Crown,
  Disc3,
  Droplet,
  Eye,
  Flag,
  Flame,
  Fuel,
  Hammer,
  Hand,
  Handshake,
  Heart,
  House,
  Key,
  Lock,
  Megaphone,
  MessagesSquare,
  Music,
  Bolt,
  OctagonX,
  Palette,
  PenLine,
  Plug,
  PoundSterling,
  Receipt,
  Search,
  Shield,
  Shirt,
  Siren,
  Smartphone,
  Snail,
  Sparkles,
  SprayCan,
  Tag,
  Target,
  Thermometer,
  ThumbsDown,
  ThumbsUp,
  Trees,
  TriangleAlert,
  Trophy,
  Truck,
  Users,
  Volume2,
  Wind,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";

/**
 * Turns the emoji kept in older data lists (problem areas, badges, categories…)
 * into a clean line icon, so the app looks native rather than like a web page
 * full of emoji. Coloured-circle emoji (fluid colours) become solid dots.
 */
const ICONS: Record<string, LucideIcon> = {
  "⚙": Cog,
  "⚠": TriangleAlert,
  "⚡": Zap,
  "⛔": Ban,
  "⛽": Fuel,
  "✅": CircleCheck,
  "✋": Hand,
  "✍": PenLine,
  "✨": Sparkles,
  "❓": CircleHelp,
  "❤": Heart,
  "🌡": Thermometer,
  "🌫": CloudFog,
  "🌲": Trees,
  "🎨": Palette,
  "🎯": Target,
  "🎵": Music,
  "🏁": Flag,
  "🏆": Trophy,
  "🏠": House,
  "🏷": Tag,
  "🐝": Volume2,
  "🐢": Snail,
  "👀": Eye,
  "👃": Wind,
  "👍": ThumbsUp,
  "👎": ThumbsDown,
  "👑": Crown,
  "👕": Shirt,
  "💧": Droplet,
  "💨": Wind,
  "👥": Users,
  "💳": CreditCard,
  "💷": PoundSterling,
  "💺": Armchair,
  "💼": Briefcase,
  "📅": CalendarDays,
  "🗓": CalendarDays,
  "📋": ClipboardList,
  "📝": PenLine,
  "📢": Megaphone,
  "📣": Megaphone,
  "📱": Smartphone,
  "📸": Camera,
  "🔊": Volume2,
  "🔋": BatteryMedium,
  "🔌": Plug,
  "🔎": Search,
  "🔑": Key,
  "🔒": Lock,
  "🔥": Flame,
  "🔧": Wrench,
  "🔨": Hammer,
  "🔩": Bolt,
  "🗣": MessagesSquare,
  "🚗": Car,
  "🚘": Car,
  "🚛": Truck,
  "🚨": Siren,
  "🛑": OctagonX,
  "🛞": Disc3,
  "🛡": Shield,
  "🛢": Droplet,
  "🤝": Handshake,
  "🤷": CircleHelp,
  "🥫": SprayCan,
  "🧽": SprayCan,
  "🧾": Receipt,
};

const DOTS: Record<string, string> = {
  "🔴": "bg-red-500",
  "🔵": "bg-sky-500",
  "🟢": "bg-emerald-500",
  "🟤": "bg-amber-800",
  "🟧": "bg-orange-500",
};

export function EmojiIcon({
  emoji,
  className = "size-[1.1em]",
}: {
  emoji?: string | null;
  className?: string;
}) {
  if (!emoji) return null;
  const key = emoji.replace(/️/g, "").trim();
  const dot = DOTS[key];
  if (dot) {
    return (
      <span
        aria-hidden
        className={`inline-block shrink-0 rounded-full ring-1 ring-black/10 ${dot} ${className}`}
      />
    );
  }
  const Icon = ICONS[key];
  if (!Icon) return null;
  return <Icon aria-hidden className={`inline-block shrink-0 ${className}`} strokeWidth={2} />;
}
