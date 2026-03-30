import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useActor } from "@/hooks/useActor";
import { useInternetIdentity } from "@/hooks/useInternetIdentity";
import {
  AlertCircle,
  BarChart3,
  Eye,
  IndianRupee,
  Loader2,
  LogIn,
  LogOut,
  Package,
  Pencil,
  Plus,
  ShoppingBag,
  ShoppingCart,
  Star,
  Trash2,
  TrendingUp,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { Collection, Order, Product } from "./backend.d";

// ── Types ─────────────────────────────────────────────────────────────────────
type Tab = "overview" | "products" | "collections" | "orders";

interface ProductFormData {
  name: string;
  category: string;
  price: string;
  rating: string;
  isNewArrival: boolean;
}

interface CollectionFormData {
  id: string;
  name: string;
  tagline: string;
  priceRange: string;
}

const DEFAULT_PRODUCT_FORM: ProductFormData = {
  name: "",
  category: "Her",
  price: "",
  rating: "4",
  isNewArrival: false,
};

const DEFAULT_COLLECTION_FORM: CollectionFormData = {
  id: "",
  name: "",
  tagline: "",
  priceRange: "",
};

// ── Status Badge ──────────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  const variants: Record<string, string> = {
    pending: "bg-amber-100 text-amber-800 border-amber-200",
    shipped: "bg-blue-100 text-blue-800 border-blue-200",
    delivered: "bg-green-100 text-green-800 border-green-200",
  };
  const cls =
    variants[status.toLowerCase()] ??
    "bg-gray-100 text-gray-800 border-gray-200";
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${cls} capitalize`}
    >
      {status}
    </span>
  );
}

// ── Star Rating ───────────────────────────────────────────────────────────────
function StarRating({ rating }: { rating: bigint }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={12}
          className={
            i <= Number(rating)
              ? "fill-amber-400 text-amber-400"
              : "text-gray-300"
          }
        />
      ))}
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function AdminDashboard() {
  const { login, clear, loginStatus, identity } = useInternetIdentity();
  const { actor, isFetching } = useActor();

  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [checkingAdmin, setCheckingAdmin] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("overview");

  // Data
  const [products, setProducts] = useState<Product[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [visitCount, setVisitCount] = useState<bigint>(0n);
  const [loadingData, setLoadingData] = useState(false);

  // Product dialog
  const [productDialogOpen, setProductDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productForm, setProductForm] =
    useState<ProductFormData>(DEFAULT_PRODUCT_FORM);
  const [savingProduct, setSavingProduct] = useState(false);
  const [deleteProductId, setDeleteProductId] = useState<string | null>(null);

  // Collection dialog
  const [collectionDialogOpen, setCollectionDialogOpen] = useState(false);
  const [editingCollection, setEditingCollection] = useState<Collection | null>(
    null,
  );
  const [collectionForm, setCollectionForm] = useState<CollectionFormData>(
    DEFAULT_COLLECTION_FORM,
  );
  const [savingCollection, setSavingCollection] = useState(false);
  const [deleteCollectionId, setDeleteCollectionId] = useState<string | null>(
    null,
  );

  // Order status updating
  const [updatingOrderId, setUpdatingOrderId] = useState<bigint | null>(null);

  const isLoggedIn = loginStatus === "success" && !!identity;

  // Check admin status when actor is available
  useEffect(() => {
    if (!actor || isFetching || !isLoggedIn) {
      if (!isLoggedIn) setIsAdmin(null);
      return;
    }
    setCheckingAdmin(true);
    actor
      .isCallerAdmin()
      .then((result) => setIsAdmin(result))
      .catch(() => setIsAdmin(false))
      .finally(() => setCheckingAdmin(false));
  }, [actor, isFetching, isLoggedIn]);

  // Load data when admin confirmed
  useEffect(() => {
    if (!isAdmin || !actor) return;
    loadAllData();
  }, [isAdmin, actor]);

  async function loadAllData() {
    if (!actor) return;
    setLoadingData(true);
    try {
      const [prods, cols, ords, visits] = await Promise.all([
        actor.getProducts(),
        actor.getCollections(),
        actor.getOrders(),
        actor.getVisitCount(),
      ]);
      setProducts(prods);
      setCollections(cols);
      setOrders(ords);
      setVisitCount(visits);
    } catch {
      toast.error("Failed to load data");
    } finally {
      setLoadingData(false);
    }
  }

  // ── Product handlers ──────────────────────────────────────────────────────
  function openAddProduct() {
    setEditingProduct(null);
    setProductForm(DEFAULT_PRODUCT_FORM);
    setProductDialogOpen(true);
  }

  function openEditProduct(product: Product) {
    setEditingProduct(product);
    setProductForm({
      name: product.name,
      category: product.category,
      price: String(Number(product.price)),
      rating: String(Number(product.rating)),
      isNewArrival: product.isNewArrival,
    });
    setProductDialogOpen(true);
  }

  async function handleSaveProduct() {
    if (!actor || !productForm.name || !productForm.price) return;
    setSavingProduct(true);
    try {
      const productData: Product = {
        id: editingProduct?.id ?? crypto.randomUUID(),
        name: productForm.name,
        category: productForm.category,
        price: BigInt(productForm.price),
        rating: BigInt(productForm.rating),
        isNewArrival: productForm.isNewArrival,
      };
      if (editingProduct) {
        await actor.updateProduct(productData);
        toast.success("Product updated!");
      } else {
        await actor.addProduct(productData);
        toast.success("Product added!");
      }
      setProductDialogOpen(false);
      const prods = await actor.getProducts();
      setProducts(prods);
    } catch {
      toast.error("Failed to save product");
    } finally {
      setSavingProduct(false);
    }
  }

  async function handleDeleteProduct(id: string) {
    if (!actor) return;
    try {
      await actor.deleteProduct(id);
      toast.success("Product deleted");
      setDeleteProductId(null);
      const prods = await actor.getProducts();
      setProducts(prods);
    } catch {
      toast.error("Failed to delete product");
    }
  }

  // ── Collection handlers ───────────────────────────────────────────────────
  function openAddCollection() {
    setEditingCollection(null);
    setCollectionForm(DEFAULT_COLLECTION_FORM);
    setCollectionDialogOpen(true);
  }

  function openEditCollection(col: Collection) {
    setEditingCollection(col);
    setCollectionForm({
      id: col.id,
      name: col.name,
      tagline: col.tagline,
      priceRange: col.priceRange,
    });
    setCollectionDialogOpen(true);
  }

  async function handleSaveCollection() {
    if (!actor || !collectionForm.name) return;
    setSavingCollection(true);
    try {
      const colData: Collection = {
        id: editingCollection?.id ?? (collectionForm.id || crypto.randomUUID()),
        name: collectionForm.name,
        tagline: collectionForm.tagline,
        priceRange: collectionForm.priceRange,
      };
      if (editingCollection) {
        await actor.updateCollection(colData);
        toast.success("Collection updated!");
      } else {
        await actor.addCollection(colData);
        toast.success("Collection added!");
      }
      setCollectionDialogOpen(false);
      const cols = await actor.getCollections();
      setCollections(cols);
    } catch {
      toast.error("Failed to save collection");
    } finally {
      setSavingCollection(false);
    }
  }

  async function handleDeleteCollection(id: string) {
    if (!actor) return;
    try {
      await actor.deleteCollection(id);
      toast.success("Collection deleted");
      setDeleteCollectionId(null);
      const cols = await actor.getCollections();
      setCollections(cols);
    } catch {
      toast.error("Failed to delete collection");
    }
  }

  // ── Order handlers ────────────────────────────────────────────────────────
  async function handleUpdateOrderStatus(orderId: bigint, status: string) {
    if (!actor) return;
    setUpdatingOrderId(orderId);
    try {
      await actor.updateOrderStatus(orderId, status);
      toast.success("Order status updated!");
      const ords = await actor.getOrders();
      setOrders(ords);
    } catch {
      toast.error("Failed to update order status");
    } finally {
      setUpdatingOrderId(null);
    }
  }

  // ── Computed stats ────────────────────────────────────────────────────────
  const totalRevenue = orders.reduce(
    (sum, o) => sum + Number(o.totalAmount),
    0,
  );
  const pendingOrders = orders.filter((o) => o.status === "pending").length;
  const shippedOrders = orders.filter((o) => o.status === "shipped").length;
  const deliveredOrders = orders.filter((o) => o.status === "delivered").length;
  const recentOrders = [...orders]
    .sort((a, b) => Number(b.createdAt) - Number(a.createdAt))
    .slice(0, 5);

  // ── Render: Not logged in ─────────────────────────────────────────────────
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-sm shadow-xl border-border/60">
          <CardHeader className="text-center pb-2">
            <div className="mx-auto mb-3 w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
              <ShoppingBag className="text-primary" size={22} />
            </div>
            <CardTitle className="font-display text-xl text-foreground">
              Admin Login
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Sign in to manage Samkash Fashion Fever
            </p>
          </CardHeader>
          <CardContent className="pt-4">
            <Button
              onClick={login}
              disabled={loginStatus === "logging-in"}
              className="w-full h-11 rounded-none tracking-widest uppercase text-xs font-semibold"
              data-ocid="admin.primary_button"
            >
              {loginStatus === "logging-in" ? (
                <>
                  <Loader2 size={15} className="mr-2 animate-spin" />
                  Signing In...
                </>
              ) : (
                <>
                  <LogIn size={15} className="mr-2" />
                  Sign In with Internet Identity
                </>
              )}
            </Button>
            <p className="text-[11px] text-muted-foreground text-center mt-3">
              First registered user automatically becomes admin.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ── Render: Checking admin ─────────────────────────────────────────────────
  if (checkingAdmin || isFetching) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2
            className="animate-spin text-primary mx-auto mb-3"
            size={32}
          />
          <p className="text-muted-foreground text-sm">Verifying access...</p>
        </div>
      </div>
    );
  }

  // ── Render: Not admin ─────────────────────────────────────────────────────
  if (isAdmin === false) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-sm shadow-xl border-border/60">
          <CardHeader className="text-center">
            <div className="mx-auto mb-3 w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center">
              <AlertCircle className="text-destructive" size={22} />
            </div>
            <CardTitle className="font-display text-xl">
              Access Denied
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              You don&apos;t have admin access. The first registered user
              becomes admin automatically.
            </p>
          </CardHeader>
          <CardContent>
            <Button
              variant="outline"
              onClick={clear}
              className="w-full rounded-none"
              data-ocid="admin.secondary_button"
            >
              <LogOut size={14} className="mr-2" />
              Sign Out
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ── Render: Dashboard ─────────────────────────────────────────────────────
  const NAV_TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: "overview", label: "Overview", icon: <BarChart3 size={16} /> },
    { id: "products", label: "Products", icon: <Package size={16} /> },
    {
      id: "collections",
      label: "Collections",
      icon: <ShoppingBag size={16} />,
    },
    { id: "orders", label: "Orders", icon: <ShoppingCart size={16} /> },
  ];

  return (
    <div className="min-h-screen bg-background flex" data-ocid="admin.panel">
      {/* Sidebar */}
      <aside className="w-56 shrink-0 border-r border-border/60 flex flex-col">
        <div className="p-5 border-b border-border/60">
          <p className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground">
            Samkash
          </p>
          <h1 className="font-display text-lg text-foreground leading-tight">
            Admin Panel
          </h1>
        </div>
        <nav className="flex-1 p-3 space-y-1" aria-label="Admin navigation">
          {NAV_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              data-ocid={`admin.${tab.id}.tab`}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded text-sm transition-colors ${
                activeTab === tab.id
                  ? "bg-primary text-primary-foreground font-medium"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </nav>
        <div className="p-3 border-t border-border/60">
          <Button
            variant="ghost"
            size="sm"
            onClick={clear}
            className="w-full justify-start gap-2 text-muted-foreground hover:text-foreground text-xs"
            data-ocid="admin.cancel_button"
          >
            <LogOut size={13} /> Sign Out
          </Button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        <header className="px-6 py-4 border-b border-border/60 flex items-center justify-between bg-card/50">
          <div>
            <h2 className="font-display text-xl capitalize">{activeTab}</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              {activeTab === "overview" && "Store performance at a glance"}
              {activeTab === "products" &&
                `${products.length} products in catalog`}
              {activeTab === "collections" &&
                `${collections.length} collections`}
              {activeTab === "orders" && `${orders.length} total orders`}
            </p>
          </div>
          {loadingData && (
            <Loader2 size={16} className="animate-spin text-muted-foreground" />
          )}
        </header>

        <div className="p-6">
          {/* ── Overview Tab ── */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                <StatCard
                  icon={<Package size={18} />}
                  label="Total Products"
                  value={String(products.length)}
                />
                <StatCard
                  icon={<ShoppingBag size={18} />}
                  label="Collections"
                  value={String(collections.length)}
                />
                <StatCard
                  icon={<ShoppingCart size={18} />}
                  label="Total Orders"
                  value={String(orders.length)}
                />
                <StatCard
                  icon={<IndianRupee size={18} />}
                  label="Revenue"
                  value={`₹${totalRevenue.toLocaleString("en-IN")}`}
                />
                <StatCard
                  icon={<Eye size={18} />}
                  label="Visits"
                  value={String(visitCount)}
                />
              </div>

              {/* Order quick stats */}
              <div className="grid grid-cols-3 gap-4">
                <MiniStat
                  label="Pending"
                  value={pendingOrders}
                  color="text-amber-600"
                />
                <MiniStat
                  label="Shipped"
                  value={shippedOrders}
                  color="text-blue-600"
                />
                <MiniStat
                  label="Delivered"
                  value={deliveredOrders}
                  color="text-green-600"
                />
              </div>

              {/* Recent orders */}
              <Card className="border-border/60">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <TrendingUp size={14} className="text-primary" />
                    Recent Orders
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  {recentOrders.length === 0 ? (
                    <div
                      className="px-6 py-8 text-center text-sm text-muted-foreground"
                      data-ocid="orders.empty_state"
                    >
                      No orders yet
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-xs">Order ID</TableHead>
                          <TableHead className="text-xs">Customer</TableHead>
                          <TableHead className="text-xs">Items</TableHead>
                          <TableHead className="text-xs">Total</TableHead>
                          <TableHead className="text-xs">Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {recentOrders.map((order, i) => (
                          <TableRow
                            key={String(order.id)}
                            data-ocid={`orders.row.${i + 1}`}
                          >
                            <TableCell className="text-xs font-mono text-muted-foreground">
                              #{String(order.id).slice(-6)}
                            </TableCell>
                            <TableCell className="text-xs font-medium">
                              {order.customerName}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {order.items.length} item(s)
                            </TableCell>
                            <TableCell className="text-xs">
                              ₹
                              {Number(order.totalAmount).toLocaleString(
                                "en-IN",
                              )}
                            </TableCell>
                            <TableCell>
                              <StatusBadge status={order.status} />
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {/* ── Products Tab ── */}
          {activeTab === "products" && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <Button
                  onClick={openAddProduct}
                  size="sm"
                  className="gap-1.5 rounded-none"
                  data-ocid="products.primary_button"
                >
                  <Plus size={14} /> Add Product
                </Button>
              </div>
              <Card className="border-border/60">
                <CardContent className="p-0">
                  {products.length === 0 ? (
                    <div
                      className="py-10 text-center text-sm text-muted-foreground"
                      data-ocid="products.empty_state"
                    >
                      No products yet. Add your first product!
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-xs">Name</TableHead>
                          <TableHead className="text-xs">Category</TableHead>
                          <TableHead className="text-xs">Price</TableHead>
                          <TableHead className="text-xs">Rating</TableHead>
                          <TableHead className="text-xs">New</TableHead>
                          <TableHead className="text-xs w-20">
                            Actions
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {products.map((p, i) => (
                          <TableRow
                            key={p.id}
                            data-ocid={`products.row.${i + 1}`}
                          >
                            <TableCell className="text-sm font-medium">
                              {p.name}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {p.category}
                            </TableCell>
                            <TableCell className="text-xs">
                              ₹{Number(p.price).toLocaleString("en-IN")}
                            </TableCell>
                            <TableCell>
                              <StarRating rating={p.rating} />
                            </TableCell>
                            <TableCell>
                              {p.isNewArrival && (
                                <Badge
                                  variant="secondary"
                                  className="text-[10px] px-1.5 py-0"
                                >
                                  New
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-1">
                                <button
                                  type="button"
                                  onClick={() => openEditProduct(p)}
                                  className="p-1.5 rounded hover:bg-muted transition-colors"
                                  aria-label="Edit product"
                                  data-ocid={`products.edit_button.${i + 1}`}
                                >
                                  <Pencil
                                    size={12}
                                    className="text-muted-foreground"
                                  />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteProductId(p.id)}
                                  className="p-1.5 rounded hover:bg-destructive/10 transition-colors"
                                  aria-label="Delete product"
                                  data-ocid={`products.delete_button.${i + 1}`}
                                >
                                  <Trash2
                                    size={12}
                                    className="text-destructive"
                                  />
                                </button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {/* ── Collections Tab ── */}
          {activeTab === "collections" && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <Button
                  onClick={openAddCollection}
                  size="sm"
                  className="gap-1.5 rounded-none"
                  data-ocid="collections.primary_button"
                >
                  <Plus size={14} /> Add Collection
                </Button>
              </div>
              <Card className="border-border/60">
                <CardContent className="p-0">
                  {collections.length === 0 ? (
                    <div
                      className="py-10 text-center text-sm text-muted-foreground"
                      data-ocid="collections.empty_state"
                    >
                      No collections yet.
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-xs">ID</TableHead>
                          <TableHead className="text-xs">Name</TableHead>
                          <TableHead className="text-xs">Tagline</TableHead>
                          <TableHead className="text-xs">Price Range</TableHead>
                          <TableHead className="text-xs w-20">
                            Actions
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {collections.map((col, i) => (
                          <TableRow
                            key={col.id}
                            data-ocid={`collections.row.${i + 1}`}
                          >
                            <TableCell className="text-xs font-mono text-muted-foreground">
                              {col.id}
                            </TableCell>
                            <TableCell className="text-sm font-medium">
                              {col.name}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {col.tagline}
                            </TableCell>
                            <TableCell className="text-xs">
                              {col.priceRange}
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-1">
                                <button
                                  type="button"
                                  onClick={() => openEditCollection(col)}
                                  className="p-1.5 rounded hover:bg-muted transition-colors"
                                  aria-label="Edit collection"
                                  data-ocid={`collections.edit_button.${i + 1}`}
                                >
                                  <Pencil
                                    size={12}
                                    className="text-muted-foreground"
                                  />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteCollectionId(col.id)}
                                  className="p-1.5 rounded hover:bg-destructive/10 transition-colors"
                                  aria-label="Delete collection"
                                  data-ocid={`collections.delete_button.${i + 1}`}
                                >
                                  <Trash2
                                    size={12}
                                    className="text-destructive"
                                  />
                                </button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {/* ── Orders Tab ── */}
          {activeTab === "orders" && (
            <Card className="border-border/60">
              <CardContent className="p-0">
                {orders.length === 0 ? (
                  <div
                    className="py-12 text-center"
                    data-ocid="orders.empty_state"
                  >
                    <Users
                      size={32}
                      className="mx-auto mb-3 text-muted-foreground/40"
                    />
                    <p className="text-sm text-muted-foreground">
                      No orders yet
                    </p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-xs">Order ID</TableHead>
                        <TableHead className="text-xs">Customer</TableHead>
                        <TableHead className="text-xs">Email</TableHead>
                        <TableHead className="text-xs">Items</TableHead>
                        <TableHead className="text-xs">Total</TableHead>
                        <TableHead className="text-xs">Date</TableHead>
                        <TableHead className="text-xs">Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {orders.map((order, i) => (
                        <TableRow
                          key={String(order.id)}
                          data-ocid={`orders.item.${i + 1}`}
                        >
                          <TableCell className="text-xs font-mono text-muted-foreground">
                            #{String(order.id).slice(-6)}
                          </TableCell>
                          <TableCell className="text-xs font-medium">
                            {order.customerName}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {order.customerEmail}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground max-w-[160px] truncate">
                            {order.items.map((it) => it.productName).join(", ")}
                          </TableCell>
                          <TableCell className="text-xs">
                            ₹{Number(order.totalAmount).toLocaleString("en-IN")}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {new Date(
                              Number(order.createdAt) / 1_000_000,
                            ).toLocaleDateString("en-IN")}
                          </TableCell>
                          <TableCell>
                            <Select
                              value={order.status}
                              onValueChange={(val) =>
                                handleUpdateOrderStatus(order.id, val)
                              }
                              disabled={updatingOrderId === order.id}
                            >
                              <SelectTrigger
                                className="h-7 text-xs w-28 rounded"
                                data-ocid={`orders.select.${i + 1}`}
                              >
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="pending" className="text-xs">
                                  Pending
                                </SelectItem>
                                <SelectItem value="shipped" className="text-xs">
                                  Shipped
                                </SelectItem>
                                <SelectItem
                                  value="delivered"
                                  className="text-xs"
                                >
                                  Delivered
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </main>

      {/* ── Product Dialog ── */}
      <Dialog open={productDialogOpen} onOpenChange={setProductDialogOpen}>
        <DialogContent className="sm:max-w-md" data-ocid="products.dialog">
          <DialogHeader>
            <DialogTitle className="font-display">
              {editingProduct ? "Edit Product" : "Add Product"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Product Name</Label>
              <Input
                value={productForm.name}
                onChange={(e) =>
                  setProductForm((f) => ({ ...f, name: e.target.value }))
                }
                placeholder="e.g. Embroidered Kurta Set"
                className="rounded-none text-sm"
                data-ocid="products.input"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Category</Label>
              <Select
                value={productForm.category}
                onValueChange={(val) =>
                  setProductForm((f) => ({ ...f, category: val }))
                }
              >
                <SelectTrigger
                  className="rounded-none text-sm"
                  data-ocid="products.select"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Her">Her</SelectItem>
                  <SelectItem value="Him">Him</SelectItem>
                  <SelectItem value="Accessories">Accessories</SelectItem>
                  <SelectItem value="Women">Women</SelectItem>
                  <SelectItem value="Men">Men</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Price (₹)</Label>
              <Input
                type="number"
                value={productForm.price}
                onChange={(e) =>
                  setProductForm((f) => ({ ...f, price: e.target.value }))
                }
                placeholder="e.g. 2499"
                className="rounded-none text-sm"
                data-ocid="products.input"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Rating (1–5)</Label>
              <Select
                value={productForm.rating}
                onValueChange={(val) =>
                  setProductForm((f) => ({ ...f, rating: val }))
                }
              >
                <SelectTrigger
                  className="rounded-none text-sm"
                  data-ocid="products.select"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[1, 2, 3, 4, 5].map((r) => (
                    <SelectItem key={r} value={String(r)}>
                      {r} Star{r > 1 ? "s" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="newArrival"
                checked={productForm.isNewArrival}
                onCheckedChange={(checked) =>
                  setProductForm((f) => ({ ...f, isNewArrival: !!checked }))
                }
                data-ocid="products.checkbox"
              />
              <Label htmlFor="newArrival" className="text-xs cursor-pointer">
                Mark as New Arrival
              </Label>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setProductDialogOpen(false)}
              className="rounded-none"
              data-ocid="products.cancel_button"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveProduct}
              disabled={savingProduct}
              className="rounded-none"
              data-ocid="products.save_button"
            >
              {savingProduct && (
                <Loader2 size={14} className="mr-2 animate-spin" />
              )}
              {editingProduct ? "Update" : "Add"} Product
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Delete Product Confirm ── */}
      <Dialog
        open={!!deleteProductId}
        onOpenChange={() => setDeleteProductId(null)}
      >
        <DialogContent className="sm:max-w-sm" data-ocid="products.modal">
          <DialogHeader>
            <DialogTitle className="font-display">Delete Product?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            This action cannot be undone.
          </p>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteProductId(null)}
              className="rounded-none"
              data-ocid="products.cancel_button"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() =>
                deleteProductId && handleDeleteProduct(deleteProductId)
              }
              className="rounded-none"
              data-ocid="products.delete_button"
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Collection Dialog ── */}
      <Dialog
        open={collectionDialogOpen}
        onOpenChange={setCollectionDialogOpen}
      >
        <DialogContent className="sm:max-w-md" data-ocid="collections.dialog">
          <DialogHeader>
            <DialogTitle className="font-display">
              {editingCollection ? "Edit Collection" : "Add Collection"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {!editingCollection && (
              <div className="space-y-1.5">
                <Label className="text-xs">ID (slug)</Label>
                <Input
                  value={collectionForm.id}
                  onChange={(e) =>
                    setCollectionForm((f) => ({ ...f, id: e.target.value }))
                  }
                  placeholder="e.g. summer-2025"
                  className="rounded-none text-sm"
                  data-ocid="collections.input"
                />
              </div>
            )}
            <div className="space-y-1.5">
              <Label className="text-xs">Name</Label>
              <Input
                value={collectionForm.name}
                onChange={(e) =>
                  setCollectionForm((f) => ({ ...f, name: e.target.value }))
                }
                placeholder="e.g. Summer Collection"
                className="rounded-none text-sm"
                data-ocid="collections.input"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Tagline</Label>
              <Input
                value={collectionForm.tagline}
                onChange={(e) =>
                  setCollectionForm((f) => ({ ...f, tagline: e.target.value }))
                }
                placeholder="e.g. Bright. Breezy. Beautiful."
                className="rounded-none text-sm"
                data-ocid="collections.input"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Price Range</Label>
              <Input
                value={collectionForm.priceRange}
                onChange={(e) =>
                  setCollectionForm((f) => ({
                    ...f,
                    priceRange: e.target.value,
                  }))
                }
                placeholder="e.g. ₹999 – ₹4,999"
                className="rounded-none text-sm"
                data-ocid="collections.input"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setCollectionDialogOpen(false)}
              className="rounded-none"
              data-ocid="collections.cancel_button"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveCollection}
              disabled={savingCollection}
              className="rounded-none"
              data-ocid="collections.save_button"
            >
              {savingCollection && (
                <Loader2 size={14} className="mr-2 animate-spin" />
              )}
              {editingCollection ? "Update" : "Add"} Collection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Delete Collection Confirm ── */}
      <Dialog
        open={!!deleteCollectionId}
        onOpenChange={() => setDeleteCollectionId(null)}
      >
        <DialogContent className="sm:max-w-sm" data-ocid="collections.modal">
          <DialogHeader>
            <DialogTitle className="font-display">
              Delete Collection?
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            This action cannot be undone.
          </p>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteCollectionId(null)}
              className="rounded-none"
              data-ocid="collections.cancel_button"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() =>
                deleteCollectionId && handleDeleteCollection(deleteCollectionId)
              }
              className="rounded-none"
              data-ocid="collections.delete_button"
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ── Helper sub-components ─────────────────────────────────────────────────────
function StatCard({
  icon,
  label,
  value,
}: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <Card className="border-border/60">
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-2">
          <div className="p-1.5 rounded bg-primary/10 text-primary">{icon}</div>
        </div>
        <p className="text-2xl font-bold font-display text-foreground">
          {value}
        </p>
        <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
      </CardContent>
    </Card>
  );
}

function MiniStat({
  label,
  value,
  color,
}: { label: string; value: number; color: string }) {
  return (
    <Card className="border-border/60">
      <CardContent className="p-4 flex items-center gap-3">
        <span className={`text-2xl font-bold font-display ${color}`}>
          {value}
        </span>
        <span className="text-xs text-muted-foreground">{label}</span>
      </CardContent>
    </Card>
  );
}
