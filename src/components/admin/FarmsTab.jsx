import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Pencil, Trash2, Plus, Sprout } from "lucide-react";
import { toast } from "sonner";
import { FarmerListingForm } from "@/components/directory/FarmerListingForm";

export default function FarmsTab() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState(null);
  const [showNew, setShowNew] = useState(false);
  const [search, setSearch] = useState("");

  const { data: listings = [], isLoading } = useQuery({
    queryKey: ["farmer-listings-admin"],
    queryFn: () => base44.entities.FarmerListing.list("-created_date", 500),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.FarmerListing.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["farmer-listings-admin"] });
      qc.invalidateQueries({ queryKey: ["farmer-listings"] });
      toast.success("Farm listing deleted.");
    },
  });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["farmer-listings-admin"] });
    qc.invalidateQueries({ queryKey: ["farmer-listings"] });
    setShowNew(false);
    setEditing(null);
  };

  const filtered = listings.filter(l => {
    if (!search) return true;
    const q = search.toLowerCase();
    return l.farm_name?.toLowerCase().includes(q)
      || l.email?.toLowerCase().includes(q)
      || l.owner_email?.toLowerCase().includes(q);
  });

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-lg">Farm & Producer Listings</CardTitle>
          <Button onClick={() => setShowNew(true)} className="bg-green-700 hover:bg-green-800" size="sm">
            <Plus className="w-4 h-4 mr-1" /> Add Farm
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {showNew && (
          <div className="mb-6 p-4 border rounded-xl bg-green-50">
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <Sprout className="w-4 h-4 text-green-700" /> New Farm Listing
            </h3>
            <FarmerListingForm
              isAdmin
              onSaved={refresh}
              onCancel={() => setShowNew(false)}
            />
          </div>
        )}

        <div className="mb-3">
          <Input
            placeholder="Search farms or farmer emails..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        {isLoading ? (
          <div className="flex justify-center py-10">
            <div className="w-8 h-8 border-4 border-green-200 border-t-green-700 rounded-full animate-spin" />
          </div>
        ) : (
          <div className="space-y-2 max-h-[600px] overflow-y-auto">
            {filtered.map(listing => (
              <div key={listing.id}>
                {editing?.id === listing.id ? (
                  <div className="p-4 border rounded-xl bg-yellow-50">
                    <FarmerListingForm
                      listing={editing}
                      isAdmin
                      onSaved={refresh}
                      onCancel={() => setEditing(null)}
                    />
                  </div>
                ) : (
                  <div className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-lg">🌾</span>
                      <div className="min-w-0">
                        <p className="font-medium text-sm truncate">{listing.farm_name}</p>
                        <p className="text-xs text-gray-500 truncate">
                          {listing.email
                            ? `Email: ${listing.email}`
                            : listing.phone
                              ? `Phone: ${listing.phone}`
                              : "No public contact listed"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {!listing.is_published && <Badge variant="outline" className="text-xs text-gray-400">Hidden</Badge>}
                      <Button variant="ghost" size="icon" className="w-11 h-11" onClick={() => setEditing(listing)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="w-11 h-11 text-red-400 hover:text-red-600"
                        onClick={() => deleteMutation.mutate(listing.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ))}
            {filtered.length === 0 && (
              <p className="text-center py-10 text-muted-foreground text-sm">No farm listings yet.</p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}