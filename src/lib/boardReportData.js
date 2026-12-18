const MONTH_LABELS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const MONTH_HEADLINES = {
  "March 2026": "The app goes live",
  "April 2026": "Early adoption",
  "May 2026": "Food resource directory and learning library",
  "June 2026": "Steady adoption",
  "July 2026": "Events, community activity and directory expansion",
  "August 2026": "Largest month of community growth",
  "September 2026": "Community content growth",
  "October 2026": "Peak posting activity",
  "November 2026": "Member profile, sign-in and admin tools rebuilt",
  "December 2026": "Farmer directory, map expansion and notifications",
};

const BUILD_NOTES = {
  "November 2026": [
    "Member profile rebuilt: editing personal details, personal statistics, quick links, and account deletion.",
    "New sign-in gateway with account-type selection at first sign-in.",
    "Admin dashboard restructured into focused areas: Food Resources, Education, Farms, Users, Newsletter and Metrics.",
  ],
  "December 2026": [
    "Farmer and producer directory launched, with self-managed listings and admin moderation.",
    "Farms and gardens added to the map as their own category, and to the admin metrics.",
    "Admin reporting made consistent: one shared member count across Users, Newsletter and Metrics.",
    "Administrators can now update a member's account type (resident, volunteer, farmer/producer, service provider, explorer).",
    "\"View on Map\" added to farm listings, matching the Places directory.",
    "New-post push notification workflow: members are notified when a post is published to the feed.",
  ],
};

const num = (value) => Number(value || 0);
const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;
const monthName = (key) => MONTH_LABELS[Number(String(key).split("-")[1]) - 1];

function activityLines(bucket) {
  const lines = [];
  if (bucket.resources) lines.push(`${plural(bucket.resources, "food resource location", "food resource locations")} added.`);
  if (bucket.farms) lines.push(`${plural(bucket.farms, "farm or garden", "farms and gardens")} listed.`);
  if (bucket.learning) lines.push(`${plural(bucket.learning, "learning resource", "learning resources")} published.`);
  if (bucket.accounts) lines.push(`${plural(bucket.accounts, "new account", "new accounts")} registered.`);
  if (bucket.posts) lines.push(`${plural(bucket.posts, "community post", "community posts")} published.`);
  if (bucket.comments) lines.push(plural(bucket.comments, "comment", "comments") + ".");
  if (bucket.rsvps) lines.push(plural(bucket.rsvps, "event RSVP", "event RSVPs") + ".");
  return lines;
}

function strongest(months, field) {
  let best = null;
  months.forEach((month) => {
    if (num(month[field]) > (best ? num(best[field]) : 0)) best = month;
  });
  return best;
}

export function buildReport(live) {
  const counts = live.counts || {};
  const liveMonths = live.months || [];
  const generatedAt = live.generatedAt ? new Date(live.generatedAt) : new Date();

  const locations = num(counts.resources);
  const farms = num(counts.farms);
  const accounts = num(counts.accounts);
  const posts = num(counts.posts);
  const learning = num(counts.learning);

  const today = generatedAt.toLocaleDateString("en-US", {
    month: "long", day: "numeric", year: "numeric", timeZone: "America/Detroit",
  });
  const firstMonthLabel = liveMonths.length
    ? `${monthName(liveMonths[0].key)} 1`
    : `January 1, ${generatedAt.getFullYear()}`;

  const bestSignups = strongest(liveMonths, "accounts");
  const bestPosts = strongest(liveMonths, "posts");

  const months = liveMonths.map((month) => {
    const activity = activityLines(month);
    const build = BUILD_NOTES[month.label] || [];
    return {
      month: month.label,
      headline: MONTH_HEADLINES[month.label] || "Community activity",
      build,
      activity,
      empty:
        !build.length && !activity.length
          ? "No activity recorded in the app's records for this month."
          : "",
    };
  });

  return {
    brand: "Flint Eats",
    title: "App Change Report",
    period: `${firstMonthLabel} – ${today}`,
    prepared: today,
    generatedAt: generatedAt.toISOString(),
    summary:
      `Flint Eats connects Genesee County residents with healthy food resources, local growers, and community knowledge. ` +
      `The platform has grown from an initial food resource map into a complete community resource: a ${locations}-location directory, ` +
      `a learning library, a farmer and producer directory, an active community feed, and administrative tools for the organizations running it.`,
    executiveSummary: {
      paragraphs: [
        `Flint Eats went live in March 2026 and now serves as the region's single, searchable source of healthy food options: ` +
          `${locations} food resource locations, ${farms} farms and gardens, ${plural(learning, "learning resource", "learning resources")}, ` +
          `and a community feed with ${plural(posts, "post", "posts")}. The platform runs on mobile and desktop and is used by residents, ` +
          `growers and the organizations that run food programs.`,
        "The year's work moved through three phases: establishing the food resource directory and learning library (March through May), " +
          "growing community participation through events, posts and comments (July through October), and hardening the platform for daily " +
          "operation with member profiles, consistent administrative reporting, and a farmer and producer directory (November and December).",
      ],
      highlights: [
        `${locations} locations mapped and searchable, including EBT, WIC and Double Up Food Bucks availability.`,
        `${plural(accounts, "registered account", "registered accounts")} and ${plural(posts, "community post", "community posts")}` +
          (bestSignups ? `, with the strongest registration month in ${monthName(bestSignups.key)} (${plural(num(bestSignups.accounts), "account", "accounts")})` : "") +
          (bestPosts ? ` and the strongest posting month in ${monthName(bestPosts.key)} (${plural(num(bestPosts.posts), "post", "posts")})` : "") +
          ".",
        `${farms} farms, gardens and school gardens listed, with profiles that farmers and producers maintain themselves.`,
        "Administrative tools for moderation, member management, reporting and notifications, so staff can keep the directory current without developer support.",
      ],
    },
    stats: [
      { value: String(locations), label: "Food resource locations" },
      { value: String(farms), label: "Farms & gardens listed" },
      { value: String(accounts), label: "Registered accounts" },
      { value: String(posts), label: "Community posts" },
      { value: String(learning), label: "Learning resources" },
      { value: String(liveMonths.length), label: "Months of operation" },
    ],
    months,
    notes: [
      `Reporting period: ${firstMonthLabel} – ${today}. Counts and monthly activity are read live from the app's database each time this report is opened or downloaded, so new accounts, posts, comments, RSVPs, locations and listings appear as soon as they are recorded.`,
      "Product and build changes are recorded history. Activity figures are counted from dated records in the app's database.",
      "Months are marked where no verified change or activity was recorded, rather than assumed.",
      "Push notifications are delivered through the native mobile app; delivery also depends on the workspace's integration credits.",
    ],
  };
}