/**
 * Types relatifs à la marketplace de fichiers .ARE
 */

export interface MarketplaceItem {
  id: string;
  quizId: string;
  name: string;
  description: string;
  coverImage: string;
  price: number; // 0 pour gratuit
  currency: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  category: string;
  tags: string[];
  questionCount: number;
  duration: number; // en minutes
  difficulty: 'easy' | 'medium' | 'hard';
  rating: number;
  reviewCount: number;
  downloadCount: number;
  isPremiumOnly: boolean;
  previewImages: string[];
  sampleQuestions: string[];
  createdAt: Date;
  updatedAt: Date;
  status: 'draft' | 'published' | 'suspended';
}

export interface MarketplacePurchase {
  id: string;
  userId: string;
  itemId: string;
  price: number;
  currency: string;
  stripePaymentIntentId: string;
  status: 'pending' | 'completed' | 'refunded';
  purchasedAt: Date;
  downloadUrl?: string;
  expiresAt?: Date;
}

export interface MarketplaceReview {
  id: string;
  itemId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  rating: number; // 1-5
  comment: string;
  createdAt: Date;
  helpful: number;
}

export interface MarketplaceStats {
  totalItems: number;
  totalSales: number;
  totalRevenue: number;
  topCategories: { category: string; count: number }[];
  topSellers: { authorId: string; sales: number }[];
}

export const MARKETPLACE_COMMISSION_RATE = 0.15; // 15% de commission

export interface SellerDashboard {
  userId: string;
  totalItems: number;
  publishedItems: number;
  totalSales: number;
  totalRevenue: number;
  totalDownloads: number;
  averageRating: number;
  totalReviews: number;
  earnings: {
    gross: number;
    commission: number;
    net: number;
  };
  recentSales: MarketplacePurchase[];
  topItems: MarketplaceItem[];
}
