import { CommunityClient } from "./CommunityClient";

export const metadata = {
  title: "Правила сообщества — VisMatch",
  description:
    "Правила безопасного общения на VisMatch: что разрешено, что запрещено, как сообщить о нарушении.",
};

export default function CommunityPage() {
  return <CommunityClient />;
}
