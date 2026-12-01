import { Link } from "react-router-dom";
import { Phone, MapPin, Globe, Mail, CalendarDays, Sprout, Map } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { normalizeUrl, telHref } from "@/lib/urls";

export default function FarmerDetailDialog({ farm, open, onOpenChange }) {
  if (!farm) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="leading-tight">{farm.farm_name}</DialogTitle>
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <Sprout className="w-3.5 h-3.5 text-green-700" /> {farm.category || "Local farm / producer"}{farm.rating ? ` · ⭐ ${farm.rating}` : ""}
          </p>
          {farm.description && <p className="text-sm text-muted-foreground">{farm.description}</p>}
        </DialogHeader>

        {farm.image_url && (
          <img
            src={farm.image_url}
            alt={farm.farm_name}
            className="w-full h-40 object-cover rounded-xl border border-border"
          />
        )}

        <div className="space-y-2 text-sm text-muted-foreground">
          {farm.address && (
            <div className="flex gap-2">
              <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-green-700" />
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(farm.address)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-green-700 hover:underline"
              >
                {farm.address}
              </a>
            </div>
          )}
          {farm.availability && (
            <div className="flex gap-2">
              <CalendarDays className="w-4 h-4 mt-0.5 shrink-0" />
              <span className="whitespace-pre-wrap">{farm.availability}</span>
            </div>
          )}
          {farm.phone && (
            <div className="flex gap-2">
              <Phone className="w-4 h-4 mt-0.5 shrink-0" />
              <a href={telHref(farm.phone)} className="text-green-700 hover:underline">{farm.phone}</a>
            </div>
          )}
          {farm.email && (
            <div className="flex gap-2">
              <Mail className="w-4 h-4 mt-0.5 shrink-0" />
              <a href={`mailto:${farm.email}`} className="text-green-700 hover:underline">{farm.email}</a>
            </div>
          )}
          {normalizeUrl(farm.website) && (
            <div className="flex gap-2">
              <Globe className="w-4 h-4 mt-0.5 shrink-0" />
              <a href={normalizeUrl(farm.website)} target="_blank" rel="noopener noreferrer" className="text-green-700 hover:underline">
                {farm.website}
              </a>
            </div>
          )}
          {farm.contact_name && (
            <p className="text-xs text-muted-foreground">Contact: {farm.contact_name}</p>
          )}
        </div>

        {farm.lat && farm.lng && (
          <Link
            to={`/Map?id=farm-${farm.id}`}
            onClick={() => onOpenChange(false)}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-green-700 text-white text-sm font-medium px-4 py-2 hover:bg-green-800 transition-colors"
          >
            <Map className="w-4 h-4" /> View on Map
          </Link>
        )}

        {farm.produce?.length > 0 && (
          <div className="border-t border-border pt-3">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">What they grow</p>
            <div className="flex flex-wrap gap-1">
              {farm.produce.map(item => (
                <Badge key={item} className="bg-amber-50 text-amber-800 border border-amber-100 text-xs font-normal">
                  {item}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {farm.practices?.length > 0 && (
          <div className="border-t border-border pt-3">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Farming practices</p>
            <div className="flex flex-wrap gap-1">
              {farm.practices.map(p => (
                <Badge key={p} className="bg-green-50 text-green-700 border border-green-100 text-xs font-normal">
                  {p}
                </Badge>
              ))}
            </div>
            {farm.practices_notes && (
              <p className="text-xs text-muted-foreground mt-2 whitespace-pre-wrap">{farm.practices_notes}</p>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}