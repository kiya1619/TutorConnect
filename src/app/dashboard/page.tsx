import { requireUser } from "@/lib/access";
import { redirect } from "next/navigation";

export default async function Dashboard() {
  const user = await requireUser();

  switch (user.role) {
    case "ADMIN":
      redirect("/admin");

    case "TUTOR":
      redirect("/tutor");

    case "PARENT":
      redirect("/parent");
  }
}
