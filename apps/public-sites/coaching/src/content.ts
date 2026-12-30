import {
  DEFAULT_CONTACT_EMAIL,
  TRACK_OPTIONS,
  SESSION_OPTIONS,
  EXPERIENCE_LEVEL_OPTIONS,
} from "./inquiry.js";

export type CoachingTrack = {
  id: string;
  number: string;
  tag: string;
  title: string;
  audienceFit: string;
  focusAreas: string[];
  deliverables: string[];
  outcomes: string[];
  realismNote: string;
  ctaLabel: string;
};

export type CoachingSession = {
  id: string;
  number: string;
  tag: string;
  title: string;
  duration: string;
  cadence: string;
  rate: string;
  rateGuidance: string;
  summary: string;
  prepNotes: string;
  deliverable: string;
  ctaLabel: string;
};

export type CoachingPrinciple = {
  number: string;
  title: string;
  detail: string;
};

export type CoachingContent = {
  brandName: string;
  brandSubtitle: string;
  locationNote: string;
  contactEmail: string;
  heroKicker: string;
  heroTitleStart: string;
  heroTitleEmphasis: string;
  heroLead: string;
  tracksHeading: string;
  tracksLead: string;
  outcomesHeading: string;
  outcomesLead: string;
  outcomesPrinciples: CoachingPrinciple[];
  sessionsHeading: string;
  sessionsLead: string;
  inquiryHeadingStart: string;
  inquiryHeadingEmphasis: string;
  inquiryLead: string;
  tracks: CoachingTrack[];
  sessions: CoachingSession[];
  experienceLevels: string[];
};

export const defaultCoachingContent: CoachingContent = {
  brandName: "Quinntyne Brown",
  brandSubtitle: "Coaching",
  locationNote: "Toronto, Canada · Remote worldwide",
  contactEmail: DEFAULT_CONTACT_EMAIL,
  heroKicker: "Software development & product engineering",
  heroTitleStart: "Practical coaching for engineers building ",
  heroTitleEmphasis: "real software.",
  heroLead:
    "Bring a feature you’re building or a pull request you’re stuck on. We’ll work through the code together and plan your next steps as a software developer or product engineer.",
  tracksHeading: "Three structured coaching tracks",
  tracksLead:
    "Each track pairs deliberate practice with concrete artifacts you can review, test, and explain. Pick a track to pre-fill your inquiry or compare session formats first.",
  outcomesHeading: "What to expect",
  outcomesLead:
    "Good mentorship sharpens engineering judgment and daily habits. It replaces vague tutorials with real deliverables while staying honest about what remains in your hands.",
  outcomesPrinciples: [
    {
      number: "01",
      title: "Your own code",
      detail:
        "Sessions center on your active repositories, pull requests, and architecture notes so every hour produces durable skill and cleaner software.",
    },
    {
      number: "02",
      title: "Testable deliverables",
      detail:
        "Review the tests, designs or project walkthroughs you created and see what changed.",
    },
    {
      number: "03",
      title: "Practical next steps",
      detail:
        "Leave with specific changes to try on your project. Coaching cannot guarantee interviews or job offers.",
    },
  ],
  sessionsHeading: "Session formats & transparent CAD rates",
  sessionsLead:
    "These sample rates are in Canadian dollars. Confirm pricing and availability by email before scheduling.",
  inquiryHeadingStart: "Tailored ",
  inquiryHeadingEmphasis: "coaching inquiry.",
  inquiryLead:
    "Tell me what you’re working on and where you’d like help. Review the draft in your email app before you send it.",
  tracks: [
    {
      id: "foundations",
      number: "01",
      tag: "Foundations",
      title: TRACK_OPTIONS[0],
      audienceFit:
        "Aspiring developers, bootcamp graduates, and self-taught builders turning tutorial knowledge into dependable full-stack habits.",
      focusAreas: [
        "Reading, tracing, and debugging unfamiliar codebases systematically",
        "Clean TypeScript, C#/.NET APIs, relational data modeling, and error handling",
        "Automated unit, integration, and acceptance testing workflows",
        "Small pull requests, code reviews, and clear engineering writing",
      ],
      deliverables: [
        "One production-structured repository with automated tests and CI checks",
        "Architecture and trade-off README documenting key decisions",
        "Personal debugging and pull-request review checklist for your stack",
      ],
      outcomes: [
        "Faster, calmer root-cause debugging without copy-paste guesswork",
        "Consistent testing habits and clearer code review conversations",
      ],
      realismNote:
        "Bring a project you can practice on between sessions.",
      ctaLabel: "Inquire about Foundations",
    },
    {
      id: "architecture",
      number: "02",
      tag: "Product & Architecture",
      title: TRACK_OPTIONS[1],
      audienceFit:
        "Junior-to-mid developers stepping into end-to-end product engineering ownership, system boundaries, and maintainable architecture.",
      focusAreas: [
        "Slicing ambiguous product goals into vertical deliverables with crisp acceptance criteria",
        "Frontend/backend contracts, accessibility, state modeling, and performance budgets",
        "Pragmatic C4 diagrams, sequence flows, and lightweight architecture decision records",
        "Incremental refactoring that keeps tests green while reducing technical debt",
      ],
      deliverables: [
        "Scoped vertical-slice design document covering requirements and failure modes",
        "Refactored module or feature slice verified by end-to-end acceptance tests",
        "Decision log capturing trade-offs you can defend with peers and stakeholders",
      ],
      outcomes: [
        "Confident end-to-end ownership from problem framing to verified release",
        "Sharper architectural judgment without over-engineering simple problems",
      ],
      realismNote:
        "Set aside time each week to try out your design and review the results.",
      ctaLabel: "Inquire about Product Engineering",
    },
    {
      id: "career",
      number: "03",
      tag: "Career & Interviews",
      title: TRACK_OPTIONS[2],
      audienceFit:
        "Career switchers and practicing engineers preparing for technical interviews, portfolio walkthroughs, and product engineering pivots.",
      focusAreas: [
        "Curating portfolio repositories that showcase real engineering trade-offs over clones",
        "Structured walkthroughs of past systems, debugging stories, and design prompts",
        "Live code pairing, thinking aloud under ambiguity, and honest rubric critiques",
        "Focused 4–8 week skill-gap plan aligned with target engineering roles",
      ],
      deliverables: [
        "Audited flagship repository and structured technical walkthrough narrative",
        "Written rubric feedback from mock architecture and code pairing sessions",
        "Prioritized preparation roadmap replacing scattered study lists",
      ],
      outcomes: [
        "Clearer articulation of engineering decisions, constraints, and ownership",
        "Structured interview preparation rooted in real work you can explain deeply",
      ],
      realismNote:
        "We’ll practice explaining your work. Hiring decisions stay with employers.",
      ctaLabel: "Inquire about Career Readiness",
    },
  ],
  sessions: [
    {
      id: "diagnostic",
      number: "01",
      tag: "Single session",
      title: SESSION_OPTIONS[0],
      duration: "60 minutes",
      cadence: "One-off diagnostic",
      rate: "CAD $180 flat",
      rateGuidance:
        "Single-session transparent rate in CAD. Confirmed by email before scheduling—no online checkout.",
      summary:
        "Focused deep dive into one repository, pull request, or architectural roadblock to surface the highest-leverage next steps.",
      prepNotes:
        "Send a repository link, PR diff, or 1-page problem summary 48 hours ahead along with 2–3 specific questions.",
      deliverable:
        "Written follow-up summary with prioritized action items delivered within 48 hours.",
      ctaLabel: "Select Diagnostic & inquire",
    },
    {
      id: "mentorship",
      number: "02",
      tag: "Recurring",
      title: SESSION_OPTIONS[1],
      duration: "60 min per session",
      cadence: "Weekly or biweekly",
      rate: "CAD $320 biweekly · CAD $600 monthly",
      rateGuidance:
        "Two sessions (biweekly) or four sessions (monthly) in CAD. Pause or wrap up cleanly between cycles.",
      summary:
        "Sustained pairing, code review, and technical accountability aligned to your chosen track as you ship real increments each week.",
      prepNotes:
        "Maintain a short running engineering log and post pull requests, questions, or blockers 24 hours before each session.",
      deliverable:
        "Async review notes on one pull request or design note per cycle plus a shared action log.",
      ctaLabel: "Select Mentorship & inquire",
    },
    {
      id: "sprint",
      number: "03",
      tag: "Time-boxed sprint",
      title: SESSION_OPTIONS[2],
      duration: "3 × 75-minute sessions",
      cadence: "Focused 2-week sprint",
      rate: "CAD $750 fixed sprint",
      rateGuidance:
        "Fixed two-week sprint in CAD; extended scope or small-group workshops scoped individually via inquiry.",
      summary:
        "Intensive working sprint to carry one flagship portfolio system, architecture proposal, or interview case study from rough draft to verified finish.",
      prepNotes:
        "Bring a problem brief or existing repository, target milestone dates, and any stack or audience constraints before kickoff.",
      deliverable:
        "Reviewed architecture document, tested vertical slice or walkthrough deck, and written final critique memo.",
      ctaLabel: "Select Sprint & inquire",
    },
  ],
  experienceLevels: EXPERIENCE_LEVEL_OPTIONS,
};
