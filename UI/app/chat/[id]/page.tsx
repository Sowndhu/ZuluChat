import ChatPanel from "@/components/ChatPanel";
import Sidebar from "@/components/Sidebar";

interface Props {
  params: { id: string };
}

export default function ChatPage({ params }: Props) {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-[var(--zc-canvas)] text-[var(--zc-ink)]">
      <Sidebar />
      <ChatPanel chatId={params.id} />
    </div>
  );
}
