import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import ImageUploadField from "@/components/profile/ImageUploadField";
import { Save, X, Sprout } from "lucide-react";
import { toast } from "sonner";

const PRACTICE_OPTIONS = [
  "Organic",
  "Regenerative",
  "No-till",
  "Pesticide-free",
  "Pasture-raised",
  "Hydroponic",
  "Community Garden",
];

export function FarmerListingForm({ listing, ownerEmail, isAdmin, defaultFarmName, onSaved, onCancel }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    farm_name: listing?.farm_name || defaultFarmName || "",
    owner_email: listing?.owner_email || ownerEmail || "",
    contact_name: listing?.contact_name || "",
    phone: listing?.phone || "",
    email: listing?.email || "",
    website: listing?.website || "",
    address: listing?.address || "",
    produce: (listing?.produce || []).join(", "),
    availability: listing?.availability || "",
    practices: listing?.practices || [],
    practices_notes: listing?.practices_notes || "",
    image_url: listing?.image_url || "",
    is_published: listing?.is_published ?? true,
  });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const togglePractice = (practice) => setForm(f => ({
    ...f,
    practices: f.practices.includes(practice)
      ? f.practices.filter(p => p !== practice)
      : [...f.practices, practice],
  }));

  const mutation = useMutation({
    mutationFn: (data) =>
      listing
        ? base44.entities.FarmerListing.update(listing.id, data)
        : base44.entities.FarmerListing.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["farmer-listings"] });
      qc.invalidateQueries({ queryKey: ["farmer-listings-admin"] });
      qc.invalidateQueries({ queryKey: ["my-farm-listing"] });
      toast.success(listing ? "Farm listing updated!" : "Farm listing added!");
      onSaved?.();
    },
    onError: () => toast.error("Couldn't save the listing. Please try again."),
  });

  const handleSave = () => {
    if (!form.farm_name.trim()) {
      toast.error("Add the farm name first");
      return;
    }
    if (!form.owner_email.trim()) {
      toast.error("Add the farmer's account email");
      return;
    }
    mutation.mutate({
      farm_name: form.farm_name.trim(),
      owner_email: form.owner_email.trim().toLowerCase(),
      contact_name: form.contact_name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      website: form.website.trim(),
      address: form.address.trim(),
      produce: form.produce.split(",").map(s => s.trim()).filter(Boolean),
      availability: form.availability.trim(),
      practices: form.practices,
      practices_notes: form.practices_notes.trim(),
      image_url: form.image_url,
      is_published: form.is_published,
    });
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="md:col-span-2">
          <Label>Farm / Producer Name *</Label>
          <Input
            value={form.farm_name}
            onChange={e => set("farm_name", e.target.value)}
            placeholder="e.g. Smith Family Farm"
          />
        </div>

        <div className="md:col-span-2">
          <Label>Farmer's Account Email *</Label>
          <Input
            value={form.owner_email}
            onChange={e => set("owner_email", e.target.value)}
            placeholder="farmer@example.com"
            type="email"
            disabled={!isAdmin}
            className={!isAdmin ? "bg-gray-50 text-gray-500" : ""}
          />
          <p className="text-xs text-muted-foreground mt-1">
            {isAdmin ? "Links the listing to the farmer's account so they can manage it." : "This is the account that manages this listing."}
          </p>
        </div>

        <div>
          <Label>Contact Name</Label>
          <Input value={form.contact_name} onChange={e => set("contact_name", e.target.value)} placeholder="Who should people ask for?" />
        </div>
        <div>
          <Label>Phone</Label>
          <Input value={form.phone} onChange={e => set("phone", e.target.value)} placeholder="(810) 000-0000" />
        </div>
        <div>
          <Label>Public Email</Label>
          <Input value={form.email} onChange={e => set("email", e.target.value)} placeholder="hello@yourfarm.com" type="email" />
        </div>
        <div>
          <Label>Website / Social</Label>
          <Input value={form.website} onChange={e => set("website", e.target.value)} placeholder="https://..." />
        </div>

        <div className="md:col-span-2">
          <Label>Address / Where You Sell</Label>
          <Input value={form.address} onChange={e => set("address", e.target.value)} placeholder="Farm address or market stand location" />
        </div>

        <div className="md:col-span-2">
          <Label>What Do You Grow?</Label>
          <Input
            value={form.produce}
            onChange={e => set("produce", e.target.value)}
            placeholder="e.g. tomatoes, collards, sweet corn"
          />
          <p className="text-xs text-muted-foreground mt-1">Separate items with commas</p>
        </div>

        <div className="md:col-span-2">
          <Label>Availability</Label>
          <Textarea
            value={form.availability}
            onChange={e => set("availability", e.target.value)}
            placeholder="e.g. June–October, Saturdays at Flint Farmers' Market, CSA pickup on Tuesdays"
            rows={2}
          />
        </div>

        <div className="md:col-span-2">
          <Label>Farming Practices</Label>
          <div className="flex flex-wrap gap-2 mt-1.5">
            {PRACTICE_OPTIONS.map(practice => (
              <button
                type="button"
                key={practice}
                onClick={() => togglePractice(practice)}
                className={`px-3 py-1.5 rounded-full border text-xs font-medium transition-all min-h-[36px] ${
                  form.practices.includes(practice)
                    ? "bg-green-700 border-green-700 text-white"
                    : "bg-white border-gray-200 text-gray-600 hover:border-gray-300"
                }`}
              >
                {practice}
              </button>
            ))}
          </div>
        </div>

        <div className="md:col-span-2">
          <Label>About Your Practices</Label>
          <Textarea
            value={form.practices_notes}
            onChange={e => set("practices_notes", e.target.value)}
            placeholder="Tell customers how you grow and care for your food..."
            rows={3}
          />
        </div>

        <div className="md:col-span-2">
          <ImageUploadField
            label="Farm Photo"
            value={form.image_url}
            onChange={v => set("image_url", v)}
            previewClassName="w-full h-28"
          />
        </div>

        <div className="md:col-span-2 flex items-center gap-2">
          <Switch checked={form.is_published} onCheckedChange={v => set("is_published", v)} />
          <Label>Show in the public directory</Label>
        </div>
      </div>

      <div className="flex gap-2 pt-1">
        <Button onClick={handleSave} disabled={mutation.isPending} className="bg-green-700 hover:bg-green-800">
          <Save className="w-4 h-4 mr-1" /> {mutation.isPending ? "Saving…" : "Save Listing"}
        </Button>
        <Button variant="outline" onClick={onCancel}>
          <X className="w-4 h-4 mr-1" /> Cancel
        </Button>
      </div>
    </div>
  );
}

export function FarmerListingDialog({ open, onOpenChange, ...props }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[88vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sprout className="w-5 h-5 text-green-700" />
            {props.listing ? "Edit Farm Listing" : "List Your Farm"}
          </DialogTitle>
        </DialogHeader>
        <FarmerListingForm
          {...props}
          onSaved={() => onOpenChange(false)}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}