export default function ChatLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="flex flex-col overflow-hidden"
      style={{ height: "calc(100dvh - 64px)" }}
    >
      {children}
    </div>
  );
}
