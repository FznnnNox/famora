import Sidebar from "@/components/Sidebar";
import ExploreView from "@/components/explore/ExploreView";

export default function ExplorePage() {
  return (
    <div className="min-h-screen bg-white text-black">
      <div className="flex">
        <Sidebar />
        <ExploreView />
      </div>
    </div>
  );
}