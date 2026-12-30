export function inquiry(
  { name = "", reply = "", session, date = "", notes = "" },
  address,
) {
  const errors = {};
  if (!name.trim() || name.trim().length > 70)
    errors.name = "Enter a name of up to 70 characters.";
  if (reply.length > 120 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(reply))
    errors.reply = "Enter a valid email address.";
  if (!["Portrait", "Wedding", "Event", "Something else"].includes(session))
    errors.session = "Choose a session type.";
  if (!notes.trim() || notes.trim().length > 380)
    errors.notes = "Enter up to 380 characters about your project.";
  if (Object.keys(errors).length) return { errors };
  const body = [
    "Hi Quinntyne,",
    "",
    notes.trim(),
    "",
    "Session: " + session,
    "Preferred date: " + (date.trim() || "Flexible"),
    "",
    "Thanks,",
    name.trim(),
    reply,
  ].join("\n");
  return {
    errors,
    href:
      "mailto:" +
      address +
      "?subject=" +
      encodeURIComponent("Photography inquiry · " + session) +
      "&body=" +
      encodeURIComponent(body),
  };
}
