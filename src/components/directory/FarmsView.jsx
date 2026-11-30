import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Plus, Sprout } from "lucide-react";
import FarmerCard from "./FarmerCard";
import FarmerDetailDialog from "./FarmerDetailDialog";
import { FarmerListingDialog } from "./FarmerListingForm";

export default function FarmsView({ user }) {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const { data: farms = [], isLoading } = useQuery({
    queryKey: ["farmer-listings"],
    queryFn: async () => {
      try {
        return await base44.entities.FarmerListing.filter({ is_published: true }, "farm_name", 500);
      } catch (error) {
        console.error("Failed to load farms:", error);
        return [];
      }
    },
  });

  const { data: myListing = null } = useQuery({
    queryKey: ["my-farm-listing", user?.email],
    queryFn: async () => {
      const results = await base44.entities.FarmerListing.filter({ owner_email: user.email }, "-created_date", 1);
      return results[0] || null;
    },
    enabled: !!user?.email,
  });

  const filtered = farms.filter(farm => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      farm.farm_name?.toLowerCase().includes(q) ||
      farm.address?.toLowerCase().includes(q) ||
      farm.produce?.some(p => p.toLowerCase().includes(q)) ||
      farm.practices?.some(p => p.toLowerCase().includes(q))
    );
  });

  return (
    <div>
      <div className="flex gap-2 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
          <Input
            placeholder="Search farms, produce, or practices..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        {user && (
          <Button onClick={() => setShowForm(true)} className="bg-green-700 hover:bg-green-800 shrink-0">
            <Plus className="w-4 h-4 sm:mr-1" /> <span className="hidden sm:inline">{myListing ? "Edit your listing" : "List your farm"}</span>
          </Button>
        )}
      </div>

      <p className="text-sm text-gray-500 mb-3">{filtered.length} farms found</p>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <div className="w-8 h-8 border-4 border-green-200 border-t-green-700 rounded-full animate-spin" />
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(farm => (
            <FarmerCard key={farm.id} farm={farm} onOpen={setSelected} />
          ))}
          {filtered.length === 0 && (
            <div className="text-center py-16 text-gray-400">
              <Sprout className="w-10 h-10 mx-auto mb-2 opacity-40" />
              <p>{search ? "No farms match your search." : "No farms listed yet."}</p>
            </div>
          )}
        </div>
      )}

      <FarmerDetailDialog
        farm={selected}
        open={!!selected}
        onOpenChange={open => { if (!open) setSelected(null); }}
      />

      {user && (
        <FarmerListingDialog
          open={showForm}
          onOpenChange={setShowForm}
          listing={myListing}
          ownerEmail={user.email}
          defaultFarmName={user.vendor_business_name || ""}
        />
      )}
    </div>
  );
}