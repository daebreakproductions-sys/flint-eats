import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Pencil, Save, X, Mail, Phone, Building2, LogOut, ShieldCheck,
  MessageSquare, Calendar, BookOpen, Map, ChevronRight, Copy, Check, Trash2, AlertTriangle,
  Store, Globe, BadgeCheck
} from "lucide-react";
import { toast } from "sonner";
import { ROLE_CONFIG } from "@/components/admin/UsersTab";
import { Link } from "react-router-dom";
import { normalizeUrl } from "@/lib/urls";
import ImageUploadField from "@/components/profile/ImageUploadField";
import { ACCOUNT_TYPES, getAccountType } from "@/lib/accountTypes";
import FarmerListingSection from "@/components/profile/FarmerListingSection";

const QUICK_LINKS = [
  { label: "Browse Map", icon: Map, to: "/Map", color: "bg-green-50 text-green-700 border-green-100" },
  { label: "Community Feed", icon: MessageSquare, to: "/Feed", color: "bg-blue-50 text-blue-700 border-blue-100" },
  { label: "Events", icon: Calendar, to: "/Feed?tab=calendar", color: "bg-purple-50 text-purple-700 border-purple-100" },
  { label: "Learn", icon: BookOpen, to: "/Learn", color: "bg-orange-50 text-orange-700 border-orange-100" },
];

function toForm(user) {
  return {
    full_name: user?.full_name || "",
    organization: user?.organization || "",
    phone: user?.phone || "",
    bio: user?.bio || "",
    header_image_url: user?.header_image_url || "",
    profile_image_url: user?.profile_image_url || "",
    vendor_business_name: user?.vendor_business_name || "",
    vendor_description: user?.vendor_description || "",
    vendor_website: user?.vendor_website || "",
    vendor_accepts_ebt: user?.vendor_accepts_ebt || false,
    vendor_accepts_dufb: user?.vendor_accepts_dufb || false,
    account_type: user?.account_type || "resident",
    favorite_foods: (user?.favorite_foods || []).join(", "),
  };
}

function StatCard({ value, label, color = "text-green-700" }) {
  return (
    <div className="bg-white rounded-xl border p-4 flex flex-col items-center text-center shadow-sm">
      <span className={`text-2xl font-bold ${color}`}>{value}</span>
      <span className="text-xs text-gray-500 mt-0.5">{label}</span>
    </div>
  );
}

export default function Profile() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [copied, setCopied] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteInput, setDeleteInput] = useState("");

  const { data: user, isLoading } = useQuery({
    queryKey: ["me"],
    queryFn: () => base44.auth.me().catch(() => null),
  });

  const { data: isAuthenticated } = useQuery({
    queryKey: ["isAuthenticated"],
    queryFn: () => base44.auth.isAuthenticated(),
  });

  const { data: myPosts = [] } = useQuery({
    queryKey: ["my-posts", user?.email],
    queryFn: () => base44.entities.Post.filter({ author_email: user.email }, "-created_date", 100),
    enabled: !!user?.email,
  });

  useEffect(() => {
    if (user) setForm(toForm(user));
  }, [user]);

  const updateMutation = useMutation({
    mutationFn: (data) => base44.auth.updateMe(data),
    onSuccess: (updatedUser) => {
      // Immediately seed the cache with the server response — no stale data flash
      qc.setQueryData(["me"], updatedUser);
      setEditing(false);
      toast.success("Profile updated!");
    },
    onError: (err) => toast.error(
      err?.message ? `Couldn't save profile: ${err.message}` : "Couldn't save profile — check your connection and try again."
    ),
  });

  const saveProfile = () => updateMutation.mutate({
    ...form,
    favorite_foods: form.favorite_foods
      ? form.favorite_foods.split(",").map(s => s.trim()).filter(Boolean)
      : [],
  });

  const cancelEdit = () => {
    setForm(toForm(user));
    setEditing(false);
  };

  const copyEmail = () => {
    navigator.clipboard.writeText(user?.email || "");
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (isLoading) return (
    <div className="flex justify-center items-center h-64">
      <div className="w-8 h-8 border-4 border-green-200 border-t-green-700 rounded-full animate-spin" />
    </div>
  );

  if (isAuthenticated === false) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-8 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">👤</span>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-3">Create Your Profile</h2>
          <p className="text-slate-600 mb-6">
            Sign in to personalize your experience, save favorite resources, and connect with the Flint Eats community.
          </p>
          <Button
            onClick={() => base44.auth.redirectToLogin(window.location.pathname)}
            className="w-full bg-green-700 hover:bg-green-800 text-white"
          >
            Sign In or Sign Up
          </Button>
        </div>
      </div>
    );
  }

  const roleCfg = ROLE_CONFIG[user?.role] || ROLE_CONFIG.user;
  const initials = (user?.full_name || user?.email || "?").split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2);
  const totalLikes = myPosts.reduce((sum, p) => sum + (p.likes || 0), 0);
  const joinedDate = user?.created_date ? new Date(user.created_date).toLocaleDateString("en-US", { month: "long", year: "numeric" }) : null;
  const isFarmer = user?.account_type === "farmer";
  const isProducer = user?.role === "vendor" || isFarmer;

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 pb-24 md:pb-8 space-y-5">

      {/* Hero Card */}
      <div className="relative rounded-2xl overflow-hidden shadow-md">
        <div className="h-36 bg-gradient-to-br from-green-600 via-green-700 to-emerald-800"
          style={{
            backgroundImage: user?.header_image_url ? `url('${user.header_image_url}')` : "url('https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=800')",
            backgroundSize: "cover",
            backgroundPosition: "center",
            backgroundBlendMode: user?.header_image_url ? "normal" : "multiply"
          }}
        />
        <div className="bg-white px-6 pt-0 pb-5">
          <div className="flex items-end justify-between -mt-10 mb-3">
            <div className="w-20 h-20 rounded-full border-4 border-white bg-green-700 flex items-center justify-center shadow-lg shrink-0 overflow-hidden">
              {user?.profile_image_url ? (
                <img src={user.profile_image_url} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <span className="text-2xl font-bold text-white">{initials}</span>
              )}
            </div>
            <div className="flex gap-2 mb-1">
              {!editing ? (
                <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
                  <Pencil className="w-3.5 h-3.5 mr-1" /> Edit Profile
                </Button>
              ) : (
                <>
                  <Button size="sm" className="bg-green-700 hover:bg-green-800" onClick={saveProfile} disabled={updateMutation.isPending}>
                    <Save className="w-3.5 h-3.5 mr-1" /> Save
                  </Button>

                  <Button size="sm" variant="outline" onClick={cancelEdit}>
                    <X className="w-3.5 h-3.5" />
                  </Button>
                </>
              )}
            </div>
          </div>

          {editing ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <div className="md:col-span-2">
                <ImageUploadField
                  label="Header Image"
                  value={form.header_image_url}
                  onChange={v => setForm(f => ({ ...f, header_image_url: v }))}
                  previewClassName="w-full h-24"
                />
              </div>
              <div className="md:col-span-2">
                <ImageUploadField
                  label="Profile Picture"
                  value={form.profile_image_url}
                  onChange={v => setForm(f => ({ ...f, profile_image_url: v }))}
                  previewClassName="w-32 h-32"
                />
              </div>
              <div className="md:col-span-2">
                <Label>Account Type</Label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-1">
                  {ACCOUNT_TYPES.map(opt => (
                    <button
                      type="button"
                      key={opt.value}
                      onClick={() => setForm(f => ({ ...f, account_type: opt.value }))}
                      className={`flex items-center gap-2 p-2.5 rounded-xl border-2 text-left text-sm transition-all min-h-[44px] ${
                        form.account_type === opt.value
                          ? "border-green-600 bg-green-50 text-green-800 font-medium"
                          : "border-gray-200 hover:border-gray-300 text-gray-700"
                      }`}
                    >
                      <span>{opt.icon}</span> {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <Label>Full Name</Label>
                <Input value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} />
              </div>
              <div>
                <Label>Phone</Label>
                <Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="(810) 000-0000" />
              </div>
              <div className="md:col-span-2">
                <Label>Organization / Agency</Label>
                <Input value={form.organization} onChange={e => setForm(f => ({ ...f, organization: e.target.value }))} placeholder="e.g. Flint Food Bank" />
              </div>
              <div className="md:col-span-2">
                <Label>Bio</Label>
                <Textarea value={form.bio} onChange={e => setForm(f => ({ ...f, bio: e.target.value }))} placeholder="Tell us a little about yourself..." rows={3} />
              </div>
              <div className="md:col-span-2">
                <Label>Favorite Foods</Label>
                <Input
                  value={form.favorite_foods}
                  onChange={e => setForm(f => ({ ...f, favorite_foods: e.target.value }))}
                  placeholder="e.g. collard greens, sweet potatoes, black-eyed peas"
                />
                <p className="text-xs text-muted-foreground mt-1">Separate items with commas</p>
              </div>
              {isProducer && (
                <>
                  <div className="md:col-span-2 border-t pt-3">
                    <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide mb-3 flex items-center gap-1">
                      <Store className="w-3.5 h-3.5" /> {isFarmer ? "Farm / Producer Information" : "Vendor Information"}
                    </p>
                  </div>
                  <div>
                    <Label>{isFarmer ? "Farm Name" : "Business Name"}</Label>
                    <Input value={form.vendor_business_name} onChange={e => setForm(f => ({ ...f, vendor_business_name: e.target.value }))} placeholder="e.g. Smith's Fresh Produce" />
                  </div>
                  <div>
                    <Label>Website / Social Link</Label>
                    <Input value={form.vendor_website} onChange={e => setForm(f => ({ ...f, vendor_website: e.target.value }))} placeholder="https://..." />
                  </div>
                  <div className="md:col-span-2">
                    <Label>What do you sell or offer?</Label>
                    <Textarea value={form.vendor_description} onChange={e => setForm(f => ({ ...f, vendor_description: e.target.value }))} placeholder="Describe your products or services..." rows={2} />
                  </div>
                  <div className="md:col-span-2 flex flex-wrap gap-4">
                    <label className="flex items-center gap-2 cursor-pointer min-h-[44px]">
                      <input type="checkbox" checked={form.vendor_accepts_ebt} onChange={e => setForm(f => ({ ...f, vendor_accepts_ebt: e.target.checked }))} className="w-4 h-4 accent-amber-600" />
                      <span className="text-sm">Accepts EBT / SNAP</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer min-h-[44px]">
                      <input type="checkbox" checked={form.vendor_accepts_dufb} onChange={e => setForm(f => ({ ...f, vendor_accepts_dufb: e.target.checked }))} className="w-4 h-4 accent-amber-600" />
                      <span className="text-sm">Participates in Double Up Food Bucks</span>
                    </label>
                  </div>
                </>
              )}
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h2 className="text-xl font-bold text-gray-900">{user?.full_name || "Your Name"}</h2>
                <Badge className={roleCfg.color + " flex items-center gap-1 text-xs"}>
                   <ShieldCheck className="w-3 h-3" /> {roleCfg.label}
                 </Badge>
                <Badge className="bg-green-50 text-green-700 border border-green-100 flex items-center gap-1 text-xs">
                   {getAccountType(user.account_type).icon} {getAccountType(user.account_type).label}
                 </Badge>
                </div>

              <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-500">
                <button onClick={copyEmail} className="flex items-center gap-1 hover:text-green-700 transition min-h-[44px] py-2">
                  <Mail className="w-3.5 h-3.5" /> {user?.email}
                  {copied ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5 opacity-50" />}
                </button>
                {user?.phone && <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5" />{user.phone}</span>}
                {user?.organization && <span className="flex items-center gap-1"><Building2 className="w-3.5 h-3.5" />{user.organization}</span>}
                {joinedDate && <span className="flex items-center gap-1 text-xs text-gray-400">Member since {joinedDate}</span>}
              </div>

              {user?.bio && (
                <p className="mt-3 text-sm text-gray-600 leading-relaxed border-l-4 border-green-200 pl-3 italic">{user.bio}</p>
              )}
              {user?.favorite_foods?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {user.favorite_foods.map(food => (
                    <span key={food} className="text-xs bg-green-50 text-green-800 border border-green-100 rounded-full px-2.5 py-1">
                      {food}
                    </span>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Keeps Save reachable while editing on a phone */}
      {editing && (
        <div className="fixed left-0 right-0 bottom-[68px] md:bottom-4 z-40 px-4">
          <div className="max-w-3xl mx-auto bg-white border shadow-lg rounded-xl p-2.5 flex items-center gap-2">
            <p className="text-xs text-gray-500 flex-1">Save to keep your changes</p>
            <Button size="sm" variant="outline" onClick={cancelEdit} className="min-h-[44px]">Cancel</Button>
            <Button size="sm" onClick={saveProfile} disabled={updateMutation.isPending}
              className="bg-green-700 hover:bg-green-800 min-h-[44px]">
              <Save className="w-4 h-4 mr-1" /> {updateMutation.isPending ? "Saving…" : "Save"}
            </Button>
          </div>
        </div>
      )}

      {/* Stats Row */}
      <div className="grid grid-cols-3 gap-3">
        <StatCard value={myPosts.length} label="Posts" />
        <StatCard value={totalLikes} label="Total Likes" color="text-pink-600" />
        <StatCard value={myPosts.filter(p => p.category === "Recipe").length} label="Recipes Shared" color="text-orange-600" />
      </div>

      {/* Vendor Dashboard */}
      {isProducer && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Store className="w-5 h-5 text-amber-700" />
            <h3 className="text-base font-semibold text-amber-900">{isFarmer ? "Producer Dashboard" : "Vendor Dashboard"}</h3>
            <Badge className="bg-amber-100 text-amber-800 text-xs ml-auto">{isFarmer ? "Farmer Account" : "Vendor Account"}</Badge>
          </div>

          {user.vendor_business_name ? (
            <div className="space-y-2">
              <p className="text-sm font-semibold text-gray-800">{user.vendor_business_name}</p>
              {user.vendor_description && (
                <p className="text-sm text-gray-600">{user.vendor_description}</p>
              )}
              <div className="flex flex-wrap gap-2 mt-2">
                {user.vendor_accepts_ebt && (
                  <span className="inline-flex items-center gap-1 bg-green-100 text-green-800 text-xs font-medium px-2.5 py-1 rounded-full">
                    <BadgeCheck className="w-3.5 h-3.5" /> EBT / SNAP Accepted
                  </span>
                )}
                {user.vendor_accepts_dufb && (
                  <span className="inline-flex items-center gap-1 bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-1 rounded-full">
                    <BadgeCheck className="w-3.5 h-3.5" /> Double Up Food Bucks
                  </span>
                )}
              </div>
              {normalizeUrl(user.vendor_website) && (
                <a href={normalizeUrl(user.vendor_website)} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm text-amber-700 hover:underline mt-1">
                  <Globe className="w-3.5 h-3.5" /> {user.vendor_website}
                </a>
              )}
            </div>
          ) : (
            <div className="text-sm text-amber-700 bg-amber-100 rounded-lg px-4 py-3">
              Complete your {isFarmer ? "farm profile" : "vendor profile"} by clicking <strong>Edit Profile</strong> above — add your {isFarmer ? "farm name" : "business name"}, what you grow or offer, and payment options.
            </div>
          )}

          {isFarmer && <FarmerListingSection user={user} />}

          <div className="grid grid-cols-2 gap-3 pt-1">
            <Link to="/Feed?category=Resource+Tip"
              className="flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-white px-4 py-3 text-sm font-medium text-amber-800 hover:shadow-sm transition min-h-[52px]">
              <div className="flex items-center gap-2"><MessageSquare className="w-4 h-4" /> Post an Update</div>
              <ChevronRight className="w-3.5 h-3.5 opacity-50" />
            </Link>
            <Link to="/Map"
              className="flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-white px-4 py-3 text-sm font-medium text-amber-800 hover:shadow-sm transition min-h-[52px]">
              <div className="flex items-center gap-2"><Map className="w-4 h-4" /> View Map</div>
              <ChevronRight className="w-3.5 h-3.5 opacity-50" />
            </Link>
          </div>
        </div>
      )}

      {/* Quick Links */}
      <div>
        <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-2">Quick Access</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {QUICK_LINKS.map(({ label, icon: Icon, to, color }) => (
            <Link key={label} to={to}
              className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-3 min-h-[52px] text-sm font-medium transition hover:shadow-sm ${color}`}>
              <div className="flex items-center gap-2"><Icon className="w-4 h-4" />{label}</div>
              <ChevronRight className="w-3.5 h-3.5 opacity-50" />
            </Link>
          ))}
        </div>
      </div>

      {/* Recent Posts */}
      {myPosts.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-2">Your Recent Posts</h3>
          <div className="space-y-2">
            {myPosts.slice(0, 3).map(post => (
              <Link key={post.id} to={`/Feed?post=${post.id}`}
                className="bg-white rounded-xl border p-3 flex items-start gap-3 shadow-sm hover:shadow-md hover:border-green-200 transition-all block">
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-800 line-clamp-2">{post.content}</p>
                  <div className="flex items-center gap-3 mt-1 text-xs text-gray-400">
                    <Badge variant="outline" className="text-xs py-0 px-1.5">{post.category}</Badge>
                    <span>❤️ {post.likes || 0}</span>
                    <span>{new Date(post.created_date).toLocaleDateString()}</span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-300 shrink-0 mt-1" />
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Account Info + Logout */}
      <div className="bg-green-50 rounded-xl border border-green-100 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-green-800">Account: {roleCfg.label}</p>
          <p className="text-xs text-green-700">{roleCfg.description}</p>
        </div>
        <Button variant="outline" className="text-red-500 border-red-200 hover:bg-red-50 hover:text-red-600 shrink-0" onClick={() => base44.auth.logout()}>
          <LogOut className="w-4 h-4 mr-2" /> Sign Out
        </Button>
      </div>

      {/* Delete Account */}
      <div className="rounded-xl border border-red-100 p-4">
        {!showDeleteConfirm ? (
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-gray-800">Delete Account</p>
              <p className="text-xs text-gray-500 mt-0.5">Permanently remove your account and all data.</p>
            </div>
            <Button variant="outline" size="sm" className="text-red-500 border-red-200 hover:bg-red-50 shrink-0"
              onClick={() => setShowDeleteConfirm(true)}>
              <Trash2 className="w-3.5 h-3.5 mr-1" /> Delete
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-start gap-2 p-3 bg-red-50 rounded-lg">
              <AlertTriangle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-red-800">This action cannot be undone.</p>
                <p className="text-xs text-red-700 mt-0.5">All your posts, messages, and account data will be permanently deleted.</p>
              </div>
            </div>
            <div>
              <Label className="text-xs text-gray-600">Type <strong>DELETE</strong> to confirm</Label>
              <Input
                value={deleteInput}
                onChange={e => setDeleteInput(e.target.value)}
                placeholder="DELETE"
                className="mt-1 border-red-200 focus-visible:ring-red-400"
              />
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="flex-1" onClick={() => { setShowDeleteConfirm(false); setDeleteInput(""); }}>
                Cancel
              </Button>
              <Button size="sm"
                className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                disabled={deleteInput !== "DELETE"}
                onClick={async () => {
                  try {
                    await base44.functions.invoke("deleteAccount", {});
                    toast.success("Account permanently deleted.");
                    base44.auth.logout("/");
                  } catch (err) {
                    toast.error("Failed to delete account. Please try again.");
                  }
                }}>
                <Trash2 className="w-3.5 h-3.5 mr-1" /> Permanently Delete
              </Button>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}