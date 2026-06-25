import { redirect } from "next/navigation";

export default function DashboardPublicRedirect() {
  redirect("/dashboard");
}
