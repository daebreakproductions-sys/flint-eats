import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const { post_id } = await req.json().catch(() => ({}));
    if (!post_id) return Response.json({ error: 'post_id is required' }, { status: 400 });

    const post = await base44.asServiceRole.entities.Post.get(post_id)
      .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!post || post.is_published === false) return Response.json({ skipped: true });

    const users = await base44.asServiceRole.entities.User.list('-created_date', 5000);
    const recipients = users.filter(u => u.id && u.email !== post.author_email);

    const title = post.author_name ? `${post.author_name} shared a post` : 'New post on Flint Eats';
    const content = (post.content || 'Tap to see what the community is sharing.').slice(0, 140);

    let sent = 0;
    let failed = 0;
    for (let i = 0; i < recipients.length; i += 6) {
      const batch = recipients.slice(i, i + 6);
      const results = await Promise.allSettled(batch.map(u =>
        base44.asServiceRole.integrations.Core.SendPushNotification({
          user_id: u.id,
          title,
          content,
          action_label: 'View post',
          action_url: '/Feed',
        })
      ));
      for (const r of results) {
        if (r.status === 'fulfilled') sent++;
        else failed++;
      }
    }

    return Response.json({ sent, failed, total: recipients.length });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}