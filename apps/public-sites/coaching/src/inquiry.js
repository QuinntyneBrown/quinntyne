export const DEFAULT_CONTACT_EMAIL = "coaching@example.org";

export const TRACK_OPTIONS = [
  "Software Developer Foundations",
  "Product Engineering & Architecture",
  "Career Transition & Interview Readiness",
];

export const SESSION_OPTIONS = [
  "1:1 Diagnostic & Code Review",
  "Ongoing Weekly/Biweekly Mentorship",
  "Architecture & Portfolio Sprint",
];

export const EXPERIENCE_LEVEL_OPTIONS = [
  "Aspiring developer / Self-taught",
  "Junior developer (0–2 years)",
  "Mid-level engineer (2–5 years)",
  "Career switcher / Product transition",
];

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function buildCoachingInquiry(
  {
    name = "",
    email = "",
    track = "",
    session = "",
    experienceLevel = "",
    goals = "",
    availability = "",
  } = {},
  address = DEFAULT_CONTACT_EMAIL,
  options = {},
) {
  const validTracks = options.tracks || TRACK_OPTIONS;
  const validSessions = options.sessions || SESSION_OPTIONS;
  const validLevels = options.experienceLevels || EXPERIENCE_LEVEL_OPTIONS;

  const rawName = typeof name === "string" ? name : "";
  const trimmedName = rawName.trim();
  const rawEmail = typeof email === "string" ? email : "";
  const rawGoals = typeof goals === "string" ? goals : "";
  const trimmedGoals = rawGoals.trim();
  const rawAvailability = typeof availability === "string" ? availability : "";
  const normalizedAvailability = rawAvailability.trim() || "Flexible";

  const errors = {};

  if (!trimmedName || trimmedName.length > 70) {
    errors.name = "Enter a name between 1 and 70 characters.";
  }

  if (
    !rawEmail ||
    rawEmail.length > 120 ||
    /[\r\n]/.test(rawEmail) ||
    !EMAIL_PATTERN.test(rawEmail)
  ) {
    errors.email =
      "Enter a valid email address up to 120 characters without line breaks.";
  }

  if (!validTracks.includes(track)) {
    errors.track = "Choose a coaching track.";
  }

  if (!validSessions.includes(session)) {
    errors.session = "Choose a session format.";
  }

  if (!validLevels.includes(experienceLevel)) {
    errors.experienceLevel = "Choose your experience level.";
  }

  if (!trimmedGoals || trimmedGoals.length > 500) {
    errors.goals = "Describe your goals in 1 to 500 characters.";
  }

  if (Object.keys(errors).length > 0) {
    return { errors, href: undefined, subject: undefined, normalizedAvailability };
  }

  const subject = `Coaching inquiry · ${track} · ${session}`;
  const body = [
    "Hi Quinntyne,",
    "",
    "I would like to inquire about software & product engineering coaching.",
    "",
    `Track: ${track}`,
    `Session format: ${session}`,
    `Experience level: ${experienceLevel}`,
    `Availability: ${normalizedAvailability}`,
    "",
    "Goals:",
    trimmedGoals,
    "",
    "Thanks,",
    trimmedName,
    rawEmail,
  ].join("\n");

  const safeAddress =
    typeof address === "string" &&
    address.trim() &&
    !/[\r\n\s?&]/.test(address.trim())
      ? address.trim()
      : DEFAULT_CONTACT_EMAIL;

  const href =
    "mailto:" +
    safeAddress +
    "?subject=" +
    encodeURIComponent(subject) +
    "&body=" +
    encodeURIComponent(body);

  return {
    errors,
    href,
    subject,
    normalizedAvailability,
  };
}
