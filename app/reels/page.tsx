import Sidebar from "@/components/Sidebar";
import ReelsFeed from "@/components/reels/ReelsFeed";

export default function ReelsPage() {
  return (
    <div className="min-h-screen bg-white text-black">
      <div className="flex">
        <Sidebar />
        <ReelsFeed />
      </div>
    </div>
  );
}