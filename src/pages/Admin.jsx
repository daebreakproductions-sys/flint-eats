import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import SelectDrawer from "@/components/ui/SelectDrawer";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Pencil, Trash2, Plus, MapPin, BookOpen, Save, X, Users, Mail, BarChart2, ShieldCheck, Sprout } from "lucide-react";
import { TYPE_CONFIG } from "@/components/map/MapLegend";
import { toast } from "sonner";
import UsersTab from "@/components/admin/UsersTab";
import NewsletterTab from "@/components/admin/NewsletterTab";
import MetricsTab from "@/components/admin/MetricsTab";
import EducationTab from "@/components/admin/EducationTab";
import FarmsTab from "@/components/admin/FarmsTab";

const EMPTY_RESOURCE = {
  name: "", address: "", phone: "", lat: "", lng: "",
  type: "GroceryStore", hours: "", notes: "", email: "", url: "",
  ebt_accepted: false, dufb_offered: false, wic_accepted: false, is_active: true
};

function ResourceForm({ resource, onSave, onCancel }) {
  const [form, setForm] = useState(resource || EMPTY_RESOURCE);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="md:col-span-2">
          <Label>Name *</Label>
          <Input value={form.name} onChange={e => set("name", e.target.value)} placeholder="Resource name" />
        </div>
        <div className="md:col-span-2">
          <Label>Address</Label>
          <Input value={form.address} onChange={e => set("address", e.target.value)} placeholder="Street address" />
        </div>
        <div>
          <Label>Type</Label>
          <SelectDrawer
            value={form.type}
            onValueChange={v => set("type", v)}
            placeholder="Resource Type"
            triggerClassName="w-full"
            options={Object.entries(TYPE_CONFIG).map(([k, { label }]) => ({ value: k, label }))}
          />
        </div>
        <div>
          <Label>Phone</Label>
          <Input value={form.phone} onChange={e => set("phone", e.target.value)} placeholder="(810) 000-0000" />
        </div>
        <div>
          <Label>Latitude</Label>
          <Input type="number" value={form.lat} onChange={e => set("lat", parseFloat(e.target.value))} placeholder="43.012" />
        </div>
        <div>
          <Label>Longitude</Label>
          <Input type="number" value={form.lng} onChange={e => set("lng", parseFloat(e.target.value))} placeholder="-83.687" />
        </div>
        <div className="md:col-span-2">
          <Label>Hours</Label>
          <Input value={form.hours} onChange={e => set("hours", e.target.value)} placeholder="Mon-Fri 9am-5pm" />
        </div>
        <div>
          <Label>Email</Label>
          <Input value={form.email} onChange={e => set("email", e.target.value)} />
        </div>
        <div>
          <Label>Website URL</Label>
          <Input value={form.url} onChange={e => set("url", e.target.value)} />
        </div>
        <div className="md:col-span-2">
          <Label>Notes</Label>
          <Input value={form.notes} onChange={e => set("notes", e.target.value)} placeholder="Additional info..." />
        </div>
      </div>
      <div className="flex flex-wrap gap-4">
        {[
          { key: "ebt_accepted", label: "EBT/SNAP Accepted" },
          { key: "dufb_offered", label: "Double Up Food Bucks" },
          { key: "wic_accepted", label: "WIC Accepted" },
          { key: "is_active", label: "Active / Visible" },
        ].map(({ key, label }) => (
          <div key={key} className="flex items-center gap-2">
            <Switch checked={!!form[key]} onCheckedChange={v => set(key, v)} />
            <Label>{label}</Label>
          </div>
        ))}
      </div>
      <div className="flex gap-2 pt-2">
        <Button onClick={() => onSave(form)} className="bg-green-700 hover:bg-green-800">
          <Save className="w-4 h-4 mr-1" /> Save
        </Button>
        <Button variant="outline" onClick={onCancel}>
          <X className="w-4 h-4 mr-1" /> Cancel
        </Button>
      </div>
    </div>
  );
}

export default function Admin() {
  const qc = useQueryClient();
  const [editingResource, setEditingResource] = useState(null);
  const [showNewForm, setShowNewForm] = useState(false);
  const [resourceSearch, setResourceSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  const { data: resources = [], isLoading } = useQuery({
    queryKey: ["food-resources-admin"],
    queryFn: () => base44.entities.FoodResource.list("name", 2000),
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.FoodResource.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["food-resources-admin"] }); qc.invalidateQueries({ queryKey: ["food-resources"] }); setShowNewForm(false); toast.success("Location added!"); }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.FoodResource.update(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["food-resources-admin"] }); qc.invalidateQueries({ queryKey: ["food-resources"] }); setEditingResource(null); toast.success("Location updated!"); }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.FoodResource.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["food-resources-admin"] }); qc.invalidateQueries({ queryKey: ["food-resources"] }); toast.success("Location deleted."); }
  });

  const filteredResources = resources.filter(r => {
    const matchesSearch = !resourceSearch || r.name?.toLowerCase().includes(resourceSearch.toLowerCase()) || r.address?.toLowerCase().includes(resourceSearch.toLowerCase());
    const matchesType = typeFilter === "all" || r.type === typeFilter;
    return matchesSearch && matchesType;
  });

  const handleDeduplication = async () => {
    // Group all records by source_id
    const groups = {};
    for (const r of resources) {
      if (!r.source_id) continue;
      if (!groups[r.source_id]) groups[r.source_id] = [];
      groups[r.source_id].push(r);
    }
    // For each group with duplicates, keep the oldest, collect the rest for deletion
    const toDelete = [];
    for (const group of Object.values(groups)) {
      if (group.length <= 1) continue;
      // Sort ascending by created_date — first is oldest (keep it)
      group.sort((a, b) => new Date(a.created_date) - new Date(b.created_date));
      toDelete.push(...group.slice(1));
    }
    if (toDelete.length === 0) { toast.info("No duplicates found!"); return; }
    if (!window.confirm(`Found ${toDelete.length} duplicate records. Delete them now?`)) return;
    toast.info(`Removing ${toDelete.length} duplicates, please wait...`);
    const BATCH_SIZE = 5;
    for (let i = 0; i < toDelete.length; i += BATCH_SIZE) {
      const batch = toDelete.slice(i, i + BATCH_SIZE);
      await Promise.all(batch.map(r => base44.entities.FoodResource.delete(r.id).catch(() => {})));
      if (i + BATCH_SIZE < toDelete.length) await new Promise(res => setTimeout(res, 500));
    }
    qc.invalidateQueries({ queryKey: ["food-resources-admin"] });
    qc.invalidateQueries({ queryKey: ["food-resources"] });
    toast.success(`Removed ${toDelete.length} duplicate records.`);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 pb-20 md:pb-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <Button asChild variant="outline" size="sm" className="border-green-200 text-green-800 hover:bg-green-50">
          <a href="/BoardReport">Board Report</a>
        </Button>
      </div>

      <Tabs defaultValue="resources">
        <div className="overflow-x-auto mb-4">
          <TabsList className="inline-flex w-max min-w-full">
            <TabsTrigger value="resources" className="flex items-center gap-1.5 whitespace-nowrap">
              <MapPin className="w-4 h-4" />
              <span className="hidden sm:inline">Food Resources ({resources.length})</span>
              <span className="sm:hidden">Resources</span>
            </TabsTrigger>
            <TabsTrigger value="education" className="flex items-center gap-1.5 whitespace-nowrap">
              <BookOpen className="w-4 h-4" />
              <span>Education</span>
            </TabsTrigger>
            <TabsTrigger value="farms" className="flex items-center gap-1.5 whitespace-nowrap">
              <Sprout className="w-4 h-4" />
              <span>Farms</span>
            </TabsTrigger>
            <TabsTrigger value="users" className="flex items-center gap-1.5 whitespace-nowrap">
              <Users className="w-4 h-4" />
              <span>Users</span>
            </TabsTrigger>
            <TabsTrigger value="newsletter" className="flex items-center gap-1.5 whitespace-nowrap">
              <Mail className="w-4 h-4" />
              <span>Newsletter</span>
            </TabsTrigger>
            <TabsTrigger value="metrics" className="flex items-center gap-1.5 whitespace-nowrap">
              <BarChart2 className="w-4 h-4" />
              <span>Metrics</span>
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="resources">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-lg">Manage Locations</CardTitle>
                <div className="flex gap-2 flex-wrap">
                  <Button variant="outline" size="sm" onClick={handleDeduplication}>
                    <ShieldCheck className="w-4 h-4 mr-1" /> Remove Duplicates
                  </Button>
                  <Button onClick={() => setShowNewForm(true)} className="bg-green-700 hover:bg-green-800" size="sm">
                    <Plus className="w-4 h-4 mr-1" /> Add Location
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {showNewForm && (
                <div className="mb-6 p-4 border rounded-xl bg-green-50">
                  <h3 className="font-semibold mb-3">New Location</h3>
                  <ResourceForm onSave={d => createMutation.mutate(d)} onCancel={() => setShowNewForm(false)} />
                </div>
              )}

              <div className="flex flex-wrap gap-2 mb-3">
                <Input
                  placeholder="Search locations..."
                  value={resourceSearch}
                  onChange={e => setResourceSearch(e.target.value)}
                  className="flex-1 min-w-[180px]"
                />
                <SelectDrawer
                  value={typeFilter}
                  onValueChange={setTypeFilter}
                  placeholder="All Types"
                  triggerClassName="w-[180px]"
                  options={[
                    { value: "all", label: "All Types" },
                    ...Object.entries(TYPE_CONFIG).map(([k, { label, emoji }]) => ({ value: k, label: `${emoji} ${label}` }))
                  ]}
                />
              </div>

              {isLoading ? (
                <div className="flex justify-center py-10">
                  <div className="w-8 h-8 border-4 border-green-200 border-t-green-700 rounded-full animate-spin" />
                </div>
              ) : (
                <div className="space-y-2 max-h-[600px] overflow-y-auto">
                  {filteredResources.map(r => (
                    <div key={r.id}>
                      {editingResource?.id === r.id ? (
                        <div className="p-4 border rounded-xl bg-yellow-50">
                          <ResourceForm
                            resource={editingResource}
                            onSave={d => updateMutation.mutate({ id: r.id, data: d })}
                            onCancel={() => setEditingResource(null)}
                          />
                        </div>
                      ) : (
                        <div className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="text-lg">{(TYPE_CONFIG[r.type] || TYPE_CONFIG.Convenience).emoji}</span>
                            <div className="min-w-0">
                              <p className="font-medium text-sm truncate">{r.name}</p>
                              <p className="text-xs text-gray-500 truncate">{r.address}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 ml-2">
                            {!r.is_active && <Badge variant="outline" className="text-xs text-gray-400">Inactive</Badge>}
                            {r.ebt_accepted && <Badge className="bg-blue-100 text-blue-800 text-xs">EBT</Badge>}
                            <Button variant="ghost" size="icon" className="w-11 h-11" onClick={() => setEditingResource(r)}>
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="w-11 h-11 text-red-400 hover:text-red-600" onClick={() => deleteMutation.mutate(r.id)}>
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="education">
          <EducationTab />
        </TabsContent>

        <TabsContent value="farms">
          <FarmsTab />
        </TabsContent>

        <TabsContent value="users">
          <UsersTab />
        </TabsContent>

        <TabsContent value="newsletter">
          <NewsletterTab />
        </TabsContent>

        <TabsContent value="metrics">
          <MetricsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}