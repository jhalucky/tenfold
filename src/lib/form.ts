export function formValue(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export type ActionState = {
  error?: string;
  success?: string;
  siteId?: string;
  siteName?: string;
} | undefined;
