const FALLBACK_TIME_ZONES = [
  "UTC",
  "Asia/Kolkata",
  "Asia/Calcutta",
  "Asia/Dubai",
  "Asia/Singapore",
  "Europe/London",
  "Europe/Berlin",
  "America/New_York",
  "America/Los_Angeles",
  "Australia/Sydney",
];

const ZONE_ALIASES = {
  "Asia/Calcutta": "Asia/Kolkata",
};

const ZONE_KEYWORDS = {
  "Asia/Kolkata": "India IST Kolkata Mumbai Delhi Bengaluru Chennai Hyderabad Pune",
  "Asia/Dubai": "UAE United Arab Emirates Dubai",
  "Asia/Singapore": "Singapore",
  "Europe/London": "UK United Kingdom Britain BST",
  "Europe/Berlin": "Germany Central Europe CET",
  "America/New_York": "USA United States Eastern New York",
  "America/Los_Angeles": "USA United States Pacific California",
  "Australia/Sydney": "Australia AEST AEDT",
  "UTC": "GMT Coordinated Universal Time",
};

function zoneOffsetLabel(timeZone, date) {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      timeZoneName: "shortOffset",
    }).formatToParts(date);
    return parts.find((part) => part.type === "timeZoneName")?.value || "GMT";
  } catch {
    return "GMT";
  }
}

export function getTimeZoneChoices(current, date = new Date()) {
  let supported: string[] = [];
  try {
    if (typeof Intl.supportedValuesOf === "function") {
      supported = Intl.supportedValuesOf("timeZone");
    }
  } catch {
    supported = [];
  }
  const canonical = (zone) => ZONE_ALIASES[zone] ?? zone;
  const zones = new Set([...FALLBACK_TIME_ZONES, ...supported].map(canonical));
  if (current) zones.add(canonical(current));
  return [...zones]
    .sort((a, b) => a.localeCompare(b))
    .map((value) => ({
      value,
      label: `${value} (${zoneOffsetLabel(value, date)})`,
      keywords: ZONE_KEYWORDS[value] ?? "",
    }));
}
