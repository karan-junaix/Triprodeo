import { getProperties as fetchPropertiesRaw, getPropertyById } from '@/services/api';
import { Property, PropertyListResponse } from '@/types/property';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&h=600&fit=crop';

interface ApiProperty {
  id: string;
  name: string;
  location: string;
  status?: string;
  hostId?: string;
  fullAddress?: string;
  city?: string;
  state?: string;
  pricePerNight: number;
  originalPrice?: number | null;
  rating?: number;
  reviewCount?: number;
  images?: string[];
  tags?: string[];
  amenities?: string[];
  type?: string;
  verified?: boolean;
  superhost?: boolean;
  isExclusive?: boolean;
  scarcity?: string | null;
  dayPackage?: {
    enabled?: boolean;
    pricePerPerson?: number;
    activities?: string[];
    meals?: string[];
    facilities?: string[];
    description?: string;
    timing?: string;
    image?: string;
  } | null;
  description?: string;
  bedrooms?: number;
  bathrooms?: number;
  maxGuests?: number;
  host?: {
    name?: string;
    avatar?: string | null;
    joinedAt?: string;
    superhost?: boolean;
  };
  addOns?: Array<{ id: string; name: string; price: number; image?: string | null; description?: string | null }>;
  roomTypes?: Array<{
    id: string;
    name: string;
    pricePerNight: number;
    capacity: number;
    totalRooms?: number;
    bedType?: string;
    size?: string | null;
    description?: string | null;
    photos?: string[];
    amenities?: string[];
  }>;
  housePolicies?: string[];
}

interface ApiListResponse {
  properties: ApiProperty[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface PropertyQuery {
  location?: string;
  type?: string;
  status?: string;
  rating?: number;
  minPrice?: number;
  maxPrice?: number;
  minGuests?: number;
  amenities?: string[];
  tag?: string;
  sort?: string;
  page?: number;
  limit?: number;
}

export function normalizeProperty(p: ApiProperty): Property {
  const dayPackage = p.dayPackage && typeof p.dayPackage === 'object' ? p.dayPackage : undefined;
  return {
    id: p.id,
    name: p.name,
    location: p.location,
    fullAddress: p.fullAddress,
    city: p.city ?? p.location,
    state: p.state ?? '',
    distanceKm: 10,
    pricePerNight: p.pricePerNight,
    originalPrice: p.originalPrice ?? undefined,
    rating: p.rating ?? 0,
    reviewCount: p.reviewCount ?? 0,
    images: p.images?.length ? p.images : [FALLBACK_IMAGE],
    tags: p.tags ?? [],
    amenities: p.amenities ?? [],
    type: (p.type ?? 'villa').toLowerCase(),
    status: p.status?.toLowerCase() as Property['status'],
    hostId: p.hostId,
    verified: p.verified ?? false,
    superhost: p.superhost ?? false,
    isExclusive: p.isExclusive ?? false,
    scarcity: p.scarcity ?? undefined,
    hasDayPackage: dayPackage?.enabled === true,
    dayPackagePrice: dayPackage?.pricePerPerson,
    description: p.description ?? '',
    bedrooms: p.bedrooms ?? 1,
    bathrooms: p.bathrooms ?? 1,
    maxGuests: p.maxGuests ?? 2,
    categoryRatings: {
      cleanliness: p.rating ?? 4.5,
      communication: p.rating ?? 4.5,
      checkIn: p.rating ?? 4.5,
      accuracy: p.rating ?? 4.5,
      location: p.rating ?? 4.5,
      value: p.rating ?? 4.5,
    },
    host: {
      name: p.host?.name ?? 'Triprodeo Host',
      avatar: p.host?.avatar ?? '',
      joinedYear: p.host?.joinedAt ? new Date(p.host.joinedAt).getFullYear() : 2024,
      superhost: p.superhost ?? false,
    },
    addOns: (p.addOns ?? []).map((addOn) => ({
      id: addOn.id,
      name: addOn.name,
      price: addOn.price,
      image: addOn.image ?? '',
      description: addOn.description ?? '',
    })),
    dayPackage: p.dayPackage
      ? {
          enabled: p.dayPackage.enabled,
          description: p.dayPackage.description,
          timing: p.dayPackage.timing,
          pricePerPerson: p.dayPackage.pricePerPerson,
          meals: p.dayPackage.meals,
          activities: p.dayPackage.activities,
          facilities: p.dayPackage.facilities,
          image: p.dayPackage.image,
        }
      : undefined,
    roomTypes: p.roomTypes?.map((room) => ({
      id: room.id,
      name: room.name,
      pricePerNight: room.pricePerNight,
      capacity: room.capacity,
      totalRooms: room.totalRooms,
      bedType: room.bedType,
      size: room.size ?? undefined,
      description: room.description ?? undefined,
      photos: room.photos,
      amenities: room.amenities,
    })),
    housePolicies: p.housePolicies ?? [],
  };
}

function normalizeList(data: ApiListResponse): PropertyListResponse {
  return {
    ...data,
    properties: data.properties.map(normalizeProperty),
  };
}

export async function fetchProperties(params: PropertyQuery = {}): Promise<PropertyListResponse> {
  const data = (await fetchPropertiesRaw(params as Record<string, string | number | undefined>)) as ApiListResponse;
  return normalizeList(data);
}

export async function fetchPropertyLocations(): Promise<string[]> {
  return (fetchPropertiesRaw({ status: 'approved', limit: 500 }) as Promise<ApiListResponse>).then((data) => {
    const props = normalizeList(data).properties;
    return Array.from(new Set(props.flatMap((p) => [p.location, p.city, p.state]).filter(Boolean))).sort((a, b) => a.localeCompare(b));
  });
}

export async function fetchExclusiveProperties(limit = 8): Promise<Property[]> {
  const data = (await fetchPropertiesRaw({ status: 'approved', limit })) as ApiListResponse;
  return normalizeList(data).properties.filter((p) => p.isExclusive);
}

export async function fetchPropertiesByTag(tag: string, limit = 8): Promise<Property[]> {
  const data = (await fetchPropertiesRaw({ status: 'approved', tag, limit })) as ApiListResponse;
  return normalizeList(data).properties.filter((p) => p.tags.includes(tag)).slice(0, limit);
}

export async function fetchPropertyTags(): Promise<string[]> {
  const data = (await fetchPropertiesRaw({ status: 'approved', limit: 500 })) as ApiListResponse;
  return Array.from(new Set(normalizeList(data).properties.flatMap((p) => p.tags))).sort((a, b) => a.localeCompare(b));
}

export async function fetchPropertyById(id: string): Promise<Property> {
  const data = await getPropertyById(id);
  return normalizeProperty(data as ApiProperty);
}
