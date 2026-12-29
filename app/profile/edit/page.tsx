import Sidebar from "@/components/Sidebar";
import EditProfileView from "@/components/EditProfileView";

export default function EditProfilePage() {
  return (
    <div className="flex min-h-dvh w-full bg-white">
      <Sidebar />
      <EditProfileView />
    </div>
  );
}