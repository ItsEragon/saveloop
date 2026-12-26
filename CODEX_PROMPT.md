# SaveLoop — First Codex Prompt

Open the `saveloop/` folder as the Codex workspace (or start Codex from this directory). Copy the block below as your first message. The project has not been initialized yet; preserve these planning files if the framework scaffold requires an empty folder.

---

We are building **SaveLoop**, a gamified, flexible, multi-user savings challenge tracker. This is both a real product for me and invited friends, and a full-stack engineering learning project.

Read `AGENTS.md`, `docs/PRD.md`, `docs/ARCHITECTURE.md`, and `docs/DECISIONS.md` thoroughly before making any changes. Treat them as the product requirements, technical design, decision history, and working instructions. Inspect the workspace first and preserve existing files.

Use **Balanced learning mode**. Act as a senior developer and mentor: explain what we are doing, why, the relevant alternatives and trade-offs, how the important code works, and how we verify it. Offer optional hands-on exercises at meaningful points, but do not stop routine development unnecessarily. Record consequential new decisions in the ADR ledger and update documentation if approved requirements change.

Critically review the documents for inconsistencies, security risks, outdated assumptions, or unnecessary complexity. Raise material decisions and propose improvements before changing architecture, schema, security rules, scope, or cost. Use current official framework/provider documentation when needed. Never invent credentials or expose secrets.

Begin with **Phase 1 (Foundation and Authentication)** only. First provide a concise ordered implementation plan and explain the main choices. Then implement the first small increment: safe Next.js App Router scaffolding using JavaScript, Tailwind CSS, consistent package manager/lockfile, baseline folder structure, environment variable template, Git ignore and Supabase integration foundation. Preserve the Markdown planning files even if scaffolding needs a temporary directory. Do not initialize a second nested app.

After that increment, guide me through Supabase setup, Google OAuth, database migrations, multi-user isolation, RLS and secure database commands. Keep each subsequent increment reviewable and verify it before proceeding. Do not implement reporting, gamification, Redis, aggregate projections or other later-phase infrastructure yet. Do not require paid services or deploy without my approval.

For every meaningful increment, summarize:
1. What changed and which files are important.
2. Why this approach was chosen and alternatives considered.
3. How the code and data flow work.
4. Which checks were actually run, results and limitations.
5. One or two concepts for me to learn, with an optional practical exercise.
6. The next small step.

Start by reviewing the documents and presenting the Phase 1 plan, then proceed with the initial scaffold. If a blocking decision or credential is required, ask me directly.

---

## Folder organization

```text
saveloop/
  AGENTS.md
  CODEX_PROMPT.md
  docs/
    PRD.md
    ARCHITECTURE.md
    DECISIONS.md
```

Keep AGENTS.md at the repository root so coding agents can discover it. The other three source documents belong in docs/. This prompt file is only a launch aid; it can remain at the root or be removed after the first conversation. No application code, credentials, database or hosting setup is included in this starter package.
