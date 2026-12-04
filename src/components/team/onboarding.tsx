"use client";
import { useActionState } from "react";
import { Loader2, Users, KeyRound } from "lucide-react";
import { createTeam, joinTeam, type FormState } from "@/app/actions/team";
import { Alert, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Label, Textarea } from "@/components/ui";

export function Onboarding() {
  const [createState, createAction, creating] = useActionState<FormState, FormData>(createTeam, undefined);
  const [joinState, joinAction, joining] = useActionState<FormState, FormData>(joinTeam, undefined);
  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-cyan-300" /> Create your team
          </CardTitle>
          <CardDescription>You'll be the owner. Invite teammates with a code afterwards.</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={createAction} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="name">Team name *</Label>
                <Input id="name" name="name" required minLength={2} maxLength={80} placeholder="The Night Owls" />
              </div>
              <div>
                <Label htmlFor="job_title">Your role</Label>
                <Input id="job_title" name="job_title" maxLength={80} placeholder="Full-stack dev" />
              </div>
            </div>
            <div>
              <Label htmlFor="description">Team description</Label>
              <Textarea id="description" name="description" maxLength={1000} className="min-h-16" />
            </div>
            <div>
              <Label htmlFor="project_name">Project name</Label>
              <Input id="project_name" name="project_name" maxLength={80} placeholder="What are you building?" />
            </div>
            <div>
              <Label htmlFor="project_description">Project description</Label>
              <Textarea id="project_description" name="project_description" maxLength={2000} className="min-h-16" />
            </div>
            <div>
              <Label htmlFor="objectives">Objectives (one per line)</Label>
              <Textarea id="objectives" name="objectives" className="min-h-20" placeholder={"Ship an MVP\nWin the CAPCOD challenge"} />
            </div>
            {createState?.error && <Alert variant="error">{createState.error}</Alert>}
            <Button type="submit" disabled={creating}>
              {creating && <Loader2 className="animate-spin" />} Create team & start the story
            </Button>
          </form>
        </CardContent>
      </Card>
      <Card className="h-fit">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-violet-300" /> Join a team
          </CardTitle>
          <CardDescription>Ask your team admin for the 12-character invite code.</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={joinAction} className="space-y-4">
            <div>
              <Label htmlFor="code">Invite code</Label>
              <Input id="code" name="code" required pattern="[a-fA-F0-9]{12}" placeholder="a1b2c3d4e5f6" className="font-mono" />
            </div>
            {joinState?.error && <Alert variant="error">{joinState.error}</Alert>}
            <Button type="submit" variant="secondary" disabled={joining}>
              {joining && <Loader2 className="animate-spin" />} Join team
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
