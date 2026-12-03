// Programs that are not open right now but usually open for summer 2027. The site shows these
// so you know when to check. Facts come from each program's previous postings (checked Nov 2026).
export type WatchItem = {
  company: string;
  program: string;
  where: string;
  usuallyOpens: string;
  lastCycle: string;
  why: string;
  link: string;
  hq: string;
};

export const watchlist: WatchItem[] = [
  {
    company: "Thinking Machines Data Science",
    program: "Summer internship: ML & GenAI Engineering, Data Engineering and Software Engineering tracks",
    where: "Hybrid in Taguig (remote option outside Metro Manila)",
    usuallyOpens: "Around Feb–Mar; the 2026 deadline was Apr 5",
    lastCycle: "2026: 10-week paid internship from Jun 8; for 3rd-year students and up",
    why: "One of the Philippines' best-known AI consultancies, and the closest fit to your AI focus.",
    link: "https://thinkingmachin.es/careers",
    hq: "Philippines (also Thailand, Singapore)",
  },
  {
    company: "Stratpoint Technologies",
    program: "Intern (Web/Cloud/Data) and AI Intern (Labs)",
    where: "Mandaluyong, partly remote",
    usuallyOpens: "Around Apr–May (2026 open house was May 26)",
    lastCycle: "2026: Jun 15 – Aug 28, PHP 455/day allowance for 400 hours",
    why: "Filipino software and AI firm; its AI Labs interns work with AI engineers and data scientists.",
    link: "https://stratpoint.hire.trakstar.com",
    hq: "Philippines",
  },
  {
    company: "Accenture Philippines",
    program: "Technology internship / Technology Summer Analyst (applied AI, software, security)",
    where: "Metro Manila delivery centers",
    usuallyOpens: "Rolling; 2027 summer roles are being posted now",
    lastCycle: "Technology tracks include a coding round in the interview",
    why: "Large Manila tech workforce with dedicated AI tracks.",
    link: "https://www.accenture.com/ph-en/careers",
    hq: "Ireland",
  },
  {
    company: "Cisco",
    program: "Solutions Engineer Intern, Philippines",
    where: "Pasay (onsite/hybrid)",
    usuallyOpens: "Seen on LinkedIn in late 2026; check whether it's still open",
    lastCycle: "Not verified: found only through a search result",
    why: "Networking and security giant; the solutions engineer track mixes tech and client work.",
    link: "https://www.linkedin.com/jobs/view/4404059885/",
    hq: "United States",
  },
  {
    company: "DEVCON Philippines",
    program: "Jumpstart Internships: AI Engineering track",
    where: "Ortigas / Makati, 1–2 in-person sessions a week",
    usuallyOpens: "Cohort-based; 'Apply for the next cohort' form on their site",
    lastCycle: "5-month program that can count toward OJT; transport/communication allowance (no salary)",
    why: "A nonprofit developer community program with Amihan and Avtica engineers as mentors.",
    link: "https://devcon.ph/programs/jumpstart-internships/",
    hq: "Philippines",
  },
];
