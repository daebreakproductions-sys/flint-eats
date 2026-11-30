import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sprout, Pencil, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { FarmerListingDialog } from "@/components/directory/FarmerListingForm";

export default function FarmerListingSection({ user }) {
  const [open, setOpen] = useState(false);

  const { data: listing = null, isLoading } = useQuery({
    queryKey: ["my-farm-listing", user?.email],
    queryFn: async () => {
      const results = await base44.entities.FarmerListing.filter({ owner_email: user.email }, "-created_date", 1);
      return results[0] || null;
    },
    enabled: !!user?.email,
  });

  return (
    <div className="rounded-xl border border-amber-200 bg-white p-4 space-y-3">
      <div className="flex items-center gap-2">
        <Sprout className="w-4 h-4 text-green-700" />
        <h4 className="text-sm font-semibold text-gray-800">Your Farm Listing</h4>
        {listing && (
          <Badge className={`text-xs ml-auto ${listing.is_published ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-600"}`}>
            {listing.is_published ? "Published" : "Hidden"}
          </Badge>
        )}
      </div>

      {isLoading ? (
        <div className="h-4 w-1/2 bg-gray-100 rounded animate-pulse" />
      ) : listing ? (
        <>
          <div>
            <p className="text-sm font-medium text-gray-800">{listing.farm_name}</p>
            {listing.produce?.length > 0 && (
              <p className="text-xs text-gray-500 line-clamp-1 mt-0.5">🌱 {listing.produce.join(" · ")}</p>
            )}
            {listing.practices?.length > 0 && (
              <p className="text-xs text-gray-500 line-clamp-1">Practices: {listing.practices.join(", ")}</p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => setOpen(true)} className="min-h-[44px]">
              <Pencil className="w-3.5 h-3.5 mr-1" /> Edit Listing
            </Button>
            <Button size="sm" variant="ghost" asChild className="text-green-700 min-h-[44px]">
              <Link to="/Directory?view=farms">View in Directory</Link>
            </Button>
          </div>
        </>
      ) : (
        <>
          <p className="text-sm text-amber-700">
            Add your farm to the directory so neighbors can find your produce, availability, and growing practices.
          </p>
          <Button size="sm" onClick={() => setOpen(true)} className="bg-green-700 hover:bg-green-800 min-h-[44px]">
            <Plus className="w-3.5 h-3.5 mr-1" /> Create Farm Listing
          </Button>
        </>
      )}

      <FarmerListingDialog
        open={open}
        onOpenChange={setOpen}
        listing={listing}
        ownerEmail={user?.email}
        defaultFarmName={user?.vendor_business_name || ""}
      />
    </div>
  );
}