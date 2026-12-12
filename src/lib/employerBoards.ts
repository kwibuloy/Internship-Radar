// The employer's own hiring page for companies that keep showing up on Himalayas, by their Himalayas name.
// Only add one after seeing the same jobs on both: a lookalike name would wrongly mark every job as closed.
export type Board = ["workable" | "lever" | "breezy" | "ashby" | "greenhouse", string];

export const EMPLOYER_BOARDS: Record<string, Board> = {
  "20four7va": ["breezy", "20four7va"],
  "assist-world": ["lever", "assist-world"],
  "blackbox-strategies": ["ashby", "blackbox-strategies"],
  "circle-of-greatness": ["breezy", "circle-of-greatness"],
  "daybook-group": ["breezy", "daybookgroup"],
  "finstrat-management": ["breezy", "finstrat-management"],
  "hire-overseas": ["workable", "hire-overseas"],
  "home-heart-florida": ["greenhouse", "homeheartflorida"],
  "hunt-st": ["workable", "hunt-st"],
  "museum-of-ice-cream": ["workable", "museumoficecream"],
  "remote-craft": ["breezy", "remote-craft"],
  "remote-raven": ["workable", "remote-raven"],
  "talentpop-com": ["ashby", "talentpop"],
  "twist-bioscience": ["greenhouse", "twistbioscience"],
  "virtual-assist": ["workable", "virtual-assist"],
  "virtual-construction-assistants": ["breezy", "virtual-construction-assistants"],
  "we-clone-you": ["workable", "wecloneyou"],
  "yokly-gives": ["breezy", "yokly"],
  doola: ["lever", "doola"],
  freedup: ["workable", "freedup"],
  huzzle: ["workable", "huzzle"],
  newsela: ["greenhouse", "newsela"],
  ourassistants: ["breezy", "ourassistants"],
  pavago: ["workable", "pavago"],
  place: ["greenhouse", "place"],
  quickteam: ["workable", "quickteam"],
  snappycx: ["breezy", "snappycx"],
  sourcefit: ["breezy", "sourcefit"],
};
