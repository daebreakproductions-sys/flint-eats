import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const MONTH_LABELS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function toDate(value) {
  if (!value) return null;
  const str = String(value);
  const iso = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(str) ? str : (str.includes('T') ? str + 'Z' : str);
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

function monthKey(d) {
  return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0');
}

function asArray(res) {
  if (Array.isArray(res)) return res;
  return (res && res.items) || [];
}

const emptyBucket = () => ({ accounts: 0, posts: 0, comments: 0, rsvps: 0, resources: 0, farms: 0, learning: 0 });

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const [resourcesRes, farmsRes, learningRes, postsRes] = await Promise.all([
      base44.asServiceRole.entities.FoodResource.list('-created_date', 2000),
      base44.asServiceRole.entities.FarmerListing.list('-created_date', 1000),
      base44.asServiceRole.entities.EducationResource.list('-created_date', 1000),
      base44.asServiceRole.entities.Post.list('-created_date', 2000),
    ]);
    const [commentsRes, rsvpsRes, usersRes] = await Promise.all([
      base44.asServiceRole.entities.Comment.list('-created_date', 5000),
      base44.asServiceRole.entities.RSVP.list('-created_date', 2000),
      base44.asServiceRole.entities.User.list('-created_date', 5000),
    ]);

    const resources = asArray(resourcesRes).filter((r) => r.is_active !== false);
    const farms = asArray(farmsRes).filter((f) => f.is_published !== false);
    const learning = asArray(learningRes).filter((l) => l.is_published !== false);
    const posts = asArray(postsRes).filter((p) => p.is_published !== false);
    const comments = asArray(commentsRes);
    const rsvps = asArray(rsvpsRes);
    const users = asArray(usersRes);

    const buckets = {};
    const ensure = (key) => {
      if (!buckets[key]) buckets[key] = emptyBucket();
      return buckets[key];
    };
    const add = (list, field) => {
      list.forEach((item) => {
        const d = toDate(item.created_date);
        if (!d) return;
        ensure(monthKey(d))[field] += 1;
      });
    };
    add(resources, 'resources');
    add(farms, 'farms');
    add(learning, 'learning');
    add(posts, 'posts');
    add(comments, 'comments');
    add(rsvps, 'rsvps');
    add(users, 'accounts');

    const accountDates = users.map((u) => toDate(u.created_date)).filter(Boolean).sort((a, b) => a - b);
    const firstAccount = accountDates.length ? accountDates[0] : null;
    const now = new Date();

    const months = [];
    const cursor = firstAccount ? new Date(firstAccount) : new Date(now);
    let y = cursor.getUTCFullYear();
    let m = cursor.getUTCMonth();
    while (y < now.getUTCFullYear() || (y === now.getUTCFullYear() && m <= now.getUTCMonth())) {
      const key = y + '-' + String(m + 1).padStart(2, '0');
      months.push({ key, label: MONTH_LABELS[m] + ' ' + y, ...(buckets[key] || emptyBucket()) });
      m += 1;
      if (m === 12) {
        m = 0;
        y += 1;
      }
    }

    return Response.json({
      generatedAt: now.toISOString(),
      firstAccountDate: firstAccount ? firstAccount.toISOString() : null,
      counts: {
        resources: resources.length,
        farms: farms.length,
        learning: learning.length,
        posts: posts.length,
        comments: comments.length,
        rsvps: rsvps.length,
        accounts: users.length,
      },
      months,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}