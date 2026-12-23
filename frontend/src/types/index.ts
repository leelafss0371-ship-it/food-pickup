export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  displayOrder?: number;
}

export interface MenuAddon {
  name: string;
  price_cents: number;
}

export interface MenuItem {
  id: string;
  categoryId: string;
  categoryName?: string;
  name: string;
  description: string;
  priceCents: number;
  imageUrl: string;
  isHalal: boolean;
  isVegetarian: boolean;
  isVegan: boolean;
  isGlutenFree: boolean;
  spiceLevels: string[];
  addons: MenuAddon[];
  prepTimeMins: number;
  calories?: number | null;
  isTodaysSpecial: boolean;
  specialPriceCents?: number | null;
  isAvailable: boolean;
}

export interface HeroBanner {
  id: string;
  title: string;
  subtitle: string;
  badgeText: string;
  mediaType: 'image' | 'video';
  mediaUrl: string;
  ctaLabel: string;
  ctaLink: string;
  displayOrder: number;
  isActive: boolean;
}

export interface FestivalOffer {
  id: string;
  title: string;
  description: string;
  promoCode: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  minOrderCents: number;
  isActive: boolean;
}

export interface StoreInfo {
  name: string;
  address: string;
  phone: string;
  taxRate: number;
  currency: string;
  pickupOnly: boolean;
}

export interface OrderItem {
  id: string;
  menuItemId: string;
  itemName: string;
  quantity: number;
  unitPriceCents: number;
  spiceLevel: string;
  addons: MenuAddon[];
  specialInstructions: string;
  lineTotalCents: number;
}

export type OrderStatus = 'placed' | 'confirmed' | 'preparing' | 'ready' | 'picked_up' | 'cancelled';

export interface Order {
  id: string;
  tokenNumber: string;
  orderDate: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  orderType: 'pickup';
  pickupSlot: string;
  status: OrderStatus;
  prepTimeMins: number;
  estimatedReadyAt: string;
  subtotalCents: number;
  discountCents: number;
  taxCents: number;
  tipCents: number;
  totalCents: number;
  promoCode: string;
  specialInstructions: string;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
}

export interface AppNotification {
  id: string;
  orderId: string;
  tokenNumber: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}
