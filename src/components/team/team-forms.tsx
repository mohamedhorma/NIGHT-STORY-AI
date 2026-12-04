"use client";
import { useActionState, useRef, useState, useTransition } from "react";
import { Copy, Loader2, Trash2, UserPlus, Upload, Eye } from "lucide-react";
import { addMember, getInviteCode, removeMember, updateProject, updateTeam, type FormState } from "@/app/actions/team";
import { Alert, Avatar, Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Label, Select, Switch, Textarea } from "@/components/ui";
import { useToast } from "@/components/toaster";
import { createClient } from "@/lib/supabase/client";
import type { Project, Team, TeamMember } from "@/lib/types";

function Feedback({ state }: { state: FormState }) {
  if (state?.error) return <Alert variant="error">{state.error}</Alert>;
  if (state?.message) return <Alert variant="success">{state.message}</Alert>;
  return null;
}

export function TeamForm({ team, logoUrl, canEdit }: { team: Team; logoUrl: string | null; canEdit: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateTeam, undefined);
  const [isPublic, setIsPublic] = useState(team.is_public);
  const [logoPath, setLogoPath] = useState(team.logo_url ?? "");
  const [preview, setPreview] = useState(logoUrl);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const toast = useToast();

  async function onLogo(file: File) {
    if (!/^image\/(png|jpe?g|webp|gif)$/.test(file.type) || file.size > 5_000_000) return toast.error("Logo must be an image under 5 MB.");
    setUploading(true);
    const path = `${team.id}/logo-${Date.now()}.${file.name.split(".").pop() ?? "png"}`;
    const { error } = await createClient().storage.from("media").upload(path, file, { contentType: file.type });
    setUploading(false);
    if (error) return toast.error(error.message);
    setLogoPath(path);
    setPreview(URL.createObjectURL(file));
    toast.info("Logo uploaded — save to apply.");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Team identity</CardTitle>
        <CardDescription>{canEdit ? "Visible on your public story page." : "Only admins can edit the team."}</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={action} className="space-y-4">
          <fieldset disabled={!canEdit} className="space-y-4">
            <div className="flex items-center gap-4">
              <Avatar name={team.name} src={preview} className="h-16 w-16 text-lg" />
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && onLogo(e.target.files[0])} />
              <Button type="button" variant="secondary" size="sm" onClick={() => fileRef.current?.click()} disabled={uploading}>
                {uploading ? <Loader2 className="animate-spin" /> : <Upload />} Upload logo
              </Button>
              <input type="hidden" name="logo_url" value={logoPath} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="t-name">Name</Label>
                <Input id="t-name" name="name" defaultValue={team.name} required />
              </div>
              <div>
                <Label htmlFor="t-event">Event</Label>
                <Input id="t-event" name="event_name" defaultValue={team.event_name ?? ""} />
              </div>
            </div>
            <div>
              <Label htmlFor="t-desc">Description</Label>
              <Textarea id="t-desc" name="description" defaultValue={team.description ?? ""} className="min-h-16" />
            </div>
            <div className="flex items-center justify-between rounded-xl border border-white/10 p-3">
              <div>
                <p className="text-sm font-medium text-white">Public story page</p>
                <p className="text-xs text-slate-400">Public events & approved content appear in the community.</p>
              </div>
              <Switch name="is_public" checked={isPublic} onCheckedChange={setIsPublic} label="Public story page" />
            </div>
            <Feedback state={state} />
            {canEdit && (
              <Button type="submit" disabled={pending}>
                {pending && <Loader2 className="animate-spin" />} Save team
              </Button>
            )}
          </fieldset>
        </form>
      </CardContent>
    </Card>
  );
}

export function ProjectForm({ project }: { project: Project }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateProject, undefined);
  const [progress, setProgress] = useState(project.progress);
  return (
    <Card id="project">
      <CardHeader>
        <CardTitle>Project</CardTitle>
        <CardDescription>What you're building and how far you are.</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={action} className="space-y-4">
          <div>
            <Label htmlFor="p-name">Project name</Label>
            <Input id="p-name" name="name" defaultValue={project.name} required />
          </div>
          <div>
            <Label htmlFor="p-desc">Description</Label>
            <Textarea id="p-desc" name="description" defaultValue={project.description ?? ""} className="min-h-16" />
          </div>
          <div>
            <Label htmlFor="p-obj">Objectives (one per line)</Label>
            <Textarea id="p-obj" name="objectives" defaultValue={project.objectives.join("\n")} className="min-h-16" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="p-repo">Repository URL</Label>
              <Input id="p-repo" name="repo_url" type="url" defaultValue={project.repo_url ?? ""} />
            </div>
            <div>
              <Label htmlFor="p-demo">Demo URL</Label>
              <Input id="p-demo" name="demo_url" type="url" defaultValue={project.demo_url ?? ""} />
            </div>
          </div>
          <div>
            <Label htmlFor="p-progress">Progress: {progress}%</Label>
            <input id="p-progress" name="progress" type="range" min={0} max={100} step={5} value={progress} onChange={(e) => setProgress(Number(e.target.value))} className="w-full accent-violet-500" />
          </div>
          <Feedback state={state} />
          <Button type="submit" disabled={pending}>
            {pending && <Loader2 className="animate-spin" />} Save project
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export function MembersPanel({ members, canEdit, currentUserId }: { members: TeamMember[]; canEdit: boolean; currentUserId: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addMember, undefined);
  const [code, setCode] = useState<string | null>(null);
  const [busy, startTransition] = useTransition();
  const toast = useToast();

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-4">
        <div>
          <CardTitle>Members ({members.length})</CardTitle>
          <CardDescription>Every member can log events and contribute to the story.</CardDescription>
        </div>
        {canEdit && (
          <div className="text-right">
            {code ? (
              <button
                className="inline-flex items-center gap-2 rounded-lg bg-white/5 px-3 py-1.5 font-mono text-sm text-cyan-200 hover:bg-white/10"
                onClick={() => {
                  navigator.clipboard.writeText(code);
                  toast.success("Invite code copied");
                }}
              >
                {code} <Copy className="h-3.5 w-3.5" />
              </button>
            ) : (
              <Button
                size="sm"
                variant="secondary"
                disabled={busy}
                onClick={() =>
                  startTransition(async () => {
                    const r = await getInviteCode();
                    if (r.ok && r.data) setCode(r.data);
                    else if (!r.ok) toast.error(r.error);
                  })
                }
              >
                <Eye /> Show invite code
              </Button>
            )}
          </div>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        <ul className="divide-y divide-white/5">
          {members.map((m) => (
            <li key={m.id} className="flex items-center gap-3 py-3">
              <Avatar name={m.display_name} src={m.avatar_url} />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-white">
                  {m.display_name}
                  <Badge variant={m.role === "owner" ? "default" : m.role === "admin" ? "cyan" : "muted"}>{m.role}</Badge>
                  {!m.user_id && <Badge variant="muted">no account</Badge>}
                  {m.user_id === currentUserId && <Badge variant="success">you</Badge>}
                </p>
                <p className="truncate text-xs text-slate-400">
                  {[m.job_title, m.responsibilities].filter(Boolean).join(" · ") || "No role description"}
                </p>
              </div>
              {canEdit && m.role !== "owner" && (
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Remove ${m.display_name}`}
                  onClick={() =>
                    confirm(`Remove ${m.display_name}?`) &&
                    startTransition(async () => {
                      const r = await removeMember(m.id);
                      if (r.ok) toast.success("Member removed");
                      else toast.error(r.error);
                    })
                  }
                >
                  <Trash2 />
                </Button>
              )}
            </li>
          ))}
        </ul>
        {canEdit && (
          <form action={action} className="space-y-3 rounded-xl border border-white/10 p-4">
            <p className="flex items-center gap-2 text-sm font-medium text-white">
              <UserPlus className="h-4 w-4 text-cyan-300" /> Add a member without account
            </p>
            <p className="text-xs text-slate-400">Teammates with an account should join with the invite code instead.</p>
            <div className="grid gap-3 sm:grid-cols-3">
              <Input name="display_name" placeholder="Name" required aria-label="Name" />
              <Input name="job_title" placeholder="Role (e.g. Designer)" aria-label="Role" />
              <Select name="role" defaultValue="member" aria-label="Permission">
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </Select>
            </div>
            <Input name="responsibilities" placeholder="Responsibilities" aria-label="Responsibilities" />
            <Feedback state={state} />
            <Button type="submit" size="sm" disabled={pending}>
              {pending && <Loader2 className="animate-spin" />} Add member
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
