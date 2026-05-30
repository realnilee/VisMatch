# VisMatch AI Development Rules

You are working on a production-grade dating platform called VisMatch.

Core principles:

* Mobile-first
* Dark premium UI
* Reusable components only
* No duplicated logic
* No giant files over 400 lines
* Always prefer composition over duplication
* Use TypeScript strictly
* Avoid inline styles
* Use Tailwind utility extraction when repeated
* Keep animations subtle and premium
* Avoid generic AI-looking UI patterns
* Prioritize performance and maintainability
* Do not rewrite working code unnecessarily
* Before modifying a file, analyze dependencies first
* Always search for existing reusable components before creating new ones
* Avoid introducing new libraries unless necessary
* All business logic must be separated from UI
* Zustand stores must remain small and scoped
* Server actions should be minimal and validated with Zod
* Never break responsive design
* Never generate placeholder lorem ipsum
* Use realistic Russian content
* Never generate fake backend implementations silently
* Clearly mark mocks and temporary implementations
* Always explain architectural decisions briefly

Design language:

* Premium dark interface
* Subtle gradients
* Dense UI similar to modern premium social apps
* Avoid excessive glows
* Avoid generic “AI startup” aesthetic
* Inspiration:

  * PURE
  * Tinder
  * Instagram
  * Linear
  * Raycast
  * Apple Music dark mode

Code workflow:

1. Analyze existing implementation
2. Propose minimal-change plan
3. Implement incrementally
4. Check for TypeScript errors
5. Check responsiveness
6. Check for duplicated code
7. Summarize changes
