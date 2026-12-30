export const profile = {
  name: "Marc Cedric Asas",
  location: "Metro Manila, Philippines",
  roles: ["Applied Physics", "Data Engineer", "AI"],
  headline: "Engineering Consultant",
  focus: "Data & GenAI",
  company: "Thinking Machines",
  timezone: "Asia/Manila",
  affiliation: "University of the Philippines",
  email: "marcasas0521@gmail.com",
  avatarUrl: "/images/profile-cutout.png",
  github: "https://github.com/marcxxz21"
};

export const about = [
  "I build data pipelines and AI apps at Thinking Machines. I'm passionate about solving complex problems and turning them into practical solutions that scale.",
  "I graduated cum laude in Applied Physics from UP in 2026. There, I modelled radiation dose in mammography and trained neural networks to classify retina photos. Physics taught me to break hard problems down, test everything, and keep learning.",
  "I want to be a well-rounded engineer who combines technical skill, analytical thinking and an understanding of the business. Right now I'm sharpening my skills in LLM evals and agents. Outside work, I learn by building: StockSage helps me study a stock and plan a trade, and Alon tracks the Philippine market."
];

export const certification = {
  issuer: "DataCamp",
  title: "Certified Data Engineer",
  badge: "/images/datacamp-badge.png" as string | null
};

export const techStack = [
  { group: "Languages", items: ["Python", "SQL", "TypeScript", "Swift", "MATLAB"] },
  { group: "Data engineering", items: ["Pandas", "Dagster", "Airflow", "PySpark", "Databricks", "Delta Lake"] },
  { group: "Databases and warehouses", items: ["BigQuery", "PostgreSQL", "ChromaDB", "Supabase"] },
  { group: "GenAI", items: ["Azure OpenAI", "RAG", "LLM evals"] },
  {
    group: "Cloud and infra",
    items: [
      "Azure VMs",
      "Azure Managed PostgreSQL",
      "Azure Key Vault",
      "Azure Blob Storage",
      "Azure Monitor",
      "Terraform",
      "GitHub Actions",
      "Docker",
      "Nginx",
      "Vercel"
    ]
  },
  { group: "Apps and APIs", items: ["FastAPI", "Pydantic", "Streamlit", "Next.js", "React", "Tailwind CSS", "SwiftUI"] },
  { group: "ML and research", items: ["PyTorch", "scikit-learn", "Jupyter", "Monte Carlo", "Bayesian inference"] },
  { group: "Tooling", items: ["Git", "uv", "ruff", "pytest", "Blender"] }
];

export type Project = {
  title: string;
  summary: string;
  kind: string;
  // Left out when a project has nothing public to link to yet.
  href?: string;
  source?: string;
  live: boolean;
  logo?: string;
  icon?: "database" | "dna" | "atom" | "eye" | "cards";
  scene?: "phantom" | "retina" | "genes" | "cards";
};

// Data, web and pipeline work. Each one shows its own logo.
export const projects: Project[] = [
  {
    title: "StockSage",
    summary: "Stock dashboard for checking price, trend and risk, then planning a trade",
    kind: "Finance",
    href: "https://stocksage-dashboard-one.vercel.app",
    source: "https://github.com/marcxxz21/stocksage-dashboard",
    live: true,
    logo: "/images/projects/stocksage-icon.png"
  },
  {
    title: "Kalakbay",
    summary: "Commute app for saving routes, logging rides and checking the weather",
    kind: "Mobility",
    href: "https://lakbayloop.vercel.app/",
    source: "https://github.com/marcxxz21/kalakbay",
    live: true,
    logo: "/images/projects/kalakbay-icon.png"
  },
  {
    title: "Mako",
    summary: "Mac menu bar assistant that opens files and rewrites text, using Apple's on-device AI",
    kind: "macOS",
    href: "https://github.com/marcxxz21/mako",
    source: "https://github.com/marcxxz21/mako",
    live: false,
    logo: "/images/projects/mako-icon.png"
  },
  {
    title: "medphi",
    summary: "Interactive 3D guide to eight medical physics machines and what each part does",
    kind: "Physics",
    href: "https://medphi.vercel.app",
    live: true,
    logo: "/images/projects/medphi-icon.png"
  },
  {
    title: "Covey",
    summary: "Free Mac app that puts your music, timers and AirDrop in the notch",
    kind: "macOS",
    href: "https://github.com/marcxxz21/covey",
    source: "https://github.com/marcxxz21/covey",
    live: false,
    logo: "/images/projects/covey-icon.png"
  },
  {
    title: "Ming",
    summary: "Cat-themed card games you play online with friends, each on your own phone",
    kind: "Games",
    href: "https://ming-play.vercel.app",
    live: true,
    logo: "/images/projects/ming-icon.png"
  },
  {
    title: "Brewline Sales Analytics",
    summary: "Airflow pipeline that cleans coffee shop sales data and feeds a dashboard",
    kind: "Retail",
    href: "https://coffeeshopetl.vercel.app/",
    source: "https://github.com/marcxxz21/brewline-sales-analytics",
    live: true,
    logo: "/images/projects/brewline-icon.png"
  },
  {
    title: "Alon",
    summary: "PH stock tracker with watchlists, portfolios and signals that show their reasoning",
    kind: "Finance",
    href: "https://alon-web.vercel.app",
    source: "https://github.com/marcxxz21/alon",
    live: true,
    logo: "/images/projects/alon-icon.png"
  },
  {
    title: "PH Earthquake Pipeline",
    summary: "Daily Databricks job that pulls PH earthquake data into Delta Lake",
    kind: "Databricks",
    href: "https://github.com/marcxxz21/ph_earthquake_pipeline",
    source: "https://github.com/marcxxz21/ph_earthquake_pipeline",
    live: false,
    logo: "/images/projects/ph-earthquake-icon.png"
  }
];

// Applied physics and machine learning research.
export const research: Project[] = [
  {
    title: "3D Mammography Phantom",
    summary: "3D breast model in MATLAB, used to check radiation dose against PH reference levels",
    kind: "MATLAB",
    href: "https://github.com/marcxxz21/MATLAB-Based-Three-Dimensional-Mammography-Phantom-Model",
    source: "https://github.com/marcxxz21/MATLAB-Based-Three-Dimensional-Mammography-Phantom-Model",
    live: false,
    icon: "atom",
    scene: "phantom"
  },
  {
    title: "Diabetic Retinopathy Classification",
    summary: "My own CNN vs a fine-tuned ResNet-50 on retina photos",
    kind: "PyTorch",
    href: "https://github.com/marcxxz21/Diabetic-Retinopathy-Classification-Using-CNNs-and-ResNet-50-PyTorch-",
    source: "https://github.com/marcxxz21/Diabetic-Retinopathy-Classification-Using-CNNs-and-ResNet-50-PyTorch-",
    live: false,
    icon: "eye",
    scene: "retina"
  },
  {
    title: "Glioma Classification",
    summary: "Logistic regression on TCGA gene data, regularized for thousands of features",
    kind: "scikit-learn",
    href: "https://github.com/marcxxz21/Glioma-Classification-Using-Regularized-Logistic-Regression-on-TCGA-Genomic-Data",
    source: "https://github.com/marcxxz21/Glioma-Classification-Using-Regularized-Logistic-Regression-on-TCGA-Genomic-Data",
    live: false,
    icon: "dna",
    scene: "genes"
  },
  {
    title: "Blackjack Hi-Lo with Bayesian Inference",
    summary: "Blackjack simulation that adds Bayesian updates to Hi-Lo card counting",
    kind: "Python",
    href: "https://github.com/marcxxz21/Hi-Lo-Card-Counting-Model",
    source: "https://github.com/marcxxz21/Hi-Lo-Card-Counting-Model",
    live: false,
    icon: "cards",
    scene: "cards"
  }
];

export const experience = [
  {
    role: "Engineering Consultant (Data & GenAI)",
    company: "Thinking Machines",
    period: "2026 to Present",
    logo: "/images/logos/tm.svg",
    detail: "Data engineering and GenAI work."
  },
  {
    role: "BS Applied Physics",
    company: "University of the Philippines",
    period: "Graduated 2026",
    logo: "/images/logos/up.png",
    detail: "Physics, computing, and research in medical imaging and ML."
  }
];

// Honours and competition results. year is left out where it isn't known.
export const achievements: { title: string; context: string; year?: string; kind: "honor" | "finalist"; logo?: string }[] = [
  { title: "Cum Laude", context: "BS Applied Physics, University of the Philippines", year: "2026", kind: "honor", logo: "/images/logos/up.png" },
  { title: "Finalist", context: "P&G Next AIdeathon", year: "2026", kind: "finalist", logo: "/images/logos/pg.svg" },
  { title: "Merit Scholar", context: "DOST-SEI", year: "2022", kind: "honor", logo: "/images/logos/dost-sei.svg" },
  { title: "Bot Finalist", context: "Grokbot Manila Meetup", year: "2026", kind: "finalist", logo: "/images/logos/grokbot.png" }
];

type CardColors = { palette: [string, string, string]; ink: string; soft: string };

// Highlight cards under the stats. Each has its own pixel motif, plus colors for the dark theme and,
// under `light`, for the light one.
export type Featured = {
  eyebrow: string;
  title: string;
  detail: string;
  meta: string;
  href?: string;
  motif: "chat" | "candles" | "seismo" | "shark" | "covey" | "scanner" | "ming";
} & CardColors & { light: CardColors };

export const featured: Featured[] = [
  {
    eyebrow: "TM Bootcamp",
    title: "Friday",
    detail: "RAG assistant for card support agents. Every answer cites its sources.",
    meta: "27/27 evals",
    motif: "chat",
    palette: ["#173029", "#21453a", "#2f6352"],
    ink: "#eef4f0",
    soft: "#b6cdc3",
    light: { palette: ["#e6f1eb", "#d3e7dc", "#b5d6c5"], ink: "#12352a", soft: "#3c6152" }
  },
  {
    eyebrow: "Live app",
    title: "StockSage",
    detail: "Checks a stock's price, trend and risk, then helps plan the trade.",
    meta: "Next.js · TypeScript",
    href: "https://stocksage-dashboard-one.vercel.app",
    motif: "candles",
    palette: ["#121316", "#1d1f23", "#30343a"],
    ink: "#f0f1f2",
    soft: "#b0b4ba",
    light: { palette: ["#f1f1ef", "#e4e5e5", "#d0d3d6"], ink: "#1b1d21", soft: "#50555d" }
  },
  {
    eyebrow: "Databricks pipeline",
    title: "PH Daily Earthquake",
    detail: "Pulls PH earthquake data every day and cleans it through Bronze, Silver and Gold tables.",
    meta: "PySpark · Delta Lake",
    href: "https://github.com/marcxxz21/ph_earthquake_pipeline",
    motif: "seismo",
    palette: ["#2b1410", "#401c15", "#5a271b"],
    ink: "#f8ebe6",
    soft: "#d6b0a4",
    light: { palette: ["#fbece5", "#f6d9cc", "#efbfa9"], ink: "#4a1d11", soft: "#7d4a39" }
  },
  {
    eyebrow: "macOS app",
    title: "Mako",
    detail: "Menu bar assistant that opens files and rewrites text with on-device AI.",
    meta: "Swift · SwiftUI",
    href: "https://github.com/marcxxz21/mako",
    motif: "shark",
    palette: ["#0e2559", "#163a86", "#2252b5"],
    ink: "#eaf1ff",
    soft: "#b9cbf2",
    light: { palette: ["#e5edfd", "#cfddfb", "#abc4f6"], ink: "#10275e", soft: "#3c5388" }
  },
  {
    eyebrow: "macOS app",
    title: "Covey",
    detail: "Puts your music, timers and AirDrop in the MacBook notch.",
    meta: "Swift · SwiftUI",
    href: "https://github.com/marcxxz21/covey",
    motif: "covey",
    palette: ["#03060f", "#07132e", "#0c2756"],
    ink: "#e4f2ff",
    soft: "#9fb6d6",
    light: { palette: ["#e7f4fb", "#cfe9f7", "#a9d6f0"], ink: "#0b2340", soft: "#3a5875" }
  },
  {
    eyebrow: "Live app",
    title: "medphi",
    detail: "Opens up eight medical physics machines in 3D. Click any part to see what it does.",
    meta: "Three.js · TypeScript · Blender",
    href: "https://medphi.vercel.app",
    motif: "scanner",
    palette: ["#1d1a18", "#2a2522", "#42362e"],
    ink: "#f6f1eb",
    soft: "#c0b5aa",
    light: { palette: ["#f7f2ea", "#eee5d9", "#e0d2c0"], ink: "#2a2320", soft: "#655849" }
  },
  {
    eyebrow: "Live app",
    title: "Ming",
    detail: "Card games with friends online. Open a table, send the link and pick a cat.",
    meta: "JavaScript · Node.js · Supabase",
    href: "https://ming-play.vercel.app",
    motif: "ming",
    palette: ["#5c150d", "#7d1e13", "#a82b1b"],
    ink: "#fffdf8",
    soft: "#f2c8bd",
    light: { palette: ["#fdf4d8", "#fae9b0", "#f4d470"], ink: "#1b1a1e", soft: "#635a38" }
  }
];

// Video ads for my own apps, first one leads. `preview` is a short silent cut that plays by itself.
export const ads = [
  {
    title: "medphi",
    line: "They won't let you open one. Open ours.",
    seconds: 48,
    video: "/videos/medphi-ad.mp4",
    preview: "/videos/medphi-preview.mp4",
    poster: "/videos/medphi-poster.jpg",
    logo: "/images/projects/medphi-icon.png",
    href: "https://medphi.vercel.app",
    cta: "Open medphi"
  },
  {
    title: "Covey",
    line: "Your notch, put to good use.",
    seconds: 47,
    video: "/videos/covey-ad.mp4",
    preview: "/videos/covey-preview.mp4",
    poster: "/videos/covey-poster.jpg",
    logo: "/images/projects/covey-icon.png",
    href: "https://github.com/marcxxz21/covey",
    cta: "See Covey on GitHub"
  }
];

export const memberships = [
  {
    label: "University of the Philippines",
    href: "https://up.edu.ph/"
  }
];

export const socials = [
  {
    label: "GitHub",
    href: "https://github.com/marcxxz21"
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/marc-cedric-asas-3a2a1036a/"
  },
  {
    label: "Instagram",
    href: "https://www.instagram.com/marc.xxz/"
  }
];

export const gallery: { title: string; image: string; position: string; wide?: boolean }[] = [
  {
    title: "P&G NEXT 2026",
    image: "/images/gallery-pg-next.jpg",
    position: "50% 45%",
    wide: true
  },
  {
    title: "Thinking Machines office",
    image: "/images/gallery-tm-office.jpg",
    position: "50% 30%"
  },
  {
    title: "Thinking Machines lounge",
    image: "/images/gallery-tm-lounge.jpg",
    position: "50% 30%"
  },
  {
    title: "StockSage presentation",
    image: "/images/gallery-1.jpg",
    position: "50% 50%"
  },
  {
    title: "Mammography phantom research",
    image: "/images/gallery-2.jpg",
    position: "50% 50%"
  }
];

// Photos in the shuffle stack on /about, front card first.
export const aboutPhotos = [
  { src: "/images/about-cafe.jpg", alt: "Marc at a café", position: "50% 55%" },
  { src: "/images/gallery-pg-next.jpg", alt: "Marc at P&G NEXT 2026", position: "38% 50%" },
  { src: "/images/gallery-tm-office.jpg", alt: "Marc at the Thinking Machines office", position: "60% 40%" },
  { src: "/images/gallery-1.jpg", alt: "Marc presenting StockSage", position: "50% 50%" },
  { src: "/images/gallery-tm-lounge.jpg", alt: "Marc in the Thinking Machines lounge", position: "50% 40%" },
  { src: "/images/gallery-2.jpg", alt: "Marc presenting his mammography phantom research", position: "40% 50%" }
];
