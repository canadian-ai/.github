/** The hero's words in French, by their English text in crew.ts. A step that is missing here stays in English. */
export const FRENCH: Record<string, string> = {
  "One sheet of paper": "Une feuille de papier",
  "Crease the centre": "Marquer le pli central",
  "Corners to the centre": "Les coins vers le centre",
  "Edges to the centre": "Les bords vers le centre",
  "Fold in half": "Plier en deux",
  "Wings down": "Rabattre les ailes",
  "Let it fly": "Laisser voler",
  "Lay the keel": "Poser la quille",
  "Stand the ribs": "Dresser les membrures",
  "Plank the hull": "Border la coque",
  "Fit the decks": "Poser les ponts",
  "Step the masts": "Planter les mâts",
  "Hang the sails": "Accrocher les voiles",
  "Tie the rigging": "Nouer le gréement",
  "Ready to ship": "Prêt à partir",
  "Pause the robotic arms": "Arrêter les bras robotisés",
  "Play the robotic arms": "Animer les bras robotisés",
  "Two small robotic arms fold a sheet of paper into a plane and throw it, then build a three-masted model ship.": "Deux petits bras robotisés plient une feuille en avion et le lancent, puis construisent une maquette de trois-mâts.",
};
export const inFrench = (text: string) => FRENCH[text] ?? text;
