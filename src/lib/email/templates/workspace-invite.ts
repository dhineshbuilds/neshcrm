import {
  WORKSPACE_ROLE_LABELS,
  type WorkspaceRole,
} from "@/config/constants";

interface InviteEmailParams {
  inviterName: string;
  workspaceName: string;
  role: WorkspaceRole;
  inviteUrl: string;
}

const ROLE_DESCRIPTIONS: Record<WorkspaceRole, string> = {
  owner: "Full ownership access to the organization and settings.",
  admin: "Can manage team members, rename the organization, and edit all records.",
  editor: "Can add, edit, and delete B2B organizations, B2C contacts, and follow-ups.",
  viewer: "Read-only access to dashboards, B2B, B2C, and follow-ups.",
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildWorkspaceInviteEmail({
  inviterName,
  workspaceName,
  role,
  inviteUrl,
}: InviteEmailParams): { subject: string; html: string; text: string } {
  const safeInviter = escapeHtml(inviterName);
  const safeOrg = escapeHtml(workspaceName);
  const safeRole = escapeHtml(WORKSPACE_ROLE_LABELS[role] ?? role);
  const safeDesc = escapeHtml(ROLE_DESCRIPTIONS[role] ?? ROLE_DESCRIPTIONS.viewer);
  const safeUrl = escapeHtml(inviteUrl);

  const subject = `${inviterName} invited you to join ${workspaceName} on NeshCRM`;

  const text = [
    `Hi,`,
    ``,
    `${inviterName} invited you to join "${workspaceName}" on NeshCRM as ${WORKSPACE_ROLE_LABELS[role] ?? role}.`,
    `${ROLE_DESCRIPTIONS[role] ?? ""}`,
    ``,
    `Accept your invitation and join the organization:`,
    inviteUrl,
    ``,
    `This invitation link expires in 7 days.`,
    `If you weren't expecting this email, you can safely ignore it.`,
    ``,
    `— NeshCRM`,
  ].join("\n");

  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#F8F9FC;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111827;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F8F9FC;padding:40px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:520px;background-color:#FFFFFF;border:1px solid #E5E7EB;border-radius:16px;overflow:hidden;">
            <!-- Brand Header -->
            <tr>
              <td style="background:linear-gradient(135deg,#2E0A6D 0%,#4500A0 55%,#7C3AED 100%);padding:28px 32px;text-align:left;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                  <tr>
                    <td style="width:36px;height:36px;background-color:rgba(255,255,255,0.18);border-radius:10px;text-align:center;vertical-align:middle;font-size:18px;font-weight:800;color:#FFFFFF;">
                      N
                    </td>
                    <td style="padding-left:10px;font-size:18px;font-weight:700;color:#FFFFFF;letter-spacing:-0.01em;">
                      Nesh<span style="color:#DDD6FE;">CRM</span>
                    </td>
                  </tr>
                </table>
                <p style="margin:18px 0 0;font-size:12px;font-weight:600;letter-spacing:0.06em;text-transform:uppercase;color:#DDD6FE;">
                  Team Invitation
                </p>
                <h1 style="margin:6px 0 0;font-size:22px;line-height:1.3;font-weight:700;color:#FFFFFF;">
                  Join ${safeOrg}
                </h1>
              </td>
            </tr>

            <!-- Body -->
            <tr>
              <td style="padding:32px;">
                <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#374151;">
                  Hi there,
                </p>
                <p style="margin:0 0 22px;font-size:15px;line-height:1.6;color:#374151;">
                  <strong style="color:#111827;">${safeInviter}</strong> has invited you to collaborate inside
                  <strong style="color:#111827;">${safeOrg}</strong> on NeshCRM.
                </p>

                <!-- Role Info Box -->
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#FAF8FF;border:1px solid #E9D5FF;border-radius:12px;margin-bottom:26px;">
                  <tr>
                    <td style="padding:14px 16px;">
                      <span style="display:inline-block;background-color:#F3ECFF;color:#4500A0;font-size:11px;font-weight:700;padding:3px 10px;border-radius:999px;text-transform:uppercase;letter-spacing:0.04em;">
                        Role: ${safeRole}
                      </span>
                      <p style="margin:8px 0 0;font-size:13px;line-height:1.5;color:#4B5563;">
                        ${safeDesc}
                      </p>
                    </td>
                  </tr>
                </table>

                <!-- CTA Button -->
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                  <tr>
                    <td align="center">
                      <a href="${safeUrl}" target="_blank" rel="noopener noreferrer"
                        style="display:inline-block;background-color:#4500A0;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:600;padding:13px 28px;border-radius:10px;letter-spacing:0.01em;">
                        Join Organization &rarr;
                      </a>
                    </td>
                  </tr>
                </table>

                <p style="margin:24px 0 0;font-size:12px;line-height:1.5;color:#6B7280;text-align:center;">
                  This invitation link expires in <strong>7 days</strong>.
                </p>

                <!-- Fallback Link -->
                <div style="margin-top:24px;padding-top:20px;border-top:1px solid #F3F4F6;">
                  <p style="margin:0 0 6px;font-size:11px;color:#9CA3AF;">
                    Button not working? Copy and paste this link into your browser:
                  </p>
                  <p style="margin:0;font-size:11px;line-height:1.5;word-break:break-all;">
                    <a href="${safeUrl}" style="color:#4500A0;text-decoration:underline;">${safeUrl}</a>
                  </p>
                </div>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="background-color:#F9FAFB;border-top:1px solid #F3F4F6;padding:18px 32px;text-align:center;">
                <p style="margin:0;font-size:11px;color:#9CA3AF;">
                  Sent by NeshCRM &middot; If you didn&rsquo;t expect this invitation, you can safely ignore this email.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, html, text };
}
