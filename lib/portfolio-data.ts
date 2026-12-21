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
  "I'm an Engineering Consultant at Thinking Machines, working on data engineering and GenAI. I build pipelines that can be rerun safely and AI apps that show where their answers come from.",
  "I graduated in applied physics from the University of the Philippines in 2026, which is where I picked up an analytical, model-first way of solving problems. It still shapes how I design, test and measure things.",
  "Lately I've been going deep on LLMs, evaluation and agents, and on how physics-style thinking can make AI tools more reliable and more useful."
];

export const certification = {
  issuer: "DataCamp",
  title: "Certified Data Engineer",
  badge: "/images/datacamp-badge.png" as string | null
};

export const techStack = [
  {
    group: "Frontend",
    items: ["TypeScript", "React", "Next.js", "Tailwind CSS", "Responsive UI"]
  },
  {
    group: "Backend",
    items: ["Python", "Node.js", "API Design", "Automation", "Data Pipelines"]
  },
  {
    group: "Data and AI",
    items: ["PyTorch", "Jupyter", "Machine Learning", "Neural Networks", "Modeling"]
  },
  {
    group: "Databases and Cloud",
    items: ["PostgreSQL", "Supabase", "Vercel", "GitHub", "Git"]
  },
  {
    group: "Scientific Computing",
    items: ["MATLAB", "Monte Carlo", "Bayesian Inference", "Medical Imaging"]
  }
];

export type Project = {
  title: string;
  summary: string;
  kind: string;
  href: string;
  source: string;
  live: boolean;
  thumb?: string;
  icon?: "database" | "dna" | "atom" | "eye" | "cards";
};

// Data, web and pipeline work. Live apps carry a screenshot thumbnail.
export const projects: Project[] = [
  {
    title: "StockSage",
    summary: "Stock analysis and forecasting dashboard with prediction signals and trade planning",
    kind: "Finance",
    href: "https://stocksage-dashboard-one.vercel.app",
    source: "https://github.com/marcxxz21/stocksage-dashboard",
    live: true,
    thumb: "/images/projects/stocksage.jpg"
  },
  {
    title: "Kalakbay",
    summary: "Daily commute platform with saved routes, ride logs, weather context and live trips",
    kind: "Mobility",
    href: "https://lakbayloop.vercel.app/",
    source: "https://github.com/marcxxz21/kalakbay",
    live: true,
    thumb: "/images/projects/kalakbay.jpg"
  },
  {
    title: "Brewline Sales Analytics",
    summary: "Airflow pipeline that cleans retail transactions and publishes a sales dashboard",
    kind: "Retail",
    href: "https://coffeeshopetl.vercel.app/",
    source: "https://github.com/marcxxz21/brewline-sales-analytics",
    live: true,
    thumb: "/images/projects/brewline.jpg"
  },
  {
    title: "Alon",
    summary: "Philippine stock analytics with watchlists, portfolios and explainable signals",
    kind: "Finance",
    href: "https://alon-web.vercel.app",
    source: "https://github.com/marcxxz21/alon",
    live: true,
    thumb: "/images/projects/alon.jpg"
  },
  {
    title: "PH Earthquake Pipeline",
    summary: "Daily Databricks and Delta Lake pipeline for seismic trend monitoring",
    kind: "Databricks",
    href: "https://github.com/marcxxz21/ph_earthquake_pipeline",
    source: "https://github.com/marcxxz21/ph_earthquake_pipeline",
    live: false,
    icon: "database"
  }
];

// Applied physics and machine learning research.
export const research: Project[] = [
  {
    title: "3D Mammography Phantom",
    summary: "Voxel breast phantom with Mean Glandular Dose checked against PH reference levels",
    kind: "MATLAB",
    href: "https://github.com/marcxxz21/MATLAB-Based-Three-Dimensional-Mammography-Phantom-Model",
    source: "https://github.com/marcxxz21/MATLAB-Based-Three-Dimensional-Mammography-Phantom-Model",
    live: false,
    icon: "atom"
  },
  {
    title: "Diabetic Retinopathy Classification",
    summary: "Custom CNN compared with a fine-tuned ResNet-50 on retinal fundus images",
    kind: "PyTorch",
    href: "https://github.com/marcxxz21/Diabetic-Retinopathy-Classification-Using-CNNs-and-ResNet-50-PyTorch-",
    source: "https://github.com/marcxxz21/Diabetic-Retinopathy-Classification-Using-CNNs-and-ResNet-50-PyTorch-",
    live: false,
    icon: "eye"
  },
  {
    title: "Glioma Classification",
    summary: "Regularized logistic regression on high-dimensional TCGA genomic data",
    kind: "scikit-learn",
    href: "https://github.com/marcxxz21/Glioma-Classification-Using-Regularized-Logistic-Regression-on-TCGA-Genomic-Data",
    source: "https://github.com/marcxxz21/Glioma-Classification-Using-Regularized-Logistic-Regression-on-TCGA-Genomic-Data",
    live: false,
    icon: "dna"
  },
  {
    title: "Blackjack Hi-Lo with Bayesian Inference",
    summary: "Simulation that adds Bayesian reasoning to Hi-Lo card counting and bet sizing",
    kind: "Python",
    href: "https://github.com/marcxxz21/Hi-Lo-Card-Counting-Model",
    source: "https://github.com/marcxxz21/Hi-Lo-Card-Counting-Model",
    live: false,
    icon: "cards"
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
    detail: "Physics-based problem solving, modeling, computation, and research methods."
  }
];

// Honours and competition results. year is left out where it isn't known.
export const achievements: { title: string; context: string; year?: string; kind: "honor" | "finalist"; logo?: string }[] = [
  { title: "Cum Laude", context: "BS Applied Physics, University of the Philippines", year: "2026", kind: "honor", logo: "/images/logos/up.png" },
  { title: "Finalist", context: "P&G Next AIdeathon", year: "2026", kind: "finalist", logo: "/images/logos/pg.svg" },
  { title: "Merit Scholar", context: "DOST-SEI", year: "2022", kind: "honor", logo: "/images/logos/dost-sei.svg" },
  { title: "Bot Finalist", context: "Grokbot Manila Meetup", year: "2026", kind: "finalist", logo: "/images/logos/grokbot.png" }
];

// Highlight cards under the stats. Each has its own pixel motif and palette.
export type Featured = {
  eyebrow: string;
  title: string;
  detail: string;
  meta: string;
  href?: string;
  motif: "chat" | "candles" | "seismo";
  palette: [string, string, string];
  ink: string;
  soft: string;
};

export const featured: Featured[] = [
  {
    eyebrow: "TM Bootcamp",
    title: "Friday",
    detail: "RAG assistant for card support agents. Every answer cites its sources.",
    meta: "27/27 evals",
    motif: "chat",
    palette: ["#173029", "#21453a", "#2f6352"],
    ink: "#eef4f0",
    soft: "#b6cdc3"
  },
  {
    eyebrow: "Live app",
    title: "StockSage",
    detail: "Stock analysis and forecasting dashboard with prediction signals.",
    meta: "Next.js · FastAPI · PyTorch",
    href: "https://stocksage-dashboard-one.vercel.app",
    motif: "candles",
    palette: ["#101a2b", "#16253d", "#1f3554"],
    ink: "#e8eef8",
    soft: "#a6b4c9"
  },
  {
    eyebrow: "Databricks pipeline",
    title: "PH Daily Earthquake",
    detail: "Daily Bronze-Silver-Gold pipeline for Philippine seismic trends.",
    meta: "PySpark · Delta Lake",
    href: "https://github.com/marcxxz21/ph_earthquake_pipeline",
    motif: "seismo",
    palette: ["#2b1410", "#401c15", "#5a271b"],
    ink: "#f8ebe6",
    soft: "#d6b0a4"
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
    image: "/images/gallery-1.png",
    position: "50% 50%"
  },
  {
    title: "Mammography phantom research",
    image: "/images/gallery-2.png",
    position: "50% 50%"
  }
];

// Photos in the shuffle stack on /about, front card first.
export const aboutPhotos = [
  { src: "/images/about-cafe.jpg", alt: "Marc at a café", position: "50% 55%" },
  { src: "/images/gallery-pg-next.jpg", alt: "Marc at P&G NEXT 2026", position: "38% 50%" },
  { src: "/images/gallery-tm-office.jpg", alt: "Marc at the Thinking Machines office", position: "60% 40%" },
  { src: "/images/gallery-1.png", alt: "Marc presenting StockSage", position: "50% 50%" },
  { src: "/images/gallery-tm-lounge.jpg", alt: "Marc in the Thinking Machines lounge", position: "50% 40%" },
  { src: "/images/gallery-2.png", alt: "Marc presenting his mammography phantom research", position: "40% 50%" }
];
