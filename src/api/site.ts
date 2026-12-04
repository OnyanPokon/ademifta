export interface BumdesProfile {
  name: string;
  description: string;
  address: string;
  contactWa: string;
  pickupHours: string;
  logoKey: string | null;
  logoUrl: string | null;
  updatedAt?: string;
}

export interface Banner {
  id: string;
  title: string | null;
  imageKey: string;
  imageUrl: string;
  linkType: string | null;
  linkValue: string | null;
  isActive: boolean;
  sortOrder: number;
}

export interface KeunggulanItem {
  title: string;
  description: string;
}

export interface LandingContent {
  keunggulan: KeunggulanItem[];
  footerNote: string;
  updatedAt?: string;
}
