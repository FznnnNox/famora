import Sidebar from "@/components/Sidebar";
import MessagesView from "@/components/messages/MessagesView";

export default function MessagesPage() {
  return (
    <div className="min-h-screen bg-white text-black">
      <div className="flex">
        <Sidebar />
        <MessagesView />
      </div>
    </div>
  );
}