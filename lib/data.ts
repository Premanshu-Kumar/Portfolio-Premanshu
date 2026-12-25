export const person = {
  name: "Premanshu Kumar",
  line: "I build machine learning models from raw data, then test whether they deserve to be believed.",
  sub: "Computer science student at Lovely Professional University, open to remote work and relocation.",
  email: "premanshuu@outlook.com",
  links: [
    { label: "GitHub", href: "https://github.com/Premanshu-Kumar" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/premanshukumar" },
    { label: "X", href: "https://x.com/premanshuuuuu" },
    { label: "Instagram", href: "https://www.instagram.com/nt_ur_premanshu/" },
  ],
};

export type Project = {
  slug: string;
  name: string;
  title: string;
  field: string;
  summary: string;
  repo: string;
  live?: { label: string; href: string };
  /** Set on work done with others: my part, and who else built it. */
  team?: { part: string; people: { name: string; href?: string }[] };
  stats: { value: string; label: string }[];
  stack: string[];
  problem: string[];
  built: string[];
  happened: string[];
  fix: string[];
};

const gh = "https://github.com/Premanshu-Kumar/";

export const projects: Project[] = [
  {
    slug: "astra",
    name: "ASTRA",
    title: "Sorting stars by how their light changes",
    field: "Deep learning research",
    summary:
      "A research pipeline and web platform that classifies variable stars from NASA TESS brightness measurements.",
    repo: "https://github.com/yeshika-02/ASTRA",
    team: {
      part: "I worked on the data and the model.",
      people: [
        { name: "Soumyadeb Tripathy", href: "https://github.com/Rexy-5097" },
        { name: "yeshika-02", href: "https://github.com/yeshika-02" },
        { name: "Lakshya Agarwal" },
        { name: "Arnav Singh" },
      ],
    },
    live: { label: "Open the platform", href: "https://astra-psi-vert.vercel.app" },
    stats: [
      { value: "78.2%", label: "correct on 142 unseen stars" },
      { value: "0.768", label: "macro F1 across five classes" },
      { value: "944", label: "stars, split and locked by checksum" },
    ],
    stack: ["Python", "PyTorch", "ONNX", "NumPy", "Matplotlib", "Seaborn", "Next.js", "TypeScript", "Three.js"],
    problem: [
      "Some stars change brightness in regular patterns, and the pattern says what kind of star it is. NASA’s TESS telescope records far more of these light curves than people can sort by eye.",
    ],
    built: [
      "A hybrid of a convolutional network and a transformer with 1.37 million parameters. It reads each star twice: once as raw brightness over time, and once folded over the star’s own period.",
      "The pipeline checks a SHA-256 hash for every star and every data split before it runs, so a result can always be tied to the exact data behind it. Predictions come with calibrated confidence and an uncertainty estimate.",
    ],
    happened: [
      "The production model classified 111 of 142 held-out stars correctly. It is strong on RR Lyrae stars (F1 0.94) and eclipsing binaries (0.91), and weak on solar-like stars (0.52).",
      "Tested against simple baselines, a random forest using only period, amplitude and signal strength scored 86.6% on the same stars.",
    ],
    fix: [
      "That baseline is the most useful result in the project. It suggests the labels are tangled up with how each star was catalogued, so the headline accuracy needs re-evaluating. The audit and the plan to fix it are published in the repository.",
      "The trained weights aren’t published yet. Until they are, the live platform says that prediction is unavailable instead of showing made-up output.",
    ],
  },
  {
    slug: "airlytics",
    name: "Airlytics",
    title: "What a flight should cost, and why",
    field: "Predictive analytics",
    summary:
      "Estimates airfares from route, airline, timing and stops, then explains which of those drove the price.",
    repo: gh + "Airlytics",
    stats: [
      { value: "0.902", label: "R² on unseen fares" },
      { value: "640", label: "average error, in fare units" },
      { value: "5", label: "models compared" },
    ],
    stack: ["Python", "scikit-learn", "XGBoost", "SHAP", "Pandas", "NumPy", "Matplotlib", "Seaborn", "FastAPI", "Streamlit", "Next.js", "TypeScript"],
    problem: [
      "Airfares depend on many things at once: airline, route, stops, season and time of day. That makes it hard for a traveller to tell whether a price is reasonable.",
    ],
    built: [
      "An end-to-end pipeline: cleaning, exploration, feature engineering, five trained models, a held-out evaluation and an interactive estimator. SHAP values explain every estimate.",
    ],
    happened: [
      "The random forest won, with an average error of 640 fare units on 2,093 unseen flights. Linear regression’s error was 1,514, so most of the signal is in how the features interact.",
      "Flight duration influenced prices most, followed by airline.",
    ],
    fix: [
      "The errors are largest on the rare, expensive tickets, where there are few examples to learn from. The data is historical, so this estimates what a similar flight cost, not what tomorrow’s will.",
    ],
  },
  {
    slug: "arbiter",
    name: "Arbiter",
    title: "Ask a spreadsheet a question",
    field: "AI agents",
    summary:
      "A data analyst that answers plain-English questions about a CSV or Excel file, and shows how it got each answer. Use it online, on your own computer or inside Excel.",
    repo: gh + "Arbiter",
    live: { label: "Try it live", href: "https://askarbiter.vercel.app" },
    stats: [
      { value: "4", label: "ways to use it: online, a website on your PC, Excel and Streamlit" },
      { value: "8 of 8", label: "results correct in a small check with known answers" },
      { value: "19 s", label: "per question on average with a small local model, down from about 40" },
    ],
    stack: ["Python", "LangGraph", "Ollama", "DuckDB", "Pandas", "Plotly", "FastAPI", "React", "TypeScript", "Office.js", "Streamlit", "SQL"],
    problem: [
      "Language models can write analysis code, but they also write code that fails or answers the wrong question. Sending private spreadsheets to a hosted model is often not an option either.",
    ],
    built: [
      "A LangGraph workflow that separates deciding from generating. A small decision engine, Jev, chooses SQL or Python, picks the chart and judges the result, with built-in rules when Jev isn’t set up. A local model running in Ollama writes the code and the summary.",
      "Generated code passes a safety check, can’t open files, and has a time limit. When it fails, the error goes back to the model, with a limited number of retries.",
      "You can open it as a React website or as a pane inside desktop Excel, where answers go to a new sheet. The public demo saves nothing and uses built-in rules instead of an AI model, so simple questions work best there.",
    ],
    happened: [
      "Testing with a real model turned up a serious fault. The result tables were right, but the written summary invented numbers: it said 250 people had joined when the table said 27.",
      "Now a summary with a number that isn’t in the result is replaced by the computed answer, and the key insights are calculated instead of written by the model. In the same eight questions, no invented numbers were left.",
    ],
    fix: [
      "The number check can’t catch wrong wording, and eight questions on one small dataset is a small test. The decision engine still has no published comparison with a language model.",
      "Generated Python runs inside the app itself, with restrictions. That isn’t a hard security boundary, so stronger isolation is worth adding.",
    ],
  },
  {
    slug: "revenue-recovery",
    name: "Revenue-Recovery",
    title: "Chasing late payments, within limits",
    field: "AI agents",
    summary:
      "An agent that finds failed payments and overdue invoices, picks the next step, and asks a person before touching anything large.",
    repo: gh + "Revenue-Recovery",
    stats: [
      { value: "₹10,000", label: "or less, and the agent can act alone" },
      { value: "₹50,000", label: "is the ceiling; above it, a person must approve" },
      { value: "3", label: "retries or messages at most, then it stops" },
    ],
    stack: ["Python", "FastAPI", "scikit-learn", "React", "JavaScript", "Docker"],
    problem: [
      "Businesses lose money to failed payments and forgotten invoices. Following up by hand is slow, but letting software contact customers and retry cards unchecked is risky.",
      "I built this for the AI revenue recovery track of a Razorpay challenge.",
    ],
    built: [
      "Each case gets a likely cause, an estimated chance of recovery and a priority score. The agent then plans a sequence of steps, such as a retry, an email or a WhatsApp message in English, Hindi or Hinglish.",
      "The agent never has the last word. Every action goes through fixed rules that can allow it, block it or send it to a person, and each decision is written to an audit log.",
    ],
    happened: [
      "The whole loop works from detection to audit log, with a FastAPI service behind a React dashboard. Payments are simulated, so the recovery totals in the repository show the flow working. They are not money recovered for a real business.",
    ],
    fix: [
      "The model that estimates recovery learns from generated data, and the baseline it is compared with is a fixed assumption. Both need real payment history before any improvement can be claimed.",
      "The batch simulation also approves large cases by itself by default. That is handy for a demo, but it should be off anywhere real.",
    ],
  },
  {
    slug: "cognexa",
    name: "Cognexa",
    title: "Answers from your own documents",
    field: "Retrieval and language models",
    summary:
      "A chat app for PDF, Word and text files. It answers from your documents, checks the answer against them, and highlights the sentence it came from.",
    repo: gh + "Cognexa",
    stats: [
      { value: "93%", label: "of 30 held-out questions found the right page in the top 5" },
      { value: "19 of 20", label: "answers by a real AI model were right, checked by hand" },
      { value: "48 of 48", label: "test answers judged correctly by the checking step" },
    ],
    stack: ["Python", "Flask", "ChromaDB", "LangChain", "React", "JavaScript", "SQLite", "Docker"],
    problem: [
      "A general chatbot hasn’t read your documents, and it may invent an answer instead of saying so. I wanted answers that come from a known set of files and can be checked.",
    ],
    built: [
      "Every question goes through three steps: Judge, Execute and Verify. Judge decides whether it needs an answer, a summary or a comparison. Execute finds the right passages and has a language model from OpenAI or Groq write from them. Verify compares each statement and figure with those passages.",
      "Search works by meaning and by exact words, then a second model puts the best passages first. An answer that fails the check is rewritten once. If it fails again, Cognexa says so instead of showing it.",
      "The React chat page shows answers as they are written, with the supporting sentence highlighted. It has accounts, private chats and daily limits, and runs with Docker.",
    ],
    happened: [
      "I tested search with 153 questions about 24 pages of sample HR policies. On the 30 questions never used for tuning, the right page came first 80% of the time, against 70% with search by meaning alone.",
      "Of 20 answers by a real AI model, 19 were right, including all four where it should say it doesn’t know. The other one missed the page it needed.",
    ],
    fix: [
      "Twenty answers and 48 short, clear-cut checks are small tests, so expect more mistakes in real use. A test of the AI’s answers to all 153 questions is under way.",
      "Search is weakest on everyday wording that shares few words with the document: there, the right page came first 69% of the time.",
    ],
  },
  {
    slug: "oncopath",
    name: "Oncopath",
    title: "Looking for pancreatic cancer in CT slices",
    field: "Medical imaging research",
    summary:
      "Transfer learning on abdominal CT images, with heatmaps that show where the network was looking.",
    repo: gh + "Oncopath",
    live: { label: "Open the project page", href: "https://premanshu-kumar.github.io/Oncopath/" },
    stats: [
      { value: "77.1%", label: "of 310 test slices correct" },
      { value: "0.889", label: "area under the ROC curve" },
      { value: "3.19×", label: "faster image loading" },
    ],
    stack: ["Python", "TensorFlow", "NumPy", "Matplotlib", "FastAPI", "Docker", "Next.js", "TypeScript"],
    problem: [
      "Pancreatic cancer is often found late because early signs on a CT scan are subtle. I wanted to see how far a pre-trained network could get, and whether its reasoning could be made visible.",
    ],
    built: [
      "A ResNet50 model trained in two phases, with CT-specific contrast windowing. Grad-CAM heatmaps show the regions behind each prediction, and a FastAPI app serves the results with a PDF report.",
      "I also rebuilt the image loading pipeline, taking it from 93.8 to 299.1 images per second.",
    ],
    happened: [
      "On the saved test run the model got 239 of 310 slices right. It caught 114 of 155 cancerous slices and missed 41.",
    ],
    fix: [
      "Missing 41 cancerous slices is far too many for clinical use. This is a learning project, not a diagnostic tool.",
      "My dataset check also flagged 70 duplicate files, including test images that appear in the validation set. Removing them and scoring again comes before any other improvement.",
    ],
  },
];

/** The fields in About me. `proof` lists the projects that show each one. */
export const fields: { name: string; text: string; proof: string[] }[] = [
  { name: "Data science", text: "I clean raw data, explore it and test what it says, mostly in Python and SQL, with Power BI when the answer needs to reach people who don’t write code.", proof: ["airlytics", "astra"] },
  { name: "AI and machine learning", text: "I train and test models, from random forests to deep networks, and build AI agents that work within clear limits.", proof: ["oncopath", "arbiter"] },
  { name: "Full stack", text: "I turn models into things people can use, with React and Next.js in front and FastAPI or Flask behind.", proof: ["revenue-recovery", "airlytics"] },
  { name: "Digital marketing", text: "I work across SEO, social media, ads and content to help the right people find a product. I treat a campaign like any other data problem: measure it, compare it, improve it.", proof: [] },
];

export const method = [
  ["Collect", "Find data that can answer the question, and record where it came from.", "ASTRA starts from public NASA TESS observations matched to a star catalogue."],
  ["Clean", "Remove duplicates, gaps and impossible values before anything learns from them.", "Airlytics keeps 10,462 fares after cleaning the raw spreadsheet."],
  ["Shape", "Turn raw columns into features a model can use.", "Airlytics turns dates into cyclic months, days of the week and route legs."],
  ["Train", "Start simple, then add complexity only where it earns its place.", "Airlytics compares five models, from linear regression to XGBoost."],
  ["Test", "Score on data the model has never seen, against a baseline that could embarrass it.", "ASTRA holds back 142 stars and publishes the simple baseline that beat it."],
  ["Explain", "Show why a prediction came out the way it did.", "Oncopath draws Grad-CAM heatmaps; Airlytics breaks each fare down with SHAP."],
  ["Ship", "Put it behind an interface someone else can use.", "FastAPI services, Streamlit dashboards and Next.js front ends."],
];

/* mono: single-colour or dark logo, drawn in bone so it reads on a dark tile */
export type Tech = { name: string; icon?: string; mono?: boolean };
export const tech: { group: string; items: Tech[] }[] = [
  { group: "Languages", items: [
    { name: "Python", icon: "python" }, { name: "SQL" },
    { name: "JavaScript", icon: "javascript" }, { name: "TypeScript", icon: "typescript" } ] },
  { group: "Data", items: [
    { name: "Pandas", icon: "pandas", mono: true }, { name: "NumPy", icon: "numpy" },
    { name: "DuckDB", icon: "duckdb", mono: true }, { name: "ChromaDB" }, { name: "SQLite" } ] },
  { group: "Machine learning", items: [
    { name: "scikit-learn", icon: "scikitlearn" }, { name: "PyTorch", icon: "pytorch" },
    { name: "TensorFlow", icon: "tensorflow" }, { name: "XGBoost" }, { name: "SHAP" },
    { name: "ONNX", icon: "onnx", mono: true } ] },
  { group: "Visualisation", items: [
    { name: "Matplotlib", icon: "matplotlib" }, { name: "Seaborn" },
    { name: "Plotly", icon: "plotly" }, { name: "Three.js", icon: "threejs", mono: true } ] },
  { group: "Building and shipping", items: [
    { name: "FastAPI", icon: "fastapi" }, { name: "Flask", icon: "flask", mono: true },
    { name: "Streamlit", icon: "streamlit" }, { name: "LangGraph", icon: "langgraph", mono: true },
    { name: "LangChain", icon: "langchain", mono: true }, { name: "React", icon: "react" },
    { name: "Next.js", icon: "nextjs" }, { name: "Office.js" }, { name: "Docker", icon: "docker" } ] },
];

/** For each project: the rule its design protects, and its weakest point. */
export const audit: Record<string, { rule: string; weakness: string }> = {
  astra: {
    rule: "No run starts until every star and every data split matches its SHA‑256 hash.",
    weakness: "A simple baseline scored 86.6% against the model’s 78.2%, so the labels need another look.",
  },
  airlytics: {
    rule: "No fare is estimated without SHAP values that explain what drove it.",
    weakness: "The errors are largest on rare, expensive tickets, and the fares are historical.",
  },
  arbiter: {
    rule: "The model that writes the code never decides whether the result is right.",
    weakness: "Its number check can’t catch wrong wording, and the decision engine has no published benchmark yet.",
  },
  "revenue-recovery": {
    rule: "The agent never has the last word. Fixed rules allow, block or escalate every action.",
    weakness: "Payments are simulated. No real money has been recovered.",
  },
  cognexa: {
    rule: "An answer that fails the check against your documents is never shown as verified.",
    weakness: "Only 20 AI answers have been checked so far, and everyday wording can still miss the right page.",
  },
  oncopath: {
    rule: "Every prediction has to show where on the scan the network was looking.",
    weakness: "It missed 41 of 155 cancerous slices, and 70 duplicate files still need removing.",
  },
};

export const tally = {
  projects: projects.length,
  weaknesses: Object.keys(audit).length,
  unseen: 142 + 2093 + 310, // held-out test sets: ASTRA stars, Airlytics flights, Oncopath slices
  tools: tech.flatMap((g) => g.items).filter((t) => projects.some((p) => p.stack.includes(t.name))).length,
};

/** The dragon emblem, on a 32 by 32 grid. */
export const EMBLEM = "M5 9c6 0 9 3 11 8 2-5 5-8 11-8-2 3-2 5-1 8-3-1-5 0-6 2-2 0-3 2-4 6-1-4-2-6-4-6-1-2-3-3-6-2 1-3 1-5-1-8Z";
