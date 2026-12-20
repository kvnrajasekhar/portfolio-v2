// Content from the supplied Rajasekhar_Software_Engineer_1.pdf.
export const RESUME_DATA = {
  identity: {
    name: "K.V.N. RAJASEKHAR",
    role: "Software Developer",
    phone: "+91 63004 13643",
    location: "Hyderabad, India",
    email: "kanagalavnrajasekhar@gmail.com",
    portfolio: "vnrajasekhar.dev",
    linkedin: "linkedin.com/in/kvnrs23",
    github: "github.com/kvnrajasekhar",
  },
  skills: {
    Languages: ["TypeScript", "JavaScript", "Python", "SQL"],
    Backend: ["NestJS", "FastAPI", "Node.js", "Express.js", "RESTful APIs", "Apache Kafka", "BullMQ", "Socket.IO", "JWT"],
    "Databases & Caching": ["PostgreSQL", "Oracle SQL", "SQL Server", "MongoDB", "Redis"],
    "Testing & DevOps": ["Pytest (pytest-asyncio)", "Jest", "Node Test Runner", "Docker", "AWS (EC2, RDS, IAM)", "Git/GitHub"],
    "Core & Frontend": ["Data Structures & Algorithms", "System Design", "Scrum", "Code Reviews", "React.js", "React Native (Expo)"],
  },
  experience: [{
    id: "cognizant_developer",
    role: "Software Developer",
    company: "Cognizant Technology Solutions",
    period: "Sep 2025 – Present",
    location: "Hyderabad, India",
    stack: ["NestJS", "TypeScript", "RESTful APIs", "Redis", "Scrum"],
    bullets: [
      { text: "Delivered NestJS/TypeScript REST API enhancements, defect fixes, and legacy refactoring for a production retirement benefits mobile backend in a Scrum team.", metric: "NestJS/TypeScript", metricType: "delivery" },
      { text: "Updated token validation flows and maintained Redis-backed session/refresh tokens and navigation metadata, preserving full backward compatibility with email OTP multi-factor authentication.", metric: "backward compatibility", metricType: "reliability" },
      { text: "Investigated production auth failures and API error spikes via monitoring dashboards to isolate root causes, documenting recurring fixes in internal runbooks to speed up team triage.", metric: "internal runbooks", metricType: "reliability" },
      { text: "Participated in peer code reviews and used generative AI coding assistants to accelerate routine development, manually auditing and validating edge cases before every merge.", metric: "peer code reviews", metricType: "delivery" },
    ],
  }],
  projects: [
    {
      id: "qotes", name: "Qotes", subtitle: "Full-Stack Text-Based Social Application",
      stack: ["Expo", "TypeScript", "NestJS", "MongoDB", "Redis", "Apache Kafka", "BullMQ"],
      links: [
        { label: "qotes-app", url: "https://github.com/kvnrajasekhar/qotes-app" },
        { label: "qotes-server", url: "https://github.com/kvnrajasekhar/qotes-server" },
      ],
      bullets: [
        "Built a cross-platform quote-sharing app (iOS, Android, web) from a single Expo codebase backed by 58 NestJS REST API handlers, supporting 3 cursor-paginated feeds, threaded comments, bookmarks, and search across quotes, users, hashtags.",
        "Decoupled asynchronous workflows using Apache Kafka domain events, BullMQ retry queues, and Socket.IO updates, while reducing searchUser latency by 72% (430 ms to 120 ms) via Redis caching and MongoDB compound indexes.",
        "Validated authentication, API contracts, and moderation with 156 passing automated tests across Jest and Node's built-in test runner, including a concurrency regression test confirming 3 simultaneous 401 responses trigger strictly 1 token refresh.",
      ],
    },
    {
      id: "clandexis", name: "Clandexis", subtitle: "WhatsApp-Based Sales & Ledger Application",
      stack: ["Python", "FastAPI", "PostgreSQL", "Docker", "AWS (EC2, RDS)", "Google Gemini AI"],
      links: [{ label: "Clandexis", url: "https://github.com/kvnrajasekhar/Clandexis" }],
      bullets: [
        "Built a zero-UI WhatsApp ERP (34 FastAPI endpoints, Meta Cloud API v21.0, React/Vite) using Gemini to parse voice, Kacha Bill images, PDFs, and text (Hindi, Telugu, English, Hinglish) into double-entry ledgers and SHA-256 PDF invoices, routing <0.85 confidence to WhatsApp approval.",
        "Engineered a 16-table multi-tenant PostgreSQL schema with GIN-indexed vernacular item aliases, database triggers enforcing balanced append-only accounting, ACID SELECT FOR UPDATE row-level locking for concurrent orders and split payments, and webhook idempotency keys to block duplicate writes.",
        "Verified financial math, onboarding state machines, PDF generation, and non-blocking async webhook ingestion (<1s HTTP 200 during simulated 5s AI stalls) across 227 automated pytest cases (29 modules) and PostgreSQL E2E checks; deployed via multi-stage Docker on AWS EC2 and RDS.",
      ],
    },
  ],
  education: [{ degree: "Bachelor of Technology in Computer Science and Engineering (IoT)", institution: "R.V.R. & J.C. College of Engineering, Guntur", gpa: "9.22 / 10.0", period: "2021 – 2025" }],
  certifications: [
    { name: "Claude Certified Developer - Foundations", issuer: "Anthropic", status: "Completed" },
    { name: "AWS Certified Developer Associate", issuer: "AWS", status: "In Progress", year: "Expected Jan 2027" },
  ],
  leadership: [{ role: "Best Cadet Award 2024", org: "1 (A) ENGR COY NCC, Guntur Group", frame: "NCC Leadership", desc: "AP & Telangana Directorate." }],
  achievements: [
    { title: "Competitive Programming", detail: "Solved 230+ DSA problems on LeetCode & GeeksforGeeks." },
  ],
};
