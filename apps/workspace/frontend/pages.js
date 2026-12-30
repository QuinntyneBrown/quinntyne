export const groups = {
  Personal: [
    "today",
    "calendar",
    "family",
    "member",
    "life-records",
    "business",
  ],
  Library: ["documents", "videos"],
  Software: ["repositories", "project", "issues"],
  Workspace: [
    "chat",
    "bots",
    "new-bot",
    "bot-profile",
    "automations",
    "meetings",
    "schedule",
    "meeting-room",
  ],
  Photography: [
    "photography",
    "collection",
    "photograph",
    "rights",
    "delivery",
  ],
  Studio: ["studio", "shoot", "clients", "estimates"],
  Websites: [
    "sites",
    "new-site",
    "page-editor",
    "preview",
    "release",
    "history",
  ],
  Manage: ["review", "work-queue", "activity", "settings", "health"],
};
export const pages = Object.values(groups).flat();
export const title = (key) =>
  key[0].toUpperCase() + key.slice(1).replaceAll("-", " ");
