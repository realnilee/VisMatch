import Link from "next/link";
import { auth } from "@/auth";
import { LogoIcon } from "@/components/landing/LogoIcon";

type Props = {
  size?: number;
  textSize?: string;
};

// Server component — checks session to determine correct logo destination.
// Authenticated users → /feed, guests → /
export async function LogoLink({ size = 28, textSize = "text-[17px]" }: Props) {
  const session = await auth();
  const href = session?.user ? "/feed" : "/";

  return (
    <Link href={href} className="flex items-center gap-2.5 shrink-0">
      <LogoIcon size={size} />
      <span className={`${textSize} font-bold tracking-tight select-none`}>
        <span className="text-white">Vis</span>
        <span className="vm-gradient-text">Match</span>
      </span>
    </Link>
  );
}
