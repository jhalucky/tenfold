import { getTenantUser } from "@/features/auth/server/session";
import { employeeTemplateCsv } from "@/features/employees/server/csv";

export async function GET() {
  const user = await getTenantUser();
  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }
  return new Response(employeeTemplateCsv(), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": "attachment; filename=employees-template.csv",
    },
  });
}
