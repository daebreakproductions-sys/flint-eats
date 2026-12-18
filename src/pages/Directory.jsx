import { useState, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Search, Phone, MapPin, Clock, ExternalLink, Filter, Check, Map } from "lucide-react";
import { TYPE_CONFIG } from "@/components/map/MapLegend";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger, DrawerClose } from "@/components/ui/drawer";
import SelectDrawer from "@/components/ui/SelectDrawer";
import PullToRefresh from "@/components/ui/PullToRefresh";
import ResourceDetailDialog from "@/components/resources/ResourceDetailDialog";
import FarmsView from "@/components/directory/FarmsView";
import { normalizeUrl, telHref } from "@/lib/urls";

const BENEFIT_BADGES = [
  { key: "ebt_accepted", label: "EBT/SNAP", cls: "bg-blue-100 text-blue-800" },
  { key: "dufb_offered", label: "Double Up $", cls: "bg-orange-100 text-orange-800" },
  { key: "wic_accepted", label: "WIC", cls: "bg-purple-100 text-purple-800" },
];

// Only these places can take food benefits — a blank on others isn't a "no"
const BENEFIT_TYPES = ["FoodPantry", "GroceryStore", "FarmersMarket", "Convenience", "Bakery"];

function ResourceCard({ resource, onViewMap, onOpen }) {
  const cfg = TYPE_CONFIG[resource.type] || TYPE_CONFIG.Other;
  return (
    <Card onClick={() => onOpen(resource)} className="p-4 hover:shadow-md transition-shadow active:bg-gray-50 active:scale-[0.99] transition-all cursor-pointer">
      <div className="flex items-start gap-3">
        <span className="text-2xl mt-0.5">{cfg.emoji}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <h3 className="font-semibold text-gray-900">{resource.name}</h3>
            <Badge className="text-white text-xs shrink-0" style={{ backgroundColor: cfg.color }}>
              {cfg.label}
            </Badge>
          </div>
          {resource.address && (
            <div className="flex gap-1.5 mt-1 text-sm text-gray-600">
              <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0 text-green-700" />
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(resource.address)}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={e => e.stopPropagation()}
                className="text-green-700 hover:underline"
              >
                {resource.address}
              </a>
            </div>
          )}
          {resource.hours && (
            <div className="flex gap-1.5 mt-1 text-sm text-gray-600">
              <Clock className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              <span className="whitespace-pre-wrap line-clamp-2">{resource.hours}</span>
            </div>
          )}
          {resource.phone && (
            <div className="flex gap-1.5 mt-1 text-sm text-gray-600">
              <Phone className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              <a href={telHref(resource.phone)} onClick={e => e.stopPropagation()} className="text-green-700 hover:underline">{resource.phone}</a>
            </div>
          )}
          <div className="flex flex-wrap gap-1 mt-2">
            {BENEFIT_BADGES.filter(b => resource[b.key]).map(b => (
              <Badge key={b.key} className={b.cls + " text-xs"}>{b.label}</Badge>
            ))}
            {BENEFIT_TYPES.includes(resource.type) && !BENEFIT_BADGES.some(b => resource[b.key]) && (
              <Badge className="bg-gray-100 text-gray-500 text-xs font-normal">Benefits not confirmed</Badge>
            )}
            {normalizeUrl(resource.url) && (
              <a href={normalizeUrl(resource.url)} target="_blank" rel="noopener noreferrer"
                onClick={e => e.stopPropagation()}
                className="inline-flex items-center gap-1 text-xs text-green-700 hover:underline">
                <ExternalLink className="w-3 h-3" /> Website
              </a>
            )}
          </div>
          {resource.notes && (
            <p className="mt-2 text-xs text-gray-500 line-clamp-2">{resource.notes}</p>
          )}
          {resource.lat && resource.lng && (
            <button
              onClick={(e) => { e.stopPropagation(); onViewMap(resource.id); }}
              className="mt-2 inline-flex items-center gap-1 text-xs text-green-700 hover:underline font-medium"
            >
              <Map className="w-3 h-3" /> View on Map
            </button>
          )}
        </div>
      </div>
    </Card>
  );
}

const BENEFIT_OPTIONS = [
  { value: "all", label: "All Benefits" },
  { value: "ebt_accepted", label: "EBT/SNAP" },
  { value: "dufb_offered", label: "Double Up $" },
  { value: "wic_accepted", label: "WIC" },
];

function MobileFilterDrawer({ typeFilter, setTypeFilter, benefitFilter, setBenefitFilter }) {
  const activeCount = (typeFilter !== "all" ? 1 : 0) + (benefitFilter !== "all" ? 1 : 0);
  return (
    <Drawer>
      <DrawerTrigger asChild>
        <Button variant="outline" className="relative shrink-0">
          <Filter className="w-4 h-4 mr-1.5" /> Filters
          {activeCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-green-700 text-white text-[10px] rounded-full flex items-center justify-center font-bold">{activeCount}</span>
          )}
        </Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Filter Resources</DrawerTitle>
        </DrawerHeader>
        <div className="px-4 pb-8 space-y-5">
          <div>
            <p className="text-sm font-semibold text-gray-700 mb-2">Resource Type</p>
            <div className="space-y-1">
              <button onClick={() => setTypeFilter("all")} className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-colors ${typeFilter === "all" ? "bg-green-50 text-green-800 font-medium" : "hover:bg-gray-50 text-gray-700"}`}>
                All Types {typeFilter === "all" && <Check className="w-4 h-4 text-green-700" />}
              </button>
              {Object.entries(TYPE_CONFIG).map(([type, { label, emoji }]) => (
                <button key={type} onClick={() => setTypeFilter(type)} className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-colors ${typeFilter === type ? "bg-green-50 text-green-800 font-medium" : "hover:bg-gray-50 text-gray-700"}`}>
                  <span>{emoji} {label}</span>
                  {typeFilter === type && <Check className="w-4 h-4 text-green-700" />}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-700 mb-2">Benefits Accepted</p>
            <div className="space-y-1">
              {BENEFIT_OPTIONS.map(({ value, label }) => (
                <button key={value} onClick={() => setBenefitFilter(value)} className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-colors ${benefitFilter === value ? "bg-green-50 text-green-800 font-medium" : "hover:bg-gray-50 text-gray-700"}`}>
                  {label} {benefitFilter === value && <Check className="w-4 h-4 text-green-700" />}
                </button>
              ))}
            </div>
          </div>
          <DrawerClose asChild>
            <Button className="w-full bg-green-700 hover:bg-green-800">Apply Filters</Button>
          </DrawerClose>
        </div>
      </DrawerContent>
    </Drawer>
  );
}

const TYPE_OPTIONS = [
  { value: "all", label: "All Types" },
  ...Object.entries(TYPE_CONFIG).map(([k, { label }]) => ({ value: k, label })),
];

export default function Directory() {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [benefitFilter, setBenefitFilter] = useState("all");
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [selected, setSelected] = useState(null);
  const [view, setView] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("view") === "farms" ? "farms" : "places";
  });

  const { data: user = null } = useQuery({
    queryKey: ["me"],
    queryFn: () => base44.auth.me().catch(() => null),
  });

  const handleViewOnMap = (resourceId) => {
    navigate(`/Map?id=${resourceId}`);
  };

  const { data: resources = [], isLoading } = useQuery({
    queryKey: ["food-resources"],
    queryFn: async () => {
      try {
        return await base44.entities.FoodResource.filter({ is_active: true }, "name", 1000);
      } catch (error) {
        console.error("Failed to load resources:", error);
        return [];
      }
    },
  });

  const filtered = useMemo(() => {
    const results = resources.filter(r => {
      if (typeFilter !== "all" && r.type !== typeFilter) return false;
      if (benefitFilter !== "all" && !r[benefitFilter]) return false;
      if (search) {
        const q = search.toLowerCase();
        if (!r.name?.toLowerCase().includes(q) && !r.address?.toLowerCase().includes(q)) return false;
      }
      return true;
    });

    // Remove duplicates - normalize name and address to catch slight variations
    const seen = new Set();
    return results.filter(r => {
      const normalizeName = (r.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const normalizeAddress = (r.address || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const key = `${normalizeName}||${normalizeAddress}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [resources, typeFilter, benefitFilter, search]);

  return (
    <PullToRefresh onRefresh={() => {
      qc.invalidateQueries({ queryKey: ["food-resources"] });
      qc.invalidateQueries({ queryKey: ["farmer-listings"] });
    }}>
    <div className="max-w-4xl mx-auto px-4 py-6 pb-20 md:pb-6">
      <h1 className="text-2xl font-bold text-gray-900 mb-3">
        {view === "farms" ? "Local Farms & Producers" : "Food Resource Directory"}
      </h1>

      <div className="inline-flex p-1 bg-gray-100 rounded-xl mb-4">
        <button
          onClick={() => setView("places")}
          className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${view === "places" ? "bg-white text-green-800 shadow-sm" : "text-gray-600"}`}
        >
          Places
        </button>
        <button
          onClick={() => setView("farms")}
          className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${view === "farms" ? "bg-white text-green-800 shadow-sm" : "text-gray-600"}`}
        >
          Farms
        </button>
      </div>

      {view === "farms" ? (
        <FarmsView user={user} />
      ) : (
      <>
      <div className="flex gap-2 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
          <Input
            placeholder="Search by name or address..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        {/* Mobile: Drawer filter sheet */}
        <div className="sm:hidden">
          <MobileFilterDrawer typeFilter={typeFilter} setTypeFilter={setTypeFilter} benefitFilter={benefitFilter} setBenefitFilter={setBenefitFilter} />
        </div>
        {/* Desktop: inline selects */}
        <div className="hidden sm:flex gap-2">
          <SelectDrawer
            value={typeFilter}
            onValueChange={setTypeFilter}
            placeholder="All Types"
            triggerClassName="w-44"
            options={TYPE_OPTIONS}
          />
          <SelectDrawer
            value={benefitFilter}
            onValueChange={setBenefitFilter}
            placeholder="All Benefits"
            triggerClassName="w-44"
            options={BENEFIT_OPTIONS}
          />
        </div>
      </div>

      <p className="text-sm text-gray-500 mb-1">{filtered.length} locations found</p>
      <p className="text-xs text-gray-400 mb-3">
        Benefits appear only when confirmed — "not confirmed" means we haven't checked yet, so it's worth calling ahead.
      </p>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <div className="w-8 h-8 border-4 border-green-200 border-t-green-700 rounded-full animate-spin" />
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(r => <ResourceCard key={r.id} resource={r} onViewMap={handleViewOnMap} onOpen={setSelected} />)}
          {filtered.length === 0 && (
            <div className="text-center py-16 text-gray-400">
              <Search className="w-10 h-10 mx-auto mb-2 opacity-40" />
              <p>No results found. Try adjusting your filters.</p>
            </div>
          )}
        </div>
      )}

      <ResourceDetailDialog
        resource={selected}
        open={!!selected}
        onOpenChange={open => { if (!open) setSelected(null); }}
        user={user}
      />
      </>
      )}
    </div>
    </PullToRefresh>
  );
}