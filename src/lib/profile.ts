// Your profile, taken from derickmercado.vercel.app. Edit freely: the scorer reads it on every run.
export const profile = {
  name: "Derick Mercado",
  school: "De La Salle University – Dasmariñas",
  program: "BS Computer Science (Intelligent Systems), 3rd year",
  home: "Dasmariñas, Cavite",
  ojtHoursRequired: 300,
  needsMoa: true,
  // Skills you already have. Matching ones raise the score, but missing ones never hide a job.
  skills: [
    "python", "typescript", "javascript", "sql", "php",
    "react", "next.js", "nextjs", "node", "express", "fastapi", "pydantic", "tailwind", "three.js",
    "postgresql", "postgres", "supabase", "docker", "kubernetes", "github actions", "ci/cd", "vercel", "git", "rest", "api",
    "pandas", "numpy", "scikit-learn", "sklearn", "lightgbm", "xgboost", "pytorch", "onnx", "opencv", "mlflow", "jupyter",
    "machine learning", "computer vision", "nlp", "llm", "rag", "agents", "prompt", "data analysis", "stripe", "wordpress", "pytest",
  ],
  // Words that mark a role as AI-related (main interest) or development-related. Matched as whole words/phrases
  // (filter.ts), so short ones like "ai", "ml" or "rag" don't fire inside "html" or "encouraged".
  aiTerms: [
    "ai", "a.i.", "artificial intelligence", "machine learning", "ml", "mlops", "deep learning", "llm", "llms", "genai",
    "gen ai", "generative ai", "nlp", "natural language processing", "computer vision", "data science", "data scientist",
    "rag", "retrieval-augmented", "ai agent", "ai agents", "agentic", "prompt engineering", "neural network", "neural networks",
    "pytorch", "tensorflow", "model training", "chatbot", "chatbots", "recommendation system", "recommender",
  ],
  devTerms: [
    "software", "developer", "developers", "engineer", "engineering", "full stack", "full-stack", "fullstack", "backend",
    "back-end", "frontend", "front-end", "web", "mobile", "apps", "programming", "programmer", "devops", "cloud", "api", "apis",
    "data engineer", "data engineering", "qa", "test automation", "python", "javascript", "typescript", "react", "node.js",
    "java", "sre", "infrastructure", "cybersecurity", "database", "databases", "sql",
  ],
  // Countries the company may be from / the job may be in. Others are only kept if the company is unknown-but-local.
  preferredCountries: ["philippines", "singapore", "australia", "united states", "usa", "us", "canada", "united kingdom", "uk",
    "germany", "netherlands", "france", "ireland", "sweden", "denmark", "finland", "norway", "spain", "portugal", "switzerland",
    "belgium", "austria", "poland", "estonia", "italy", "czech", "new zealand", "japan", "europe"],
  excludedCountries: ["united arab emirates", "uae", "dubai", "abu dhabi", "saudi", "riyadh", "jeddah", "qatar", "doha",
    "kuwait", "bahrain", "oman", "muscat", "jordan", "lebanon", "iraq", "iran", "yemen", "israel", "egypt", "middle east", "mena", "gcc"],
  // Metro Manila cities (summer OJT must be onsite/hybrid here).
  metroManila: ["metro manila", "ncr", "national capital region", "manila", "makati", "taguig", "bgc", "bonifacio", "pasig",
    "ortigas", "mandaluyong", "quezon city", "pasay", "paranaque", "parañaque", "muntinlupa", "alabang", "las pinas", "las piñas",
    "san juan", "marikina", "caloocan", "valenzuela", "malabon", "navotas", "pateros"],
};
