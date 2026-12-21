export const profile = {
  name: "Marc Cedric Asas",
  location: "Metro Manila, Philippines",
  roles: ["Applied Physics", "Data Engineer", "AI"],
  headline: "Data and Analytics Engineer",
  timezone: "Asia/Manila",
  affiliation: "University of the Philippines",
  email: "marcasas0521@gmail.com",
  avatarUrl: "/images/Profile.jpg",
  github: "https://github.com/marcxxz21"
};

export const about = [
  "I'm an aspiring data engineer focused on developing practical software solutions, data pipelines, and intelligent systems. My work centers on building functional, reliable, and efficient projects that solve real problems through code, data, and automation.",
  "I have experience working on software-based projects that emphasize usability, functionality, and meaningful impact. With a background in applied physics, I bring a strong analytical and problem-solving approach to development, especially in areas involving data processing, modeling, and system design.",
  "Recently, I've been exploring large language models, artificial intelligence, and neural networks, with a growing interest in how these technologies can be integrated into modern applications. I'm especially interested in combining physics-based thinking with AI-driven tools to create smarter, more useful, and future-ready solutions."
];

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
    role: "Data and Analytics Engineer",
    company: "Thinking Machines",
    period: "2026 to Present",
    detail: "Working on data systems, analytics engineering, and practical AI workflows."
  },
  {
    role: "Member",
    company: "Data Engineering Pilipinas",
    period: "2026 to Present",
    detail: "Community member focused on data engineering practice in the Philippines."
  },
  {
    role: "BS Applied Physics",
    company: "University of the Philippines",
    period: "Present",
    detail: "Physics-based problem solving, modeling, computation, and research methods."
  }
];

// Capstones from the Thinking Machines engineering bootcamp (Oct to Dec 2026).
// Repos are private, so these cards describe the work without linking to it.
export const capstones = {
  genai: {
    label: "GenAI capstone",
    title: "Friday, a RAG assistant for card support agents",
    detail:
      "Streamlit and FastAPI over Azure OpenAI, ChromaDB and PostgreSQL. Every answer cites its sources, and answers without a valid citation are withheld.",
    metric: "27/27",
    metricLabel: "eval cases passed",
    citations: ["S1", "S2", "S3", "C1"]
  },
  de: {
    label: "DE capstone",
    title: "Medallion pipeline with a data-quality review store",
    detail: "Dagster and PostgreSQL, idempotent publishing with read-back checks.",
    metric: "1,975",
    metricLabel: "tests, 97% coverage",
    layers: [
      { name: "Bronze", rows: 416 },
      { name: "Silver", rows: 207 },
      { name: "Gold", rows: 207 }
    ]
  },
  infra: {
    label: "Infra capstone",
    title: "Azure VM and managed Postgres through Terraform",
    detail: "GitHub Actions with gated apply and destroy, and verification inside the pipeline.",
    metric: "$75.95",
    metricLabel: "per month, 38% of budget",
    budgetShare: 0.38
  }
};

export const memberships = [
  {
    label: "Data Engineering Pilipinas",
    href: "https://www.linkedin.com/company/data-engineering-pilipinas/"
  },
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

export const gallery = [
  {
    title: "StockSage presentation",
    image: "/images/gallery-1.png"
  },
  {
    title: "Mammography phantom research",
    image: "/images/gallery-2.png"
  }
];
