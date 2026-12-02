import ChatWindow from '@/components/ChatWindow';
import Navbar from '@/components/Navbar';

export default function ChatPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--background)]">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-2 py-4 sm:px-6 sm:py-6">
        <ChatWindow />
      </main>
    </div>
  );
}
