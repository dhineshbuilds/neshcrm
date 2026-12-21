import Image from "next/image";
import { auth } from "@/lib/auth";
import { CrmLayout } from "@/components/layout/crm-layout";

export default async function SettingsPage() {
  const session = await auth();
  const user = session?.user;
  const allowlist = (process.env.ALLOWED_EMAILS ?? "").trim();

  return (
    <CrmLayout title="Settings">
      <div className="mx-auto max-w-2xl space-y-6">
        <section className="rounded-2xl border border-gray-200 bg-white p-6">
          <h2 className="text-sm font-semibold text-gray-900">Account</h2>
          <div className="mt-4 flex items-center gap-4">
            {user?.image ? (
              <Image
                src={user.image}
                alt={user.name || "User"}
                width={48}
                height={48}
                className="h-12 w-12 rounded-full border border-gray-200 object-cover"
              />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F3ECFF] text-base font-bold text-[#4500A0]">
                {(user?.name || user?.email || "U").charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <p className="text-sm font-semibold text-gray-900">
                {user?.name || "Signed-in User"}
              </p>
              <p className="text-xs text-gray-500">{user?.email}</p>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-gray-200 bg-white p-6">
          <h2 className="text-sm font-semibold text-gray-900">Workspace</h2>
          <dl className="mt-4 divide-y divide-gray-100 text-sm">
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-gray-500">App name</dt>
              <dd className="font-medium text-gray-900">NeshCRM</dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-gray-500">Database</dt>
              <dd className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                Neon Postgres Connected
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-gray-500">Google Sign-in Access</dt>
              <dd className="text-xs font-medium text-gray-700">
                {allowlist ? `Restricted (${allowlist})` : "All Google accounts"}
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </CrmLayout>
  );
}
