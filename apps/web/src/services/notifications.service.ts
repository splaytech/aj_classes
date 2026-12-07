// Email notifications (ADR-0004, ADR-0008): the admin list of portal emails that failed or are
// still waiting. The database checks it's an admin with two-step. The e-mail switches students and
// parents had in Account → Notifications were removed (Saurabh, 8 Dec 2026): every e-mail is on.

import { toErrorKey } from './auth-errors';
import { attempt, fail, succeed } from './result';
import { getAdminClient } from './staff-client';
import type { EmailProblem, Result } from './types';

type EmailProblemRow = {
  id: string;
  created_at: string;
  kind: EmailProblem['kind'];
  recipient_role: EmailProblem['recipientRole'];
  assignment_title: string;
  state: EmailProblem['state'];
  reason: EmailProblem['reason'];
};

export async function listEmailProblems(maxRows = 100): Promise<Result<EmailProblem[]>> {
  return attempt(async () => {
    const supabase = await getAdminClient();
    if (!supabase) return fail('notAllowed'); // not an admin with two-step: the layout shows the right page
    const { data, error } = await supabase.rpc('admin_email_problems', { max_rows: maxRows });
    if (error) return fail(toErrorKey(error));
    return succeed(
      ((data ?? []) as EmailProblemRow[]).map((row) => ({
        id: row.id,
        at: row.created_at,
        kind: row.kind,
        recipientRole: row.recipient_role,
        assignmentTitle: row.assignment_title,
        state: row.state,
        reason: row.reason,
      })),
    );
  });
}
