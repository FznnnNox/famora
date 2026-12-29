import Sidebar from "@/components/Sidebar";
import Feed from "@/components/feed/Feed";
import RightSidebar from "@/components/RightSidebar";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white text-black">
      <div className="mx-auto flex max-w-[1280px] justify-between gap-4">
        <Sidebar />
        <Feed />
        <RightSidebar />
      </div>
    </div>
  );
}