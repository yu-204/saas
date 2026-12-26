const fonts = {
  "dm-sans": "DM Sans Variable",
  inter: "Inter Variable",
  montserrat: "Montserrat Variable",
  playfair: "Playfair Display Variable",
  lora: "Lora Variable",
};
export const headingFonts = Object.keys(fonts) as (keyof typeof fonts)[];
type Branding = {
  logo_url?: string | null;
  brand_colour?: string | null;
  background_colour?: string | null;
  heading_font?: string | null;
};
const colour = (value: string | null | undefined, fallback: string) =>
  value && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const x = parseInt(hex.slice(i, i + 2), 16) / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a: string, b: string) {
  const x = luminance(a),
    y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
function ink(bg: string, preferred: string) {
  if (contrast(bg, preferred) >= 4.5) return preferred;
  return contrast(bg, "#ffffff") >= 4.5 ? "#ffffff" : "#000000";
}
export function buyerTheme(agency: Branding) {
  const accent = colour(agency.brand_colour, "#163D34");
  const page = colour(agency.background_colour, "#F8F8F5");
  const key = agency.heading_font;
  const font =
    key && Object.hasOwn(fonts, key)
      ? fonts[key as keyof typeof fonts]
      : fonts["dm-sans"];
  return {
    logo:
      agency.logo_url &&
      (/^\/media\/[a-f0-9-]{36}$/.test(agency.logo_url) ||
        /^\/logos\/[a-z0-9-]+\.(svg|png|webp)$/.test(agency.logo_url))
        ? agency.logo_url
        : null,
    variables: {
      "--accent": accent,
      "--on-accent": ink(accent, "#ffffff"),
      "--page": page,
      "--on-page": ink(page, "#202522"),
      "--page-heading": ink(page, accent),
      "--card-heading": ink("#ffffff", accent),
      "--font-heading": `"${font}", Arial, sans-serif`,
    },
  };
}
