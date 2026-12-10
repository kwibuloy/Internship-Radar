import type { CompanyInfo } from "./types.ts";

// Companies whose own hiring systems are checked directly on every run. Jobs from here are "official",
// so they are the most trustworthy. Add a company by finding its board slug (the part after
// boards.greenhouse.io/, jobs.lever.co/, jobs.ashbyhq.com/, or the Workday URL).
export type AtsCompany = {
  name: string;
  ats: "greenhouse" | "lever" | "ashby" | "workday" | "smartrecruiters" | "oracle";
  slug: string; // greenhouse/lever/ashby/smartrecruiters board id
  workday?: { host: string; tenant: string; site: string };
  oracle?: { host: string; siteNumber: string; jobUrl: string }; // Oracle Recruiting Cloud boards
  info: CompanyInfo;
};

export const atsCompanies: AtsCompany[] = [
  {
    name: "Hire Hangar", ats: "ashby", slug: "hirehangar",
    info: { hq: "United States", industry: "Remote staffing (VA / assistants)", size: "~200 staff", website: "https://www.hirehangar.com",
      description: "US remote-staffing agency that places assistants, editors and support staff from the Philippines, Latin America and South Africa with US companies." },
  },
  {
    name: "JPMorgan Chase", ats: "oracle", slug: "jpmc",
    oracle: { host: "jpmc.fa.oraclecloud.com", siteNumber: "CX_1001", jobUrl: "https://jpmc.fa.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1001/job/" },
    info: { hq: "United States", industry: "Banking", size: "~300,000 employees", website: "https://careers.jpmorgan.com",
      description: "Largest US bank. Its Manila (Taguig) center runs 2027 Summer Analyst programs and technology roles.", paysInterns: true },
  },
  {
    name: "GCash (Mynt)", ats: "workday", slug: "mynt",
    workday: { host: "globe.wd3.myworkdayjobs.com", tenant: "globe", site: "Mynt" },
    info: { hq: "Philippines", industry: "Fintech", size: "~2,500 employees", website: "https://www.mynt.xyz",
      description: "Company behind GCash, the Philippines' largest e-wallet (Globe, Ayala, Ant Group). Runs the Jumpstart internship program and Software Engineer Cadets." },
  },
  {
    name: "Bosch", ats: "smartrecruiters", slug: "BoschGroup",
    info: { hq: "Germany", industry: "Engineering & technology", size: "~420,000 employees", website: "https://www.bosch.com.ph",
      description: "German engineering and technology group with offices in Taguig and a Global Business Services hub in the Philippines." },
  },
  {
    name: "Thunes", ats: "greenhouse", slug: "thunes",
    info: { hq: "Singapore", industry: "Fintech / payments", size: "~400 employees", website: "https://www.thunes.com",
      description: "Singapore cross-border payments network with a Manila team." },
  },
  {
    name: "Hook", ats: "ashby", slug: "hookmusic",
    info: { hq: "United States / United Kingdom", industry: "AI music", size: "~50 employees", website: "https://www.hookmusic.com",
      description: "AI music-remix startup; raised a US$10M Series A led by Khosla Ventures in 2026. Posts remote ML and AI research interns." },
  },
  {
    name: "Perplexity", ats: "ashby", slug: "perplexity",
    info: { hq: "United States", industry: "AI search", size: "~1,000 employees", website: "https://www.perplexity.ai",
      description: "AI answer-engine company." },
  },
  {
    name: "Modal", ats: "ashby", slug: "modal",
    info: { hq: "United States", industry: "AI infrastructure", size: "~150 employees", website: "https://modal.com",
      description: "Serverless GPU/AI infrastructure startup." },
  },
  {
    name: "Vercel", ats: "greenhouse", slug: "vercel",
    info: { hq: "United States", industry: "Developer platform / AI", size: "~700 employees", website: "https://vercel.com",
      description: "Company behind Next.js and the v0 AI app builder; remote-first." },
  },
  {
    name: "Sentry", ats: "ashby", slug: "sentry",
    info: { hq: "United States", industry: "Developer tools", size: "~500 employees", website: "https://sentry.io",
      description: "Error-monitoring platform for developers." },
  },
  {
    name: "Supabase", ats: "ashby", slug: "supabase",
    info: { hq: "Singapore / United States", industry: "Developer platform", size: "~150 employees", website: "https://supabase.com",
      description: "Open-source Postgres backend platform; fully remote and hires worldwide." },
  },
  {
    name: "PostHog", ats: "ashby", slug: "posthog",
    info: { hq: "United States / United Kingdom", industry: "Developer tools", size: "~150 employees", website: "https://posthog.com",
      description: "Open-source product analytics; fully remote." },
  },
  {
    name: "LangChain", ats: "ashby", slug: "langchain",
    info: { hq: "United States", industry: "AI agents tooling", size: "~150 employees", website: "https://www.langchain.com",
      description: "Company behind LangChain and LangGraph agent frameworks." },
  },
  {
    name: "ElevenLabs", ats: "ashby", slug: "elevenlabs",
    info: { hq: "United States / United Kingdom", industry: "AI voice", size: "~400 employees", website: "https://elevenlabs.io",
      description: "AI voice and audio company; remote-first across many countries." },
  },
  {
    name: "Toptal", ats: "lever", slug: "toptal",
    info: { hq: "United States", industry: "Tech talent network", size: "~1,000 staff", website: "https://www.toptal.com",
      description: "Fully remote freelance tech-talent network." },
  },
  {
    name: "Binance", ats: "lever", slug: "binance",
    info: { hq: "Global (no single HQ)", industry: "Crypto exchange", size: "~5,000 employees", website: "https://www.binance.com",
      description: "Largest crypto exchange. Runs the Binance Accelerator Program internships. Note: the Philippine SEC ordered Binance blocked in the Philippines in 2024.",
      notes: "PH SEC block (2024)" },
  },
  {
    name: "Procter & Gamble", ats: "workday", slug: "pg",
    workday: { host: "pg.wd5.myworkdayjobs.com", tenant: "pg", site: "1000" },
    info: { hq: "United States", industry: "Consumer goods", size: "~108,000 employees", website: "https://www.pgcareers.com",
      description: "Consumer-goods company. P&G Philippines (Taguig) runs paid internships with January and May/June intakes, including an IT internship with AI Engineering and Software Engineering tracks.", paysInterns: true },
  },
  {
    name: "Chevron", ats: "workday", slug: "chevron",
    workday: { host: "chevron.wd5.myworkdayjobs.com", tenant: "chevron", site: "jobs" },
    info: { hq: "United States", industry: "Energy", size: "~45,000 employees", website: "https://www.chevron.com",
      description: "Energy company. The Chevron Manila business support center in Ayala, Makati, hosts IT, automation and AI teams and runs an IT internship." },
  },
  {
    name: "Sun Life", ats: "workday", slug: "sunlife",
    workday: { host: "sunlife.wd3.myworkdayjobs.com", tenant: "sunlife", site: "Experienced-Jobs" },
    info: { hq: "Canada", industry: "Insurance / Financial services", size: "~30,000 employees", website: "https://www.sunlife.com",
      description: "Canadian insurer. Sun Life Global Solutions in Taguig is a large tech and operations hub." },
  },
  {
    name: "Deutsche Bank", ats: "workday", slug: "db",
    workday: { host: "db.wd3.myworkdayjobs.com", tenant: "db", site: "DBWebsite" },
    info: { hq: "Germany", industry: "Banking", size: "~90,000 employees", website: "https://careers.db.com",
      description: "German bank with a Manila technology and operations center (Net Quad, BGC)." },
  },
  {
    name: "Citi", ats: "workday", slug: "citi",
    workday: { host: "citi.wd5.myworkdayjobs.com", tenant: "citi", site: "2" },
    info: { hq: "United States", industry: "Banking / Financial services", size: "~230,000 employees", website: "https://www.citigroup.com",
      description: "Global bank. Citi Solutions Center Manila (Taguig) is one of its largest technology and operations hubs, and runs a 10-week Summer Analyst program every June.", paysInterns: true },
  },
  {
    name: "Manulife", ats: "workday", slug: "manulife",
    workday: { host: "manulife.wd3.myworkdayjobs.com", tenant: "manulife", site: "MFCJH_Jobs" },
    info: { hq: "Canada", industry: "Insurance / Financial services", size: "~38,000 employees", website: "https://www.manulife.com",
      description: "Canadian insurer. Manulife Philippines and Manulife Global Services (Makati and Quezon City) build its digital and data products." },
  },
  {
    name: "Shell", ats: "workday", slug: "shell",
    workday: { host: "shell.wd3.myworkdayjobs.com", tenant: "shell", site: "ShellCareers" },
    info: { hq: "United Kingdom", industry: "Energy", size: "~100,000 employees", website: "https://www.shell.com",
      description: "Energy company with a large Manila business operations and IT hub in BGC." },
  },
  {
    name: "Mastercard", ats: "workday", slug: "mastercard",
    workday: { host: "mastercard.wd1.myworkdayjobs.com", tenant: "mastercard", site: "CorporateCareers" },
    info: { hq: "United States", industry: "Payments", size: "~33,000 employees", website: "https://www.mastercard.com",
      description: "Global payments network with a Manila office." },
  },
  {
    name: "Salesforce", ats: "workday", slug: "salesforce",
    workday: { host: "salesforce.wd12.myworkdayjobs.com", tenant: "salesforce", site: "External_Career_Site" },
    info: { hq: "United States", industry: "Enterprise software / AI", size: "~75,000 employees", website: "https://www.salesforce.com",
      description: "Enterprise cloud and AI (Agentforce) company with a Metro Manila presence." },
  },
  {
    name: "HP", ats: "workday", slug: "hp",
    workday: { host: "hp.wd5.myworkdayjobs.com", tenant: "hp", site: "ExternalCareerSite" },
    info: { hq: "United States", industry: "Computing hardware", size: "~58,000 employees", website: "https://www.hp.com",
      description: "PC and printing company with a Makati office." },
  },
  {
    name: "DXC Technology", ats: "workday", slug: "dxctechnology",
    workday: { host: "dxctechnology.wd1.myworkdayjobs.com", tenant: "dxctechnology", site: "DXCJobs" },
    info: { hq: "United States", industry: "IT services", size: "~120,000 employees", website: "https://dxc.com",
      description: "IT services firm with a large Taguig delivery center." },
  },
  {
    name: "Ninja Van", ats: "lever", slug: "ninjavan",
    info: { hq: "Singapore", industry: "Logistics tech", size: "~5,000+ employees", website: "https://www.ninjavan.co",
      description: "Southeast Asian tech-enabled logistics company. Ninja Van Philippines is based in Taguig and hires interns regularly." },
  },
  {
    name: "Tala", ats: "lever", slug: "tala",
    info: { hq: "United States", industry: "Fintech", size: "~700 employees", website: "https://tala.co",
      description: "US fintech offering mobile credit; the Philippines is one of its main markets." },
  },
  {
    name: "Xendit", ats: "greenhouse", slug: "xendit",
    info: { hq: "Indonesia", industry: "Fintech / payments", size: "~1,000 employees", website: "https://www.xendit.co",
      description: "Southeast Asian payments infrastructure company (YC-backed) with a Manila team." },
  },
  {
    name: "HelloFresh", ats: "greenhouse", slug: "hellofresh",
    info: { hq: "Germany", industry: "Food tech / e-commerce", size: "~20,000 employees", website: "https://www.hellofreshgroup.com",
      description: "German meal-kit company. Its Manila Global Business Services hub hires tech, data and security roles." },
  },
  {
    name: "Cloudflare", ats: "greenhouse", slug: "cloudflare",
    info: { hq: "United States", industry: "Internet infrastructure / security", size: "~4,000 employees", website: "https://www.cloudflare.com",
      description: "Network, security and Workers AI platform. Runs paid intern programs (mostly US/EU/Lisbon/Singapore)." },
  },
  {
    name: "Databricks", ats: "greenhouse", slug: "databricks",
    info: { hq: "United States", industry: "Data + AI platform", size: "~8,000 employees", website: "https://www.databricks.com",
      description: "Data and AI platform company; APAC hub in Singapore." },
  },
  {
    name: "Anthropic", ats: "greenhouse", slug: "anthropic",
    info: { hq: "United States", industry: "AI research", size: "~2,000+ employees", website: "https://www.anthropic.com",
      description: "AI safety company that builds Claude. Fellowship/intern roles are occasionally posted." },
  },
  {
    name: "Scale AI", ats: "greenhouse", slug: "scaleai",
    info: { hq: "United States", industry: "AI data", size: "~1,000 employees", website: "https://scale.com",
      description: "AI training-data and evaluation company. Has a large Philippines contributor community (Remotasks/Outlier)." },
  },
  {
    name: "Adyen", ats: "greenhouse", slug: "adyen",
    info: { hq: "Netherlands", industry: "Payments", size: "~4,000 employees", website: "https://www.adyen.com",
      description: "Dutch payments platform with a Singapore APAC hub." },
  },
  {
    name: "Elastic", ats: "greenhouse", slug: "elastic",
    info: { hq: "United States / Netherlands", industry: "Search / AI software", size: "~3,000 employees", website: "https://www.elastic.co",
      description: "Search, observability and vector database company; distributed-first." },
  },
  {
    name: "Canonical", ats: "greenhouse", slug: "canonical",
    info: { hq: "United Kingdom", industry: "Open-source software", size: "~1,200 employees", website: "https://canonical.com",
      description: "Company behind Ubuntu; fully remote and hires worldwide, including the Philippines." },
  },
  {
    name: "GitLab", ats: "greenhouse", slug: "gitlab",
    info: { hq: "United States", industry: "DevOps software", size: "~2,000 employees", website: "https://about.gitlab.com",
      description: "All-remote DevOps platform company." },
  },
  {
    name: "Airwallex", ats: "ashby", slug: "airwallex",
    info: { hq: "Australia / Singapore", industry: "Fintech", size: "~1,800 employees", website: "https://www.airwallex.com",
      description: "Australian-founded global payments company with large Singapore and APAC engineering teams." },
  },
  {
    name: "OpenAI", ats: "ashby", slug: "openai",
    info: { hq: "United States", industry: "AI research", size: "~3,000 employees", website: "https://openai.com",
      description: "AI lab behind ChatGPT; opened an APAC office in Singapore." },
  },
  {
    name: "Cohere", ats: "ashby", slug: "cohere",
    info: { hq: "Canada", industry: "AI / LLMs", size: "~500 employees", website: "https://cohere.com",
      description: "Enterprise LLM company; runs intern programs." },
  },
  {
    name: "Notion", ats: "ashby", slug: "notion",
    info: { hq: "United States", industry: "Productivity software / AI", size: "~800 employees", website: "https://www.notion.so",
      description: "Productivity and AI workspace company with an APAC presence." },
  },
  {
    name: "Mollie", ats: "ashby", slug: "mollie",
    info: { hq: "Netherlands", industry: "Payments", size: "~900 employees", website: "https://www.mollie.com",
      description: "European payments company." },
  },
  {
    name: "Canva", ats: "smartrecruiters", slug: "Canva",
    info: { hq: "Australia", industry: "Design software / AI", size: "~5,000 employees", website: "https://www.canva.com",
      description: "Australian design platform with a large Manila office; known for paid internships.", paysInterns: true },
  },
];
