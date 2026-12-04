"use client";
import { REACTION_ICONS } from "@/components/category-icon";
import { useOptimistic, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircle, Send, Share2, Trash2 } from "lucide-react";
import { addComment, deleteComment, toggleReaction } from "@/app/actions/community";
import { REACTIONS, type ReactionKind } from "@/lib/constants";
import { Avatar, Button, Input } from "@/components/ui";
import { useToast } from "@/components/toaster";
import { cn, timeAgo } from "@/lib/utils";

interface Props {
  teamId: string;
  targetType: "activity" | "story" | "post" | "video";
  targetId: string;
  counts: Partial<Record<ReactionKind, number>>;
  mine: ReactionKind[];
  comments: { id: string; body: string; created_at: string; user_id: string; author: string }[];
  userId: string | null;
  shareUrl?: string;
  showComments?: boolean;
}

export function Interactions({ teamId, targetType, targetId, counts, mine, comments, userId, shareUrl, showComments = true }: Props) {
  const path = usePathname();
  const toast = useToast();
  const [, start] = useTransition();
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [state, setOptimistic] = useOptimistic({ counts, mine }, (s, emoji: ReactionKind) => {
    const active = s.mine.includes(emoji);
    return {
      counts: { ...s.counts, [emoji]: Math.max(0, (s.counts[emoji] ?? 0) + (active ? -1 : 1)) },
      mine: active ? s.mine.filter((m) => m !== emoji) : [...s.mine, emoji],
    };
  });

  function react(emoji: ReactionKind) {
    if (!userId) return toast.info("Sign in to react.");
    start(async () => {
      setOptimistic(emoji);
      const r = await toggleReaction({ team_id: teamId, target_type: targetType, target_id: targetId, emoji }, path);
      if (!r.ok) toast.error(r.error);
    });
  }

  async function share() {
    const url = shareUrl ? new URL(shareUrl, window.location.origin).toString() : window.location.href;
    try {
      if (navigator.share) await navigator.share({ url, title: "NIGHT STORY AI" });
      else {
        await navigator.clipboard.writeText(url);
        toast.success("Link copied");
      }
    } catch {
      /* user cancelled */
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-1.5">
        {(Object.keys(REACTIONS) as ReactionKind[]).map((k) => (
          <button
            key={k}
            onClick={() => react(k)}
            aria-pressed={state.mine.includes(k)}
            aria-label={`React ${k}`}
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-sm transition",
              state.mine.includes(k) ? "border-violet-400/50 bg-violet-500/20 text-white" : "border-white/10 text-slate-300 hover:border-white/25",
            )}
          >
            <ReactionIcon kind={k} active={state.mine.includes(k)} />
            {(state.counts[k] ?? 0) > 0 && <span className="text-xs">{state.counts[k]}</span>}
          </button>
        ))}
        {showComments && (
          <button onClick={() => setOpen((o) => !o)} className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2.5 py-1 text-sm text-slate-300 hover:border-white/25" aria-expanded={open}>
            <MessageCircle className="h-3.5 w-3.5" /> {comments.length}
          </button>
        )}
        <button onClick={share} className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2.5 py-1 text-sm text-slate-300 hover:border-white/25" aria-label="Share">
          <Share2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {showComments && open && (
        <div className="well space-y-3 rounded-xl p-3">
          {comments.length === 0 && <p className="text-xs text-slate-500">No comments yet. Be the first.</p>}
          {comments.map((c) => (
            <div key={c.id} className="flex gap-2">
              <Avatar name={c.author} className="h-7 w-7 text-[10px]" />
              <div className="min-w-0 flex-1">
                <p className="text-xs text-slate-400">
                  <span className="font-medium text-slate-200">{c.author}</span> · {timeAgo(c.created_at)}
                </p>
                <p className="whitespace-pre-wrap text-sm text-slate-200">{c.body}</p>
              </div>
              {c.user_id === userId && (
                <button
                  aria-label="Delete comment"
                  className="self-start p-1 text-slate-500 hover:text-rose-300"
                  onClick={() => start(async () => void (await deleteComment(c.id, path)))}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
          {userId ? (
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (!text.trim()) return;
                start(async () => {
                  const r = await addComment({ team_id: teamId, target_type: targetType, target_id: targetId, body: text }, path);
                  if (r.ok) setText("");
                  else toast.error(r.error);
                });
              }}
            >
              <Input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder="Write a comment…" aria-label="Comment" className="h-9" />
              <Button size="icon" type="submit" aria-label="Send comment">
                <Send />
              </Button>
            </form>
          ) : (
            <p className="text-xs text-slate-400">
              <Link href="/login" className="text-cyan-300 hover:underline">
                Sign in
              </Link>{" "}
              to comment.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function ReactionIcon({ kind, active }: { kind: ReactionKind; active: boolean }) {
  const Icon = REACTION_ICONS[kind];
  return <Icon aria-hidden className="h-3.5 w-3.5" fill={active && kind === "like" ? "currentColor" : "none"} />;
}
