import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Heart, MessageCircle, MapPin, Send, ChevronDown, ChevronUp, Trash2, Pencil, X, Check, Users } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CATEGORY_COLORS } from "./CreatePost";
import { ROLE_CONFIG } from "@/components/admin/UsersTab";
import TimeAgo from "./TimeAgo";
import StoreTag from "./StoreTag";
import LinkifiedText from "./LinkifiedText";
import ShareMenu from "./ShareMenu";
import { toast } from "sonner";

function CommentItem({ comment }) {
  const initials = (comment.author_name || comment.author_email || "?").split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2);
  return (
    <div className="flex gap-2.5 py-2">
      <div className="w-7 h-7 rounded-full bg-green-100 flex items-center justify-center shrink-0">
        <span className="text-xs font-bold text-green-700">{initials}</span>
      </div>
      <div className="flex-1 min-w-0">
        <div className="bg-muted rounded-xl px-3 py-2">
          <p className="text-xs font-semibold text-foreground">{comment.author_name || comment.author_email?.split("@")[0]}</p>
          <LinkifiedText text={comment.content} className="text-sm text-foreground mt-0.5 whitespace-pre-wrap break-words" />
        </div>
        <p className="text-xs text-muted-foreground mt-1 pl-2">
          <TimeAgo date={comment.created_date} />
        </p>
      </div>
    </div>
  );
}

export default function PostCard({ post, currentUser, authorImageUrl }) {
  const qc = useQueryClient();
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(post.content);

  const liked = post.liked_by?.includes(currentUser?.email);
  const isAuthor = currentUser?.email === post.author_email;
  const isAdmin = currentUser?.role === "admin";
  const newLikes = isAuthor && (post.likes || 0) > 0;
  const initials = (post.author_name || post.author_email || "?").split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2);
  const roleCfg = ROLE_CONFIG[post.author_role] || ROLE_CONFIG.user;

  const { data: comments = [] } = useQuery({
    queryKey: ["comments", post.id],
    queryFn: () => base44.entities.Comment.filter({ post_id: post.id }, "created_date", 50),
    enabled: showComments,
  });

  const likeMutation = useMutation({
    mutationFn: () => {
      const newLikedBy = liked
        ? (post.liked_by || []).filter(e => e !== currentUser.email)
        : [...(post.liked_by || []), currentUser.email];
      return base44.entities.Post.update(post.id, { likes: newLikedBy.length, liked_by: newLikedBy });
    },
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: ["feed-posts"] });
      const prev = qc.getQueryData(["feed-posts"]);
      qc.setQueryData(["feed-posts"], (old = []) =>
        old.map(p => {
          if (p.id !== post.id) return p;
          const newLikedBy = liked
            ? (p.liked_by || []).filter(e => e !== currentUser.email)
            : [...(p.liked_by || []), currentUser.email];
          return { ...p, liked_by: newLikedBy, likes: newLikedBy.length };
        })
      );
      return { prev };
    },
    onError: (_, __, ctx) => qc.setQueryData(["feed-posts"], ctx?.prev),
    onSettled: () => qc.invalidateQueries({ queryKey: ["feed-posts"] }),
  });

  const commentMutation = useMutation({
    mutationFn: (content) => base44.entities.Comment.create({
      post_id: post.id,
      content,
      author_email: currentUser.email,
      author_name: currentUser.full_name || currentUser.email.split("@")[0],
    }),
    onMutate: async (content) => {
      await qc.cancelQueries({ queryKey: ["comments", post.id] });
      const prev = qc.getQueryData(["comments", post.id]);
      const optimistic = {
        id: `temp-${Date.now()}`,
        post_id: post.id,
        content,
        author_email: currentUser.email,
        author_name: currentUser.full_name || currentUser.email.split("@")[0],
        created_date: new Date().toISOString(),
      };
      qc.setQueryData(["comments", post.id], (old = []) => [...old, optimistic]);
      setCommentText("");
      return { prev };
    },
    onError: (_, __, ctx) => qc.setQueryData(["comments", post.id], ctx?.prev),
    onSuccess: () => {
      base44.entities.Post.update(post.id, { comment_count: (post.comment_count || 0) + 1 });
      qc.invalidateQueries({ queryKey: ["comments", post.id] });
      qc.invalidateQueries({ queryKey: ["feed-posts"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => base44.entities.Post.delete(post.id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["feed-posts"] }); toast.success("Post deleted."); },
  });

  const canDelete = currentUser?.email === post.author_email || currentUser?.role === "admin";
  const canEdit = currentUser?.email === post.author_email;

  const editMutation = useMutation({
    mutationFn: (content) => base44.entities.Post.update(post.id, { content }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["feed-posts"] }); setEditing(false); },
  });

  return (
    <div className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden">
      {/* Header */}
      <div className="p-4 pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-green-700 flex items-center justify-center shrink-0 overflow-hidden">
              {authorImageUrl
                ? <img src={authorImageUrl} alt="" className="w-full h-full object-cover" onError={e => { e.target.style.display = "none"; e.target.nextSibling.style.display = "flex"; }} />
                : null}
              <span className={`text-sm font-bold text-white ${authorImageUrl ? "hidden" : "flex"} items-center justify-center w-full h-full`}>{initials}</span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-semibold text-foreground text-sm">{post.author_name || post.author_email?.split("@")[0]}</p>
                <Badge className={roleCfg.color + " text-xs py-0 rounded-full border-0"}>{roleCfg.label}</Badge>
              </div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                <p className="text-xs text-muted-foreground whitespace-nowrap">
                   <TimeAgo date={post.created_date} />
                 </p>
                {post.county && (
                  <span className="flex items-center gap-0.5 text-xs text-muted-foreground whitespace-nowrap">
                    <MapPin className="w-3 h-3" /> {post.county} County, MI
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <Badge className="bg-muted text-muted-foreground text-xs rounded-full border-0">
              {post.category}
            </Badge>
            {canEdit && !editing && (
              <button onClick={() => { setEditText(post.content); setEditing(true); }} className="text-muted-foreground/50 hover:text-green-600 transition-colors">
                <Pencil className="w-3.5 h-3.5" />
              </button>
            )}
            {canDelete && (
              <button onClick={() => deleteMutation.mutate()} className="ml-1 text-muted-foreground/50 hover:text-red-400 transition-colors">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Content */}
        {editing ? (
          <div className="mt-3 space-y-2">
            <Textarea
              value={editText}
              onChange={e => setEditText(e.target.value)}
              rows={4}
              className="resize-none text-sm rounded-xl border-border bg-[hsl(var(--input-bg))] text-[hsl(var(--input-text))]"
              autoFocus
            />
            <div className="flex gap-2 justify-end">
              <Button size="sm" variant="ghost" onClick={() => setEditing(false)} className="h-8 px-3 text-xs">
                <X className="w-3.5 h-3.5 mr-1" /> Cancel
              </Button>
              <Button size="sm" className="h-8 px-3 text-xs bg-green-700 hover:bg-green-800"
                disabled={!editText.trim() || editMutation.isPending}
                onClick={() => editMutation.mutate(editText.trim())}>
                <Check className="w-3.5 h-3.5 mr-1" /> Save
              </Button>
            </div>
          </div>
        ) : (
          <LinkifiedText text={post.content} className="mt-3 text-foreground text-sm leading-relaxed whitespace-pre-wrap break-words" />
        )}

        {post.resource_id && <div className="mt-3"><StoreTag post={post} /></div>}
      </div>

      {/* Video */}
      {post.video_url && (
        <div className="px-4 pb-3">
          <video
            src={post.video_url}
            controls
            playsInline
            preload="metadata"
            className="w-full rounded-xl bg-black max-h-96"
          />
        </div>
      )}

      {/* Image */}
      {post.image_url && (
        <div className="px-4 pb-3">
          <img src={post.image_url} alt="" className="w-full rounded-xl object-cover max-h-80" onError={e => e.target.style.display = "none"} />
        </div>
      )}

      {/* Actions */}
      <div className="px-4 py-2 border-t border-border flex items-center gap-4">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => likeMutation.mutate()}
            className={`flex items-center gap-1.5 text-sm transition-colors active:scale-90 relative ${liked ? "text-red-500" : "text-muted-foreground hover:text-red-400"}`}
          >
            <span className="relative">
              <Heart className={`w-4 h-4 ${liked ? "fill-current" : ""}`} />
              {isAuthor && newLikes && (
                <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full border border-card" />
              )}
            </span>
            <span>{post.likes || 0}</span>
          </button>
          {isAdmin && (post.liked_by?.length > 0) && (
            <Popover>
              <PopoverTrigger asChild>
                <button className="text-muted-foreground/50 hover:text-green-600 transition-colors">
                  <Users className="w-3.5 h-3.5" />
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-56 p-3" align="start">
                <p className="text-xs font-semibold text-foreground mb-2">Liked by ({post.liked_by.length})</p>
                <div className="space-y-1 max-h-40 overflow-y-auto">
                  {post.liked_by.map(email => (
                    <p key={email} className="text-xs text-muted-foreground truncate">{email}</p>
                  ))}
                </div>
              </PopoverContent>
            </Popover>
          )}
        </div>
        <button
          onClick={() => setShowComments(v => !v)}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-green-500 transition-colors active:scale-90"
        >
          <MessageCircle className="w-4 h-4" />
          <span>{showComments ? comments.length : (post.comment_count || 0)}</span>
          {showComments ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
        <ShareMenu post={post} />
      </div>

      {/* Comments */}
      {showComments && (
        <div className="px-4 pb-4 border-t border-border">
          <div className="space-y-0 max-h-64 overflow-y-auto">
            {comments.map(c => <CommentItem key={c.id} comment={c} />)}
            {comments.length === 0 && <p className="text-xs text-muted-foreground py-3 text-center">No comments yet. Be the first!</p>}
          </div>
          <div className="flex gap-2 mt-2">
            <div className="w-7 h-7 rounded-full bg-green-100 flex items-center justify-center shrink-0 mt-1">
              <span className="text-xs font-bold text-green-700">
                {(currentUser?.full_name || currentUser?.email || "?")[0].toUpperCase()}
              </span>
            </div>
            <div className="flex-1 flex gap-1">
              <Textarea
                placeholder="Write a comment..."
                value={commentText}
                onChange={e => setCommentText(e.target.value)}
                rows={1}
                className="resize-none text-sm rounded-xl border-border bg-[hsl(var(--input-bg))] text-[hsl(var(--input-text))] min-h-0 py-2"
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey && commentText.trim()) { e.preventDefault(); commentMutation.mutate(commentText.trim()); } }}
              />
              <Button
                size="icon"
                className="h-9 w-9 bg-green-700 hover:bg-green-800 rounded-xl shrink-0"
                disabled={!commentText.trim() || commentMutation.isPending}
                onClick={() => commentMutation.mutate(commentText.trim())}
              >
                <Send className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}