export type Brand = {
  domain: string;
  name: string;
  shortName: string;
  accent: string;
  accentDark: string;
  tint: string;
  tagline: string;
  headline: string;
  description: string;
  label: string;
  navigation: { label: string; href: string }[];
};

export const brands: Brand[] = [
  {
    domain: "coursdenat.fr",
    name: "Cours de Nat'",
    shortName: "cours de nat'",
    accent: "#147b86",
    accentDark: "#07545e",
    tint: "#e5f4f2",
    tagline: "Le plaisir de nager, tout simplement.",
    headline: "L'eau est à tout le monde.",
    description:
      "Des cours de natation pensés pour vous, à votre rythme. On se retrouve dans l'eau ?",
    label: "ÉCOLE DE NATATION",
    navigation: [
      { label: "Nos cours", href: "#cours" },
      { label: "Notre approche", href: "#approche" },
      { label: "Contact", href: "#contact" },
    ],
  },
  {
    domain: "lespetitscanards.fr",
    name: "Les Petits Canards",
    shortName: "les petits canards",
    accent: "#d28a3f",
    accentDark: "#75461c",
    tint: "#fff2df",
    tagline: "Les premières brasses ont tout d'une aventure.",
    headline: "Petits nageurs, grands moments.",
    description:
      "Un accompagnement tout doux pour apprivoiser l'eau et s'épanouir dans ses premières brasses.",
    label: "NATATION POUR PETITS",
    navigation: [
      { label: "Les cours", href: "#cours" },
      { label: "Notre approche", href: "#approche" },
      { label: "Contact", href: "#contact" },
    ],
  },
  {
    domain: "ladyswim.fr",
    name: "LadySwim",
    shortName: "lady swim",
    accent: "#a25875",
    accentDark: "#633149",
    tint: "#f8eaf0",
    tagline: "Prenez votre temps. Prenez confiance.",
    headline: "À chacune son rythme.",
    description:
      "Un espace bienveillant pour se sentir à l'aise dans l'eau, progresser et savourer chaque longueur.",
    label: "NATATION AU FÉMININ",
    navigation: [
      { label: "Nos cours", href: "#cours" },
      { label: "Notre approche", href: "#approche" },
      { label: "Contact", href: "#contact" },
    ],
  },
  {
    domain: "activeswim.fr",
    name: "ActiveSwim",
    shortName: "active swim",
    accent: "#407b54",
    accentDark: "#254f35",
    tint: "#e9f2e9",
    tagline: "Bougez. Respirez. Recommencez.",
    headline: "Faites de l'eau votre terrain.",
    description:
      "Des cours pour se dépasser en douceur, gagner en aisance et trouver son propre mouvement.",
    label: "NATATION & BIEN-ÊTRE",
    navigation: [
      { label: "Nos cours", href: "#cours" },
      { label: "Notre approche", href: "#approche" },
      { label: "Contact", href: "#contact" },
    ],
  },
];

export function getBrandForHost(host?: string | null): Brand {
  const hostname = (host ?? "").split(":")[0].toLowerCase().replace(/^www\./, "");
  return brands.find((brand) => brand.domain === hostname) ?? brands[0];
}
