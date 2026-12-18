import bcrypt from "bcryptjs";
import type { UserRole, UserStatus, AgentApprovalStatus } from "@/models/User";
import type { PropertyRecord, RequirementRecord } from "@/lib/property-utils";

export interface PreviewUser {
  _id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  status: UserStatus;
  emailVerified: boolean;
  agentApprovalStatus: AgentApprovalStatus;
  phone?: string;
  city?: string;
  agencyName?: string;
  reraNumber?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface PreviewSubscription {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  planId: "free" | "premium" | "enterprise";
  planName: string;
  pricePaise: number;
  totalCredits: number;
  remainingCredits: number;
  validFrom: string;
  validUntil: string;
  status: "active" | "expired";
}

export interface PreviewContactUnlock {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  propertyId: string;
  propertyTitle: string;
  locality: string;
  agentName: string;
  agentPhone: string;
  agentEmail: string;
  creditsUsed: number;
  unlockedAt: string;
}

export interface PreviewInquiry {
  id: string;
  type: "sell" | "contact" | "newsletter";
  name?: string;
  email: string;
  phone?: string;
  propertyType?: string;
  propertyCategory?: string;
  location?: string;
  expectedPrice?: string;
  bedrooms?: string;
  bathrooms?: string;
  carpetArea?: string;
  preferredContactMode?: string;
  message?: string;
  createdAt: string;
}

interface PreviewStore {
  users: PreviewUser[];
  properties: PropertyRecord[];
  requirements: RequirementRecord[];
  savedPropertyIdsByUser: Record<string, string[]>;
  subscriptions: PreviewSubscription[];
  unlocks: PreviewContactUnlock[];
  inquiries: PreviewInquiry[];
}

declare global {
  var plfsPreviewStore: PreviewStore | undefined;
}

function buildInitialStore(): PreviewStore {
  const demoPasswordHash = bcrypt.hashSync("Plfs@2026!", 10);
  const now = new Date("2026-11-01T09:00:00.000Z");

  const users: PreviewUser[] = [
    {
      _id: "674000000000000000000001",
      name: "Aarav Sharma",
      email: "customer@plfsproperties.com",
      passwordHash: demoPasswordHash,
      role: "user",
      status: "active",
      emailVerified: true,
      agentApprovalStatus: "not_applicable",
      phone: "+91 9820112233",
      city: "Mumbai",
      createdAt: now,
      updatedAt: now,
    },
    {
      _id: "674000000000000000000002",
      name: "Pratik Deshmukh",
      email: "agent@plfsproperties.com",
      passwordHash: demoPasswordHash,
      role: "agent",
      status: "active",
      emailVerified: true,
      agentApprovalStatus: "approved",
      phone: "+91 9820445566",
      city: "Mumbai",
      agencyName: "PLFS West Advisors",
      reraNumber: "A51800041290",
      createdAt: now,
      updatedAt: now,
    },
    {
      _id: "674000000000000000000003",
      name: "Ashish Kulkarni",
      email: "ashish.agent@plfsproperties.com",
      passwordHash: demoPasswordHash,
      role: "agent",
      status: "active",
      emailVerified: true,
      agentApprovalStatus: "approved",
      phone: "+91 9820778899",
      city: "Mumbai",
      agencyName: "PLFS South & Central",
      reraNumber: "A51900038812",
      createdAt: now,
      updatedAt: now,
    },
    {
      _id: "674000000000000000000004",
      name: "Rohan Verma",
      email: "pending.agent@plfsproperties.com",
      passwordHash: demoPasswordHash,
      role: "agent",
      status: "active",
      emailVerified: false,
      agentApprovalStatus: "pending",
      phone: "+91 9820991100",
      city: "Thane",
      agencyName: "Thane Realty Connect",
      reraNumber: "A51700029410",
      createdAt: new Date("2026-11-20T11:30:00.000Z"),
      updatedAt: new Date("2026-11-20T11:30:00.000Z"),
    },
    {
      _id: "674000000000000000000005",
      name: "PLFS Platform Admin",
      email: "admin@plfsproperties.com",
      passwordHash: demoPasswordHash,
      role: "admin",
      status: "active",
      emailVerified: true,
      agentApprovalStatus: "not_applicable",
      phone: "+91 9876543210",
      city: "Mumbai",
      createdAt: now,
      updatedAt: now,
    },
  ];

  const properties: PropertyRecord[] = [
    {
      id: "prop-skyline-andheri",
      slug: "skyline-residences-andheri-west",
      title: "Skyline Residences",
      description:
        "Signature residential tower offering airy 2 & 3 BHK residences with panoramic city views, podium recreation deck, and immediate metro connectivity on Link Road.",
      listingType: "buy",
      category: "residential",
      propertyType: "Apartment",
      city: "Mumbai",
      locality: "Andheri West",
      zone: "West Zone",
      address: "Off New Link Road, Andheri West, Mumbai 400053",
      pricePaise: 1850000000, // ₹1.85 Cr
      carpetAreaSqFt: 1120,
      bedrooms: 3,
      bathrooms: 3,
      bhkLabel: "2 & 3 BHK",
      possessionStatus: "New Launch",
      possessionDate: "Dec 2027",
      furnishing: "Semi Furnished",
      verified: true,
      isFeatured: true,
      isHotDeal: false,
      reraId: "P51800054102",
      amenities: [
        "Infinity Rooftop Pool",
        "Fitness Centre",
        "24x7 Security",
        "EV Charging Bays",
        "Landscaped Podium",
        "Clubhouse Lounge",
      ],
      images: ["/images/property-exterior.jpg", "/images/property-interior.jpg"],
      status: "published",
      assignedAgentId: "674000000000000000000002",
      agentName: "Pratik Deshmukh",
      agentEmail: "agent@plfsproperties.com",
      agentPhone: "+91 9820445566",
      createdAt: "2026-11-22T10:00:00.000Z",
    },
    {
      id: "prop-aurora-bandra",
      slug: "aurora-crest-bandra-west",
      title: "Aurora Crest Residences",
      description:
        "Boutique luxury tower near Pali Hill featuring double-height lobbies, private decks, Italian marble flooring, and concierge services.",
      listingType: "buy",
      category: "residential",
      propertyType: "Apartment",
      city: "Mumbai",
      locality: "Bandra West",
      zone: "West Zone",
      address: "Pali Mala Road, Bandra West, Mumbai 400050",
      pricePaise: 4850000000, // ₹4.85 Cr
      carpetAreaSqFt: 1680,
      bedrooms: 3,
      bathrooms: 3,
      bhkLabel: "3 BHK",
      possessionStatus: "Ready to Move",
      possessionDate: "Ready to Move",
      furnishing: "Fully Furnished",
      verified: true,
      isFeatured: true,
      isHotDeal: true,
      reraId: "P51800049218",
      amenities: [
        "Sea View Deck",
        "Private Elevator",
        "Concierge Desk",
        "Valet Parking",
        "Indoor Spa",
      ],
      images: ["/images/property-interior.jpg", "/images/property-exterior.jpg"],
      status: "published",
      assignedAgentId: "674000000000000000000002",
      agentName: "Pratik Deshmukh",
      agentEmail: "agent@plfsproperties.com",
      agentPhone: "+91 9820445566",
      createdAt: "2026-11-21T10:00:00.000Z",
    },
    {
      id: "prop-lodha-excellus",
      slug: "lodha-excellus-worli-south",
      title: "Lodha Excellus Towers",
      description:
        "Ultra-spacious residences in Worli with uninterrupted Arabian Sea vistas, landscaped sky gardens, and bespoke wellness club access.",
      listingType: "buy",
      category: "residential",
      propertyType: "Flat",
      city: "Mumbai",
      locality: "Worli",
      zone: "South Zone",
      address: "Dr. Annie Besant Road, Worli, Mumbai 400018",
      pricePaise: 5400000000, // ₹5.40 Cr
      carpetAreaSqFt: 1940,
      bedrooms: 4,
      bathrooms: 4,
      bhkLabel: "3 & 4 BHK",
      possessionStatus: "Under Construction",
      possessionDate: "Dec 2027",
      furnishing: "Semi Furnished",
      verified: true,
      isFeatured: true,
      isHotDeal: true,
      reraId: "P51900051109",
      amenities: [
        "Sky Observatory",
        "Olympic Pool",
        "Banquet Hall",
        "Kids Play Arena",
        "3-Tier Security",
      ],
      images: ["/images/property-exterior.jpg", "/images/property-interior.jpg"],
      status: "published",
      assignedAgentId: "674000000000000000000003",
      agentName: "Ashish Kulkarni",
      agentEmail: "ashish.agent@plfsproperties.com",
      agentPhone: "+91 9820778899",
      createdAt: "2026-11-20T10:00:00.000Z",
    },
    {
      id: "prop-powai-lakeview",
      slug: "powai-lakeview-villas-central",
      title: "Hiranandani Lakeview Greens",
      description:
        "Low-density garden villa residences overlooking Powai Lake, featuring private courtyard terraces, smart home automation, and clubhouse privileges.",
      listingType: "buy",
      category: "residential",
      propertyType: "Villa",
      city: "Mumbai",
      locality: "Powai",
      zone: "Central Zone",
      address: "Central Avenue, Hiranandani Gardens, Powai, Mumbai 400076",
      pricePaise: 3250000000, // ₹3.25 Cr
      carpetAreaSqFt: 2150,
      bedrooms: 4,
      bathrooms: 4,
      bhkLabel: "4 BHK",
      possessionStatus: "Ready to Move",
      possessionDate: "Immediate",
      furnishing: "Semi Furnished",
      verified: true,
      isFeatured: false,
      isHotDeal: true,
      reraId: "P51800033820",
      amenities: [
        "Private Lawn",
        "Lake Promenade",
        "Tennis Court",
        "Power Backup",
        "Covered Garage",
      ],
      images: ["/images/why-choose-family.jpg", "/images/property-interior.jpg"],
      status: "published",
      assignedAgentId: "674000000000000000000003",
      agentName: "Ashish Kulkarni",
      agentEmail: "ashish.agent@plfsproperties.com",
      agentPhone: "+91 9820778899",
      createdAt: "2026-11-19T10:00:00.000Z",
    },
    {
      id: "prop-dadar-heritage",
      slug: "dadar-shivaji-park-residences",
      title: "Shivaji Park Crest",
      description:
        "Well-appointed 2 BHK corner apartment minutes from Shivaji Park and Dadar TT, ideal for families seeking central Mumbai connectivity.",
      listingType: "buy",
      category: "residential",
      propertyType: "Apartment",
      city: "Mumbai",
      locality: "Dadar West",
      zone: "Central Zone",
      address: "Cadell Road, Dadar West, Mumbai 400028",
      pricePaise: 2450000000, // ₹2.45 Cr
      carpetAreaSqFt: 980,
      bedrooms: 2,
      bathrooms: 2,
      bhkLabel: "2 BHK",
      possessionStatus: "Ready to Move",
      possessionDate: "Ready to Move",
      furnishing: "Semi Furnished",
      verified: true,
      isFeatured: false,
      isHotDeal: true,
      reraId: "P51900041205",
      amenities: [
        "Senior Citizen Park",
        "Gymnasium",
        "2 Covered Parking",
        "Intercom",
      ],
      images: ["/images/property-interior.jpg", "/images/property-exterior.jpg"],
      status: "published",
      assignedAgentId: "674000000000000000000003",
      agentName: "Ashish Kulkarni",
      agentEmail: "ashish.agent@plfsproperties.com",
      agentPhone: "+91 9820778899",
      createdAt: "2026-11-18T10:00:00.000Z",
    },
    {
      id: "prop-rent-bandra",
      slug: "carter-road-furnished-2bhk-rent",
      title: "Carter Promenade Suites",
      description:
        "Designer fully furnished 2 BHK apartment for rent off Carter Road with modular kitchen, split ACs, sea breeze balcony, and dedicated parking.",
      listingType: "rent",
      category: "residential",
      propertyType: "Apartment",
      city: "Mumbai",
      locality: "Bandra West",
      zone: "West Zone",
      address: "Carter Road, Bandra West, Mumbai 400050",
      pricePaise: 11500000, // ₹1.15 L/mo
      carpetAreaSqFt: 1080,
      bedrooms: 2,
      bathrooms: 2,
      bhkLabel: "2 BHK",
      possessionStatus: "Ready to Move",
      possessionDate: "Immediate",
      furnishing: "Fully Furnished",
      preferredTenant: "Family",
      verified: true,
      isFeatured: false,
      isHotDeal: true,
      amenities: [
        "Modular Kitchen",
        "Sea Breeze Balcony",
        "24x7 Water & Power",
        "CCTV Security",
      ],
      images: ["/images/property-interior.jpg", "/images/hero-rent.jpg"],
      status: "published",
      assignedAgentId: "674000000000000000000002",
      agentName: "Pratik Deshmukh",
      agentEmail: "agent@plfsproperties.com",
      agentPhone: "+91 9820445566",
      createdAt: "2026-11-17T10:00:00.000Z",
    },
    {
      id: "prop-rent-andheri",
      slug: "lokhandwala-1bhk-bachelor-friendly-rent",
      title: "Lokhandwala Palm Residency",
      description:
        "Bright semi-furnished 1 BHK residence near Lokhandwala Back Road, walking distance to metro station, cafes, and corporate hubs.",
      listingType: "rent",
      category: "residential",
      propertyType: "Flat",
      city: "Mumbai",
      locality: "Andheri West",
      zone: "West Zone",
      address: "Lokhandwala Complex, Andheri West, Mumbai 400053",
      pricePaise: 4800000, // ₹48,000/mo
      carpetAreaSqFt: 620,
      bedrooms: 1,
      bathrooms: 1,
      bhkLabel: "1 BHK",
      possessionStatus: "Ready to Move",
      possessionDate: "Immediate",
      furnishing: "Semi Furnished",
      preferredTenant: "Any",
      verified: true,
      isFeatured: false,
      isHotDeal: false,
      amenities: ["Lift", "Piped Gas", "Metro 300m", "24x7 Security"],
      images: ["/images/property-interior.jpg", "/images/property-exterior.jpg"],
      status: "published",
      assignedAgentId: "674000000000000000000002",
      agentName: "Pratik Deshmukh",
      agentEmail: "agent@plfsproperties.com",
      agentPhone: "+91 9820445566",
      createdAt: "2026-11-16T10:00:00.000Z",
    },
    {
      id: "prop-rent-thane",
      slug: "thane-ghodbunder-3bhk-family-rent",
      title: "Emerald Greens Thane",
      description:
        "Spacious 3 BHK family home in a gated township on Ghodbunder Road with school bus bay, clubhouse, and green jogging track.",
      listingType: "rent",
      category: "residential",
      propertyType: "Apartment",
      city: "Thane",
      locality: "Thane West",
      zone: "North Zone",
      address: "Ghodbunder Road, Thane West, Thane 400607",
      pricePaise: 5200000, // ₹52,000/mo
      carpetAreaSqFt: 1240,
      bedrooms: 3,
      bathrooms: 2,
      bhkLabel: "3 BHK",
      possessionStatus: "Ready to Move",
      possessionDate: "Immediate",
      furnishing: "Unfurnished",
      preferredTenant: "Family",
      verified: true,
      isFeatured: false,
      isHotDeal: false,
      amenities: [
        "Gated Township",
        "Swimming Pool",
        "Children's Park",
        "Covered Parking",
      ],
      images: ["/images/property-exterior.jpg", "/images/property-interior.jpg"],
      status: "published",
      assignedAgentId: "674000000000000000000003",
      agentName: "Ashish Kulkarni",
      agentEmail: "ashish.agent@plfsproperties.com",
      agentPhone: "+91 9820778899",
      createdAt: "2026-11-15T10:00:00.000Z",
    },
    {
      id: "prop-comm-bkc",
      slug: "bkc-one-corporate-office-space",
      title: "BKC One Grade-A Suite",
      description:
        "LEED-Gold certified Grade-A corporate office floorplate in Bandra-Kurla Complex featuring reception lounge, boardrooms, and fiber redundancy.",
      listingType: "rent",
      category: "commercial",
      propertyType: "Office Space",
      city: "Mumbai",
      locality: "BKC",
      zone: "East Zone",
      address: "G Block, Bandra-Kurla Complex, Mumbai 400051",
      pricePaise: 32000000, // ₹3.20 L/mo
      carpetAreaSqFt: 2400,
      bhkLabel: "2,400 Sq. Ft.",
      possessionStatus: "Ready to Move",
      possessionDate: "Immediate",
      furnishing: "Fully Furnished",
      verified: true,
      isFeatured: false,
      isHotDeal: true,
      reraId: "P51800060120",
      amenities: [
        "100% DG Backup",
        "Central HVAC",
        "Conference Suites",
        "Cafeteria",
        "Access Control",
      ],
      images: ["/images/property-commercial.jpg", "/images/hero-commercial.jpg"],
      status: "published",
      assignedAgentId: "674000000000000000000003",
      agentName: "Ashish Kulkarni",
      agentEmail: "ashish.agent@plfsproperties.com",
      agentPhone: "+91 9820778899",
      createdAt: "2026-11-14T10:00:00.000Z",
    },
    {
      id: "prop-comm-andheri-retail",
      slug: "andheri-high-street-retail-showroom",
      title: "Link Road Flagship Showroom",
      description:
        "Corner double-height retail showroom on Andheri Link Road with 45 ft frontage, high footfall, and dedicated basement loading bay.",
      listingType: "buy",
      category: "commercial",
      propertyType: "Showroom",
      city: "Mumbai",
      locality: "Andheri West",
      zone: "West Zone",
      address: "New Link Road, Andheri West, Mumbai 400053",
      pricePaise: 6200000000, // ₹6.20 Cr
      carpetAreaSqFt: 1850,
      bhkLabel: "1,850 Sq. Ft.",
      possessionStatus: "Ready to Move",
      possessionDate: "Ready to Move",
      furnishing: "Unfurnished",
      verified: true,
      isFeatured: false,
      isHotDeal: false,
      reraId: "P51800048811",
      amenities: [
        "45 ft Glass Frontage",
        "Customer Parking",
        "3-Phase Power",
        "Fire NOC",
      ],
      images: ["/images/hero-commercial.jpg", "/images/property-commercial.jpg"],
      status: "published",
      assignedAgentId: "674000000000000000000002",
      agentName: "Pratik Deshmukh",
      agentEmail: "agent@plfsproperties.com",
      agentPhone: "+91 9820445566",
      createdAt: "2026-11-13T10:00:00.000Z",
    },
    {
      id: "prop-comm-cowork-lower-parel",
      slug: "lower-parel-managed-office-hub",
      title: "Peninsula Managed Workspace",
      description:
        "Plug-and-play managed co-working floor in Lower Parel for 35-seat teams with private cabins, acoustic pods, and metro skywalk access.",
      listingType: "rent",
      category: "commercial",
      propertyType: "Co-Working",
      city: "Mumbai",
      locality: "Lower Parel",
      zone: "South Zone",
      address: "Senapati Bapat Marg, Lower Parel, Mumbai 400013",
      pricePaise: 18500000, // ₹1.85 L/mo
      carpetAreaSqFt: 1450,
      bhkLabel: "1,450 Sq. Ft.",
      possessionStatus: "Ready to Move",
      possessionDate: "Immediate",
      furnishing: "Fully Furnished",
      verified: true,
      isFeatured: false,
      isHotDeal: false,
      amenities: [
        "35 Workstations",
        "High-Speed Leased Line",
        "Reception Services",
        "Meeting Rooms",
      ],
      images: ["/images/property-commercial.jpg", "/images/hero-commercial.jpg"],
      status: "published",
      assignedAgentId: "674000000000000000000003",
      agentName: "Ashish Kulkarni",
      agentEmail: "ashish.agent@plfsproperties.com",
      agentPhone: "+91 9820778899",
      createdAt: "2026-11-12T10:00:00.000Z",
    },
    {
      id: "prop-land-panvel",
      slug: "navi-mumbai-panvel-na-residential-plot",
      title: "Panvel Crest NA Villa Plot",
      description:
        "Clear-title CIDCO-approved NA residential plot near Navi Mumbai International Airport corridor with internal concrete roads, water & power lines.",
      listingType: "buy",
      category: "plot",
      propertyType: "Residential Plot",
      city: "Navi Mumbai",
      locality: "Panvel",
      zone: "East Zone",
      address: "New Panvel Sector 15, Navi Mumbai 410206",
      pricePaise: 1450000000, // ₹1.45 Cr
      carpetAreaSqFt: 3200,
      bhkLabel: "3,200 Sq. Ft. Plot",
      possessionStatus: "Ready to Move",
      possessionDate: "Immediate",
      verified: true,
      isFeatured: false,
      isHotDeal: false,
      reraId: "P52000044112",
      amenities: [
        "Clear 7/12 Extract",
        "Boundary Wall",
        "40 ft Internal Road",
        "Underground Utilities",
      ],
      images: ["/images/why-choose-family.jpg", "/images/property-exterior.jpg"],
      status: "published",
      assignedAgentId: "674000000000000000000002",
      agentName: "Pratik Deshmukh",
      agentEmail: "agent@plfsproperties.com",
      agentPhone: "+91 9820445566",
      createdAt: "2026-11-11T10:00:00.000Z",
    },
    {
      id: "prop-land-alibaug",
      slug: "alibaug-coastal-freehold-land-parcel",
      title: "Mandwa Coastal Freehold Land",
      description:
        "Prime freehold coastal land parcel 12 minutes from Mandwa Ro-Ro Jetty, ideal for boutique villa development or weekend retreat.",
      listingType: "buy",
      category: "land",
      propertyType: "Freehold Land",
      city: "Alibaug",
      locality: "Mandwa",
      zone: "South Zone",
      address: "Mandwa-Alibaug Highway, Raigad 402201",
      pricePaise: 2900000000, // ₹2.90 Cr
      carpetAreaSqFt: 8500,
      bhkLabel: "8,500 Sq. Ft. Land",
      possessionStatus: "Ready to Move",
      possessionDate: "Immediate",
      verified: true,
      isFeatured: false,
      isHotDeal: false,
      reraId: "P52000050188",
      amenities: [
        "Clear Title Deed",
        "12 min from Ro-Ro Jetty",
        "Municipal Water Line",
        "Fenced Perimeter",
      ],
      images: ["/images/why-choose-family.jpg", "/images/hero-home.jpg"],
      status: "published",
      assignedAgentId: "674000000000000000000003",
      agentName: "Ashish Kulkarni",
      agentEmail: "ashish.agent@plfsproperties.com",
      agentPhone: "+91 9820778899",
      createdAt: "2026-11-10T10:00:00.000Z",
    },
  ];

  const requirements: RequirementRecord[] = [
    {
      id: "req-1",
      userId: "674000000000000000000001",
      title: "2 & 3 BHK Family Home in Andheri or Bandra",
      listingType: "buy",
      category: "residential",
      city: "Mumbai",
      locality: "Andheri",
      minBudgetPaise: 1500000000, // ₹1.50 Cr
      maxBudgetPaise: 5000000000, // ₹5.00 Cr
      minAreaSqFt: 950,
      bhk: "2 & 3 BHK",
      notes: "Prefer metro proximity and verified RERA registration.",
      createdAt: "2026-11-19T14:00:00.000Z",
    },
  ];

  const subscriptions: PreviewSubscription[] = [
    {
      id: "sub-1",
      userId: "674000000000000000000001",
      userName: "Aarav Sharma",
      userEmail: "customer@plfsproperties.com",
      planId: "premium",
      planName: "Premium Plan",
      pricePaise: 50000, // ₹500
      totalCredits: 10,
      remainingCredits: 8,
      validFrom: "2026-11-01T00:00:00.000Z",
      validUntil: "2026-12-01T00:00:00.000Z",
      status: "active",
    },
  ];

  const unlocks: PreviewContactUnlock[] = [
    {
      id: "unlock-1",
      userId: "674000000000000000000001",
      userName: "Aarav Sharma",
      userEmail: "customer@plfsproperties.com",
      propertyId: "prop-aurora-bandra",
      propertyTitle: "Aurora Crest Residences",
      locality: "Bandra West, Mumbai",
      agentName: "Pratik Deshmukh",
      agentPhone: "+91 9820445566",
      agentEmail: "agent@plfsproperties.com",
      creditsUsed: 1,
      unlockedAt: "2026-11-21T16:15:00.000Z",
    },
  ];

  return {
    users,
    properties,
    requirements,
    savedPropertyIdsByUser: {
      "674000000000000000000001": [
        "prop-skyline-andheri",
        "prop-aurora-bandra",
      ],
    },
    subscriptions,
    unlocks,
    inquiries: [],
  };
}

export function getPreviewStore(): PreviewStore {
  if (!globalThis.plfsPreviewStore) {
    globalThis.plfsPreviewStore = buildInitialStore();
  }
  return globalThis.plfsPreviewStore;
}
