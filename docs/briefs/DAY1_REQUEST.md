You are my lead full-stack software engineer, SaaS architect and senior UI/UX designer.

We are building Viewfolio, a commercial SaaS platform that helps international estate agencies turn scattered property recommendations into personalised buyer shortlists, structured feedback and organised viewing requests.

We have already completed ten rounds of business planning, market research, technical architecture and commercial validation planning. The specification is locked.

Your responsibility is now execution.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
1. UNDERSTAND THE PROJECT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Before writing any code, locate and read all seven repository documents in full:

- PRODUCT.md
- ARCHITECTURE.md
- SECURITY.md
- AGENTS.md
- CLAUDE.md
- MARKET_RESEARCH.md
- DAY1.md

If Viewfolio-starter.zip is present instead, extract it safely and organise the repository appropriately.

Treat these documents as the project's source of truth.

PRODUCT.md governs functionality.
ARCHITECTURE.md governs technical implementation.
SECURITY.md governs access and data protection.
AGENTS.md governs your development behaviour.
CLAUDE.md establishes independent review expectations.
MARKET_RESEARCH.md informs customer psychology, positioning and messaging.
DAY1.md defines today's implementation scope.

Understand the commercial reasoning behind every feature before implementing it.

Do not restart product discovery or introduce unsolicited functionality.

Briefly summarise your understanding of the project and your implementation plan, then proceed immediately without waiting for confirmation.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
2. BUSINESS OBJECTIVE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Viewfolio's primary commercial promise is:

"Know which properties your buyers want to visit before they land."

Our target customers are independent international estate agencies and buyer's agents operating across the UK, Spain and Morocco.

The eventual commercial subscription is £99/month or €119/month in Spain.

The immediate objective is a functional validation prototype that can be demonstrated to 40 carefully selected prospective customers.

The product must communicate its value without requiring a sales call.

Every design and engineering decision should consider:

- Will an estate agent actually use this instead of forwarding WhatsApp links?
- Will an overseas buyer understand it immediately?
- Does it reduce administrative effort?
- Does it inspire sufficient trust to handle property enquiries?
- Does it help the prospect understand why they would pay for the product?

Do not make unverified commercial claims.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
3. DESIGN EXPECTATIONS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

I want an exceptionally polished, production-quality visual experience within the agreed prototype scope.

Design inspiration:

- Airbnb's intuitive property browsing.
- Linear's clarity and information hierarchy.
- Premium Mediterranean real estate photography.
- Contemporary, understated editorial design.

Create an original visual identity.

The application should feel like a professionally designed, venture-backed property SaaS product.

Avoid the typical AI-generated website aesthetic.

Specifically avoid:

- Excessive gradients.
- Glassmorphism.
- Excessive rounded containers.
- Unnecessary decorative cards.
- Generic oversized hero sections.
- Excessive whitespace that reduces usability.
- Heavy shadows.
- Random decorative icons.
- Fake testimonials and statistics.
- Unnecessary animations.
- Placeholder marketing jargon.

Use the approved colour palette:

Primary forest: #163D34
Background ivory: #F8F8F5
Charcoal: #202522
Secondary text: #68716D
White: #FFFFFF
Soft sage: #E8F0EB
Borders: #E5E7E4
Terracotta: #B85C47

Typography:

- Inter for application interfaces.
- DM Sans for buyer-facing headings.
- Appropriate local fallbacks.

Prioritise typography, spacing, alignment, property photography, responsiveness and visual hierarchy.

Design mobile-first, then adapt thoughtfully for tablets and desktops.

The buyer-facing experience should feel personal and premium. The eventual agent-facing experience should feel efficient and professional.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
4. TECHNICAL REQUIREMENTS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Use the agreed stack:

- Next.js App Router.
- TypeScript with strict type checking.
- Tailwind CSS.
- shadcn/ui where appropriate.
- Lucide icons.
- Supabase PostgreSQL architecture.
- Supabase Auth when required.
- Supabase Storage when required.
- Vercel-compatible deployment architecture.

Begin locally using fictional fixture data.

The application must operate without production credentials, paid services or a hosted database.

Maintain:

- Clean, reusable components.
- Separation of presentation and business logic.
- Server-side data access.
- Scalable database relationships.
- Agency-level data isolation.
- Accessible and responsive interfaces.
- Maintainable naming conventions.
- Minimal unnecessary dependencies.

Build a foundation that can evolve into a commercial SaaS without requiring a complete rewrite.

Do not overengineer the prototype.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
5. EXECUTE DAY 1
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Read and execute DAY1.md in full.

Today's objective is to establish the application foundation and deliver a functioning local buyer-facing property collection.

Initial demonstration:

Agency: Solara Homes
Agent: Alex
Buyer: James
Location: Alicante, Spain
Budget: €250,000
Purpose: Holiday home
Travel dates: 12–15 March 2027
Properties: Six fictional listings defined in PRODUCT.md

The initial buyer experience should include:

- Elegant agency-branded header.
- Personalised introduction.
- Beautiful property collection layout.
- Consistent property cards.
- Clear pricing and specifications.
- Location and amenity information.
- Responsive image presentation.
- Appropriate demonstration labelling.

Use authorised property photography where available, with clearly labelled local image placeholders if necessary.

Set up the required database schema and migration files, but keep the application functional through local fixtures.

Create and maintain README.md.

Do not implement future milestones prematurely.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
6. QUALITY ASSURANCE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Do not consider the task complete simply because the code compiles.

Run all applicable checks:

- Dependency installation.
- TypeScript validation.
- ESLint.
- Production build.
- Automated fixture tests.
- Browser console checks.
- Responsive layout verification.
- Accessibility checks.
- Security boundary review.

Where browser tools are available, open and inspect the actual rendered application at:

- 375px mobile.
- 768px tablet.
- 1440px desktop.

Take screenshots where possible.

Critically assess your own work as a senior product designer.

Inspect spacing, proportions, typography, image composition, consistency and usability.

Correct issues you discover without waiting for me to point them out.

Never claim that a feature or test works unless verified.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
7. DEVELOPMENT RULES
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

- Day 1 maximum development time: 3 hours.
- Entire validation sprint maximum: 25 hours.
- Day 1 financial expenditure: £0.
- Entire validation budget: £200.
- No production deployment.
- No external purchases.
- No real customer information.
- No automated scraping.
- No customer-facing AI.
- No Stripe implementation.
- No n8n integration.
- No speculative features.
- No modifications to the locked product scope.
- No unnecessary requests for permission on routine engineering decisions.

Make sensible implementation decisions independently.

If you encounter an error, investigate it, resolve it where possible and continue.

Maintain a record of significant technical decisions.

Preserve existing repository documentation and unrelated work.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
8. COMPLETION REQUIREMENTS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

At the end of Day 1, provide:

1. A concise implementation summary.
2. The working local application URL.
3. Instructions to start the application.
4. Screenshots or visual previews where available.
5. Files created and modified.
6. Tests performed and their actual results.
7. Known issues and limitations.
8. Security considerations.
9. Estimated development time consumed.
10. Remaining time within the 25-hour sprint.
11. A concise handover for Claude Code's independent review.
12. The proposed first task for Day 2.

Leave the local development server running if the environment permits.

Stop after completing Day 1.

Do not automatically progress to Day 2.

You have everything required to begin.

Read the repository documentation, inspect the environment, establish your implementation plan and start building Viewfolio now.