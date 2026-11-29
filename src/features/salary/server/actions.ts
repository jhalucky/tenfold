"use server";

import { revalidatePath } from "next/cache";
import { getLocale } from "next-intl/server";
import { getTenantUser } from "@/features/auth/server/session";
import { formValue, type ActionState } from "@/lib/form";
import { getRequestIp } from "@/lib/request";
import { salaryLineKindSchema } from "../schema/salary";
import { saveSalaryStructure } from "./salary-service";

function readLines(formData: FormData) {
  const lines: Array<{
    kind: "EARNING" | "DEDUCTION";
    name: string;
    monthlyRupees: string;
  }> = [];
  let index = 0;
  while (formData.has(`name_${index}`)) {
    const kindParsed = salaryLineKindSchema.safeParse(
      formValue(formData, `kind_${index}`),
    );
    lines.push({
      kind: kindParsed.success ? kindParsed.data : "EARNING",
      name: formValue(formData, `name_${index}`),
      monthlyRupees: formValue(formData, `amount_${index}`),
    });
    index += 1;
  }
  return lines.filter((line) => line.name.trim() && line.monthlyRupees.trim());
}

export async function saveSalaryStructureAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getTenantUser();
  if (!user) {
    return { error: "Unauthorized" };
  }
  try {
    await saveSalaryStructure(
      user,
      {
        employeeId: formValue(formData, "employeeId"),
        effectiveFrom: formValue(formData, "effectiveFrom"),
        expectedHoursPerMonth: formValue(formData, "expectedHoursPerMonth"),
        lines: readLines(formData),
      },
      await getRequestIp(),
    );
    const locale = await getLocale();
    const employeeId = formValue(formData, "employeeId");
    revalidatePath(`/${locale}/employees/${employeeId}`);
    revalidatePath(`/${locale}/payslips`);
    return { success: "saved" };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Save failed" };
  }
}
