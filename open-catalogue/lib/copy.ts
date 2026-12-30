import type { Kind, Lang, Status, Text } from "./catalogue";

/** Where each page lives in each language. */
export const paths = {
  home: { en: "/", fr: "/fr" },
  project: (slug: string): Text => ({ en: `/projects/${slug}`, fr: `/fr/projets/${slug}` }),
};

export const kinds: Record<Kind, { title: Text; one: Text; about: Text }> = {
  standalone: {
    title: { en: "Standalone projects", fr: "Projets autonomes" },
    one: { en: "Standalone project", fr: "Projet autonome" },
    about: { en: "Complete tools, each in a repository of its own.", fr: "Des outils complets, chacun dans son propre dépôt." },
  },
  package: {
    title: { en: "Packages", fr: "Paquets" },
    one: { en: "Package", fr: "Paquet" },
    about: { en: "Small TypeScript packages from one shared repository. Nothing else to install.", fr: "De petits paquets TypeScript issus d’un même dépôt. Rien d’autre à installer." },
  },
  experiment: {
    title: { en: "Experiments", fr: "Expériences" },
    one: { en: "Experiment", fr: "Expérience" },
    about: { en: "Early ideas. They may change a lot, or stop.", fr: "Des idées en chantier. Elles peuvent beaucoup changer, ou s’arrêter." },
  },
};

export const statuses: Record<Status, { label: Text; about: Text }> = {
  available: {
    label: { en: "Available", fr: "Disponible" },
    about: { en: "The source is public. You can read it and run it today.", fr: "Le code est public. Vous pouvez le lire et le lancer dès aujourd’hui." },
  },
  "in-review": {
    label: { en: "In review", fr: "En révision" },
    about: { en: "It works and has tests. The source is not public yet: we check each project before we share it.", fr: "Le projet fonctionne et il a des tests. Son code n’est pas encore public : nous vérifions chaque projet avant de le partager." },
  },
  planned: {
    label: { en: "Planned", fr: "Prévu" },
    about: { en: "We plan to share the source. There is no date yet.", fr: "Nous prévoyons partager le code. Aucune date n’est fixée." },
  },
};

const en = {
  title: "Canadian AI Open — Open tools for everyone",
  description: "Tools, packages and experiments that Canadian AI shares: what each one is for, whether you can use it today, and where to find it.",
  skip: "Skip to projects",
  home: "Canadian AI Open home",
  navigation: "Main navigation",
  projects: "Projects",
  github: "Canadian AI on GitHub",
  other: "Français",
  headline: ["Open tools.", "Practical research."],
  intro: "Software we share, tools we use, and what we’re building next. Take it, change it, host it yourself.",
  explore: "Explore projects",
  viewGithub: "View GitHub",
  shared: "Built to be shared.",
  available: "Available",
  coming: "On the way",
  search: "Search projects",
  clear: "Clear search",
  filter: "Filter by status",
  all: "All",
  count: (n: number) => (n === 1 ? "1 project" : `${n} projects`),
  none: "No matching projects",
  noneHint: "Try another word, or show everything.",
  reset: "Show everything",
  source: "Source",
  demo: "Try it",
  docs: "Documentation",
  noLicence: "No licence yet",
  licence: "Licence",
  licenceLater: "Announced when the source is shared",
  licenceMissing: "None yet. You can read the code, but you may not reuse it until a licence is added.",
  status: "Status",
  stack: "Built with",
  updated: "Last update",
  updatedNone: "Not started",
  back: "All projects",
  useWhen: "What it is for",
  install: "Install",
  clone: "Get the source",
  copy: "Copy",
  copied: "Copied",
  more: "See also",
  company: "Company",
  brand: "Brand",
  data: "Catalogue data (JSON)",
  checked: "Statuses, licences and links last checked on",
};

const fr: typeof en = {
  title: "Canadian AI Open — Des outils libres pour tout le monde",
  description: "Les outils, paquets et expériences que Canadian AI partage : à quoi sert chacun, si vous pouvez l’utiliser aujourd’hui et où le trouver.",
  skip: "Aller aux projets",
  home: "Accueil de Canadian AI Open",
  navigation: "Navigation principale",
  projects: "Projets",
  github: "Canadian AI sur GitHub",
  other: "English",
  headline: ["Outils libres.", "Recherche pratique."],
  intro: "Les logiciels que nous partageons, les outils que nous utilisons et ce que nous construisons ensuite. Prenez-les, modifiez-les, hébergez-les vous-même.",
  explore: "Voir les projets",
  viewGithub: "Voir GitHub",
  shared: "Faits pour être partagés.",
  available: "Disponibles",
  coming: "À venir",
  search: "Chercher un projet",
  clear: "Effacer la recherche",
  filter: "Filtrer par état",
  all: "Tous",
  count: (n) => (n < 2 ? `${n} projet` : `${n} projets`),
  none: "Aucun projet trouvé",
  noneHint: "Essayez un autre mot, ou affichez tout.",
  reset: "Tout afficher",
  source: "Code source",
  demo: "Essayer",
  docs: "Documentation",
  noLicence: "Sans licence",
  licence: "Licence",
  licenceLater: "Annoncée quand le code sera partagé",
  licenceMissing: "Aucune pour l’instant. Vous pouvez lire le code, mais pas le réutiliser tant qu’une licence n’est pas ajoutée.",
  status: "État",
  stack: "Construit avec",
  updated: "Dernière mise à jour",
  updatedNone: "Pas commencé",
  back: "Tous les projets",
  useWhen: "À quoi ça sert",
  install: "Installer",
  clone: "Obtenir le code",
  copy: "Copier",
  copied: "Copié",
  more: "Voir aussi",
  company: "Entreprise",
  brand: "Marque",
  data: "Données du catalogue (JSON)",
  checked: "États, licences et liens vérifiés le",
};

export const copy: Record<Lang, typeof en> = { en, fr };
export type Copy = typeof en;
export const localeOf = (lang: Lang) => (lang === "fr" ? "fr-CA" : "en-CA");
export const day = (date: string, lang: Lang) => new Intl.DateTimeFormat(localeOf(lang), { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
