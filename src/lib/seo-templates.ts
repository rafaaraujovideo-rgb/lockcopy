export type SeoField = { page: string; label: string; type: "Short text" | "Long text" | "Files"; limit?: number; note: string; example?: string };
export type SeoTemplate = {
  slug: string;
  keyword: string;
  title: string;
  description: string;
  intro: string;
  fields: SeoField[];
  tips: string[];
  guidance?: { heading: string; paragraphs: string[] }[];
  /** Direct 2–3 sentence answer shown above the checklist. */
  summary?: string;
  mistakes?: string[];
  /** Slugs of closely related templates, linked before the full list. */
  related?: string[];
};

export const SEO_TEMPLATES: SeoTemplate[] = [
  {
    slug: "website-content-questionnaire",
    keyword: "Website content questionnaire template",
    title: "Website content questionnaire template (free) — Lockcopy",
    description: "A free website content questionnaire for web designers: every page, field and character limit to ask your client for, ready to send.",
    intro: "Use this questionnaire when a new business website is approved and you need the client's copy and photos before you can build. Each field has a suggested character limit so the text fits the design.",
    fields: [
      { page: "Home", label: "Main headline", type: "Short text", limit: 60, note: "One line about what the business does." },
      { page: "Home", label: "Supporting sentence", type: "Short text", limit: 160, note: "Who it is for and the main benefit." },
      { page: "Home", label: "Cover photo", type: "Files", note: "Landscape, at least 2000px wide." },
      { page: "About", label: "Your story", type: "Long text", limit: 600, note: "How it started and what makes you different." },
      { page: "About", label: "Team photos", type: "Files", note: "Same background and framing if possible." },
      { page: "Services", label: "Service name", type: "Short text", limit: 40, note: "Repeat for each service." },
      { page: "Services", label: "Service description", type: "Long text", limit: 280, note: "What is included and who it is for." },
      { page: "Contact", label: "Address, phone and email", type: "Long text", limit: 200, note: "Exactly as it should appear." },
      { page: "Contact", label: "Logo", type: "Files", note: "SVG or transparent PNG." },
    ],
    tips: [
      "Send it once the sitemap is approved, so the client fills only pages that exist.",
      "Give a deadline. Content without a date is the most common reason projects stall.",
      "Ask for one service per block instead of a single long list. It maps straight to a CMS collection.",
    ],
  },
  {
    slug: "web-design-intake-form",
    keyword: "Web design intake form template",
    title: "Web Design Intake Form Template (Free, Copy-Ready) — Lockcopy",
    description: "Free web design intake form template: the 8 questions to ask a new client before design starts — goals, brand assets, references and who writes the content.",
    summary: "A web design intake form collects what you need to start designing: what the business does, the goal of the new site, existing brand assets, reference sites and who will write the content. Send it in the first week, before the sitemap, and keep the page-by-page copy for a separate content questionnaire.",
    mistakes: [
      "Asking for every page's copy at intake. The client writes text for pages you may never build.",
      "Accepting \u201ca modern website\u201d as the goal. Ask which action the site should drive instead.",
      "Reference links without a reason. Ask what the client likes about each one.",
      "No named content owner. Reminders and questions then go to someone who cannot answer them.",
      "Collecting passwords in the form. Agree a safer way to share account access.",
    ],
    related: ["website-content-questionnaire", "webflow-cms-content-checklist"],
    intro: "An intake form for the first week of a web design project. It collects what you need to start designing: brand assets, references and who will supply the content.",
    fields: [
      { page: "Business", label: "Business name", type: "Short text", limit: 60, note: "As it should appear on the site.", example: "Harbour Physio" },
      { page: "Business", label: "What you do, in one sentence", type: "Short text", limit: 140, note: "Plain words, no slogans.", example: "Sports physiotherapy clinic in Bristol for runners and cyclists." },
      { page: "Goals", label: "Main goal of the new site", type: "Long text", limit: 400, note: "For example: more bookings, fewer phone questions.", example: "More online bookings for first assessments, fewer calls asking about prices." },
      { page: "Brand", label: "Current logos", type: "Files", note: "Every version you have." },
      { page: "Brand", label: "Colours and fonts", type: "Short text", limit: 120, note: "Hex codes or names, if known.", example: "Navy #1F2A44, sand #E8DCC8. Font unknown." },
      { page: "References", label: "Sites you like", type: "Long text", limit: 400, note: "Links and what you like about each." },
      { page: "References", label: "Brand imagery", type: "Files", note: "Photos you already own and can use." },
      { page: "Content", label: "Who writes the texts", type: "Short text", limit: 80, note: "Name and email of the person responsible.", example: "Sam Lee, sam@harbourphysio.example" },
    ],
    tips: [
      "Keep intake separate from content collection: intake starts the design, content finishes the build.",
      "Ask who owns the content early, so reminders go to the right person.",
    ],
    guidance: [
      {
        heading: "What should a client provide before web design begins?",
        paragraphs: [
          "Start with the business name and a plain-language description of what it does. Then ask for the main goal of the new website. ‘More bookings’ gives you a clearer direction than ‘a modern website’: it tells you which action the pages should support. Use these answers to guide the kickoff conversation, rather than treating the form as a finished project brief.",
          "Collect the existing logo versions, known colours and fonts, and brand photos the client has permission to use. If something is missing, ask them to say so instead of delaying the whole form. A missing logo file or undecided font is something to resolve together, not a reason to guess the brand identity.",
          "Ask for reference websites with a short explanation of what the client likes about each. A link alone leaves you guessing whether they mean the navigation, photography or overall style. Finally, identify the person responsible for writing the website copy, including their name and email, so content ownership is clear before the build starts.",
        ],
      },
      {
        heading: "How to use the intake answers at kickoff",
        paragraphs: [
          "Review the answers before the first project meeting. Turn vague goals into questions: which service needs more enquiries, and what should a visitor do next? Check whether the brand files are usable and whether the reference sites point in the same direction. Resolve conflicting preferences with the client before designing around them.",
          "Use the suggested character limits to keep these initial answers focused; adjust them to suit your project. This is a starting checklist, not a substitute for agreeing scope, budget, deadlines and who approves the work. Confirm those separately, and keep passwords or other sensitive account credentials out of the form.",
        ],
      },
      {
        heading: "Intake form vs. website content questionnaire",
        paragraphs: [
          "An intake form establishes direction: what the business does, what the website should achieve, which brand assets exist and who supplies the content. It does not ask the client to write every headline or service description before you know which pages the website needs.",
          "Once the sitemap and page structure are agreed, move to a website content questionnaire. Request the actual headlines, supporting copy, service descriptions, contact details and photos page by page. Set text limits from the layout at that stage. Keeping the two steps separate helps the client answer the right questions without writing content for pages you may not build.",
        ],
      },
    ],
  },
  {
    slug: "webflow-cms-content-checklist",
    keyword: "Website content checklist for Webflow CMS",
    title: "Website Content Checklist for Webflow CMS Projects (Free) — Lockcopy",
    description: "Free website content checklist for Webflow CMS projects: every field a client must supply for Services and Team collections, with character limits that fit your cards.",
    summary: "For a Webflow CMS site, ask the client for content in the same shape as your collections: one item per service or person, with a name, a short summary, a body and an image. Set each character limit from your design so cards never break, and let the client add as many items as they need.",
    mistakes: [
      "Asking for \u201ca list of services\u201d in one text box. You then split it into items by hand.",
      "Using Webflow's own field limits. They are far longer than what fits your cards.",
      "Mixed image sizes and formats. Agree orientation and ask for large originals.",
      "Rich text pasted from Word. Ask for plain paragraphs and add formatting in Webflow.",
      "Forgetting slugs. The item name becomes the slug, so keep it short and unique.",
    ],
    related: ["website-content-questionnaire", "web-design-intake-form"],
    intro: "Webflow CMS items have fixed fields. This checklist mirrors a typical Services and Team collection, so what the client sends maps one-to-one to your fields.",
    fields: [
      { page: "Services collection", label: "Name", type: "Short text", limit: 40, note: "Becomes the item name and slug.", example: "Sports massage" },
      { page: "Services collection", label: "Summary", type: "Short text", limit: 140, note: "Used on cards.", example: "Deep tissue work for recovery between races and heavy training weeks." },
      { page: "Services collection", label: "Body", type: "Long text", limit: 800, note: "Rich text field." },
      { page: "Services collection", label: "Image", type: "Files", note: "Converted to WebP before upload." },
      { page: "Team collection", label: "Name and role", type: "Short text", limit: 60, note: "One item per person.", example: "Sam Lee, Lead physiotherapist" },
      { page: "Team collection", label: "Short bio", type: "Long text", limit: 300, note: "Third person, two or three sentences." },
      { page: "Team collection", label: "Portrait", type: "Files", note: "Square crop works best." },
    ],
    tips: [
      "Set limits from your design, not from Webflow. Webflow accepts long text that then breaks your cards.",
      "Let the client add another item for each service or person instead of guessing the count upfront.",
    ],
    guidance: [
      {
        heading: "Which content does a Webflow CMS site need from the client?",
        paragraphs: [
          "Static pages need a headline, a few paragraphs and images. CMS collections need the same set of fields for every item: name, summary, body and image for a service; name, role, bio and portrait for a team member. Ask for each item as its own block so the answers map to collection items without reformatting.",
          "Keep collection content apart from page copy. Home, About and Contact text can follow the website content questionnaire, while repeatable items follow this checklist.",
        ],
      },
      {
        heading: "Moving the approved content into Webflow",
        paragraphs: [
          "Once each item is approved, import it as a CSV into the matching collection, or create the items as drafts through the Webflow API. Check the field names match your collection exactly before importing, and upload images in a web format such as WebP.",
        ],
      },
    ],
  },
  {
    slug: "landing-page-content-template",
    keyword: "Landing page content template",
    title: "Landing page content template for clients — Lockcopy",
    description: "Free landing page content template: headline, offer, proof and call to action with character limits, to send to a client in one link.",
    intro: "A short template for campaign pages. Landing pages break fastest when the headline is too long, so every text field has a tight limit.",
    fields: [
      { page: "Offer", label: "Headline", type: "Short text", limit: 60, note: "The promise, in one line." },
      { page: "Offer", label: "Subheadline", type: "Short text", limit: 140, note: "How it works or who it is for." },
      { page: "Offer", label: "Offer description", type: "Long text", limit: 500, note: "What the visitor gets." },
      { page: "Offer", label: "Button text", type: "Short text", limit: 24, note: "A verb: Book, Get, Start." },
      { page: "Proof", label: "Testimonial", type: "Long text", limit: 220, note: "Repeat for each testimonial, with name." },
      { page: "Proof", label: "Client logos", type: "Files", note: "SVG or PNG." },
    ],
    tips: [
      "Ask for real testimonials with a name. Anonymous quotes convert worse and are hard to verify.",
      "Agree the button text with the client; it usually changes late otherwise.",
    ],
  },
  {
    slug: "real-estate-website-content-template",
    keyword: "Real estate website content template",
    title: "Real Estate Website Content Template (Free Checklist) — Lockcopy",
    description: "Free real estate website content template: what to ask an agent or agency for — headline, sample listings, agent bios, areas served and photos — with character limits.",
    summary: "A real estate website needs four kinds of content from the client: a clear headline about the area and property type, two or three sample listings, a short profile for each agent and the areas they cover. Ask for listings and agents as repeatable blocks so they map straight to CMS items.",
    mistakes: [
      "Asking for every live listing. Live stock usually comes from a feed or is added in the CMS later.",
      "Mixed portrait and landscape property photos. They break listing grids.",
      "Agent bios of different lengths. A shared limit keeps the team page even.",
      "Vague areas served. Ask for named neighbourhoods or towns, one per line.",
    ],
    related: ["website-content-questionnaire", "webflow-cms-content-checklist"],
    intro: "Use this when building a site for an estate agent or agency. Listings and agent profiles repeat, so each block maps to a CMS item and the client can add as many as they need.",
    fields: [
      { page: "Home", label: "Main headline", type: "Short text", limit: 60, note: "Area and type of property you sell or let.", example: "Family homes for sale and to let in north Leeds" },
      { page: "Home", label: "Cover photo", type: "Files", note: "A local street or property exterior, landscape." },
      { page: "Listings", label: "Property title", type: "Short text", limit: 60, note: "For example: 3-bed house with garden, Riverside.", example: "3-bed semi with garden, Roundhay" },
      { page: "Listings", label: "Price and key facts", type: "Short text", limit: 120, note: "Price, bedrooms, bathrooms, size.", example: "£385,000 · 3 bed · 2 bath · 1,150 sq ft" },
      { page: "Listings", label: "Property description", type: "Long text", limit: 700, note: "Layout, condition, nearby amenities." },
      { page: "Listings", label: "Property photos", type: "Files", note: "Same orientation; living room first." },
      { page: "Agents", label: "Name and role", type: "Short text", limit: 60, note: "One block per agent." },
      { page: "Agents", label: "Short bio", type: "Long text", limit: 300, note: "Experience and areas covered." },
      { page: "Agents", label: "Portrait", type: "Files", note: "Same background for every agent." },
      { page: "Areas", label: "Areas served", type: "Long text", limit: 300, note: "Neighbourhoods or towns, one per line." },
    ],
    tips: [
      "Ask for two or three real listings only. Live listings usually come from a feed or are added later in the CMS.",
      "Agree photo orientation upfront; mixed portrait and landscape photos break listing grids.",
    ],
    guidance: [
      {
        heading: "What content does a real estate website need?",
        paragraphs: [
          "Visitors come to check two things: whether the agency covers their area and whether the agents can be trusted. The home headline should name the area and the type of property, the areas page should list the places served, and each agent profile should state experience and coverage in a few sentences.",
          "Sample listings are for the design, not the launch. Two or three real properties let you test titles, prices and photos in the layout; the full stock is usually added later in the CMS or through a listings feed.",
        ],
      },
    ],
  },
  {
    slug: "dental-clinic-website-content-checklist",
    keyword: "Dental clinic website content checklist",
    title: "Dental clinic website content checklist — Lockcopy",
    description: "Free content checklist for dental and medical clinic websites: treatments, team, opening hours and booking details, with character limits.",
    intro: "Clinic sites revolve around treatments, the team and how to book. This checklist asks for each in short, fixed-length blocks so treatment cards stay even.",
    fields: [
      { page: "Home", label: "Main headline", type: "Short text", limit: 60, note: "Type of clinic and location." },
      { page: "Home", label: "Clinic photo", type: "Files", note: "Reception or treatment room, bright and tidy." },
      { page: "Treatments", label: "Treatment name", type: "Short text", limit: 40, note: "One block per treatment." },
      { page: "Treatments", label: "What it involves", type: "Long text", limit: 350, note: "Plain words a patient understands." },
      { page: "Treatments", label: "Price or price range", type: "Short text", limit: 40, note: "Optional. Leave empty if not published." },
      { page: "Team", label: "Name and title", type: "Short text", limit: 60, note: "Including professional registration if required." },
      { page: "Team", label: "Short bio", type: "Long text", limit: 300, note: "Training and focus areas." },
      { page: "Team", label: "Portrait", type: "Files", note: "Same framing for everyone." },
      { page: "Visit", label: "Opening hours", type: "Long text", limit: 200, note: "Day by day, exactly as shown." },
      { page: "Visit", label: "How to book", type: "Short text", limit: 140, note: "Phone, booking link or both." },
    ],
    tips: [
      "Ask the clinic to check treatment wording with whoever is responsible for health claims in their country.",
      "Collect team portraits in one session if possible; mismatched photos are the most visible flaw on clinic sites.",
    ],
  },
  {
    slug: "restaurant-website-content-template",
    keyword: "Restaurant website content template",
    title: "Restaurant website content template (free) — Lockcopy",
    description: "Free restaurant website content template: menu sections, dishes, opening hours, booking and photos, with character limits for menu cards.",
    intro: "Restaurant sites change often and menus are long. This template asks for the menu dish by dish, with tight limits so descriptions fit menu cards on mobile.",
    fields: [
      { page: "Home", label: "Main headline", type: "Short text", limit: 60, note: "Cuisine and neighbourhood." },
      { page: "Home", label: "Hero photo", type: "Files", note: "A signature dish or the dining room." },
      { page: "Menu", label: "Menu section", type: "Short text", limit: 30, note: "For example: Starters, Mains, Desserts." },
      { page: "Menu", label: "Dish name", type: "Short text", limit: 40, note: "One block per dish." },
      { page: "Menu", label: "Dish description", type: "Short text", limit: 120, note: "Main ingredients, allergens if relevant." },
      { page: "Menu", label: "Price", type: "Short text", limit: 12, note: "Number only." },
      { page: "Menu", label: "Dish photos", type: "Files", note: "Shot from the same angle if possible." },
      { page: "About", label: "Our story", type: "Long text", limit: 500, note: "Who runs it and what makes it different." },
      { page: "Visit", label: "Address and opening hours", type: "Long text", limit: 250, note: "Exactly as shown on the site." },
      { page: "Visit", label: "Booking link or phone", type: "Short text", limit: 120, note: "Where reservations happen." },
    ],
    tips: [
      "Ask for the current menu only. Seasonal changes are easier once the menu sits in the CMS.",
      "Short dish descriptions read better on phones, where most diners check the menu.",
    ],
  },
  {
    slug: "ecommerce-product-content-template",
    keyword: "E-commerce product content template",
    title: "E-commerce product content template for clients — Lockcopy",
    description: "Free product content template for online store builds: product names, descriptions, prices, variants and photos with character limits.",
    intro: "For store builds, the slow part is product content. This template asks for each product as one block, matching a typical product CMS collection.",
    fields: [
      { page: "Products", label: "Product name", type: "Short text", limit: 60, note: "One block per product." },
      { page: "Products", label: "Short description", type: "Short text", limit: 160, note: "Shown on product cards." },
      { page: "Products", label: "Full description", type: "Long text", limit: 1000, note: "Materials, sizes, care." },
      { page: "Products", label: "Price", type: "Short text", limit: 20, note: "Including currency." },
      { page: "Products", label: "Variants", type: "Short text", limit: 120, note: "Sizes or colours, separated by commas." },
      { page: "Products", label: "Product photos", type: "Files", note: "White or consistent background, square." },
      { page: "Store", label: "Shipping and returns", type: "Long text", limit: 600, note: "Delivery times, costs, return policy." },
      { page: "Store", label: "Category names", type: "Short text", limit: 120, note: "Separated by commas." },
    ],
    tips: [
      "Start with your top 10 products; the client can add more items later without waiting on you.",
      "Insist on one photo style across products. It matters more to the finished store than any layout choice.",
    ],
  },
  {
    slug: "saas-website-content-template",
    keyword: "SaaS website content template",
    title: "SaaS Website Content Template (Free Checklist) — [REDACTED]",
    description: "Free SaaS website content template: hero, features, pricing tiers, proof and FAQ, with character limits that keep a Webflow or Framer build clean.",
    summary: "A SaaS marketing site needs five kinds of content from the client: a one-line promise, three to six features with short descriptions, pricing tiers, real proof (logos, quotes, numbers) and answers to the objections buyers raise. Ask for features and tiers as repeatable blocks with tight limits so cards stay even.",
    mistakes: [
      "Feature lists written as paragraphs. Ask for a name and one sentence per feature.",
      "Pricing that changes after the design is done. Confirm plan names and limits before building the table.",
      "Metrics without a source. Ask where each number comes from before it goes on the page.",
      "Screenshots taken at different sizes. Agree one window size and browser for every capture.",
    ],
    related: ["landing-page-content-template", "website-content-questionnaire"],
    intro: "Use this for a startup or software marketing site. Features, plans and FAQs repeat, so each block maps to a CMS item or a component in Webflow or Framer.",
    fields: [
      { page: "Hero", label: "Headline", type: "Short text", limit: 60, note: "The outcome the product gives, in one line.", example: "Close your books in two days, not ten." },
      { page: "Hero", label: "Subheadline", type: "Short text", limit: 150, note: "Who it is for and how it works.", example: "Ledgerly connects to your bank and invoicing tools and reconciles every transaction for finance teams of 2–20." },
      { page: "Hero", label: "Product screenshot", type: "Files", note: "PNG, same window size for every capture." },
      { page: "Features", label: "Feature name", type: "Short text", limit: 32, note: "Repeat for each feature.", example: "Automatic matching" },
      { page: "Features", label: "Feature description", type: "Short text", limit: 140, note: "One sentence on the benefit.", example: "Bank lines are matched to invoices as they arrive, so month-end starts mostly done." },
      { page: "Pricing", label: "Plan name and price", type: "Short text", limit: 40, note: "Repeat for each plan.", example: "Team · $49 per month" },
      { page: "Pricing", label: "What the plan includes", type: "Long text", limit: 240, note: "Only what differs from the other plans." },
      { page: "Proof", label: "Customer quote", type: "Long text", limit: 220, note: "With the person's name, role and company." },
      { page: "Proof", label: "Customer logos", type: "Files", note: "SVG, with permission to use them." },
      { page: "FAQ", label: "Question and answer", type: "Long text", limit: 400, note: "Repeat for each common objection." },
    ],
    tips: [
      "Lock the pricing table last: plan names and limits are the copy most likely to change.",
      "Ask the client which three questions sales calls always get. Those are the FAQ.",
    ],
    guidance: [
      {
        heading: "What content does a SaaS website need from the founder?",
        paragraphs: [
          "Visitors decide in seconds whether the product is for them, so the headline names the outcome and the subheadline names the audience. Below that, features explain how the outcome happens, and proof shows that someone else already got it.",
          "Ask for features, plans and FAQs as separate items with short, equal limits. Uneven feature descriptions are the most common reason a three-column grid looks broken after launch.",
        ],
      },
    ],
  },
  {
    slug: "law-firm-website-questionnaire",
    keyword: "Law firm website questionnaire",
    title: "Law Firm Website Questionnaire (Free Template) — [REDACTED]",
    description: "Free law firm website questionnaire: practice areas, attorney bios, credentials and required disclaimers, with character limits for each field.",
    summary: "A law firm website needs a clear list of practice areas, a consistent profile for each attorney, the firm's credentials and the disclaimers its bar rules require. Ask for practice areas and attorneys as repeatable blocks, and get the disclaimer wording from the firm itself.",
    mistakes: [
      "Writing the legal disclaimer yourself. The firm must supply and approve that wording.",
      "Attorney bios of very different lengths. A shared limit keeps the team page even.",
      "Practice areas described in legal jargon. Ask how a client would describe the problem.",
      "Portraits with different backgrounds. Agree one setup before the photo shoot.",
    ],
    related: ["website-content-questionnaire", "web-design-intake-form"],
    intro: "Use this when building a site for a law firm or solo practice. Practice areas and attorney profiles repeat, so each block maps to a CMS item.",
    fields: [
      { page: "Home", label: "Main headline", type: "Short text", limit: 70, note: "Who the firm helps and with what.", example: "Employment lawyers for employees in Greater Manchester" },
      { page: "Home", label: "Intro sentence", type: "Short text", limit: 160, note: "Experience and how clients get started." },
      { page: "Practice areas", label: "Practice area name", type: "Short text", limit: 40, note: "Repeat for each area.", example: "Unfair dismissal" },
      { page: "Practice areas", label: "Practice area description", type: "Long text", limit: 500, note: "The problem, in the client's words, and how the firm helps." },
      { page: "Attorneys", label: "Name and title", type: "Short text", limit: 60, note: "One block per attorney.", example: "Priya Shah, Partner" },
      { page: "Attorneys", label: "Bio", type: "Long text", limit: 400, note: "Experience, admissions and focus areas." },
      { page: "Attorneys", label: "Portrait", type: "Files", note: "Same background and framing for everyone." },
      { page: "Credentials", label: "Awards and memberships", type: "Long text", limit: 300, note: "One per line, as they should appear." },
      { page: "Legal", label: "Required disclaimer", type: "Long text", limit: 600, note: "Exact wording approved by the firm." },
    ],
    tips: [
      "Ask the firm who approves copy. Partners often review every page, so plan time for it.",
      "Collect bar admissions in the same format for every attorney.",
    ],
  },
  {
    slug: "accounting-firm-website-content-checklist",
    keyword: "Accounting firm website content checklist",
    title: "Accounting Firm Website Content Checklist (Free) — [REDACTED]",
    description: "Free accounting and CPA firm website content checklist: services, who you serve, onboarding steps and team bios, with character limits that fit the layout.",
    summary: "An accounting firm website needs its services described in plain language, a clear statement of who it serves, the steps a new client goes through and a short profile for each accountant. Ask for services and team members as repeatable blocks.",
    mistakes: [
      "Listing every service the firm could offer. Ask which ones bring the clients they want.",
      "Tax jargon in service names. Use the words clients type into search.",
      "No onboarding steps. Prospects want to know what happens after they get in touch.",
      "Fees left vague. Ask whether the firm publishes starting prices.",
    ],
    related: ["website-content-questionnaire", "webflow-cms-content-checklist"],
    intro: "Use this for an accounting, bookkeeping or CPA firm. Services and team profiles repeat, so each block maps to a CMS item.",
    fields: [
      { page: "Home", label: "Main headline", type: "Short text", limit: 60, note: "Who the firm serves and the main service.", example: "Accounting and tax for small businesses in Austin" },
      { page: "Home", label: "Who you serve", type: "Short text", limit: 160, note: "Business types, size or sectors." },
      { page: "Services", label: "Service name", type: "Short text", limit: 40, note: "Repeat for each service.", example: "Monthly bookkeeping" },
      { page: "Services", label: "Service description", type: "Long text", limit: 300, note: "What is included and how often." },
      { page: "Services", label: "Starting price", type: "Short text", limit: 40, note: "Optional, if the firm publishes it.", example: "From $250 per month" },
      { page: "Process", label: "Onboarding steps", type: "Long text", limit: 400, note: "What happens from first call to first deliverable." },
      { page: "Team", label: "Name and qualifications", type: "Short text", limit: 60, note: "One block per person.", example: "Maria Lopez, CPA" },
      { page: "Team", label: "Short bio", type: "Long text", limit: 300, note: "Experience and specialities." },
      { page: "Team", label: "Portrait", type: "Files", note: "Same background for everyone." },
    ],
    tips: [
      "Avoid the tax season deadline: firms rarely answer content requests between February and April.",
      "Ask for the onboarding steps as the firm actually runs them, not an ideal version.",
    ],
  },
  {
    slug: "architecture-portfolio-content-template",
    keyword: "Architecture portfolio website content template",
    title: "Architecture & Interior Design Portfolio Content Template (Free) — [REDACTED]",
    description: "Free content template for architecture and interior design portfolio websites: studio statement, project sheets, credits and photography, with character limits.",
    summary: "An architecture or interior design portfolio lives on its projects, so each one needs the same short sheet: name, location, year, size, a brief description, credits and a set of photos in one orientation. Ask for projects as repeatable blocks and agree photo sizes before the client gathers them.",
    mistakes: [
      "Project descriptions of very different lengths. A shared limit keeps project pages consistent.",
      "Low-resolution or watermarked photos. Ask for the photographer's originals and the credit line.",
      "Missing photo credits. Photographers often require them as a condition of use.",
      "Mixed portrait and landscape covers. They break the project grid.",
    ],
    related: ["website-content-questionnaire", "webflow-cms-content-checklist"],
    intro: "Use this for an architecture, interior design or landscape studio. Each project repeats the same fields, so it maps to one CMS item.",
    fields: [
      { page: "Studio", label: "Studio statement", type: "Short text", limit: 120, note: "What the studio designs and how, in one or two lines.", example: "We design homes and small public buildings in timber and stone, built to age well." },
      { page: "Studio", label: "About the studio", type: "Long text", limit: 500, note: "History, team size and approach." },
      { page: "Projects", label: "Project name", type: "Short text", limit: 50, note: "Repeat for each project.", example: "Mill Lane House" },
      { page: "Projects", label: "Location, year and size", type: "Short text", limit: 80, note: "As it should appear on the project sheet.", example: "Bristol · 2024 · 210 m²" },
      { page: "Projects", label: "Project description", type: "Long text", limit: 500, note: "Brief, site and the main design decision." },
      { page: "Projects", label: "Credits", type: "Short text", limit: 160, note: "Photographer, engineer, contractor." },
      { page: "Projects", label: "Project photos", type: "Files", note: "Originals, same orientation for the cover." },
      { page: "Contact", label: "Studio address and email", type: "Long text", limit: 160, note: "Exactly as it should appear." },
    ],
    tips: [
      "Start with three to five finished projects. More can be added in the CMS after launch.",
      "Ask for photo credits with the photos, not at the end.",
    ],
  },
  {
    slug: "therapist-website-content-template",
    keyword: "Therapist website content template",
    title: "Therapist & Psychology Practice Website Content Template (Free) — [REDACTED]",
    description: "Free therapist website content template: specialities, therapeutic approach, session details and FAQs, with character limits that keep pages calm and readable.",
    summary: "A therapy or psychology practice website needs to tell a nervous visitor three things quickly: what the therapist helps with, how they work and how a first session happens. Ask for specialities as repeatable blocks, session fees and format in plain words, and answers to the questions new clients ask before booking.",
    mistakes: [
      "Clinical terms only. Ask how clients describe what brings them in.",
      "Hiding fees and session length. Visitors look for them before booking.",
      "Collecting health information in the website form. Keep intake forms on a compliant system.",
      "Stock photos of people in distress. Ask for calm photos of the practice or the therapist.",
    ],
    related: ["website-content-questionnaire", "landing-page-content-template"],
    intro: "Use this for a therapist, counsellor or psychology practice. Specialities and FAQs repeat, so each block maps to a CMS item.",
    fields: [
      { page: "Home", label: "Main headline", type: "Short text", limit: 70, note: "Who the therapist helps, in warm plain words.", example: "Therapy for anxiety and burnout, online and in Lisbon" },
      { page: "Home", label: "Portrait", type: "Files", note: "Calm, natural light, landscape crop." },
      { page: "Specialities", label: "Speciality name", type: "Short text", limit: 40, note: "Repeat for each area.", example: "Work-related burnout" },
      { page: "Specialities", label: "Speciality description", type: "Long text", limit: 300, note: "In the client's words, and how therapy helps." },
      { page: "Approach", label: "How you work", type: "Long text", limit: 500, note: "Methods and what a session feels like." },
      { page: "Sessions", label: "Fees and format", type: "Short text", limit: 120, note: "Price, length, online or in person.", example: "€70 · 50 minutes · online or in person" },
      { page: "Sessions", label: "First session steps", type: "Long text", limit: 300, note: "From booking to the first appointment." },
      { page: "FAQ", label: "Question and answer", type: "Long text", limit: 400, note: "Repeat for each question new clients ask." },
    ],
    tips: [
      "Keep health details out of the website contact form; link to the practice's booking or intake system.",
      "Ask the therapist to read the copy aloud. If it sounds clinical, simplify it.",
    ],
  },
];

export const findSeoTemplate = (slug: string) => SEO_TEMPLATES.find((t) => t.slug === slug);
