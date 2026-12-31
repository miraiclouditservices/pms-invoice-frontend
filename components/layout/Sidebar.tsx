'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Gauge,
  Network,
  Building2,
  Users,
  ShieldCheck,
  Receipt,
  PlusCircle,
  CreditCard,
  Mail,
  SlidersHorizontal,
  TrendingUp,
  Bell,
  Settings,
  DoorOpen,
  UserCheck,
  CalendarCheck2,
  SquareParking,
  Wrench,
  MessageSquare,
  FileText,
  Video,
  ClipboardCheck,
  Cpu,
  Store,
  Layers,
  LayoutGrid,
  Home,
  Briefcase,
  Laptop,
  LogOut,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

interface NavItem {
  name: string;
  href: string;
  icon: LucideIcon;
  badge?: string | number;
  roles?: string[];
  propertyTypes?: string[];
}

interface NavSection {
  title: string;
  roles?: string[];
  items: NavItem[];
}

interface PropertyTypeConfig {
  badgeLabel: string;
  icon: LucideIcon;
  infrastructureTitle: string;
  buildingsLabel: string;
  floorsLabel: string;
  unitsLabel: string;
  occupancyTitle: string;
  occupanciesLabel: string;
  allocationsLabel: string;
  residentsLabel: string;
  agreementsLabel: string;
  servicesTitle: string;
  bookingsLabel: string;
  billingLabel: string;
  visitorsLabel: string;
  parkingLabel: string;
  maintenanceTitle: string;
  complaintsLabel: string;
}

const PROPERTY_CONFIGS: Record<string, PropertyTypeConfig> = {
  RESIDENTIAL: {
    badgeLabel: 'Residential Society',
    icon: Home,
    infrastructureTitle: 'Towers & Spaces',
    buildingsLabel: 'Towers & Wings',
    floorsLabel: 'Floors',
    unitsLabel: 'Flats & Apartments',
    occupancyTitle: 'Residents & Tenancy',
    occupanciesLabel: 'Resident Directory',
    allocationsLabel: 'Flat Allocations',
    residentsLabel: 'Residents & Owners',
    agreementsLabel: 'Tenancy Agreements',
    servicesTitle: 'Society Services',
    bookingsLabel: 'Clubhouse & Amenities',
    billingLabel: 'Maintenance Bills & Dues',
    visitorsLabel: 'Visitor & Maid Passes',
    parkingLabel: 'Resident Parking Bays',
    maintenanceTitle: 'Society Helpdesk',
    complaintsLabel: 'Complaints & Requests',
  },
  COMMERCIAL: {
    badgeLabel: 'Commercial Real Estate',
    icon: Briefcase,
    infrastructureTitle: 'Towers & Leasable Space',
    buildingsLabel: 'Office Towers & Blocks',
    floorsLabel: 'Floor Plates',
    unitsLabel: 'Office Suites & Retail',
    occupancyTitle: 'Corporate Tenancy',
    occupanciesLabel: 'Lease Occupancies',
    allocationsLabel: 'Suite & Floor Allocations',
    residentsLabel: 'Tenant Companies',
    agreementsLabel: 'Master Leases & Contracts',
    servicesTitle: 'Commercial Operations',
    bookingsLabel: 'Boardrooms & Lounges',
    billingLabel: 'Rent, CAM & Invoices',
    visitorsLabel: 'Employee & Guest Badges',
    parkingLabel: 'Reserved Tenant Parking',
    maintenanceTitle: 'Facilities & SLA',
    complaintsLabel: 'Facility SLA Tickets',
  },
  COWORKING: {
    badgeLabel: 'Co-working Hub',
    icon: Laptop,
    infrastructureTitle: 'Hub & Workspaces',
    buildingsLabel: 'Hubs & Centres',
    floorsLabel: 'Floors & Zones',
    unitsLabel: 'Desks, Cabins & Pods',
    occupancyTitle: 'Community & Members',
    occupanciesLabel: 'Member Directory',
    allocationsLabel: 'Desk & Seat Allocations',
    residentsLabel: 'Coworking Members',
    agreementsLabel: 'Membership Plans',
    servicesTitle: 'Flex Services',
    bookingsLabel: 'Meeting Rooms & Credits',
    billingLabel: 'Subscriptions & Invoices',
    visitorsLabel: 'Guest Check-in & Passes',
    parkingLabel: 'Member Parking Slots',
    maintenanceTitle: 'Workspace Helpdesk',
    complaintsLabel: 'Helpdesk & Requests',
  },
  ALL: {
    badgeLabel: 'Multi-Property PMS',
    icon: Building2,
    infrastructureTitle: 'Infrastructure & Spaces',
    buildingsLabel: 'Buildings & Blocks',
    floorsLabel: 'Floors',
    unitsLabel: 'Units & Spaces',
    occupancyTitle: 'Occupancy & Contracts',
    occupanciesLabel: 'Occupancy Directory',
    allocationsLabel: 'Space Allocations',
    residentsLabel: 'Residents & Tenants',
    agreementsLabel: 'Agreements & Leases',
    servicesTitle: 'Services & Operations',
    bookingsLabel: 'Bookings & Facilities',
    billingLabel: 'Billing & Invoices',
    visitorsLabel: 'Visitors & Gate Passes',
    parkingLabel: 'Parking Bays',
    maintenanceTitle: 'Facility Maintenance',
    complaintsLabel: 'Complaints & SLA',
  },
};

const HREF_TO_MODULE_KEY: Record<string, string> = {
  '/dashboard': 'dashboard',
  '/properties': 'properties',
  '/users': 'users',
  '/roles': 'roles',
  '/buildings': 'buildings',
  '/floors': 'floors',
  '/units': 'units',
  '/occupancies': 'occupancies',
  '/allocations': 'allocations',
  '/residents': 'residents',
  '/agreements': 'agreements',
  '/invoices/dashboard': 'invoice_dashboard',
  '/invoices': 'invoices',
  '/invoices/create': 'invoice_create',
  '/invoices/customers': 'invoice_customers',
  '/invoices/payments': 'invoice_payments',
  '/invoices/emails': 'invoice_emails',
  '/invoices/settings': 'invoice_settings',
  '/bookings': 'bookings',
  '/cctv': 'cctv',
  '/billing': 'billing',
  '/visitors': 'visitors',
  '/parking': 'parking',
  '/complaints': 'complaints',
  '/work-orders': 'work_orders',
  '/assets-amc': 'assets_amc',
  '/vendors': 'vendors',
  '/reports': 'reports',
  '/chat': 'chat',
  '/notifications': 'notifications',
  '/settings': 'settings',
};

const SidebarComponent: React.FC<SidebarProps> = ({ isOpen = false, onClose }) => {
  const pathname = usePathname();
  const { user, organisation, activeProperty, activePropertyType, logout, hasPermission } = useAuth();
  const { notifications } = useSocket();

  const primaryRole = user?.primaryRole?.toUpperCase() || (user?.isPlatformAdmin ? 'PLATFORM_OWNER' : 'VIEWER');
  const isPlatformOwner = user?.isPlatformAdmin || primaryRole === 'PLATFORM_OWNER';
  const propType = activePropertyType || activeProperty?.propertyType?.toUpperCase() || organisation?.type?.toUpperCase() || 'ALL';
  const typeConfig = PROPERTY_CONFIGS[propType] || PROPERTY_CONFIGS.ALL;
  const TypeIcon = typeConfig.icon;

  const isActive = (path: string) => {
    if (path === '/invoices') {
      return pathname === '/invoices';
    }
    return pathname === path || pathname.startsWith(`${path}/`);
  };

  // Role categorization helpers
  const isOrgAdmin = ['ORGANISATION_OWNER', 'ORGANISATION_ADMIN'].includes(primaryRole);
  const isResident = primaryRole === 'RESIDENT';
  const isTenant = ['TENANT', 'COMMERCIAL_TENANT'].includes(primaryRole);
  const isMember = ['MEMBER', 'COWORKING_MEMBER'].includes(primaryRole);
  const isSecurity = primaryRole === 'SECURITY_GUARD';
  const isAccountant = primaryRole === 'ACCOUNTANT';
  const isFacility = ['FACILITY_MANAGER', 'TECHNICIAN'].includes(primaryRole);
  const isTaxInvoiceOnly = primaryRole === 'TAX_INVOICE_USER';

  // Dynamic Navigation Sections based on Business Logins & Roles
  const getNavSections = (): NavSection[] => {
    // 0. DEDICATED TAX INVOICE + CASHFREE + EMAIL AUTOMATION SUITE
    if (isTaxInvoiceOnly) {
      return [
        {
          title: 'Tax Invoice Operations',
          items: [
            { name: 'Invoice Dashboard', href: '/invoices/dashboard', icon: Gauge },
            { name: 'All Tax Invoices', href: '/invoices', icon: Receipt },
            { name: 'Create Tax Invoice', href: '/invoices/create', icon: PlusCircle },
            { name: 'Customer Directory', href: '/invoices/customers', icon: Users },
          ],
        },
        {
          title: 'Payments & Automation',
          items: [
            { name: 'Cashfree Payment Links', href: '/invoices/payments', icon: CreditCard },
            { name: 'Email Automation Logs', href: '/invoices/emails', icon: Mail },
            { name: 'Invoice & Gateway Settings', href: '/invoices/settings', icon: SlidersHorizontal },
          ],
        },
      ];
    }

    // 1. PLATFORM OWNER / SUPER ADMIN
    if (isPlatformOwner) {
      return [
        {
          title: 'Platform Overview',
          items: [
            { name: 'Global Dashboard', href: '/dashboard', icon: LayoutDashboard },
          ],
        },
        {
          title: 'Platform Governance',
          items: [
            { name: 'Organisations', href: '/organisations', icon: Network },
            { name: 'Properties', href: '/properties', icon: Building2 },
            { name: 'Global Users & Staff', href: '/users', icon: Users },
            { name: 'Roles & RBAC Matrix', href: '/roles', icon: ShieldCheck },
          ],
        },
        {
          title: 'Tax Invoices & Cashfree',
          items: [
            { name: 'Invoice Dashboard', href: '/invoices/dashboard', icon: Gauge },
            { name: 'All Invoices', href: '/invoices', icon: Receipt },
            { name: 'Create Invoice', href: '/invoices/create', icon: PlusCircle },
            { name: 'Customers', href: '/invoices/customers', icon: Users },
            { name: 'Transactions', href: '/invoices/payments', icon: CreditCard },
            { name: 'Email History', href: '/invoices/emails', icon: Mail },
            { name: 'Invoice Settings', href: '/invoices/settings', icon: SlidersHorizontal },
          ],
        },
        {
          title: 'Intelligence & Audit',
          items: [
            { name: 'Global Analytics', href: '/reports', icon: TrendingUp },
            { name: 'Notifications', href: '/notifications', icon: Bell, badge: notifications.length || undefined },
            { name: 'Platform Settings', href: '/settings', icon: Settings },
          ],
        },
      ];
    }

    // 2. RESIDENT (Apartment / Residential Society)
    if (isResident) {
      return [
        {
          title: 'My Residence',
          items: [
            { name: 'Resident Dashboard', href: '/dashboard', icon: LayoutDashboard },
            { name: 'My Flat / Space', href: '/units', icon: DoorOpen },
          ],
        },
        {
          title: 'Daily Services & Gate',
          items: [
            { name: 'Visitor Passes', href: '/visitors', icon: UserCheck },
            { name: 'Amenity Bookings', href: '/bookings', icon: CalendarCheck2 },
            { name: 'Maintenance Bills', href: '/billing', icon: Receipt },
            { name: 'My Parking Slot', href: '/parking', icon: SquareParking },
          ],
        },
        {
          title: 'Helpdesk & Community',
          items: [
            { name: 'Complaints & Requests', href: '/complaints', icon: Wrench },
            { name: 'Society Chat', href: '/chat', icon: MessageSquare, badge: 'Live' },
            { name: 'Alerts', href: '/notifications', icon: Bell, badge: notifications.length || undefined },
            { name: 'My Profile', href: '/settings', icon: Settings },
          ],
        },
      ];
    }

    // 3. COMMERCIAL TENANT REPRESENTATIVE
    if (isTenant) {
      return [
        {
          title: 'Tenant Workspace',
          items: [
            { name: 'Tenant Dashboard', href: '/dashboard', icon: LayoutDashboard },
            { name: 'Leased Offices', href: '/units', icon: DoorOpen },
            { name: 'Master Leases', href: '/agreements', icon: FileText },
          ],
        },
        {
          title: 'Operations & Access',
          items: [
            { name: 'Employee & Guest Passes', href: '/visitors', icon: UserCheck },
            { name: 'Conference Bookings', href: '/bookings', icon: CalendarCheck2 },
            { name: 'CAM & Rent Invoices', href: '/billing', icon: Receipt },
            { name: 'Reserved Parking', href: '/parking', icon: SquareParking },
          ],
        },
        {
          title: 'Support & Comms',
          items: [
            { name: 'Facility Tickets', href: '/complaints', icon: Wrench },
            { name: 'Management Chat', href: '/chat', icon: MessageSquare, badge: 'Live' },
            { name: 'Notifications', href: '/notifications', icon: Bell, badge: notifications.length || undefined },
            { name: 'Account Settings', href: '/settings', icon: Settings },
          ],
        },
      ];
    }

    // 4. COWORKING MEMBER
    if (isMember) {
      return [
        {
          title: 'Member Hub',
          items: [
            { name: 'Member Dashboard', href: '/dashboard', icon: LayoutDashboard },
            { name: 'My Desks & Cabins', href: '/units', icon: DoorOpen },
          ],
        },
        {
          title: 'Reservations & Dues',
          items: [
            { name: 'Book Room / Desk', href: '/bookings', icon: CalendarCheck2 },
            { name: 'Membership Invoices', href: '/billing', icon: Receipt },
            { name: 'Guest Check-in', href: '/visitors', icon: UserCheck },
          ],
        },
        {
          title: 'Help & Networking',
          items: [
            { name: 'Helpdesk Tickets', href: '/complaints', icon: Wrench },
            { name: 'Coworking Chat', href: '/chat', icon: MessageSquare, badge: 'Live' },
            { name: 'Notifications', href: '/notifications', icon: Bell, badge: notifications.length || undefined },
            { name: 'Preferences', href: '/settings', icon: Settings },
          ],
        },
      ];
    }

    // 5. SECURITY GUARD
    if (isSecurity) {
      return [
        {
          title: 'Gate Security Operations',
          items: [
            { name: 'Gate Dashboard', href: '/dashboard', icon: LayoutDashboard },
            { name: 'CCTV Surveillance', href: '/cctv', icon: Video, badge: 'Live' },
            { name: 'Visitor Passes & QR', href: '/visitors', icon: UserCheck },
            { name: 'Vehicle & Parking Bay', href: '/parking', icon: SquareParking },
          ],
        },
        {
          title: 'Communications',
          items: [
            { name: 'Duty Notifications', href: '/notifications', icon: Bell, badge: notifications.length || undefined },
            { name: 'Security Chat', href: '/chat', icon: MessageSquare },
            { name: 'Profile', href: '/settings', icon: Settings },
          ],
        },
      ];
    }

    // 6. ACCOUNTANT / FINANCIAL AUDITOR
    if (isAccountant) {
      return [
        {
          title: 'Financial Overview',
          items: [
            { name: 'Financial Dashboard', href: '/dashboard', icon: LayoutDashboard },
          ],
        },
        {
          title: 'Tax Invoices & Cashfree',
          items: [
            { name: 'Invoice Dashboard', href: '/invoices/dashboard', icon: Gauge },
            { name: 'All Invoices', href: '/invoices', icon: Receipt },
            { name: 'Create Invoice', href: '/invoices/create', icon: PlusCircle },
            { name: 'Customers', href: '/invoices/customers', icon: Users },
            { name: 'Transactions', href: '/invoices/payments', icon: CreditCard },
            { name: 'Email History', href: '/invoices/emails', icon: Mail },
            { name: 'Invoice Settings', href: '/invoices/settings', icon: SlidersHorizontal },
          ],
        },
        {
          title: 'Billing & Contracts',
          items: [
            { name: 'Billing & Payments', href: '/billing', icon: Receipt },
            { name: 'Agreements & Leases', href: '/agreements', icon: FileText },
            { name: 'Occupancy & Units', href: '/units', icon: DoorOpen },
            { name: 'Residents & Tenants', href: '/residents', icon: Users },
          ],
        },
        {
          title: 'Analytics & Audit',
          items: [
            { name: 'Financial Reports', href: '/reports', icon: TrendingUp },
            { name: 'Audit Notifications', href: '/notifications', icon: Bell, badge: notifications.length || undefined },
            { name: 'Settings', href: '/settings', icon: Settings },
          ],
        },
      ];
    }

    // 7. FACILITY MANAGER / TECHNICIAN
    if (isFacility) {
      return [
        {
          title: 'Facility Operations',
          items: [
            { name: 'Facility Dashboard', href: '/dashboard', icon: LayoutDashboard },
          ],
        },
        {
          title: 'Maintenance Execution',
          items: [
            { name: 'Complaints & SLA', href: '/complaints', icon: Wrench },
            { name: 'Work Orders Dispatch', href: '/work-orders', icon: ClipboardCheck },
            { name: 'AMC & Assets Registry', href: '/assets-amc', icon: Cpu },
            { name: 'Certified Vendors', href: '/vendors', icon: Store },
            { name: 'Parking & Bays', href: '/parking', icon: SquareParking },
          ],
        },
        {
          title: 'Comms & Tools',
          items: [
            { name: 'Operations Chat', href: '/chat', icon: MessageSquare, badge: 'Live' },
            { name: 'SLA Notifications', href: '/notifications', icon: Bell, badge: notifications.length || undefined },
            { name: 'Settings', href: '/settings', icon: Settings },
          ],
        },
      ];
    }

    // 8. ORGANISATION ADMIN / PROPERTY MANAGER (Full Enterprise Suite)
    const sections: NavSection[] = [
      {
        title: 'Overview',
        items: [
          { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
        ],
      },
    ];

    if (isOrgAdmin) {
      sections.push({
        title: 'Properties & Teams',
        items: [
          { name: 'Properties', href: '/properties', icon: Building2 },
          { name: 'Users & Staff', href: '/users', icon: Users },
          { name: 'Roles & Permissions', href: '/roles', icon: ShieldCheck },
        ],
      });
    } else if (primaryRole === 'PROPERTY_MANAGER') {
      sections.push({
        title: 'Properties & Staff',
        items: [
          { name: 'Properties', href: '/properties', icon: Building2 },
          { name: 'Users & Staff', href: '/users', icon: Users },
        ],
      });
    }

    sections.push({
      title: typeConfig.infrastructureTitle,
      items: [
        { name: typeConfig.buildingsLabel, href: '/buildings', icon: Building2 },
        { name: typeConfig.floorsLabel, href: '/floors', icon: Layers },
        { name: typeConfig.unitsLabel, href: '/units', icon: DoorOpen },
      ],
    });

    sections.push({
      title: typeConfig.occupancyTitle,
      items: [
        { name: typeConfig.occupanciesLabel, href: '/occupancies', icon: UserCheck },
        { name: typeConfig.allocationsLabel, href: '/allocations', icon: LayoutGrid },
        { name: typeConfig.residentsLabel, href: '/residents', icon: Users },
        { name: typeConfig.agreementsLabel, href: '/agreements', icon: FileText },
      ],
    });

    // Tax Invoice Management section hidden temporarily
    // sections.push({
    //   title: 'Tax Invoice Management',
    //   items: [
    //     { name: 'Invoice Dashboard', href: '/invoices/dashboard', icon: Gauge },
    //     { name: 'All Invoices', href: '/invoices', icon: Receipt },
    //     { name: 'Create Invoice', href: '/invoices/create', icon: PlusCircle },
    //     { name: 'Customers', href: '/invoices/customers', icon: Users },
    //     { name: 'Payment Transactions', href: '/invoices/payments', icon: CreditCard },
    //     { name: 'Email History', href: '/invoices/emails', icon: Mail },
    //     { name: 'Invoice Settings', href: '/invoices/settings', icon: SlidersHorizontal },
    //   ],
    // });

    sections.push({
      title: typeConfig.servicesTitle,
      items: [
        { name: typeConfig.bookingsLabel, href: '/bookings', icon: CalendarCheck2 },
        { name: 'CCTV Surveillance', href: '/cctv', icon: Video, badge: 'Live' },
        { name: typeConfig.billingLabel, href: '/billing', icon: Receipt },
        { name: typeConfig.visitorsLabel, href: '/visitors', icon: UserCheck },
        { name: typeConfig.parkingLabel, href: '/parking', icon: SquareParking },
      ],
    });

    sections.push({
      title: typeConfig.maintenanceTitle,
      items: [
        { name: typeConfig.complaintsLabel, href: '/complaints', icon: Wrench },
        { name: 'Work Orders', href: '/work-orders', icon: ClipboardCheck },
        { name: 'AMC & Assets', href: '/assets-amc', icon: Cpu },
        { name: 'Certified Vendors', href: '/vendors', icon: Store },
      ],
    });

    sections.push({
      title: 'Intelligence & Comms',
      items: [
        { name: 'Reports & Analytics', href: '/reports', icon: TrendingUp },
        { name: 'Live Chat', href: '/chat', icon: MessageSquare, badge: 'Live' },
        { name: 'Notifications', href: '/notifications', icon: Bell, badge: notifications.length || undefined },
        { name: 'Settings', href: '/settings', icon: Settings },
      ],
    });

    return sections;
  };

  const notifCount = notifications.length;
  const hasExplicitModulePerms = Array.isArray(user?.modulePermissions);
  const navSections = useMemo(
    () => {
      const rawSections = getNavSections();
      if (!hasExplicitModulePerms || isPlatformOwner || primaryRole === 'ORGANISATION_OWNER') {
        return rawSections;
      }
      return rawSections
        .map((sec) => ({
          ...sec,
          items: sec.items.filter((item) => {
            const modKey = HREF_TO_MODULE_KEY[item.href];
            if (!modKey) return true;
            return hasPermission(modKey, modKey === 'invoice_create' ? 'create' : 'view');
          }),
        }))
        .filter((sec) => sec.items.length > 0);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isTaxInvoiceOnly, isPlatformOwner, isResident, isTenant, isMember, isSecurity, isAccountant, isFacility, isOrgAdmin, primaryRole, propType, notifCount, hasExplicitModulePerms, user?.modulePermissions, hasPermission]
  );
  const displayName = user?.fullName || `${user?.firstName || 'User'} ${user?.lastName || ''}`.trim();
  const userInitial = (user?.firstName?.[0] || displayName[0] || 'U').toUpperCase();

  return (
    <aside className={`pms-sidebar ${isOpen ? 'is-open' : ''}`} aria-label="Main navigation">
      {/* Fixed Brand Header */}
      <div className="pms-sidebar-brand">
        <Link
          href="/dashboard"
          className="pms-brand-link"
          onClick={onClose}
          title={organisation?.name || 'Mirai PMS'}
        >
          <span className="pms-brand-icon" aria-hidden="true">
            <Building2 size={18} strokeWidth={2} />
          </span>
          <span className="pms-brand-text">
            <span className="pms-brand-name">
              {organisation?.name || 'Mirai PMS'}
            </span>
            {organisation?.type && (
              <span className="pms-brand-subtitle">
                {organisation.type}
              </span>
            )}
          </span>
        </Link>

        <button
          type="button"
          className="pms-sidebar-close"
          onClick={onClose}
          aria-label="Close navigation menu"
          title="Close menu"
        >
          <X size={18} strokeWidth={1.9} />
        </button>
      </div>

      {/* Dynamic Property Mode Banner */}
      {!isPlatformOwner && !isTaxInvoiceOnly && (
        <div className="pms-sidebar-banner-wrap">
          <div className="pms-sidebar-banner">
            <span className="pms-sidebar-banner-main">
              <TypeIcon size={14} strokeWidth={1.9} className="pms-sidebar-banner-icon" />
              <span className="pms-sidebar-banner-label">{typeConfig.badgeLabel}</span>
            </span>
            {activeProperty?.name && (
              <span className="pms-sidebar-banner-chip" title={activeProperty.name}>
                {activeProperty.code || activeProperty.name}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Tax Invoice Specialist Dedicated Mode Banner */}
      {isTaxInvoiceOnly && (
        <div className="pms-sidebar-banner-wrap">
          <div className="pms-sidebar-banner pms-sidebar-banner--accent">
            <span className="pms-sidebar-banner-main">
              <Receipt size={14} strokeWidth={1.9} className="pms-sidebar-banner-icon" />
              <span className="pms-sidebar-banner-label">Tax &amp; Payment Suite</span>
            </span>
            <span className="pms-sidebar-banner-chip pms-sidebar-banner-chip--success">
              Cashfree
            </span>
          </div>
        </div>
      )}

      {/* Independently Scrollable Navigation List */}
      <nav className="pms-sidebar-nav" aria-label="Sidebar sections">
        {navSections.map((sec) => (
          <div key={sec.title} className="pms-nav-group">
            <div className="pms-nav-category">{sec.title}</div>
            <div className="pms-nav-list">
              {sec.items.map((item) => {
                const active = isActive(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={`${sec.title}-${item.href}`}
                    href={item.href}
                    onClick={onClose}
                    className={`pms-nav-link ${active ? 'active' : ''}`}
                    aria-current={active ? 'page' : undefined}
                    title={item.name}
                  >
                    <Icon size={17} strokeWidth={active ? 2 : 1.75} className="pms-nav-icon" />
                    <span className="pms-nav-label">{item.name}</span>
                    {item.badge !== undefined && (
                      <span
                        className={`pms-nav-badge ${
                          item.badge === 'Live' ? 'pms-nav-badge--live' : 'pms-nav-badge--count'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Fixed Bottom User Profile */}
      <div className="pms-sidebar-footer">
        <div className="pms-sidebar-user" title={`${displayName} (${user?.email || ''})`}>
          <div className="pms-sidebar-avatar" aria-hidden="true">
            {userInitial}
          </div>
          <div className="pms-sidebar-user-meta">
            <div className="pms-sidebar-user-name">{displayName}</div>
            <div className="pms-sidebar-user-email">{user?.email || 'authenticated'}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={logout}
          className="pms-sidebar-logout"
          title="Sign Out"
          aria-label="Sign Out"
        >
          <LogOut size={17} strokeWidth={1.85} />
        </button>
      </div>
    </aside>
  );
};

export const Sidebar = React.memo(SidebarComponent);
