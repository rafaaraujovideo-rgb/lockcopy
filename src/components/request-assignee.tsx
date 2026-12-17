import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { assignRequest, getTeamState } from "@/lib/team.functions";
import { useSession } from "@/lib/session";
import { friendlyError } from "@/lib/lockcopy";
import { inputClass } from "@/components/ui-bits";

export function RequestAssignee({ requestId, orgId }: { requestId: string; orgId: string }) {
  const qc = useQueryClient();
  const { session } = useSession();
  const read = useServerFn(getTeamState);
  const assign = useServerFn(assignRequest);
  const team = useQuery({ queryKey: ["team", orgId, session?.user.id, requestId], queryFn: () => read({ data: { orgId, requestId } }) });
  const mutation = useMutation({
    mutationFn: (userId: string | null) => assign({ data: { requestId, userId } }),
    onSuccess: async () => {
      await Promise.all(["team", "requests", "request"].map((key) => qc.invalidateQueries({ queryKey: [key] })));
      toast.success("Responsible teammate updated");
    },
    onError: (error) => toast.error(friendlyError(error)),
  });
  if (team.isLoading) return <p className="text-xs text-muted-foreground">Loading responsible teammate…</p>;
  if (team.error) return <p role="alert" className="text-xs text-destructive">{friendlyError(team.error)}</p>;
  if (!team.data?.available) return <p className="text-xs text-muted-foreground">Responsible teammates become available after the agency's database update.</p>;
  const value = team.data.assignments.find((a) => a.request_id === requestId)?.assigned_to ?? "";
  return <div className="space-y-1">
    <div className="flex flex-wrap items-center gap-2"><label htmlFor="request-assignee" className="text-xs font-medium">Responsible</label><select id="request-assignee" value={value} disabled={mutation.isPending} className={inputClass + " w-auto max-w-full text-xs"} onChange={(e) => mutation.mutate(e.target.value || null)}>
      <option value="">Unassigned</option>{team.data.members.map((m) => <option key={m.user_id} value={m.user_id}>{m.email}{m.user_id === session?.user.id ? " (you)" : ""}</option>)}
    </select>{mutation.isPending && <span role="status" className="text-xs text-muted-foreground">Saving…</span>}</div>
    <p className="text-xs text-muted-foreground">Client submissions notify this teammate if their email notifications are on. Otherwise, the team is notified.</p>
    {mutation.error && <p role="alert" className="text-xs text-destructive">{friendlyError(mutation.error)}</p>}
  </div>;
}
