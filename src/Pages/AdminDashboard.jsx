import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  Edit3,
  Eye,
  FileEdit,
  Flower2,
  FolderKanban,
  IndianRupee,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  MessageSquare,
  Navigation,
  Package,
  Plus,
  RefreshCw,
  Save,
  Settings,
  ShoppingBag,
  Sparkles,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { formatAdminIdentity, useAuth } from '../Context/AuthContext';
import { useStore } from '../Context/StoreContext';
import { useToast } from '../Context/ToastContext';
import {
  ATELIER_IMAGE_GALLERY,
  BRAND_IMAGES,
  CATEGORIES as STATIC_CATEGORIES,
  DEFAULT_SITE_CONTENT,
  PRODUCTS as STATIC_PRODUCTS,
  formatINR,
  resolveFloralImage,
} from '../Data/products';
import {
  DEFAULT_SHOP_SETTINGS,
  clearDocsInBatches,
  createAdminOrderInFirestore,
  deleteCategoryFromFirestore,
  deleteInquiryFromFirestore,
  deleteOrderFromFirestore,
  deleteProductFromFirestore,
  fetchAdminDashboardData,
  saveCategoryInFirestore,
  saveProductInFirestore,
  saveShopSettings,
  saveSiteContentInFirestore,
  syncAllStarterDataToFirestore,
  updateInquiryStatus,
  updateOrderStatusSecurely,
} from '../Firebase/services';
import {
  calculateHaversineKm,
  geocodeAddressQuery,
  isValidCoordinate,
  parseGoogleMapsCoords,
} from '../Utils/distance';
import SalesCharts from '../Components/admin/SalesCharts';
import { usePageTitle } from '../Components/PageMeta';

const TABS = [
  { id: 'overview', label: 'Overview & Analytics', icon: LayoutDashboard },
  { id: 'categories', label: 'Categories', icon: FolderKanban },
  { id: 'products', label: 'Products', icon: Flower2 },
  { id: 'cms', label: 'Website Content', icon: FileEdit },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'inquiries', label: 'Inquiries', icon: MessageSquare },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'settings', label: 'Shop Location', icon: Settings },
];

const ORDER_STATUSES = [
  'Pending',
  'Accepted',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
  'Rejected',
];

const INQUIRY_STATUSES = ['New', 'In Progress', 'Resolved'];

function formatTimestamp(ts) {
  if (!ts) return '—';
  const d =
    typeof ts.toDate === 'function'
      ? ts.toDate()
      : ts.seconds
        ? new Date(ts.seconds * 1000)
        : new Date(ts);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function AdminDashboard({ branchOverride = null }) {
  const {
    adminUser,
    adminProfile,
    adminBranch,
    saveBranchAdminCredential,
    logoutAdmin,
    isFirebaseConfigured,
  } = useAuth();
  const activeBranch =
    branchOverride === 'goa' || branchOverride === 'sangli'
      ? branchOverride
      : adminProfile?.branch === 'goa' || adminProfile?.branch === 'sangli'
        ? adminProfile.branch
        : 'all';
  const isMasterView = activeBranch === 'all';
  const branchLabel =
    activeBranch === 'goa' ? 'Goa' : activeBranch === 'sangli' ? 'Sangli' : 'Main';

  usePageTitle(
    isMasterView ? 'Admin Dashboard' : `${branchLabel} Admin Dashboard`,
    `ART SWARAJ FLOWERS ${branchLabel} administration, orders, inquiries, and branch settings.`
  );
  const { refreshStore } = useStore();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [syncingAll, setSyncingAll] = useState(false);
  const autoSyncedRef = useRef(false);

  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [users, setUsers] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [branchAdmins, setBranchAdmins] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [adminCategoryFilter, setAdminCategoryFilter] = useState('All');

  // Create Branch Order Modal + Clear Controls
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [orderSaving, setOrderSaving] = useState(false);
  const [clearingOrders, setClearingOrders] = useState(false);
  const [clearingInquiries, setClearingInquiries] = useState(false);
  const [orderDistanceInfo, setOrderDistanceInfo] = useState(null);
  const [checkingOrderDist, setCheckingOrderDist] = useState(false);
  const [orderForm, setOrderForm] = useState({
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    city: 'Sangli',
    address: '',
    pincode: '',
    isPickup: false,
    productId: '',
    quantity: 1,
    giftNote: '',
    paymentStatus: 'Pending',
    orderStatus: 'Pending',
  });

  // Branch Admin Credentials Form (Firebase Auth)
  const [credForms, setCredForms] = useState({
    sangli: { username: '', currentPassword: '', newPassword: '' },
    goa: { username: '', currentPassword: '', newPassword: '' },
  });
  const [savingCredBranch, setSavingCredBranch] = useState('');

  // Product Form Modal
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [productSaving, setProductSaving] = useState(false);
  const [productForm, setProductForm] = useState({
    name: '',
    category: STATIC_CATEGORIES[0].name,
    price: '',
    discountPrice: '',
    stock: '15',
    stemsCount: '20 Luxury Stems',
    vaseLife: '7–10 Days Fresh',
    imageUrl: '',
    description: '',
    isFeatured: false,
    isNewArrival: false,
    isActive: true,
  });

  // Category Form Modal
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [catImageFile, setCatImageFile] = useState(null);
  const [catSaving, setCatSaving] = useState(false);
  const [categoryForm, setCategoryForm] = useState({
    name: '',
    tagline: '',
    description: '',
    imageUrl: '',
    order: '1',
    isActive: true,
  });

  // Website CMS Form
  const [cmsForm, setCmsForm] = useState({ ...DEFAULT_SITE_CONTENT });
  const [savingCms, setSavingCms] = useState(false);

  // Shop Settings Form
  const [settingsForm, setSettingsForm] = useState({
    shopName: DEFAULT_SHOP_SETTINGS.shopName,
    sangliAddress: DEFAULT_SHOP_SETTINGS.sangliAddress,
    shopAddress: DEFAULT_SHOP_SETTINGS.shopAddress,
    shopLatitude: String(DEFAULT_SHOP_SETTINGS.shopLatitude),
    shopLongitude: String(DEFAULT_SHOP_SETTINGS.shopLongitude),
    deliveryRadiusKm: String(DEFAULT_SHOP_SETTINGS.deliveryRadiusKm),
  });
  const [goaMapsInput, setGoaMapsInput] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);

  const loadDashboard = useCallback(async () => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      let data = await fetchAdminDashboardData();

      // Auto-sync starter categories, products & website CMS into Firestore on first admin load
      if (
        !autoSyncedRef.current &&
        ((data.products || []).length === 0 ||
          (data.categories || []).length === 0 ||
          !data.siteContent)
      ) {
        autoSyncedRef.current = true;
        await syncAllStarterDataToFirestore({
          staticProducts: STATIC_PRODUCTS,
          staticCategories: STATIC_CATEGORIES,
          defaultSiteContent: DEFAULT_SITE_CONTENT,
        });
        data = await fetchAdminDashboardData();
        await refreshStore();
        showToast('All starter categories, products & website content synced to Firebase!');
      }

      setOrders(data.orders || []);
      setProducts(data.products || []);
      setCategories(data.categories || []);
      setUsers(data.users || []);
      setInquiries(data.inquiries || []);
      const adminsList = data.admins || [];
      setBranchAdmins(adminsList);
      const sangliAdm = adminsList.find((a) => a.branch === 'sangli');
      const goaAdm = adminsList.find((a) => a.branch === 'goa');
      setCredForms((prev) => ({
        sangli: {
          ...prev.sangli,
          username: sangliAdm
            ? formatAdminIdentity(sangliAdm.email, sangliAdm)
            : prev.sangli.username,
        },
        goa: {
          ...prev.goa,
          username: goaAdm ? formatAdminIdentity(goaAdm.email, goaAdm) : prev.goa.username,
        },
      }));

      if (data.siteContent) {
        setCmsForm({ ...DEFAULT_SITE_CONTENT, ...data.siteContent });
      }
      if (data.settings) {
        setSettingsForm({
          shopName: data.settings.shopName || 'ART SWARAJ FLOWERS',
          sangliAddress: data.settings.sangliAddress || '',
          shopAddress: data.settings.shopAddress || '',
          shopLatitude:
            data.settings.shopLatitude !== undefined ? String(data.settings.shopLatitude) : '',
          shopLongitude:
            data.settings.shopLongitude !== undefined ? String(data.settings.shopLongitude) : '',
          deliveryRadiusKm: String(data.settings.deliveryRadiusKm || 20),
        });
      }
    } catch (err) {
      showToast(err.message || 'Failed to load dashboard data from Firestore.', 'error');
    } finally {
      setLoading(false);
    }
  }, [isFirebaseConfigured, refreshStore, showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const getOrderBranch = useCallback((order) => {
    const cityVal = String(order.city || '').trim().toLowerCase();
    if (cityVal === 'goa') return 'goa';
    if (cityVal === 'sangli') return 'sangli';
    return String(order.deliveryAddress || '').toLowerCase().includes('goa') ? 'goa' : 'sangli';
  }, []);

  const getInquiryBranch = useCallback((inq) => {
    const bVal = String(inq.branch || '').trim().toLowerCase();
    if (bVal === 'goa' || bVal === 'sangli') return bVal;
    const combined = `${inq.topic || ''} ${inq.message || ''}`.toLowerCase();
    if (combined.includes('goa')) return 'goa';
    return 'sangli';
  }, []);

  const branchOrders = useMemo(
    () => (isMasterView ? orders : orders.filter((o) => getOrderBranch(o) === activeBranch)),
    [orders, isMasterView, activeBranch, getOrderBranch]
  );

  const branchInquiries = useMemo(
    () =>
      isMasterView
        ? inquiries
        : inquiries.filter((inq) => getInquiryBranch(inq) === activeBranch),
    [inquiries, isMasterView, activeBranch, getInquiryBranch]
  );

  const branchCategories = useMemo(
    () =>
      isMasterView
        ? categories
        : categories.filter((c) => !c.branch || c.branch === 'all' || c.branch === activeBranch),
    [categories, isMasterView, activeBranch]
  );

  const branchProducts = useMemo(
    () =>
      isMasterView
        ? products
        : products.filter((p) => !p.branch || p.branch === 'all' || p.branch === activeBranch),
    [products, isMasterView, activeBranch]
  );

  const metrics = useMemo(() => {
    const activeOrders = branchOrders.filter(
      (o) => o.orderStatus !== 'Cancelled' && o.orderStatus !== 'Rejected'
    );
    const totalRevenue = activeOrders.reduce((s, o) => s + Number(o.totalAmount || 0), 0);
    const totalOrders = branchOrders.length;
    const totalFlowersSold = activeOrders.reduce(
      (s, o) => s + (o.items || []).reduce((acc, it) => acc + Number(it.quantity || 0), 0),
      0
    );
    const totalProducts = branchProducts.length;
    const pendingPayments = activeOrders.filter((o) => o.paymentStatus === 'Pending').length;
    const completedPayments = activeOrders.filter((o) => o.paymentStatus === 'Paid').length;
    const inquiriesCount = branchInquiries.length;

    return {
      totalRevenue,
      totalOrders,
      totalFlowersSold,
      totalProducts,
      pendingPayments,
      completedPayments,
      inquiriesCount,
    };
  }, [branchOrders, branchProducts, branchInquiries]);

  const customerRows = useMemo(() => {
    return users
      .map((u) => {
        const custOrders = branchOrders.filter((o) => o.customerId === u.uid);
        const totalSpend = custOrders
          .filter((o) => o.orderStatus !== 'Cancelled' && o.orderStatus !== 'Rejected')
          .reduce((s, o) => s + Number(o.totalAmount || 0), 0);
        return {
          ...u,
          totalOrders: custOrders.length,
          totalSpend,
        };
      })
      .filter((c) => isMasterView || c.totalOrders > 0 || c.branch === activeBranch);
  }, [users, branchOrders, isMasterView, activeBranch]);

  const filteredAdminProducts = useMemo(() => {
    if (adminCategoryFilter === 'All') return branchProducts;
    return branchProducts.filter(
      (p) => (p.category || '').toLowerCase() === adminCategoryFilter.toLowerCase()
    );
  }, [branchProducts, adminCategoryFilter]);

  const availableCategoryNames = useMemo(() => {
    const list = branchCategories.length ? branchCategories : STATIC_CATEGORIES;
    return list.map((c) => c.name);
  }, [branchCategories]);

  const handleSyncAllStarterData = async () => {
    setSyncingAll(true);
    try {
      await syncAllStarterDataToFirestore({
        staticProducts: STATIC_PRODUCTS,
        staticCategories: STATIC_CATEGORIES,
        defaultSiteContent: DEFAULT_SITE_CONTENT,
      });
      showToast('Synced all categories, 16 products & website content to Firebase!');
      await Promise.all([loadDashboard(), refreshStore()]);
    } catch (err) {
      showToast(err.message || 'Failed to sync starter catalog.', 'error');
    } finally {
      setSyncingAll(false);
    }
  };

  // Category CRUD
  const openAddCategoryModal = () => {
    setEditingCategory(null);
    setCatImageFile(null);
    setCategoryForm({
      name: '',
      tagline: '',
      description: '',
      imageUrl: '',
      order: String(categories.length + 1),
      isActive: true,
    });
    setCategoryModalOpen(true);
  };

  const openEditCategoryModal = (cat) => {
    setEditingCategory(cat);
    setCatImageFile(null);
    setCategoryForm({
      name: cat.name || '',
      tagline: cat.tagline || '',
      description: cat.description || '',
      imageUrl: cat.imageUrl || cat.image || '',
      order: String(cat.order ?? 1),
      isActive: cat.isActive !== false,
    });
    setCategoryModalOpen(true);
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    if (!categoryForm.name.trim()) {
      showToast('Category name is required.', 'error');
      return;
    }
    setCatSaving(true);
    try {
      await saveCategoryInFirestore(
        {
          id: editingCategory?.id,
          ...categoryForm,
          branch: editingCategory?.branch || activeBranch,
        },
        catImageFile
      );
      showToast(editingCategory ? 'Category updated in Firebase.' : 'New category added.');
      setCategoryModalOpen(false);
      await Promise.all([loadDashboard(), refreshStore()]);
    } catch (err) {
      showToast(err.message || 'Could not save category.', 'error');
    } finally {
      setCatSaving(false);
    }
  };

  const handleDeleteCategory = async (cat) => {
    if (!window.confirm(`Delete category "${cat.name}" from Firestore?`)) return;
    try {
      await deleteCategoryFromFirestore(cat.id);
      showToast(`Deleted category "${cat.name}".`, 'info');
      await Promise.all([loadDashboard(), refreshStore()]);
    } catch (err) {
      showToast(err.message || 'Could not delete category.', 'error');
    }
  };

  // Product CRUD
  const openAddProductModal = () => {
    setEditingProduct(null);
    setImageFile(null);
    setProductForm({
      name: '',
      category: availableCategoryNames[0] || STATIC_CATEGORIES[0].name,
      price: '',
      discountPrice: '',
      stock: '15',
      stemsCount: '20 Luxury Stems',
      vaseLife: '7–10 Days Fresh',
      imageUrl: '',
      description: '',
      isFeatured: false,
      isNewArrival: false,
      isActive: true,
    });
    setProductModalOpen(true);
  };

  const openEditProductModal = (prod) => {
    setEditingProduct(prod);
    setImageFile(null);
    setProductForm({
      name: prod.name || '',
      category: prod.category || availableCategoryNames[0] || STATIC_CATEGORIES[0].name,
      price: String(prod.price || ''),
      discountPrice: String(prod.discountPrice || prod.price || ''),
      stock: String(prod.stock ?? 0),
      stemsCount: prod.stemsCount || '20 Luxury Stems',
      vaseLife: prod.vaseLife || '7–10 Days Fresh',
      imageUrl: prod.imageUrl || prod.image || '',
      description: prod.description || '',
      isFeatured: Boolean(prod.isFeatured || prod.isBestSeller),
      isNewArrival: Boolean(prod.isNewArrival),
      isActive: prod.isActive !== false,
    });
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!productForm.name.trim() || !productForm.price) {
      showToast('Product name and price are required.', 'error');
      return;
    }
    setProductSaving(true);
    try {
      await saveProductInFirestore(
        {
          id: editingProduct?.id,
          ...productForm,
          branch: editingProduct?.branch || activeBranch,
          soldCount: editingProduct?.soldCount || 0,
        },
        imageFile
      );
      showToast(editingProduct ? 'Flower updated cleanly.' : 'New flower added to catalog.');
      setProductModalOpen(false);
      await Promise.all([loadDashboard(), refreshStore()]);
    } catch (err) {
      showToast(err.message || 'Failed to save product.', 'error');
    } finally {
      setProductSaving(false);
    }
  };

  const handleDeleteProduct = async (prod) => {
    if (!window.confirm(`Delete "${prod.name}" from Firestore catalog?`)) return;
    try {
      await deleteProductFromFirestore(prod.id);
      showToast(`Deleted "${prod.name}".`, 'info');
      await Promise.all([loadDashboard(), refreshStore()]);
    } catch (err) {
      showToast(err.message || 'Could not delete product.', 'error');
    }
  };

  // Website CMS save
  const handleSaveCms = async (e) => {
    e.preventDefault();
    setSavingCms(true);
    try {
      await saveSiteContentInFirestore(cmsForm);
      showToast('Website content updated live across storefront!');
      await refreshStore();
    } catch (err) {
      showToast(err.message || 'Failed to save website content.', 'error');
    } finally {
      setSavingCms(false);
    }
  };

  const handleOrderStatusChange = async (orderId, nextStatus) => {
    try {
      await updateOrderStatusSecurely(orderId, nextStatus);
      showToast(`Order #${orderId} updated to ${nextStatus}.`);
      await Promise.all([loadDashboard(), refreshStore()]);
    } catch (err) {
      showToast(err.message || 'Failed to update order status.', 'error');
    }
  };

  const handleInquiryStatusChange = async (inquiryId, status) => {
    try {
      await updateInquiryStatus(inquiryId, status);
      showToast(`Inquiry updated to ${status}.`);
      await loadDashboard();
    } catch (err) {
      showToast(err.message || 'Failed to update inquiry status.', 'error');
    }
  };

  const handleDeleteInquiry = async (inquiryId) => {
    if (!window.confirm('Delete this customer inquiry?')) return;
    try {
      await deleteInquiryFromFirestore(inquiryId);
      showToast('Inquiry deleted.');
      await loadDashboard();
    } catch (err) {
      showToast(err.message || 'Failed to delete inquiry.', 'error');
    }
  };

  const handleClearBranchInquiries = async () => {
    if (branchInquiries.length === 0) return;
    const scopeText = isMasterView ? 'ALL' : branchLabel;
    if (
      !window.confirm(
        `Remove all ${branchInquiries.length} ${scopeText} inquiries from Firebase? This cannot be undone.`
      )
    ) {
      return;
    }
    setClearingInquiries(true);
    try {
      await clearDocsInBatches(
        'inquiries',
        branchInquiries.map((inq) => inq.id)
      );
      showToast(`Removed all ${scopeText} inquiries.`);
      await loadDashboard();
    } catch (err) {
      showToast(err.message || 'Could not clear inquiries. Check Firestore rules.', 'error');
    } finally {
      setClearingInquiries(false);
    }
  };

  const handleDeleteOrder = async (orderId) => {
    if (!window.confirm(`Delete order #${orderId.slice(0, 8)}?`)) return;
    try {
      await deleteOrderFromFirestore(orderId);
      showToast('Order removed.');
      await loadDashboard();
    } catch (err) {
      showToast(err.message || 'Could not delete order. Publish updated Firestore rules.', 'error');
    }
  };

  const handleClearBranchOrders = async () => {
    if (branchOrders.length === 0) return;
    const scopeText = isMasterView ? 'ALL' : branchLabel;
    if (
      !window.confirm(
        `Remove all ${branchOrders.length} previous ${scopeText} orders from Firebase? This cannot be undone.`
      )
    ) {
      return;
    }
    setClearingOrders(true);
    try {
      await clearDocsInBatches(
        'orders',
        branchOrders.map((o) => o.id)
      );
      showToast(`All ${scopeText} orders removed cleanly!`);
      await loadDashboard();
    } catch (err) {
      showToast(err.message || 'Could not clear orders. Publish updated Firestore rules.', 'error');
    } finally {
      setClearingOrders(false);
    }
  };

  const openCreateOrderModal = () => {
    const defaultCity = activeBranch === 'goa' ? 'Goa' : 'Sangli';
    const firstProd = branchProducts[0] || STATIC_PRODUCTS[0];
    setOrderDistanceInfo(null);
    setOrderForm({
      customerName: '',
      customerPhone: '',
      customerEmail: '',
      city: defaultCity,
      address: '',
      pincode: '',
      isPickup: false,
      productId: firstProd?.id || '',
      quantity: 1,
      giftNote: '',
      paymentStatus: 'Pending',
      orderStatus: 'Pending',
    });
    setOrderModalOpen(true);
  };

  const handleCheckGoaOrderDistance = async () => {
    if (!orderForm.address.trim() && !orderForm.pincode.trim()) {
      showToast('Enter Goa delivery address or pincode first.', 'error');
      return null;
    }
    const shopLat = Number(settingsForm.shopLatitude || DEFAULT_SHOP_SETTINGS.shopLatitude);
    const shopLng = Number(settingsForm.shopLongitude || DEFAULT_SHOP_SETTINGS.shopLongitude);
    const maxKm = Number(settingsForm.deliveryRadiusKm || DEFAULT_SHOP_SETTINGS.deliveryRadiusKm);
    if (!isValidCoordinate(shopLat, shopLng)) {
      showToast('Goa shop coordinates are not configured.', 'error');
      return null;
    }

    setCheckingOrderDist(true);
    try {
      const q = [orderForm.address, 'Goa', orderForm.pincode, 'India'].filter(Boolean).join(', ');
      const found = await geocodeAddressQuery(q);
      if (!found) {
        showToast('Could not detect Goa address coordinates. Try adding area/pincode.', 'info');
        return null;
      }
      const km = calculateHaversineKm(shopLat, shopLng, found.lat, found.lng);
      const info = { distanceKm: km, withinRadius: km <= maxKm, label: found.label };
      setOrderDistanceInfo(info);
      showToast(
        info.withinRadius
          ? `Goa delivery available (${km} KM from Goa shop).`
          : `Outside ${maxKm} KM Goa radius (${km} KM away) — switch to Shop Pickup or verify address.`,
        info.withinRadius ? 'success' : 'error'
      );
      return info;
    } finally {
      setCheckingOrderDist(false);
    }
  };

  const handleCreateDashboardOrder = async (e) => {
    e.preventDefault();
    const targetCity =
      activeBranch === 'sangli'
        ? 'Sangli'
        : activeBranch === 'goa'
          ? 'Goa'
          : orderForm.city || 'Sangli';

    if (!orderForm.customerName.trim() || !orderForm.customerPhone.trim()) {
      showToast('Customer name and phone number are required.', 'error');
      return;
    }
    if (!orderForm.isPickup && !orderForm.address.trim()) {
      showToast(`Enter ${targetCity} delivery address (or select Shop Pickup).`, 'error');
      return;
    }

    const catalog = branchProducts.length ? branchProducts : STATIC_PRODUCTS;
    const chosenProd = catalog.find((p) => p.id === orderForm.productId) || catalog[0];
    if (!chosenProd) {
      showToast('Select a flower product first.', 'error');
      return;
    }

    let distanceKm = 0;
    if (targetCity === 'Goa' && !orderForm.isPickup && orderDistanceInfo?.distanceKm) {
      distanceKm = orderDistanceInfo.distanceKm;
      if (!orderDistanceInfo.withinRadius) {
        showToast('Customer address is outside 20 KM Goa delivery radius. Use Shop Pickup instead.', 'error');
        return;
      }
    }

    setOrderSaving(true);
    try {
      const created = await createAdminOrderInFirestore({
        customerName: orderForm.customerName.trim(),
        customerPhone: orderForm.customerPhone.trim(),
        customerEmail: orderForm.customerEmail.trim(),
        city: targetCity,
        isPickup: orderForm.isPickup,
        deliveryAddress: orderForm.isPickup
          ? `${targetCity} Boutique Pickup${orderForm.address ? ` (${orderForm.address.trim()})` : ''}`
          : `${orderForm.address.trim()}, ${targetCity}${orderForm.pincode ? ` - ${orderForm.pincode.trim()}` : ''}`,
        deliverySlot: orderForm.isPickup ? 'In-Shop Pickup' : 'Same-Day Express',
        distanceKm,
        paymentStatus: orderForm.paymentStatus,
        orderStatus: orderForm.orderStatus,
        items: [
          {
            productId: chosenProd.id,
            name: chosenProd.name,
            category: chosenProd.category,
            imageUrl: chosenProd.imageUrl || chosenProd.image || '',
            unitPrice: Number(chosenProd.discountPrice || chosenProd.price || 0),
            quantity: Math.max(1, Number(orderForm.quantity || 1)),
            giftNote: orderForm.giftNote.trim(),
          },
        ],
      });
      showToast(`${targetCity} order #${created.orderId.slice(0, 8)} placed successfully!`);
      setOrderModalOpen(false);
      await loadDashboard();
    } catch (err) {
      showToast(err.message || 'Could not place order. Check Firestore rules.', 'error');
    } finally {
      setOrderSaving(false);
    }
  };

  const handleUseCurrentShopGps = () => {
    if (!navigator.geolocation) {
      showToast('Geolocation not supported in this browser.', 'error');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setSettingsForm((prev) => ({
          ...prev,
          shopLatitude: pos.coords.latitude.toFixed(6),
          shopLongitude: pos.coords.longitude.toFixed(6),
        }));
        showToast('Shop GPS coordinates captured.');
      },
      (err) => showToast(err.message || 'Could not get GPS coordinates.', 'error')
    );
  };

  const handleFindShopCoordsFromAddress = async () => {
    if (!settingsForm.shopAddress.trim() || settingsForm.shopAddress.trim().length < 4) {
      showToast('Please enter your Goa shop address first.', 'error');
      return;
    }
    const found = await geocodeAddressQuery(`${settingsForm.shopAddress.trim()}, Goa, India`);
    if (found) {
      setSettingsForm((prev) => ({
        ...prev,
        shopLatitude: Number(found.lat).toFixed(6),
        shopLongitude: Number(found.lng).toFixed(6),
      }));
      showToast('Goa shop coordinates found from address!');
    } else {
      showToast(
        'Could not locate exact street. Paste your Google Maps link or use Goa GPS.',
        'info'
      );
    }
  };

  const handleExtractGoaMapsLink = () => {
    const parsed = parseGoogleMapsCoords(goaMapsInput);
    if (!parsed) {
      showToast(
        'Paste a full Google Maps URL (with @lat,lng) or "15.2850, 73.9745" coordinates.',
        'error'
      );
      return;
    }
    setSettingsForm((prev) => ({
      ...prev,
      shopLatitude: parsed.lat.toFixed(6),
      shopLongitude: parsed.lng.toFixed(6),
    }));
    showToast('Exact Goa coordinates extracted from Google Maps link!');
  };

  const handleSaveShopSettings = async (e) => {
    e.preventDefault();
    if (activeBranch === 'sangli') {
      if (!settingsForm.sangliAddress.trim()) {
        showToast('Enter your Sangli boutique address.', 'error');
        return;
      }
    } else if (activeBranch === 'goa') {
      const lat = Number(settingsForm.shopLatitude);
      const lng = Number(settingsForm.shopLongitude);
      if (!settingsForm.shopAddress.trim() || !Number.isFinite(lat) || !Number.isFinite(lng)) {
        showToast(
          'Enter Goa shop address, latitude, and longitude to enable 20 KM delivery check for Goa.',
          'error'
        );
        return;
      }
    } else {
      const hasGoaCoords =
        settingsForm.shopLatitude !== '' || settingsForm.shopLongitude !== '';
      const lat = Number(settingsForm.shopLatitude);
      const lng = Number(settingsForm.shopLongitude);
      if (!settingsForm.sangliAddress.trim() && !settingsForm.shopAddress.trim()) {
        showToast('Enter at least one boutique address (Sangli or Goa).', 'error');
        return;
      }
      if (
        (settingsForm.shopAddress.trim() || hasGoaCoords) &&
        (!settingsForm.shopAddress.trim() || !Number.isFinite(lat) || !Number.isFinite(lng))
      ) {
        showToast(
          'Enter Goa shop address, latitude, and longitude to enable 20 KM delivery check for Goa.',
          'error'
        );
        return;
      }
    }

    setSavingSettings(true);
    try {
      await saveShopSettings({
        ...settingsForm,
        branch: activeBranch,
      });
      showToast(`${branchLabel} shop location settings saved to Firebase.`);
      await Promise.all([loadDashboard(), refreshStore()]);
    } catch (err) {
      showToast(err.message || 'Failed to save shop settings.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveBranchCredential = async (targetBranch) => {
    const formVal = credForms[targetBranch];
    if (!formVal.username.trim() || !formVal.newPassword || formVal.newPassword.length < 6) {
      showToast(
        `Enter a ${targetBranch === 'goa' ? 'Goa' : 'Sangli'} username/email and password (minimum 6 characters).`,
        'error'
      );
      return;
    }
    setSavingCredBranch(targetBranch);
    try {
      const res = await saveBranchAdminCredential({
        targetBranch,
        newUsernameOrEmail: formVal.username,
        newPassword: formVal.newPassword,
        currentPassword: formVal.currentPassword,
      });
      showToast(
        `${targetBranch === 'goa' ? 'Goa' : 'Sangli'} Dashboard credentials (${res.username}) saved in Firebase Authentication!`
      );
      setCredForms((prev) => ({
        ...prev,
        [targetBranch]: { ...prev[targetBranch], currentPassword: '', newPassword: '' },
      }));
      await loadDashboard();
    } catch (err) {
      showToast(err.message || 'Could not update branch credentials.', 'error');
    } finally {
      setSavingCredBranch('');
    }
  };

  const handleAdminLogout = async () => {
    await logoutAdmin();
    navigate(
      activeBranch === 'goa'
        ? '/admin/goa/login'
        : activeBranch === 'sangli'
          ? '/admin/sangli/login'
          : '/admin/login'
    );
  };

  const kpiCards = [
    { label: 'Total Revenue', value: formatINR(metrics.totalRevenue), icon: IndianRupee },
    { label: 'Total Orders', value: metrics.totalOrders, icon: ShoppingBag },
    { label: 'Total Flowers Sold', value: metrics.totalFlowersSold, icon: Flower2 },
    { label: 'Total Products', value: metrics.totalProducts, icon: Package },
    { label: 'Pending Payments', value: metrics.pendingPayments, icon: Clock },
    { label: 'Completed Payments', value: metrics.completedPayments, icon: CheckCircle2 },
    { label: 'Customer Inquiries', value: metrics.inquiriesCount, icon: MessageSquare },
  ];

  return (
    <div className="relative min-h-screen bg-[#FFF9F2]">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-18 bg-cover bg-center"
        style={{ backgroundImage: `url(${BRAND_IMAGES.heroMain})` }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-gradient-to-br from-[#FFF9F2]/92 via-[#F8DDE5]/65 to-white/92 backdrop-blur-[2px]"
      />

      <div className="relative z-10 flex min-h-screen">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:w-68 lg:flex-col border-r border-[#F0D6DF] bg-white/80 backdrop-blur-xl p-5">
          <Link to="/" className="flex items-center gap-2.5 pb-6 border-b border-[#F0D6DF]">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F8DDE5] text-[#D96C91]">
              <Flower2 className="h-5 w-5" />
            </span>
            <div className="leading-none">
              <p className="font-display text-lg font-semibold tracking-widest text-[#352A2A]">
                ART SWARAJ
              </p>
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#D96C91] font-semibold">
                {branchLabel} Admin Dashboard
              </p>
            </div>
          </Link>

          <nav className="mt-5 flex-1 space-y-1 overflow-y-auto pr-1">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex w-full items-center gap-3 rounded-2xl px-4 py-2.5 text-left text-sm font-medium transition-all cursor-pointer ${
                    active
                      ? 'bg-[#D96C91] text-white shadow-md shadow-[#D96C91]/20'
                      : 'text-[#352A2A] hover:bg-[#FFF9F2]'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active ? 'text-white' : 'text-[#D96C91]'}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="mt-4 border-t border-[#F0D6DF] pt-4 space-y-2">
            <p className="truncate text-xs text-[#6E5B5B] px-2">
              {formatAdminIdentity(adminUser?.email, adminProfile)}
            </p>
            <button
              type="button"
              onClick={handleAdminLogout}
              className="flex w-full items-center gap-2 rounded-2xl border border-[#F0D6DF] bg-white px-4 py-2.5 text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        {/* Mobile Sidebar Drawer */}
        <AnimatePresence>
          {mobileSidebarOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-[#352A2A]/45 backdrop-blur-xs lg:hidden"
              onClick={() => setMobileSidebarOpen(false)}
            >
              <motion.aside
                initial={{ x: -280 }}
                animate={{ x: 0 }}
                exit={{ x: -280 }}
                onClick={(e) => e.stopPropagation()}
                className="flex h-full w-72 flex-col bg-white p-5 shadow-2xl"
              >
                <div className="flex items-center justify-between border-b border-[#F0D6DF] pb-4">
                  <span className="font-display text-xl font-semibold text-[#352A2A]">
                    {branchLabel} Admin Menu
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileSidebarOpen(false)}
                    className="rounded-full p-2 text-[#6E5B5B]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <nav className="mt-5 flex-1 space-y-1.5 overflow-y-auto">
                  {TABS.map((tab) => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(tab.id);
                          setMobileSidebarOpen(false);
                        }}
                        className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium ${
                          active ? 'bg-[#D96C91] text-white' : 'text-[#352A2A]'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </nav>
                <button
                  type="button"
                  onClick={handleAdminLogout}
                  className="mt-4 flex items-center gap-2 rounded-2xl border border-[#F0D6DF] px-4 py-3 text-xs font-semibold text-red-600"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </button>
              </motion.aside>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Content */}
        <div className="flex-1 min-w-0">
          <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-2 border-b border-[#F0D6DF] bg-white/80 backdrop-blur-md px-4 py-3.5 sm:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                aria-label="Open admin sidebar"
                className="rounded-full border border-[#F0D6DF] bg-white p-2 text-[#352A2A] lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#352A2A]">
                    {TABS.find((t) => t.id === activeTab)?.label}
                  </h1>
                  <span className="rounded-full bg-[#F8DDE5] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#B84D72]">
                    {branchLabel} Branch
                  </span>
                </div>
                <p className="text-[11px] text-[#6E5B5B]">
                  {branchCategories.length} Categories &bull; {branchProducts.length} Products &bull;{' '}
                  {branchOrders.length} {branchLabel} Orders
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSyncAllStarterData}
                disabled={syncingAll}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#F0D6DF] bg-[#FFF9F2] px-3.5 py-2 text-xs font-semibold text-[#D96C91] hover:border-[#D96C91] cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  {syncingAll ? 'Syncing...' : 'Sync Starter Data'}
                </span>
              </button>
              <button
                type="button"
                onClick={loadDashboard}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#F0D6DF] bg-white px-3.5 py-2 text-xs font-semibold text-[#352A2A] hover:border-[#D96C91] cursor-pointer"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 text-[#D96C91] ${loading ? 'animate-spin' : ''}`}
                />
                <span className="hidden sm:inline">Refresh</span>
              </button>
              <Link
                to="/"
                className="rounded-full bg-[#352A2A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#D96C91] transition-colors"
              >
                View Store
              </Link>
            </div>
          </header>

          <main className="p-4 sm:p-8 space-y-8">
            {!isFirebaseConfigured && (
              <div className="rounded-3xl border border-amber-200 bg-amber-50/95 p-5 text-xs sm:text-sm text-amber-900 shadow-sm">
                Firebase environment variables are not configured. Connect your Firebase project in{' '}
                <code className="rounded bg-amber-100 px-1">.env</code> to load live orders,
                inventory, customers, and analytics.
              </div>
            )}

            {/* OVERVIEW & ANALYTICS */}
            {activeTab === 'overview' && (
              <motion.div
                key="overview"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-8"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {kpiCards.map((card, idx) => {
                    const Icon = card.icon;
                    return (
                      <motion.div
                        key={card.label}
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.04 }}
                        className="rounded-3xl border border-[#F0D6DF] bg-white/85 p-5 backdrop-blur-md shadow-sm hover:-translate-y-0.5 transition-transform"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#6E5B5B]">{card.label}</span>
                          <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#F8DDE5] text-[#D96C91]">
                            <Icon className="h-4.5 w-4.5" />
                          </span>
                        </div>
                        <p className="mt-3 font-display text-3xl font-bold text-[#352A2A]">
                          {card.value}
                        </p>
                      </motion.div>
                    );
                  })}
                </div>

                <SalesCharts orders={branchOrders} products={branchProducts} />
              </motion.div>
            )}

            {/* CATEGORIES MANAGEMENT */}
            {activeTab === 'categories' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-[#352A2A]">
                      {branchLabel} Categories ({branchCategories.length})
                    </h2>
                    <p className="text-xs text-[#6E5B5B]">
                      All categories stored in Firebase <code className="rounded bg-white px-1">categories/</code> — changes update Home, Shop, Navbar &amp; Footer.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openAddCategoryModal}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#D96C91] px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#B84D72] cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    Add New Category
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
                  {branchCategories.map((cat) => {
                    const countInCat = branchProducts.filter(
                      (p) => (p.category || '').toLowerCase() === (cat.name || '').toLowerCase()
                    ).length;
                    return (
                      <div
                        key={cat.id}
                        className="flex flex-col overflow-hidden rounded-3xl border border-[#F0D6DF] bg-white/90 shadow-sm"
                      >
                        <div className="relative h-40 sm:h-44 w-full shrink-0 overflow-hidden bg-[#FFF9F2]">
                          <img
                            src={resolveFloralImage(cat.imageUrl || cat.image, cat.name)}
                            alt={cat.name}
                            onError={(e) => {
                              e.currentTarget.src = resolveFloralImage('', cat.name);
                            }}
                            className="h-full w-full object-cover"
                          />
                          <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold text-[#352A2A]">
                            #{cat.order ?? 1} &bull; {countInCat} items
                          </span>
                          <span
                            className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                              cat.isActive !== false
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-gray-200 text-gray-700'
                            }`}
                          >
                            {cat.isActive !== false ? 'Active' : 'Hidden'}
                          </span>
                        </div>
                        <div className="flex flex-1 flex-col justify-between p-4">
                          <div>
                            <h3 className="font-display text-xl font-semibold text-[#352A2A]">
                              {cat.name}
                            </h3>
                            <p className="mt-1 text-xs text-[#6E5B5B] line-clamp-2">
                              {cat.tagline || cat.description}
                            </p>
                          </div>
                          <div className="mt-4 flex justify-end gap-2 border-t border-[#F0D6DF]/70 pt-3">
                            <button
                              type="button"
                              onClick={() => openEditCategoryModal(cat)}
                              className="inline-flex items-center gap-1 rounded-full border border-[#F0D6DF] bg-[#FFF9F2] px-3 py-1.5 text-xs font-semibold text-[#352A2A] cursor-pointer"
                            >
                              <Edit3 className="h-3.5 w-3.5 text-[#D96C91]" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCategory(cat)}
                              className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* PRODUCTS MANAGEMENT */}
            {activeTab === 'products' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-[#352A2A]">
                      {branchLabel} Floral Catalog ({filteredAdminProducts.length} / {branchProducts.length})
                    </h2>
                    <p className="text-xs text-[#6E5B5B]">
                      All products stored in Firebase <code className="rounded bg-white px-1">products/</code>.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openAddProductModal}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#D96C91] px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#B84D72] cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    Add New Flower
                  </button>
                </div>

                {/* Category filter pills inside Admin */}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setAdminCategoryFilter('All')}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                      adminCategoryFilter === 'All'
                        ? 'bg-[#D96C91] text-white'
                        : 'border border-[#F0D6DF] bg-white text-[#352A2A]'
                    }`}
                  >
                    All Categories
                  </button>
                  {availableCategoryNames.map((catName) => (
                    <button
                      key={catName}
                      type="button"
                      onClick={() => setAdminCategoryFilter(catName)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                        adminCategoryFilter === catName
                          ? 'bg-[#D96C91] text-white'
                          : 'border border-[#F0D6DF] bg-white text-[#352A2A]'
                      }`}
                    >
                      {catName}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredAdminProducts.map((prod) => (
                    <div
                      key={prod.id}
                      className="flex flex-col overflow-hidden rounded-3xl border border-[#F0D6DF] bg-white/90 p-4 shadow-sm"
                    >
                      <div className="flex gap-4">
                        <img
                          src={resolveFloralImage(prod.imageUrl || prod.image, prod.category)}
                          alt={prod.name}
                          onError={(e) => {
                            e.currentTarget.src = resolveFloralImage('', prod.category);
                          }}
                          className="h-24 w-20 shrink-0 rounded-2xl object-cover bg-[#FFF9F2]"
                        />
                        <div className="min-w-0 flex-1">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#D96C91]">
                            {prod.category}
                          </span>
                          <h3 className="font-display text-lg font-semibold text-[#352A2A] truncate">
                            {prod.name}
                          </h3>
                          <div className="mt-1 flex items-baseline gap-2">
                            <span className="text-sm font-bold text-[#352A2A]">
                              {formatINR(prod.discountPrice || prod.price)}
                            </span>
                            {Number(prod.price) > Number(prod.discountPrice || prod.price) && (
                              <span className="text-xs text-[#6E5B5B] line-through">
                                {formatINR(prod.price)}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-xs text-[#6E5B5B]">
                            Stock: <strong>{prod.stock ?? 0}</strong> &bull; Sold:{' '}
                            <strong>{prod.soldCount ?? 0}</strong>
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#F0D6DF]/70 pt-3">
                        <span className="text-[11px] font-semibold text-[#6E5B5B]">
                          {prod.isFeatured ? 'Featured' : 'Standard'} &bull;{' '}
                          {prod.isActive !== false ? 'Active' : 'Hidden'}
                        </span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => openEditProductModal(prod)}
                            className="inline-flex items-center gap-1 rounded-full border border-[#F0D6DF] bg-[#FFF9F2] px-3 py-1.5 text-xs font-semibold text-[#352A2A] cursor-pointer"
                          >
                            <Edit3 className="h-3.5 w-3.5 text-[#D96C91]" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(prod)}
                            className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* WEBSITE CONTENT CMS */}
            {activeTab === 'cms' && (
              <form
                onSubmit={handleSaveCms}
                className="max-w-4xl rounded-3xl border border-[#F0D6DF] bg-white/90 p-6 sm:p-8 backdrop-blur-md shadow-sm space-y-6"
              >
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#352A2A]">
                    Live Website Content Editor (CMS)
                  </h2>
                  <p className="text-xs text-[#6E5B5B]">
                    Edit any headline, announcement banner, hero image, About Us story, or contact
                    info — saved in Firebase <code className="rounded bg-[#FFF9F2] px-1">siteContent/main</code>.
                  </p>
                </div>

                {/* Brand & Announcement */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 border-t border-[#F0D6DF] pt-5">
                  <div>
                    <label className="block text-xs font-semibold text-[#352A2A]">
                      Announcement Bar Text
                    </label>
                    <input
                      type="text"
                      value={cmsForm.announcementText}
                      onChange={(e) => setCmsForm({ ...cmsForm, announcementText: e.target.value })}
                      className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/60 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#352A2A]">Brand Name</label>
                    <input
                      type="text"
                      value={cmsForm.brandTitle}
                      onChange={(e) => setCmsForm({ ...cmsForm, brandTitle: e.target.value })}
                      className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/60 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#352A2A]">
                      Brand Subtitle
                    </label>
                    <input
                      type="text"
                      value={cmsForm.brandSubtitle}
                      onChange={(e) => setCmsForm({ ...cmsForm, brandSubtitle: e.target.value })}
                      className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/60 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>

                {/* Hero Section */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-[#F0D6DF] pt-5">
                  <div>
                    <label className="block text-xs font-semibold text-[#352A2A]">Hero Badge</label>
                    <input
                      type="text"
                      value={cmsForm.heroBadge}
                      onChange={(e) => setCmsForm({ ...cmsForm, heroBadge: e.target.value })}
                      className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/60 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#352A2A]">
                      Hero Heading
                    </label>
                    <input
                      type="text"
                      value={cmsForm.heroHeading}
                      onChange={(e) => setCmsForm({ ...cmsForm, heroHeading: e.target.value })}
                      className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/60 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#352A2A]">
                      Hero Subtitle
                    </label>
                    <input
                      type="text"
                      value={cmsForm.heroSubtitle}
                      onChange={(e) => setCmsForm({ ...cmsForm, heroSubtitle: e.target.value })}
                      className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/60 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#352A2A]">
                      Hero Image URL
                    </label>
                    <input
                      type="text"
                      value={cmsForm.heroImageUrl}
                      onChange={(e) => setCmsForm({ ...cmsForm, heroImageUrl: e.target.value })}
                      className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/60 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#352A2A]">
                      Hero Description
                    </label>
                    <textarea
                      rows={2}
                      value={cmsForm.heroDescription}
                      onChange={(e) => setCmsForm({ ...cmsForm, heroDescription: e.target.value })}
                      className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/60 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#352A2A]">
                      Primary Button Text
                    </label>
                    <input
                      type="text"
                      value={cmsForm.heroButtonText}
                      onChange={(e) => setCmsForm({ ...cmsForm, heroButtonText: e.target.value })}
                      className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/60 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#352A2A]">
                      Highlight Card Title
                    </label>
                    <input
                      type="text"
                      value={cmsForm.heroCardTitle}
                      onChange={(e) => setCmsForm({ ...cmsForm, heroCardTitle: e.target.value })}
                      className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/60 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>

                {/* About & Contact */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-[#F0D6DF] pt-5">
                  <div>
                    <label className="block text-xs font-semibold text-[#352A2A]">
                      About Page Heading
                    </label>
                    <input
                      type="text"
                      value={cmsForm.aboutHeading}
                      onChange={(e) => setCmsForm({ ...cmsForm, aboutHeading: e.target.value })}
                      className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/60 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#352A2A]">
                      About Image URL
                    </label>
                    <input
                      type="text"
                      value={cmsForm.aboutImageUrl}
                      onChange={(e) => setCmsForm({ ...cmsForm, aboutImageUrl: e.target.value })}
                      className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/60 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#352A2A]">
                      About Story Paragraph 1
                    </label>
                    <textarea
                      rows={2}
                      value={cmsForm.aboutParagraph1}
                      onChange={(e) => setCmsForm({ ...cmsForm, aboutParagraph1: e.target.value })}
                      className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/60 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#352A2A]">
                      Contact Email
                    </label>
                    <input
                      type="email"
                      value={cmsForm.contactEmail}
                      onChange={(e) => setCmsForm({ ...cmsForm, contactEmail: e.target.value })}
                      className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/60 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#352A2A]">
                      Atelier Hours
                    </label>
                    <input
                      type="text"
                      value={cmsForm.contactHours}
                      onChange={(e) => setCmsForm({ ...cmsForm, contactHours: e.target.value })}
                      className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/60 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#352A2A]">
                      Footer Tagline
                    </label>
                    <textarea
                      rows={2}
                      value={cmsForm.footerTagline}
                      onChange={(e) => setCmsForm({ ...cmsForm, footerTagline: e.target.value })}
                      className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/60 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={savingCms}
                  className="inline-flex items-center gap-2 rounded-full bg-[#D96C91] px-7 py-3.5 text-sm font-semibold text-white shadow-md hover:bg-[#B84D72] disabled:opacity-60 cursor-pointer"
                >
                  <Save className="h-4 w-4" />
                  <span>{savingCms ? 'Saving Changes...' : 'Save Website Content'}</span>
                </button>
              </form>
            )}

            {/* ORDERS MANAGEMENT */}
            {activeTab === 'orders' && (
              <div className="rounded-3xl border border-[#F0D6DF] bg-white/90 p-5 sm:p-6 backdrop-blur-md shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display text-2xl font-semibold text-[#352A2A]">
                    {isMasterView ? 'All Orders' : `${branchLabel} Orders`} ({branchOrders.length})
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={openCreateOrderModal}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#D96C91] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#B84D72] cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                      <span>{isMasterView ? 'New Order' : `New ${branchLabel} Order`}</span>
                    </button>
                    {branchOrders.length > 0 && (
                      <button
                        type="button"
                        disabled={clearingOrders}
                        onClick={handleClearBranchOrders}
                        className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-100 disabled:opacity-60 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>
                          {clearingOrders
                            ? 'Clearing...'
                            : `Clear All ${isMasterView ? '' : branchLabel + ' '}Orders`}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
                {branchOrders.length === 0 ? (
                  <p className="mt-4 text-sm text-[#6E5B5B]">
                    No {branchLabel} orders recorded in Firestore yet.
                  </p>
                ) : (
                  <div className="mt-5 overflow-x-auto">
                    <table className="w-full min-w-[920px] text-left text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-[#F0D6DF] text-[11px] uppercase tracking-wider text-[#6E5B5B]">
                          <th className="py-3 pr-3">Order ID</th>
                          <th className="py-3 pr-3">Customer</th>
                          <th className="py-3 pr-3">Address</th>
                          <th className="py-3 pr-3">Flowers &amp; Qty</th>
                          <th className="py-3 pr-3">Total</th>
                          <th className="py-3 pr-3">Payment</th>
                          <th className="py-3 pr-3">Date</th>
                          <th className="py-3 pr-3">Delivery Status</th>
                          <th className="py-3">Details</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F0D6DF]/60">
                        {branchOrders.map((order) => {
                          const totalQty = (order.items || []).reduce(
                            (s, i) => s + Number(i.quantity || 0),
                            0
                          );
                          return (
                            <tr key={order.id}>
                              <td className="py-3.5 pr-3 font-mono text-xs font-semibold text-[#352A2A]">
                                #{order.id.slice(0, 8)}
                              </td>
                              <td className="py-3.5 pr-3">
                                <p className="font-semibold text-[#352A2A]">{order.customerName}</p>
                                <p className="text-xs text-[#6E5B5B]">{order.customerPhone}</p>
                              </td>
                              <td className="py-3.5 pr-3 max-w-[200px] truncate text-xs text-[#6E5B5B]">
                                {order.deliveryAddress} ({order.distanceKm} km)
                              </td>
                              <td className="py-3.5 pr-3 text-xs text-[#352A2A]">
                                {(order.items || []).map((it) => it.name).join(', ')} ({totalQty})
                              </td>
                              <td className="py-3.5 pr-3 font-semibold text-[#352A2A]">
                                {formatINR(order.totalAmount)}
                              </td>
                              <td className="py-3.5 pr-3">
                                <span className="rounded-full bg-[#FFF9F2] border border-[#F0D6DF] px-2.5 py-1 text-xs font-semibold">
                                  {order.paymentStatus}
                                </span>
                              </td>
                              <td className="py-3.5 pr-3 text-xs text-[#6E5B5B]">
                                {formatTimestamp(order.createdAt)}
                              </td>
                              <td className="py-3.5 pr-3">
                                <select
                                  value={order.orderStatus}
                                  onChange={(e) => handleOrderStatusChange(order.id, e.target.value)}
                                  className="rounded-full border border-[#F0D6DF] bg-[#FFF9F2] px-3 py-1.5 text-xs font-semibold text-[#352A2A] cursor-pointer"
                                >
                                  {ORDER_STATUSES.map((st) => (
                                    <option key={st} value={st}>
                                      {st}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="py-3.5">
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedOrder(order)}
                                    className="inline-flex items-center gap-1 rounded-full bg-[#F8DDE5] px-3 py-1.5 text-xs font-semibold text-[#352A2A] cursor-pointer"
                                  >
                                    <Eye className="h-3.5 w-3.5" />
                                    View
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteOrder(order.id)}
                                    className="rounded-full border border-red-200 p-1.5 text-red-500 hover:bg-red-50 cursor-pointer"
                                    title="Delete Order"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* PAYMENT MANAGEMENT */}
            {activeTab === 'payments' && (
              <div className="rounded-3xl border border-[#F0D6DF] bg-white/90 p-5 sm:p-6 backdrop-blur-md shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-2xl font-semibold text-[#352A2A]">
                    {branchLabel} Payment Ledger
                  </h2>
                  <span className="rounded-full bg-[#FFF9F2] border border-[#F0D6DF] px-3 py-1 text-xs font-medium text-[#6E5B5B]">
                    Paid statuses require server-side verification
                  </span>
                </div>

                {branchOrders.length === 0 ? (
                  <p className="text-sm text-[#6E5B5B]">No {branchLabel} payment records yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[720px] text-left text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-[#F0D6DF] text-[11px] uppercase tracking-wider text-[#6E5B5B]">
                          <th className="py-3 pr-4">Customer Name</th>
                          <th className="py-3 pr-4">Order ID</th>
                          <th className="py-3 pr-4">Total Amount</th>
                          <th className="py-3 pr-4">Amount Paid</th>
                          <th className="py-3 pr-4">Remaining Amount</th>
                          <th className="py-3">Payment Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F0D6DF]/60">
                        {branchOrders.map((order) => (
                          <tr key={order.id}>
                            <td className="py-3.5 pr-4 font-semibold text-[#352A2A]">
                              {order.customerName}
                            </td>
                            <td className="py-3.5 pr-4 font-mono text-xs">#{order.id.slice(0, 8)}</td>
                            <td className="py-3.5 pr-4 font-semibold">
                              {formatINR(order.totalAmount)}
                            </td>
                            <td className="py-3.5 pr-4 text-emerald-700 font-semibold">
                              {formatINR(order.amountPaid || 0)}
                            </td>
                            <td className="py-3.5 pr-4 text-[#D96C91] font-semibold">
                              {formatINR(order.remainingAmount ?? order.totalAmount)}
                            </td>
                            <td className="py-3.5">
                              <span className="rounded-full bg-[#FFF9F2] border border-[#F0D6DF] px-3 py-1 text-xs font-semibold text-[#352A2A]">
                                {order.paymentStatus}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* CUSTOMER MANAGEMENT */}
            {activeTab === 'customers' && (
              <div className="rounded-3xl border border-[#F0D6DF] bg-white/90 p-5 sm:p-6 backdrop-blur-md shadow-sm">
                <h2 className="font-display text-2xl font-semibold text-[#352A2A]">
                  {branchLabel} Customers ({customerRows.length})
                </h2>
                {customerRows.length === 0 ? (
                  <p className="mt-4 text-sm text-[#6E5B5B]">
                    No {branchLabel} customer orders yet.
                  </p>
                ) : (
                  <div className="mt-5 overflow-x-auto">
                    <table className="w-full min-w-[700px] text-left text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-[#F0D6DF] text-[11px] uppercase tracking-wider text-[#6E5B5B]">
                          <th className="py-3 pr-4">Customer Name</th>
                          <th className="py-3 pr-4">Email</th>
                          <th className="py-3 pr-4">Phone</th>
                          <th className="py-3 pr-4">Total Orders</th>
                          <th className="py-3 pr-4">Total Purchase Amount</th>
                          <th className="py-3">Registration Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F0D6DF]/60">
                        {customerRows.map((c) => (
                          <tr key={c.id || c.uid}>
                            <td className="py-3.5 pr-4 font-semibold text-[#352A2A]">{c.name}</td>
                            <td className="py-3.5 pr-4 text-[#6E5B5B]">{c.email}</td>
                            <td className="py-3.5 pr-4 text-[#6E5B5B]">{c.phone || '—'}</td>
                            <td className="py-3.5 pr-4 font-semibold">{c.totalOrders}</td>
                            <td className="py-3.5 pr-4 font-semibold text-[#D96C91]">
                              {formatINR(c.totalSpend)}
                            </td>
                            <td className="py-3.5 text-xs text-[#6E5B5B]">
                              {formatTimestamp(c.createdAt)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* CUSTOMER INQUIRIES MANAGEMENT */}
            {activeTab === 'inquiries' && (
              <div className="rounded-3xl border border-[#F0D6DF] bg-white/90 p-5 sm:p-6 backdrop-blur-md shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display text-2xl font-semibold text-[#352A2A]">
                    {isMasterView ? 'Customer Inquiries' : `${branchLabel} Customer Inquiries`} (
                    {branchInquiries.length})
                  </h2>
                  {branchInquiries.length > 0 && (
                    <button
                      type="button"
                      disabled={clearingInquiries}
                      onClick={handleClearBranchInquiries}
                      className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-100 disabled:opacity-60 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>
                        {clearingInquiries ? 'Clearing...' : 'Clear All Inquiries'}
                      </span>
                    </button>
                  )}
                </div>
                {branchInquiries.length === 0 ? (
                  <p className="mt-4 text-sm text-[#6E5B5B]">
                    No {branchLabel} customer inquiries submitted yet.
                  </p>
                ) : (
                  <div className="mt-5 overflow-x-auto">
                    <table className="w-full min-w-[820px] text-left text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-[#F0D6DF] text-[11px] uppercase tracking-wider text-[#6E5B5B]">
                          <th className="py-3 pr-4">Customer</th>
                          <th className="py-3 pr-4">Contact</th>
                          <th className="py-3 pr-4">Topic</th>
                          <th className="py-3 pr-4">Message</th>
                          <th className="py-3 pr-4">Submitted</th>
                          <th className="py-3 pr-4">Status</th>
                          <th className="py-3">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F0D6DF]/60">
                        {branchInquiries.map((inq) => (
                          <tr key={inq.id}>
                            <td className="py-3.5 pr-4 font-semibold text-[#352A2A]">
                              {inq.name}
                            </td>
                            <td className="py-3.5 pr-4 text-xs text-[#6E5B5B]">
                              <p>{inq.email}</p>
                              {inq.phone && <p className="mt-0.5">{inq.phone}</p>}
                            </td>
                            <td className="py-3.5 pr-4">
                              <span className="rounded-full bg-[#FFF9F2] border border-[#F0D6DF] px-2.5 py-1 text-xs font-medium text-[#352A2A]">
                                {inq.topic || 'General Inquiry'}
                              </span>
                            </td>
                            <td className="py-3.5 pr-4 max-w-xs text-xs text-[#352A2A]">
                              <p className="line-clamp-3 whitespace-pre-wrap">{inq.message}</p>
                            </td>
                            <td className="py-3.5 pr-4 text-xs text-[#6E5B5B]">
                              {inq.createdAt ? new Date(inq.createdAt).toLocaleString('en-IN') : '—'}
                            </td>
                            <td className="py-3.5 pr-4">
                              <select
                                value={inq.status || 'New'}
                                onChange={(e) =>
                                  handleInquiryStatusChange(inq.id, e.target.value)
                                }
                                className="rounded-full border border-[#F0D6DF] bg-[#FFF9F2] px-3 py-1.5 text-xs font-semibold text-[#352A2A] cursor-pointer"
                              >
                                {INQUIRY_STATUSES.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-3.5">
                              <button
                                type="button"
                                onClick={() => handleDeleteInquiry(inq.id)}
                                className="rounded-full border border-red-200 p-2 text-red-500 hover:bg-red-50 cursor-pointer"
                                title="Delete Inquiry"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* BRANCH SHOP LOCATION & ADMIN CREDENTIALS */}
            {activeTab === 'settings' && (
              <div className="space-y-6 max-w-3xl">
                <form
                  onSubmit={handleSaveShopSettings}
                  className="rounded-3xl border border-[#F0D6DF] bg-white/90 p-6 sm:p-8 backdrop-blur-md shadow-sm space-y-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display text-2xl font-semibold text-[#352A2A]">
                        {isMasterView
                          ? 'Sangli & Goa Shop Locations'
                          : `${branchLabel} Shop Location Settings`}
                      </h2>
                      <p className="text-xs text-[#6E5B5B]">
                        {activeBranch === 'sangli'
                          ? 'Configure your Sangli boutique address. Sangli orders proceed directly without radius checks.'
                          : activeBranch === 'goa'
                            ? 'Configure your Goa boutique address and 20 KM delivery radius coordinates.'
                            : 'Configure both Sangli and Goa boutique addresses & Goa 20 KM delivery coordinates.'}
                      </p>
                    </div>
                    {(activeBranch === 'goa' || isMasterView) && (
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={handleUseCurrentShopGps}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#F8DDE5] px-4 py-2 text-xs font-semibold text-[#352A2A] hover:bg-[#D96C91] hover:text-white transition-colors cursor-pointer"
                        >
                          <Navigation className="h-3.5 w-3.5" />
                          Use Goa GPS
                        </button>
                        <button
                          type="button"
                          onClick={handleFindShopCoordsFromAddress}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#F0D6DF] bg-white px-4 py-2 text-xs font-semibold text-[#352A2A] hover:border-[#D96C91] transition-colors cursor-pointer"
                        >
                          <MapPin className="h-3.5 w-3.5 text-[#D96C91]" />
                          Find Goa Coords
                        </button>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#352A2A]">Shop Name</label>
                    <input
                      type="text"
                      value={settingsForm.shopName}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, shopName: e.target.value })
                      }
                      className="mt-1.5 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/60 px-4 py-3 text-sm"
                    />
                  </div>

                  {(activeBranch === 'sangli' || isMasterView) && (
                    <div className="rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/40 p-4 space-y-2">
                      <label className="block text-xs font-semibold text-[#352A2A]">
                        Sangli Boutique Address {activeBranch === 'sangli' ? '*' : ''}
                      </label>
                      <textarea
                        rows={2}
                        required={activeBranch === 'sangli'}
                        value={settingsForm.sangliAddress}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, sangliAddress: e.target.value })
                        }
                        placeholder="Enter your Sangli shop street address"
                        className="w-full rounded-2xl border border-[#F0D6DF] bg-white px-4 py-3 text-sm"
                      />
                      <p className="text-[11px] text-[#6E5B5B]">
                        Customers selecting Sangli at checkout can place orders directly without GPS/radius checks.
                      </p>
                    </div>
                  )}

                  {(activeBranch === 'goa' || isMasterView) && (
                    <div className="rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/40 p-4 space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#352A2A]">
                          Goa Boutique Address (20 KM Delivery Zone) {activeBranch === 'goa' ? '*' : ''}
                        </label>
                        <textarea
                          rows={2}
                          required={activeBranch === 'goa'}
                          value={settingsForm.shopAddress}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, shopAddress: e.target.value })
                          }
                          placeholder="Shop No. 4, Jackfern Appts, opp. Multipurpose School, Borda, Margao, Goa 403601"
                          className="mt-1.5 w-full rounded-2xl border border-[#F0D6DF] bg-white px-4 py-3 text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#352A2A]">
                          Paste Google Maps Link or Coordinates (Optional)
                        </label>
                        <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                          <input
                            type="text"
                            value={goaMapsInput}
                            onChange={(e) => setGoaMapsInput(e.target.value)}
                            placeholder="https://www.google.com/maps/.../@15.2850,73.9745... or 15.2850, 73.9745"
                            className="flex-1 rounded-2xl border border-[#F0D6DF] bg-white px-4 py-2.5 text-xs sm:text-sm"
                          />
                          <button
                            type="button"
                            onClick={handleExtractGoaMapsLink}
                            className="rounded-2xl bg-[#352A2A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#D96C91] transition-colors cursor-pointer"
                          >
                            Extract Pin
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div>
                          <label className="block text-xs font-semibold text-[#352A2A]">
                            Goa Latitude {activeBranch === 'goa' ? '*' : ''}
                          </label>
                          <input
                            type="number"
                            step="any"
                            required={activeBranch === 'goa'}
                            value={settingsForm.shopLatitude}
                            onChange={(e) =>
                              setSettingsForm({ ...settingsForm, shopLatitude: e.target.value })
                            }
                            placeholder="Latitude"
                            className="mt-1.5 w-full rounded-2xl border border-[#F0D6DF] bg-white px-4 py-3 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#352A2A]">
                            Goa Longitude {activeBranch === 'goa' ? '*' : ''}
                          </label>
                          <input
                            type="number"
                            step="any"
                            required={activeBranch === 'goa'}
                            value={settingsForm.shopLongitude}
                            onChange={(e) =>
                              setSettingsForm({ ...settingsForm, shopLongitude: e.target.value })
                            }
                            placeholder="Longitude"
                            className="mt-1.5 w-full rounded-2xl border border-[#F0D6DF] bg-white px-4 py-3 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#352A2A]">
                            Goa Radius (KM)
                          </label>
                          <input
                            type="number"
                            min="1"
                            max="100"
                            value={settingsForm.deliveryRadiusKm}
                            onChange={(e) =>
                              setSettingsForm({ ...settingsForm, deliveryRadiusKm: e.target.value })
                            }
                            className="mt-1.5 w-full rounded-2xl border border-[#F0D6DF] bg-white px-4 py-3 text-sm"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="inline-flex items-center gap-2 rounded-full bg-[#D96C91] px-7 py-3.5 text-sm font-semibold text-white shadow-md hover:bg-[#B84D72] disabled:opacity-60 cursor-pointer"
                  >
                    <Save className="h-4 w-4" />
                    <span>
                      {savingSettings ? 'Saving...' : `Save ${branchLabel} Configuration`}
                    </span>
                  </button>
                </form>

                {/* Branch Admin Login Credentials (Firebase Authentication) */}
                <div className="rounded-3xl border border-[#F0D6DF] bg-white/90 p-6 sm:p-8 backdrop-blur-md shadow-sm space-y-5">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#F8DDE5] text-[#D96C91]">
                      <KeyRound className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="font-display text-2xl font-semibold text-[#352A2A]">
                        {isMasterView
                          ? 'Sangli & Goa Dashboard Login Credentials'
                          : `${branchLabel} Dashboard Login Credentials`}
                      </h3>
                      <p className="text-xs text-[#6E5B5B]">
                        {isMasterView
                          ? 'Set or change separate usernames & passwords for Sangli Dashboard and Goa Dashboard. Both are saved directly in Firebase Authentication.'
                          : `Set or change the dedicated username & password for ${branchLabel} Dashboard. Saved directly in Firebase Authentication.`}
                      </p>
                    </div>
                  </div>

                  <div
                    className={
                      isMasterView ? 'grid grid-cols-1 gap-5 md:grid-cols-2' : 'max-w-md'
                    }
                  >
                    {(isMasterView ? ['sangli', 'goa'] : [activeBranch]).map((targetBranchKey) => {
                      const label = targetBranchKey === 'goa' ? 'Goa Dashboard' : 'Sangli Dashboard';
                      const savedAdm = branchAdmins.find((a) => a.branch === targetBranchKey);
                      const isSavingThis = savingCredBranch === targetBranchKey;
                      return (
                        <div
                          key={targetBranchKey}
                          className="rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/50 p-4 space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-[#352A2A]">{label}</p>
                            <span className="rounded-full bg-white border border-[#F0D6DF] px-2.5 py-0.5 text-[11px] font-medium text-[#6E5B5B]">
                              {savedAdm
                                ? `Saved: ${formatAdminIdentity(savedAdm.email, savedAdm)}`
                                : 'Not set yet'}
                            </span>
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-[#352A2A]">
                              Username or Email *
                            </label>
                            <input
                              type="text"
                              value={credForms[targetBranchKey].username}
                              onChange={(e) =>
                                setCredForms((prev) => ({
                                  ...prev,
                                  [targetBranchKey]: {
                                    ...prev[targetBranchKey],
                                    username: e.target.value,
                                  },
                                }))
                              }
                              placeholder={
                                targetBranchKey === 'goa' ? 'e.g., goa_admin' : 'e.g., sangli_admin'
                              }
                              className="mt-1 w-full rounded-xl border border-[#F0D6DF] bg-white px-3 py-2 text-xs sm:text-sm"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-[#352A2A]">
                              New Password (min 6 chars) *
                            </label>
                            <input
                              type="password"
                              value={credForms[targetBranchKey].newPassword}
                              onChange={(e) =>
                                setCredForms((prev) => ({
                                  ...prev,
                                  [targetBranchKey]: {
                                    ...prev[targetBranchKey],
                                    newPassword: e.target.value,
                                  },
                                }))
                              }
                              placeholder="Enter new password"
                              className="mt-1 w-full rounded-xl border border-[#F0D6DF] bg-white px-3 py-2 text-xs sm:text-sm"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-medium text-[#6E5B5B]">
                              Current Password (only if updating same username&apos;s password)
                            </label>
                            <input
                              type="password"
                              value={credForms[targetBranchKey].currentPassword}
                              onChange={(e) =>
                                setCredForms((prev) => ({
                                  ...prev,
                                  [targetBranchKey]: {
                                    ...prev[targetBranchKey],
                                    currentPassword: e.target.value,
                                  },
                                }))
                              }
                              placeholder="Optional unless keeping same username"
                              className="mt-1 w-full rounded-xl border border-[#F0D6DF] bg-white px-3 py-2 text-xs sm:text-sm"
                            />
                          </div>

                          <button
                            type="button"
                            disabled={Boolean(savingCredBranch)}
                            onClick={() => handleSaveBranchCredential(targetBranchKey)}
                            className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-[#352A2A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#D96C91] disabled:opacity-60 transition-colors cursor-pointer"
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                            <span>
                              {isSavingThis
                                ? 'Saving in Firebase...'
                                : `Save ${label} Login`}
                            </span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Add / Edit Category Modal */}
      <AnimatePresence>
        {categoryModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#352A2A]/50 p-4 backdrop-blur-xs"
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onSubmit={handleSaveCategory}
              className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[2rem] border border-[#F0D6DF] bg-white p-6 sm:p-8 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-semibold text-[#352A2A]">
                  {editingCategory ? 'Edit Category' : 'Add New Category'}
                </h2>
                <button
                  type="button"
                  onClick={() => setCategoryModalOpen(false)}
                  className="rounded-full p-2 text-[#6E5B5B]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#352A2A]">Category Name *</label>
                <input
                  type="text"
                  required
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                  className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/50 px-4 py-2.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#352A2A]">Tagline</label>
                  <input
                    type="text"
                    value={categoryForm.tagline}
                    onChange={(e) => setCategoryForm({ ...categoryForm, tagline: e.target.value })}
                    className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/50 px-4 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#352A2A]">Display Order</label>
                  <input
                    type="number"
                    min="1"
                    value={categoryForm.order}
                    onChange={(e) => setCategoryForm({ ...categoryForm, order: e.target.value })}
                    className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/50 px-4 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#352A2A]">
                  Upload Photo, Paste URL, or Pick From Atelier Gallery
                </label>
                <div className="mt-1 flex flex-col gap-2 sm:flex-row">
                  <label className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2] px-4 py-2.5 text-xs font-semibold text-[#352A2A] cursor-pointer">
                    <Upload className="h-4 w-4 text-[#D96C91]" />
                    <span>{catImageFile ? catImageFile.name : 'Choose File'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setCatImageFile(e.target.files?.[0] || null)}
                      className="sr-only"
                    />
                  </label>
                  <input
                    type="text"
                    value={categoryForm.imageUrl}
                    onChange={(e) => setCategoryForm({ ...categoryForm, imageUrl: e.target.value })}
                    placeholder="https://... or /images/..."
                    className="flex-1 rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/50 px-4 py-2.5 text-sm"
                  />
                </div>
                <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1">
                  {ATELIER_IMAGE_GALLERY.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      title={preset.label}
                      onClick={() => {
                        setCatImageFile(null);
                        setCategoryForm({ ...categoryForm, imageUrl: preset.url });
                      }}
                      className={`h-11 w-11 shrink-0 overflow-hidden rounded-xl border-2 cursor-pointer ${
                        categoryForm.imageUrl === preset.url
                          ? 'border-[#D96C91] ring-2 ring-[#F8DDE5]'
                          : 'border-[#F0D6DF]'
                      }`}
                    >
                      <img src={preset.url} alt={preset.label} className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#352A2A]">Description</label>
                <textarea
                  rows={2}
                  value={categoryForm.description}
                  onChange={(e) =>
                    setCategoryForm({ ...categoryForm, description: e.target.value })
                  }
                  className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/50 px-4 py-2.5 text-sm"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-[#352A2A]">
                <input
                  type="checkbox"
                  checked={categoryForm.isActive}
                  onChange={(e) => setCategoryForm({ ...categoryForm, isActive: e.target.checked })}
                  className="accent-[#D96C91]"
                />
                Show Category on Storefront
              </label>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCategoryModalOpen(false)}
                  className="rounded-full border border-[#F0D6DF] px-5 py-2.5 text-xs font-semibold text-[#6E5B5B]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={catSaving}
                  className="rounded-full bg-[#D96C91] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#B84D72] disabled:opacity-60 cursor-pointer"
                >
                  {catSaving ? 'Saving...' : 'Save Category'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add / Edit Product Modal */}
      <AnimatePresence>
        {productModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#352A2A]/50 p-4 backdrop-blur-xs"
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onSubmit={handleSaveProduct}
              className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-[2rem] border border-[#F0D6DF] bg-white p-6 sm:p-8 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-semibold text-[#352A2A]">
                  {editingProduct ? 'Edit Flower Arrangement' : 'Add New Flower'}
                </h2>
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="rounded-full p-2 text-[#6E5B5B]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#352A2A]">Flower Name *</label>
                  <input
                    type="text"
                    required
                    value={productForm.name}
                    onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                    className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/50 px-4 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#352A2A]">Category</label>
                  <select
                    value={productForm.category}
                    onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                    className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/50 px-4 py-2.5 text-sm"
                  >
                    {availableCategoryNames.map((catName) => (
                      <option key={catName} value={catName}>
                        {catName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#352A2A]">Stock Quantity *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={productForm.stock}
                    onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                    className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/50 px-4 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#352A2A]">Original Price (₹) *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={productForm.price}
                    onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                    className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/50 px-4 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#352A2A]">Discounted Price (₹)</label>
                  <input
                    type="number"
                    min="1"
                    value={productForm.discountPrice}
                    onChange={(e) =>
                      setProductForm({ ...productForm, discountPrice: e.target.value })
                    }
                    className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/50 px-4 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#352A2A]">Stems Label</label>
                  <input
                    type="text"
                    value={productForm.stemsCount}
                    onChange={(e) => setProductForm({ ...productForm, stemsCount: e.target.value })}
                    className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/50 px-4 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#352A2A]">Vase Longevity</label>
                  <input
                    type="text"
                    value={productForm.vaseLife}
                    onChange={(e) => setProductForm({ ...productForm, vaseLife: e.target.value })}
                    className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/50 px-4 py-2.5 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#352A2A]">
                    Upload Photo, Paste URL, or Pick From Atelier Gallery
                  </label>
                  <div className="mt-1 flex flex-col gap-2 sm:flex-row">
                    <label className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2] px-4 py-2.5 text-xs font-semibold text-[#352A2A] cursor-pointer">
                      <Upload className="h-4 w-4 text-[#D96C91]" />
                      <span>{imageFile ? imageFile.name : 'Choose Image File'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                        className="sr-only"
                      />
                    </label>
                    <input
                      type="text"
                      value={productForm.imageUrl}
                      onChange={(e) => setProductForm({ ...productForm, imageUrl: e.target.value })}
                      placeholder="https://... or /images/..."
                      className="flex-1 rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/50 px-4 py-2.5 text-sm"
                    />
                  </div>
                  <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1">
                    {ATELIER_IMAGE_GALLERY.map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        title={preset.label}
                        onClick={() => {
                          setImageFile(null);
                          setProductForm({ ...productForm, imageUrl: preset.url });
                        }}
                        className={`h-11 w-11 shrink-0 overflow-hidden rounded-xl border-2 cursor-pointer ${
                          productForm.imageUrl === preset.url
                            ? 'border-[#D96C91] ring-2 ring-[#F8DDE5]'
                            : 'border-[#F0D6DF]'
                        }`}
                      >
                        <img src={preset.url} alt={preset.label} className="h-full w-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#352A2A]">Description</label>
                  <textarea
                    rows={3}
                    value={productForm.description}
                    onChange={(e) =>
                      setProductForm({ ...productForm, description: e.target.value })
                    }
                    className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/50 px-4 py-2.5 text-sm"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs font-semibold text-[#352A2A]">
                  <input
                    type="checkbox"
                    checked={productForm.isFeatured}
                    onChange={(e) =>
                      setProductForm({ ...productForm, isFeatured: e.target.checked })
                    }
                    className="accent-[#D96C91]"
                  />
                  Featured / Best Seller
                </label>

                <label className="flex items-center gap-2 text-xs font-semibold text-[#352A2A]">
                  <input
                    type="checkbox"
                    checked={productForm.isNewArrival}
                    onChange={(e) =>
                      setProductForm({ ...productForm, isNewArrival: e.target.checked })
                    }
                    className="accent-[#D96C91]"
                  />
                  Mark as New Arrival
                </label>

                <label className="flex items-center gap-2 text-xs font-semibold text-[#352A2A]">
                  <input
                    type="checkbox"
                    checked={productForm.isActive}
                    onChange={(e) => setProductForm({ ...productForm, isActive: e.target.checked })}
                    className="accent-[#D96C91]"
                  />
                  Active in Storefront
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="rounded-full border border-[#F0D6DF] px-5 py-2.5 text-xs font-semibold text-[#6E5B5B]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={productSaving}
                  className="rounded-full bg-[#D96C91] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#B84D72] disabled:opacity-60 cursor-pointer"
                >
                  {productSaving ? 'Saving...' : 'Save Flower'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Create Branch Order Modal */}
      <AnimatePresence>
        {orderModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#352A2A]/50 p-4 backdrop-blur-xs"
          >
            <motion.form
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onSubmit={handleCreateDashboardOrder}
              className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[2rem] border border-[#F0D6DF] bg-white p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[#F0D6DF] pb-3">
                <h3 className="font-display text-2xl font-semibold text-[#352A2A]">
                  {isMasterView ? 'Place New Order' : `New ${branchLabel} Order`}
                </h3>
                <button
                  type="button"
                  onClick={() => setOrderModalOpen(false)}
                  className="rounded-full p-1 text-[#6E5B5B]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#352A2A]">
                    Customer Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={orderForm.customerName}
                    onChange={(e) => setOrderForm({ ...orderForm, customerName: e.target.value })}
                    placeholder="Customer full name"
                    className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/60 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#352A2A]">Phone *</label>
                  <input
                    type="tel"
                    required
                    value={orderForm.customerPhone}
                    onChange={(e) => setOrderForm({ ...orderForm, customerPhone: e.target.value })}
                    placeholder="10-digit mobile"
                    className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/60 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#352A2A]">Branch / City</label>
                  {isMasterView ? (
                    <select
                      value={orderForm.city}
                      onChange={(e) => {
                        setOrderForm({ ...orderForm, city: e.target.value });
                        setOrderDistanceInfo(null);
                      }}
                      className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/60 px-3.5 py-2.5 text-sm font-medium"
                    >
                      <option value="Sangli">Sangli</option>
                      <option value="Goa">Goa</option>
                    </select>
                  ) : (
                    <input
                      type="text"
                      readOnly
                      value={branchLabel}
                      className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2] px-3.5 py-2.5 text-sm font-semibold text-[#D96C91]"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#352A2A]">Order Type</label>
                  <select
                    value={orderForm.isPickup ? 'pickup' : 'delivery'}
                    onChange={(e) => {
                      setOrderForm({ ...orderForm, isPickup: e.target.value === 'pickup' });
                      setOrderDistanceInfo(null);
                    }}
                    className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/60 px-3.5 py-2.5 text-sm"
                  >
                    <option value="delivery">Home Delivery</option>
                    <option value="pickup">In-Shop Pickup / Walk-in</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#352A2A]">Flower *</label>
                  <select
                    value={orderForm.productId}
                    onChange={(e) => setOrderForm({ ...orderForm, productId: e.target.value })}
                    className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/60 px-3.5 py-2.5 text-sm"
                  >
                    {(branchProducts.length ? branchProducts : STATIC_PRODUCTS).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({formatINR(p.discountPrice || p.price)})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#352A2A]">Quantity *</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    required
                    value={orderForm.quantity}
                    onChange={(e) => setOrderForm({ ...orderForm, quantity: e.target.value })}
                    className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/60 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              {!orderForm.isPickup && (
                <div className="space-y-2">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-[#352A2A]">
                        {orderForm.city} Delivery Address *
                      </label>
                      <input
                        type="text"
                        required={!orderForm.isPickup}
                        value={orderForm.address}
                        onChange={(e) => {
                          setOrderForm({ ...orderForm, address: e.target.value });
                          setOrderDistanceInfo(null);
                        }}
                        placeholder={`Street / area in ${orderForm.city}`}
                        className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/60 px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#352A2A]">Pincode</label>
                      <input
                        type="text"
                        maxLength={6}
                        value={orderForm.pincode}
                        onChange={(e) => {
                          setOrderForm({ ...orderForm, pincode: e.target.value });
                          setOrderDistanceInfo(null);
                        }}
                        placeholder="6-digit"
                        className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/60 px-3.5 py-2.5 text-sm"
                      />
                    </div>
                  </div>

                  {orderForm.city === 'Goa' && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2] px-3.5 py-2.5">
                      <span className="text-xs text-[#6E5B5B]">
                        {orderDistanceInfo
                          ? orderDistanceInfo.withinRadius
                            ? `Within 20 KM (${orderDistanceInfo.distanceKm} km)`
                            : `Outside 20 KM (${orderDistanceInfo.distanceKm} km)`
                          : 'Optional: verify 20 KM Goa delivery radius'}
                      </span>
                      <button
                        type="button"
                        disabled={checkingOrderDist}
                        onClick={handleCheckGoaOrderDistance}
                        className="rounded-full bg-[#352A2A] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#D96C91] cursor-pointer"
                      >
                        {checkingOrderDist ? 'Checking...' : 'Check Goa Distance'}
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#352A2A]">Order Status</label>
                  <select
                    value={orderForm.orderStatus}
                    onChange={(e) => setOrderForm({ ...orderForm, orderStatus: e.target.value })}
                    className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/60 px-3.5 py-2.5 text-sm"
                  >
                    {ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#352A2A]">Payment Status</label>
                  <select
                    value={orderForm.paymentStatus}
                    onChange={(e) => setOrderForm({ ...orderForm, paymentStatus: e.target.value })}
                    className="mt-1 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/60 px-3.5 py-2.5 text-sm"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Paid">Paid</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOrderModalOpen(false)}
                  className="rounded-full border border-[#F0D6DF] px-5 py-2.5 text-xs font-semibold text-[#6E5B5B]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={orderSaving}
                  className="rounded-full bg-[#D96C91] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#B84D72] disabled:opacity-60 cursor-pointer"
                >
                  {orderSaving ? 'Placing Order...' : `Place ${orderForm.city} Order`}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Order Details Modal */}
      <AnimatePresence>
        {selectedOrder && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#352A2A]/50 p-4 backdrop-blur-xs"
            onClick={() => setSelectedOrder(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-[2rem] border border-[#F0D6DF] bg-white p-6 sm:p-7 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[#F0D6DF] pb-3">
                <h3 className="font-display text-2xl font-semibold text-[#352A2A]">
                  Order #{selectedOrder.id.slice(0, 8)}
                </h3>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="rounded-full p-1.5 text-[#6E5B5B]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="space-y-1.5 text-xs sm:text-sm text-[#6E5B5B]">
                <p>
                  <strong className="text-[#352A2A]">Customer:</strong> {selectedOrder.customerName} (
                  {selectedOrder.customerPhone})
                </p>
                <p className="flex items-start gap-1.5">
                  <MapPin className="h-4 w-4 text-[#D96C91] shrink-0 mt-0.5" />
                  <span>
                    {selectedOrder.deliveryAddress} &bull; {selectedOrder.distanceKm} km away
                  </span>
                </p>
                <p>
                  <strong className="text-[#352A2A]">Delivery Slot:</strong>{' '}
                  {selectedOrder.deliverySlot}
                </p>
              </div>
              <div className="rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2] p-4 space-y-2">
                {(selectedOrder.items || []).map((it, idx) => (
                  <div key={idx} className="flex justify-between text-xs sm:text-sm">
                    <span>
                      {it.name} &times; {it.quantity}
                    </span>
                    <span className="font-semibold">{formatINR(it.lineTotal)}</span>
                  </div>
                ))}
                <div className="flex justify-between border-t border-[#F0D6DF] pt-2 font-bold text-[#352A2A]">
                  <span>Total</span>
                  <span>{formatINR(selectedOrder.totalAmount)}</span>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
