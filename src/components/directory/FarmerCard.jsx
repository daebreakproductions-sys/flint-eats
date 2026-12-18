import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Map, Mail, Phone } from "lucide-react";

export default function FarmerCard({ farm, onOpen }) {
  const navigate = useNavigate();
  return (
    <Card
      onClick={() => onOpen(farm)}
      className="p-4 hover:shadow-md transition-all cursor-pointer active:bg-gray-50 active:scale-[0.99]"
    >
      <div className="flex items-start gap-3">
        {farm.image_url ? (
          <img
            src={farm.image_url}
            alt={farm.farm_name}
            className="w-14 h-14 rounded-xl object-cover shrink-0 border border-gray-100"
          />
        ) : (
          <span className="w-14 h-14 rounded-xl bg-green-50 flex items-center justify-center text-2xl shrink-0">🌾</span>
        )}
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-gray-900 leading-snug">{farm.farm_name}</h3>
          {farm.address && (
            <div className="flex gap-1.5 mt-0.5 text-sm text-gray-600">
              <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0 text-green-700" />
              <span className="line-clamp-1">{farm.address}</span>
            </div>
          )}
          {(farm.category || farm.rating) && (
            <p className="text-xs text-green-700 mt-0.5">
              {[farm.category, farm.rating ? `⭐ ${farm.rating}` : null].filter(Boolean).join(" · ")}
            </p>
          )}
          {farm.description && <p className="mt-1 text-xs text-gray-500 line-clamp-2">{farm.description}</p>}
          {farm.produce?.length > 0 && (
            <p className="mt-1 text-xs text-gray-500 line-clamp-1">🌱 {farm.produce.join(" · ")}</p>
          )}
          {(farm.email || farm.phone) && (
            <div className="mt-1.5 space-y-0.5 text-xs text-gray-600">
              {farm.email && (
                <div className="flex items-center gap-1.5 min-w-0">
                  <Mail className="w-3 h-3 shrink-0" />
                  <span className="truncate">{farm.email}</span>
                </div>
              )}
              {farm.phone && (
                <div className="flex items-center gap-1.5 min-w-0">
                  <Phone className="w-3 h-3 shrink-0" />
                  <span className="truncate">{farm.phone}</span>
                </div>
              )}
            </div>
          )}
          {farm.practices?.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-1.5">
              {farm.practices.slice(0, 3).map(p => (
                <Badge key={p} className="bg-green-50 text-green-700 border border-green-100 text-xs font-normal">
                  {p}
                </Badge>
              ))}
              {farm.practices.length > 3 && (
                <span className="text-xs text-gray-400 self-center">+{farm.practices.length - 3}</span>
              )}
            </div>
          )}
          {farm.lat && farm.lng && (
            <button
              onClick={(e) => { e.stopPropagation(); navigate(`/Map?id=farm-${farm.id}`); }}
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