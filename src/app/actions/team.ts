"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getContext, requireTeam } from "@/lib/context";
import { memberSchema, teamSchema } from "@/lib/validation";
import { slugify } from "@/lib/utils";
import type { ActionResult } from "@/lib/types";

export type FormState = { error?: string; message?: string } | undefined;

export async function createTeam(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase, membership } = await getContext();
  if (membership) return { error: "You already belong to a team." };
  const parsed = teamSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const d = parsed.data;
  const base = slugify(d.name) || "team";
  const slug = `${base}-${Math.random().toString(36).slice(2, 6)}`;
  const { error } = await supabase.rpc("create_team", {
    p_name: d.name,
    p_slug: slug,
    p_description: d.description,
    p_project_name: d.project_name,
    p_project_description: d.project_description,
    p_objectives: d.objectives,
    p_job_title: d.job_title,
  });
  if (error) return { error: error.message };
  revalidatePath("/dashboard", "layout");
  redirect("/dashboard");
}

export async function joinTeam(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase, membership } = await getContext();
  if (membership) return { error: "You already belong to a team." };
  const code = String(formData.get("code") ?? "").trim();
  if (!/^[a-f0-9]{12}$/i.test(code)) return { error: "Invite codes are 12 hexadecimal characters." };
  const { error } = await supabase.rpc("join_team", { p_code: code });
  if (error) return { error: error.message.includes("invalid") ? "Invalid invite code." : error.message };
  revalidatePath("/dashboard", "layout");
  redirect("/dashboard");
}

export async function updateTeam(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase, team } = await requireTeam();
  const schema = z.object({
    name: z.string().trim().min(2).max(80),
    description: z.string().trim().max(1000).optional(),
    event_name: z.string().trim().max(80).optional(),
    is_public: z.preprocess((v) => v === "on", z.boolean()),
    logo_url: z.string().trim().max(500).optional(),
  });
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const logo = parsed.data.logo_url;
  if (logo && !logo.startsWith(`${team.id}/`)) return { error: "Invalid logo path." };
  const { error } = await supabase
    .from("teams")
    .update({ ...parsed.data, logo_url: logo || undefined })
    .eq("id", team.id);
  if (error) return { error: error.message.includes("permission") ? "Only team admins can edit the team." : error.message };
  revalidatePath("/dashboard", "layout");
  return { message: "Team updated." };
}

export async function updateProject(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase, project } = await requireTeam();
  if (!project) return { error: "No project." };
  const schema = z.object({
    name: z.string().trim().min(1).max(80),
    description: z.string().trim().max(2000).optional(),
    objectives: z.string().optional(),
    repo_url: z.string().trim().url().optional().or(z.literal("")),
    demo_url: z.string().trim().url().optional().or(z.literal("")),
    progress: z.coerce.number().int().min(0).max(100),
  });
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const d = parsed.data;
  const { error } = await supabase
    .from("projects")
    .update({
      name: d.name,
      description: d.description || null,
      objectives: (d.objectives ?? "").split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 10),
      repo_url: d.repo_url || null,
      demo_url: d.demo_url || null,
      progress: d.progress,
    })
    .eq("id", project.id);
  if (error) return { error: error.message };
  revalidatePath("/dashboard", "layout");
  return { message: "Project updated." };
}

export async function addMember(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase, team } = await requireTeam();
  const parsed = memberSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const { error } = await supabase.from("team_members").insert({ ...parsed.data, team_id: team.id });
  if (error) return { error: error.message.includes("row-level") ? "Only team admins can add members." : error.message };
  revalidatePath("/dashboard/team");
  return { message: "Member added." };
}

export async function updateMember(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase, team } = await requireTeam();
  const id = z.string().uuid().safeParse(formData.get("id"));
  const parsed = memberSchema.partial().safeParse(Object.fromEntries(formData));
  if (!id.success || !parsed.success) return { error: "Invalid member data." };
  const { error } = await supabase.from("team_members").update(parsed.data).eq("id", id.data).eq("team_id", team.id);
  if (error) return { error: error.message };
  revalidatePath("/dashboard/team");
  return { message: "Member updated." };
}

export async function removeMember(memberId: string): Promise<ActionResult> {
  const { supabase, team } = await requireTeam();
  const { error, count } = await supabase.from("team_members").delete({ count: "exact" }).eq("id", memberId).eq("team_id", team.id);
  if (error) return { ok: false, error: error.message };
  if (!count) return { ok: false, error: "Not allowed (owners cannot be removed; only admins can remove members)." };
  revalidatePath("/dashboard/team");
  return { ok: true };
}

export async function getInviteCode(): Promise<ActionResult<string>> {
  const { supabase, team } = await requireTeam();
  const { data, error } = await supabase.rpc("team_invite_code", { t: team.id });
  if (error || !data) return { ok: false, error: "Only admins can see the invite code." };
  return { ok: true, data };
}
