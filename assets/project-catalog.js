// Public portfolio metadata and static screenshots only. Private project URLs are deliberately omitted.
export const projects = [
  {
    "key": "nippon",
    "name": "Nippon Hasha Survey",
    "type": "Client project · Full stack",
    "summary": "Turns customer feedback into structured survey responses for a restaurant.",
    "details": "Customers are prompted to have their receipt number ready before starting the survey. The application connects authentication, response collection, and a SQL-backed system.",
    "role": "Full-stack development across the survey interface, authentication, and database integration.",
    "tools": "JavaScript, SQL",
    "url": "https://survey.nipponhasha.com/",
    "demo": "survey"
  },
  {
    "key": "whered",
    "name": "Where’d It Go?",
    "type": "Personal project · Expense tracker",
    "summary": "A local-first expense tracker for logging purchases and understanding where your money goes.",
    "details": "Quick expense logging, monthly budgets, spending analytics, and Catch-Up for missed or unfinished entries. Records stay in the browser, with CSV export, JSON backup and import, and offline support after a first online visit.",
    "role": "Built the responsive interface, local expense workflows, spending analytics, and offline-capable app.",
    "tools": "Next.js, React, TypeScript, Tailwind CSS",
    "url": "https://crstntaro.github.io/WD_GO_LazyExpenses/"
  },
  {
    "key": "taro",
    "name": "Taro — Internship Journal",
    "type": "Personal project · Workflow tool",
    "summary": "A personal internship journal that turns scattered research and application steps into a clearer workflow.",
    "problem": "Company research, role requirements, drafts, and follow-ups can become scattered across tabs, email, and notes. It becomes difficult to see what matters and what to do next.",
    "details": "Company context, role requirements, explainable skill-fit checks, draft preparation, and separate New, Shortlist, and Applied sections. Public employer-feed checks keep opportunities current. The preview uses a demonstration profile; real applications, emails, notes, and account details are omitted.",
    "role": "Problem framing, interface design, frontend development, matching logic, and workflow automation.",
    "tools": "React, TypeScript, Vite, GitHub Actions",
    "previewOnly": true
  },
  {
    "key": "primo",
    "name": "PrimoDos Garage",
    "type": "Demo project · POS & inventory",
    "summary": "A motorcycle shop demo that connects counter sales with stock visibility and restocking.",
    "problem": "Selling parts and labor while tracking stock separately can make it difficult to keep quantities accurate and notice what needs replenishing.",
    "details": "Parts and labor checkout, printable receipts, stock-status filters, delivery receiving, and supplier-grouped restocking suggestions. The portfolio shows system screens using entirely synthetic inventory, staff, prices, and stock quantities. Real sales and stock records are omitted.",
    "role": "Interface development, checkout and receipt workflows, browser-based inventory logic, and rule-based restocking suggestions.",
    "tools": "HTML, CSS, JavaScript, localStorage",
    "previewOnly": true
  },
  {
    "key": "cgdev",
    "name": "CG.dev",
    "type": "Personal project · Document studio",
    "summary": "A private, browser-based document studio for quotations, proposals, and invoices.",
    "problem": "Preparing client documents in separate files makes pricing, terms, versions, and follow-ups harder to keep consistent.",
    "details": "A four-step People → Scope → Details → Review editor, live A4 previews, multi-page PDF printing, quotation-to-invoice conversion, draft recovery, and validated JSON backups. The portfolio shows fictional example documents and system screens. Real documents and client information are omitted.",
    "role": "Product framing, interface design, document workflows, currency calculations, and reliable browser persistence.",
    "tools": "HTML, CSS, JavaScript, browser storage",
    "previewVersion": "studio-20261223",
    "previewOnly": true
  },
  {
    "key": "bone",
    "name": "BoneAppetite",
    "type": "Hackathon · Map application",
    "summary": "Helps dog owners find restaurants that welcome their pets.",
    "details": "Visitors can choose a province or use their location to open the Philippine map. The landing page points visitors to details such as outdoor seating and leash rules.",
    "role": "Worked on the hackathon web application and its location-based restaurant discovery.",
    "tools": "JavaScript, Leaflet",
    "url": "https://crstntaro.github.io/SajaBoysRepo/"
  },
  {
    "key": "navitas",
    "name": "Navitas",
    "type": "Freelance · Company website",
    "summary": "A company portfolio for a Philippine generator systems supplier.",
    "details": "Introduces the company and its custom-assembled generator systems, with routes to products, inquiries, and quote requests.",
    "role": "Built the company portfolio as a freelance project.",
    "url": "https://crstntaro.github.io/navitas/"
  },
  {
    "key": "twistara",
    "name": "Twistara",
    "type": "Client project · Storefront",
    "summary": "A storefront for a detachable makeup brush with interchangeable heads.",
    "details": "The landing page explains the product, then leads shoppers into the catalog, cart, and checkout flow.",
    "role": "Built the commissioned storefront and its shopping flow.",
    "url": "https://crstntaro.github.io/Twistara/"
  },
  {
    "key": "bambrella",
    "name": "Bambrella",
    "type": "Client project · Storefront",
    "summary": "A small-business storefront for bamboo umbrellas.",
    "details": "The site introduces the brand and its product, with separate areas for product information, impact, and help.",
    "role": "Developed the storefront in HTML, CSS, and JavaScript.",
    "tools": "HTML, CSS, JavaScript",
    "url": "https://crstntaro.github.io/Bambrella/"
  },
  {
    "key": "pixel",
    "name": "Pixel Art Board",
    "type": "Personal project · Experiment",
    "summary": "A shared wall for tiny 16 × 16 drawings.",
    "details": "Visitors choose a color, draw on the grid, and save their artwork to the community wall.",
    "role": "Built the drawing interface and collaborative wall as a personal experiment.",
    "url": "https://crstntaro.github.io/pixel-art-wall/"
  },
  {
    "key": "wordle",
    "name": "Wordle Clone",
    "type": "Personal project · Experiment",
    "summary": "A browser word puzzle with an on-screen keyboard.",
    "details": "The project explores input handling and the visual feedback that follows each guess.",
    "role": "Recreated the interaction as a personal JavaScript exercise.",
    "tools": "JavaScript",
    "url": "https://crstntaro.github.io/wordle-clone/"
  }
];
const restrictedProjects = new Set(['taro', 'cgdev', 'primo']);
export const publicProjectUrl = project => restrictedProjects.has(project.key) ? '' : project.url || '';
export const projectScreens = {
  "taro": [
    {
      "label": "Welcome",
      "image": "assets/project-previews/taro.webp",
      "caption": "Public welcome interface."
    },
    {
      "label": "Journal",
      "image": "assets/project-previews/taro-journal.webp",
      "caption": "Demonstration profile and public opportunities. No real applications or emails."
    }
  ],
  "cgdev": [
    {
      "label": "Welcome",
      "image": "assets/project-previews/cgdev.webp",
      "caption": "Public welcome screen with a fictional example quotation."
    },
    {
      "label": "Library",
      "image": "assets/project-previews/cgdev-library.webp",
      "caption": "Sample documents and a demonstration studio profile."
    },
    {
      "label": "Editor",
      "image": "assets/project-previews/cgdev-editor.webp",
      "caption": "Guided document editing with fictional client and project details."
    },
    {
      "label": "Review",
      "image": "assets/project-previews/cgdev-review.webp",
      "caption": "Review and PDF layout using a sample document."
    }
  ],
  "primo": [
    {
      "label": "Welcome",
      "image": "assets/project-previews/primo.webp",
      "caption": "Public system introduction."
    },
    {
      "label": "POS",
      "image": "assets/project-previews/primo-pos.webp",
      "caption": "Demonstration cart, staff, products, and prices. No real sale."
    },
    {
      "label": "Dashboard",
      "image": "assets/project-previews/primo-dashboard.webp",
      "caption": "Stock health using a completely synthetic inventory."
    },
    {
      "label": "Inventory",
      "image": "assets/project-previews/primo-inventory.webp",
      "caption": "Sample products and stock quantities only."
    },
    {
      "label": "Restocking",
      "image": "assets/project-previews/primo-restock.webp",
      "caption": "Restocking suggestions for fictional suppliers and stock."
    }
  ],
  "nippon": [
    {
      "label": "Page preview",
      "image": "assets/project-previews/nippon.webp",
      "caption": "Screenshot of the public project interface."
    }
  ],
  "whered": [
    {
      "label": "Spending overview",
      "image": "assets/project-previews/whered-dashboard.webp",
      "caption": "Spending overview with fictional demo records stored only in an isolated browser."
    },
    {
      "label": "Page preview",
      "image": "assets/project-previews/whered.webp",
      "caption": "Screenshot of the public project interface."
    }
  ],
  "bone": [
    {
      "label": "Page preview",
      "image": "assets/project-previews/bone.webp",
      "caption": "Screenshot of the public project interface."
    }
  ],
  "navitas": [
    {
      "label": "Page preview",
      "image": "assets/project-previews/navitas.webp",
      "caption": "Screenshot of the public project interface."
    }
  ],
  "twistara": [
    {
      "label": "Page preview",
      "image": "assets/project-previews/twistara.webp",
      "caption": "Screenshot of the public project interface."
    }
  ],
  "bambrella": [
    {
      "label": "Page preview",
      "image": "assets/project-previews/bambrella.webp",
      "caption": "Screenshot of the public project interface."
    }
  ],
  "pixel": [
    {
      "label": "Page preview",
      "image": "assets/project-previews/pixel.webp",
      "caption": "Screenshot of the public project interface."
    }
  ],
  "wordle": [
    {
      "label": "Page preview",
      "image": "assets/project-previews/wordle.webp",
      "caption": "Screenshot of the public project interface."
    }
  ]
};
