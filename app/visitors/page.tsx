'use client';

import React, { useEffect, useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  UserPlus,
  PackageCheck,
  QrCode,
  Clock,
  CheckCircle2,
  AlertTriangle,
  DoorClosed,
  Search,
  RefreshCw,
  ShieldCheck,
  ListChecks,
  Eye,
  Printer,
  Check,
  X,
  LogIn,
  LogOut,
  Car,
  KeyRound,
  Inbox,
  ShieldX,
  Building2,
} from 'lucide-react';
import { apiClient } from '../../lib/apiClient';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { CustomSelect } from '../../components/common/CustomSelect';
import {
  WalkInVisitorModal,
  LogDeliveryModal,
  VisitorDetailsModal,
  VisitorQRModal,
  ReasonModal,
  OtpHandoverModal,
} from '../../components/visitors/VisitorModals';
import type { Visitor, Delivery, VisitorAnalyticsSummary, PropertyType } from '../../lib/models/visitor.types';

type VisitorTab = 'directory' | 'security' | 'approvals' | 'deliveries' | 'overstay';

const PORTFOLIO_OPTIONS = [
  { value: 'ALL', label: 'All Portfolios' },
  { value: 'RESIDENTIAL', label: 'Residential' },
  { value: 'COMMERCIAL', label: 'Commercial' },
  { value: 'COWORKING', label: 'Co-working' },
];

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'All Statuses' },
  { value: 'EXPECTED', label: 'Expected' },
  { value: 'CHECKED_IN', label: 'Inside Property' },
  { value: 'CHECKED_OUT', label: 'Checked Out' },
  { value: 'DENIED', label: 'Denied' },
];

const GATE_OPTIONS = [
  { value: 'Main Gate 1', label: 'Main Gate 1 (North Entrance)' },
  { value: 'Visitor Gate 2', label: 'Visitor Gate 2 (East Turnstile)' },
  { value: 'Service Gate 3', label: 'Service Gate 3 (Goods / Delivery)' },
  { value: 'Emergency Gate', label: 'Emergency Gate (Bypass)' },
];

const createInitialWalkIn = (defaultProp?: any) => {
  const pType: PropertyType = (defaultProp?.propertyType as PropertyType) || 'RESIDENTIAL';
  return {
    visitorName: '',
    mobile: '',
    propertyType: pType,
    propertyId: defaultProp?._id || '',
    propertyName: defaultProp?.name || '',
    buildingId: '',
    buildingName: '',
    floorId: '',
    floorName: '',
    unitId: '',
    unitNumber: '',
    visitorType: pType === 'COMMERCIAL' ? 'CLIENT' : pType === 'COWORKING' ? 'MEETING_GUEST' : 'GUEST',
    hostType: pType === 'COMMERCIAL' ? 'TENANT_EMPLOYEE' : pType === 'COWORKING' ? 'COWORKING_MEMBER' : 'RESIDENT',
    hostName: '',
    hostMobile: '',
    companyName: '',
    purpose: 'Walk-in Visit',
    vehicleNumber: '',
    idProofType: 'AADHAAR',
    idProofNumber: '',
    autoCheckIn: true,
  };
};

const createInitialDelivery = () => ({
  deliveryPersonName: '',
  mobile: '',
  deliveryCompany: 'Swiggy',
  deliveryType: 'FOOD_DELIVERY',
  hostName: '',
  unitNumber: '',
  packageCount: 1,
  packageDescription: '',
});

const getInitials = (name?: string) => {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'VS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
};

export default function VisitorsMasterPage() {
  const { user, activeProperty, properties: authProperties } = useAuth();
  const { socket } = useSocket();
  const isPropertyLocked = Boolean(user?.isPropertyLocked || authProperties.length === 1);

  const [activeTab, setActiveTab] = useState<VisitorTab>('directory');
  const [visitors, setVisitors] = useState<Visitor[]>([]);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [analytics, setAnalytics] = useState<VisitorAnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters
  const [propertyTypeFilter, setPropertyTypeFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal states
  const [selectedVisitor, setSelectedVisitor] = useState<Visitor | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);
  const [showWalkInModal, setShowWalkInModal] = useState(false);
  const [showDeliveryModal, setShowDeliveryModal] = useState(false);
  const [submittingWalkIn, setSubmittingWalkIn] = useState(false);
  const [submittingDelivery, setSubmittingDelivery] = useState(false);

  // Reject / Deny Reason modal
  const [reasonModalMode, setReasonModalMode] = useState<'reject' | 'deny' | null>(null);
  const [reasonText, setReasonText] = useState('');

  // OTP Delivery handover modal
  const [otpDelivery, setOtpDelivery] = useState<Delivery | null>(null);
  const [otpInput, setOtpInput] = useState('');

  // Security gate scanner state
  const [scanCodeInput, setScanCodeInput] = useState('');
  const [scanResult, setScanResult] = useState<any>(null);
  const [scanLoading, setScanLoading] = useState(false);
  const [selectedGate, setSelectedGate] = useState('Main Gate 1');

  // Walk-in form & hierarchy state
  const [walkInData, setWalkInData] = useState(() => createInitialWalkIn(activeProperty));
  const [hierarchyProperties, setHierarchyProperties] = useState<any[]>([]);
  const [hierarchyBuildings, setHierarchyBuildings] = useState<any[]>([]);
  const [hierarchyFloors, setHierarchyFloors] = useState<any[]>([]);
  const [hierarchyUnits, setHierarchyUnits] = useState<any[]>([]);
  const [loadingBuildings, setLoadingBuildings] = useState(false);
  const [loadingFloors, setLoadingFloors] = useState(false);
  const [loadingUnits, setLoadingUnits] = useState(false);
  const [manualUnitEntry, setManualUnitEntry] = useState(false);

  // Delivery form state
  const [deliveryData, setDeliveryData] = useState(createInitialDelivery);

  const loadData = useCallback(
    async (isManual = false) => {
      if (isManual) setRefreshing(true);
      else setLoading(true);

      try {
        const params: any = {};
        if (propertyTypeFilter !== 'ALL') params.propertyType = propertyTypeFilter;
        if (statusFilter !== 'ALL') params.status = statusFilter;
        if (searchQuery.trim()) params.search = searchQuery.trim();
        const bypass = isManual ? { headers: { 'x-bypass-cache': '1' } } : undefined;

        const [visRes, anaRes, delRes] = await Promise.all([
          apiClient.get('/visitors', { params, ...(bypass || {}) }),
          apiClient.get('/visitors/analytics', bypass),
          apiClient.get('/visitors/deliveries', bypass),
        ]);

        if (visRes.data?.success) setVisitors(visRes.data.data || []);
        if (anaRes.data?.success) setAnalytics(anaRes.data.data);
        if (delRes.data?.success) setDeliveries(delRes.data.data || []);
      } catch (err: any) {
        toast.error(err?.response?.data?.message || 'Failed to load visitor records');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [propertyTypeFilter, statusFilter, searchQuery]
  );

  useEffect(() => {
    loadData();
  }, [propertyTypeFilter, statusFilter, activeProperty?._id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Real-time Socket.IO refreshes
  useEffect(() => {
    if (!socket) return;
    const onVisitorEvent = () => loadData(true);
    socket.on('visitor.created', onVisitorEvent);
    socket.on('visitor.checkedIn', onVisitorEvent);
    socket.on('visitor.checkedOut', onVisitorEvent);
    socket.on('visitor.approved', onVisitorEvent);
    socket.on('visitor.rejected', onVisitorEvent);
    return () => {
      socket.off('visitor.created', onVisitorEvent);
      socket.off('visitor.checkedIn', onVisitorEvent);
      socket.off('visitor.checkedOut', onVisitorEvent);
      socket.off('visitor.approved', onVisitorEvent);
      socket.off('visitor.rejected', onVisitorEvent);
    };
  }, [socket, loadData]);

  // Hierarchy loaders
  const loadHierarchyBuildings = async (propertyId: string) => {
    if (!propertyId) {
      setHierarchyBuildings([]);
      return;
    }
    setLoadingBuildings(true);
    try {
      const res = await apiClient.get('/structure/buildings', { params: { propertyId } });
      if (res.data?.success) setHierarchyBuildings(res.data.data || []);
    } catch {
      setHierarchyBuildings([]);
    } finally {
      setLoadingBuildings(false);
    }
  };

  const loadHierarchyFloors = async (buildingId: string) => {
    if (!buildingId) {
      setHierarchyFloors([]);
      return;
    }
    setLoadingFloors(true);
    try {
      const res = await apiClient.get('/structure/floors', { params: { buildingId } });
      if (res.data?.success) setHierarchyFloors(res.data.data || []);
    } catch {
      setHierarchyFloors([]);
    } finally {
      setLoadingFloors(false);
    }
  };

  const loadHierarchyUnits = async (floorId?: string, buildingId?: string) => {
    setLoadingUnits(true);
    try {
      const params: any = {};
      if (floorId) params.floorId = floorId;
      if (buildingId) params.buildingId = buildingId;
      const res = await apiClient.get('/structure/units', { params });
      if (res.data?.success) {
        const list = res.data.data || [];
        setHierarchyUnits(list);
        if (list.length === 0) setManualUnitEntry(true);
      }
    } catch {
      setHierarchyUnits([]);
    } finally {
      setLoadingUnits(false);
    }
  };

  const handleWalkInPropertySelect = (propId: string, propName: string, propType: PropertyType) => {
    const defaultHost =
      propType === 'COMMERCIAL'
        ? 'TENANT_EMPLOYEE'
        : propType === 'COWORKING'
        ? 'COWORKING_MEMBER'
        : 'RESIDENT';
    const defaultVisitor =
      propType === 'COMMERCIAL'
        ? 'CLIENT'
        : propType === 'COWORKING'
        ? 'MEETING_GUEST'
        : 'GUEST';
    setWalkInData((prev) => ({
      ...prev,
      propertyId: propId,
      propertyName: propName,
      propertyType: propType,
      hostType: defaultHost,
      visitorType: defaultVisitor,
      buildingId: '',
      buildingName: '',
      floorId: '',
      floorName: '',
      unitId: '',
      unitNumber: '',
      hostName: '',
      hostMobile: '',
      companyName: '',
    }));
    setManualUnitEntry(false);
    setHierarchyFloors([]);
    setHierarchyUnits([]);
    loadHierarchyBuildings(propId);
  };

  const handleWalkInPortfolioChange = (pType: PropertyType) => {
    const match = hierarchyProperties.find((p: any) => p.propertyType === pType);
    if (match) {
      handleWalkInPropertySelect(match._id, match.name, pType);
    } else {
      const defaultHost =
        pType === 'COMMERCIAL'
          ? 'TENANT_EMPLOYEE'
          : pType === 'COWORKING'
          ? 'COWORKING_MEMBER'
          : 'RESIDENT';
      const defaultVisitor =
        pType === 'COMMERCIAL'
          ? 'CLIENT'
          : pType === 'COWORKING'
          ? 'MEETING_GUEST'
          : 'GUEST';
      setWalkInData((prev) => ({
        ...prev,
        propertyType: pType,
        hostType: defaultHost,
        visitorType: defaultVisitor,
        propertyId: '',
        propertyName: '',
        buildingId: '',
        buildingName: '',
        floorId: '',
        floorName: '',
        unitId: '',
        unitNumber: '',
        hostName: '',
        hostMobile: '',
        companyName: '',
      }));
      setHierarchyBuildings([]);
      setHierarchyFloors([]);
      setHierarchyUnits([]);
    }
  };

  const openWalkInModal = async () => {
    setShowWalkInModal(true);
    setManualUnitEntry(false);
    let props = hierarchyProperties;
    if (props.length === 0) {
      try {
        const res = await apiClient.get('/properties');
        if (res.data?.success) {
          props = res.data.data || [];
          setHierarchyProperties(props);
        }
      } catch {
        props = authProperties;
      }
    }
    if (props.length > 0) {
      const match =
        (activeProperty && props.find((p: any) => p._id === activeProperty._id)) || props[0];
      if (match) {
        handleWalkInPropertySelect(match._id, match.name, match.propertyType || 'RESIDENTIAL');
      }
    }
  };

  const handleWalkInBuildingSelect = (bldgId: string, bldgName: string) => {
    setWalkInData((prev) => ({
      ...prev,
      buildingId: bldgId,
      buildingName: bldgName,
      floorId: '',
      floorName: '',
      unitId: '',
      unitNumber: '',
      hostName: '',
      hostMobile: '',
      companyName: '',
    }));
    setHierarchyUnits([]);
    loadHierarchyFloors(bldgId);
    loadHierarchyUnits(undefined, bldgId);
  };

  const handleWalkInFloorSelect = (flrId: string, flrName: string) => {
    setWalkInData((prev) => ({
      ...prev,
      floorId: flrId,
      floorName: flrName,
      unitId: '',
      unitNumber: '',
      hostName: '',
      hostMobile: '',
      companyName: '',
    }));
    loadHierarchyUnits(flrId, walkInData.buildingId);
  };

  const handleWalkInUnitSelect = (selectedUnitId: string) => {
    if (selectedUnitId === 'MANUAL') {
      setManualUnitEntry(true);
      setWalkInData((prev) => ({ ...prev, unitId: '', unitNumber: '' }));
      return;
    }
    setManualUnitEntry(false);
    const unit = hierarchyUnits.find((u) => u._id === selectedUnitId);
    if (!unit) return;

    let hName = walkInData.hostName;
    let hMobile = walkInData.hostMobile;
    let cName = walkInData.companyName;

    if (walkInData.propertyType === 'RESIDENTIAL' && unit.currentResidentId) {
      hName = unit.currentResidentId.name || unit.currentResidentId.fullName || hName;
      hMobile = unit.currentResidentId.mobile || hMobile;
    } else if (walkInData.propertyType === 'COMMERCIAL' && unit.currentTenantCompanyId) {
      cName = unit.currentTenantCompanyId.companyName || cName;
      hName =
        unit.currentTenantCompanyId.contactPerson ||
        unit.currentTenantCompanyId.companyName ||
        hName;
      hMobile = unit.currentTenantCompanyId.mobile || unit.currentTenantCompanyId.phone || hMobile;
    } else if (walkInData.propertyType === 'COWORKING' && unit.currentMemberId) {
      hName = unit.currentMemberId.memberName || hName;
      cName = unit.currentMemberId.companyName || cName;
      hMobile = unit.currentMemberId.mobile || hMobile;
    }

    setWalkInData((prev) => ({
      ...prev,
      unitId: unit._id,
      unitNumber: unit.unitNumber || unit.spaceNumber || unit.flatNumber || '',
      hostName: hName,
      hostMobile: hMobile,
      companyName: cName,
    }));
  };

  // Actions
  const handleApprove = async (id: string) => {
    try {
      const res = await apiClient.put(`/visitors/${id}/approve`);
      if (res.data?.success) {
        toast.success('Visitor entry approved.');
        loadData(true);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Approval failed');
    }
  };

  const handleConfirmReason = async () => {
    if (!selectedVisitor || !reasonModalMode) return;
    try {
      if (reasonModalMode === 'reject') {
        const res = await apiClient.put(`/visitors/${selectedVisitor._id}/reject`, {
          reason: reasonText,
        });
        if (res.data?.success) toast.success('Visitor request rejected.');
      } else {
        const res = await apiClient.put(`/visitors/${selectedVisitor._id}/deny`, {
          reason: reasonText,
        });
        if (res.data?.success) {
          toast.success('Visitor entry denied and logged.');
          setScanResult(null);
        }
      }
      setReasonModalMode(null);
      setReasonText('');
      loadData(true);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Action failed');
    }
  };

  const handleCheckIn = async (id: string) => {
    try {
      const res = await apiClient.put(`/visitors/${id}/checkin`, { gate: selectedGate });
      if (res.data?.success) {
        toast.success('Visitor checked in at gate.');
        if (scanResult) setScanResult(null);
        loadData(true);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Check-in failed');
    }
  };

  const handleCheckOut = async (id: string) => {
    try {
      const res = await apiClient.put(`/visitors/${id}/checkout`, { gate: selectedGate });
      if (res.data?.success) {
        toast.success('Visitor checked out. Pass closed.');
        if (scanResult) setScanResult(null);
        loadData(true);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Check-out failed');
    }
  };

  const handleVerifyPass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scanCodeInput.trim()) return;
    setScanLoading(true);
    try {
      const res = await apiClient.get(
        `/visitors/verify-pass/${scanCodeInput.trim().toUpperCase()}`,
        { headers: { 'x-bypass-cache': '1' } }
      );
      if (res.data?.success) setScanResult(res.data.data);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Invalid or unrecognized Pass Code');
      setScanResult(null);
    } finally {
      setScanLoading(false);
    }
  };

  const handleWalkInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingWalkIn(true);
    try {
      const res = await apiClient.post('/visitors/walkin', walkInData);
      if (res.data?.success) {
        toast.success('Walk-in visitor registered & admitted.');
        setShowWalkInModal(false);
        setWalkInData(createInitialWalkIn(activeProperty));
        loadData(true);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Error registering walk-in visitor');
    } finally {
      setSubmittingWalkIn(false);
    }
  };

  const handleDeliverySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingDelivery(true);
    try {
      const res = await apiClient.post('/visitors/deliveries', deliveryData);
      if (res.data?.success) {
        toast.success('Delivery logged! Recipient notified with OTP.');
        setShowDeliveryModal(false);
        setDeliveryData(createInitialDelivery());
        loadData(true);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Error logging delivery');
    } finally {
      setSubmittingDelivery(false);
    }
  };

  const handleDeliveryHandoverConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpDelivery || !otpInput.trim()) return;
    try {
      const res = await apiClient.put(`/visitors/deliveries/${otpDelivery._id}/status`, {
        deliveryStatus: 'HANDED_OVER',
        isOtpVerified: true,
        recipientConfirmation: true,
      });
      if (res.data?.success) {
        toast.success('Delivery marked as handed over.');
        setOtpDelivery(null);
        setOtpInput('');
        loadData(true);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update delivery');
    }
  };

  const filteredVisitors = useMemo(() => {
    if (!dateFilter) return visitors;
    return visitors.filter((v) => {
      if (!v.expectedDate) return false;
      return new Date(v.expectedDate).toISOString().split('T')[0] === dateFilter;
    });
  }, [visitors, dateFilter]);

  const pendingApprovals = useMemo(
    () => visitors.filter((v) => v.hostApprovalStatus === 'PENDING'),
    [visitors]
  );

  const overstayVisitors = useMemo(
    () => visitors.filter((v) => v.isOverstay || v.status === 'OVERSTAY'),
    [visitors]
  );

  const renderStatusPill = (status: string, isOverstay?: boolean) => {
    if (isOverstay || status === 'OVERSTAY') {
      return (
        <span className="vis-status is-danger">
          <span className="vis-dot" />
          OVERSTAY
        </span>
      );
    }
    switch (status) {
      case 'CHECKED_IN':
        return (
          <span className="vis-status is-success">
            <span className="vis-dot" />
            Inside
          </span>
        );
      case 'EXPECTED':
        return (
          <span className="vis-status is-primary">
            <span className="vis-dot" />
            Expected
          </span>
        );
      case 'CHECKED_OUT':
        return (
          <span className="vis-status is-neutral">
            <span className="vis-dot" />
            Checked Out
          </span>
        );
      case 'DENIED':
        return (
          <span className="vis-status is-danger">
            <span className="vis-dot" />
            Denied
          </span>
        );
      default:
        return <span className="vis-status is-neutral">{status}</span>;
    }
  };

  const kpiCards = [
    { label: 'Expected Today', value: analytics?.expectedToday ?? 0, sub: 'Pre-approved', Icon: Clock, tone: 'primary' },
    { label: 'Currently Inside', value: analytics?.currentlyInside ?? 0, sub: 'On premises', Icon: CheckCircle2, tone: 'success' },
    { label: 'Pending Approvals', value: analytics?.pendingApprovals ?? 0, sub: 'Awaiting host', Icon: ShieldCheck, tone: 'warning' },
    { label: 'Overstay Alerts', value: analytics?.overstayCount ?? 0, sub: 'Limit exceeded', Icon: AlertTriangle, tone: 'danger' },
    { label: 'Deliveries', value: analytics?.deliveriesCount ?? deliveries.length, sub: 'Parcels & food', Icon: PackageCheck, tone: 'primary' },
    { label: 'Checked Out', value: analytics?.checkedOutToday ?? 0, sub: 'Departed today', Icon: DoorClosed, tone: 'neutral' },
  ];

  const tabs: Array<{ key: VisitorTab; label: string; Icon: any; count?: number }> = [
    { key: 'directory', label: 'Visitor Directory', Icon: ListChecks, count: filteredVisitors.length },
    { key: 'security', label: 'Gate Check-in', Icon: QrCode },
    { key: 'approvals', label: 'Approvals', Icon: ShieldCheck, count: pendingApprovals.length },
    { key: 'deliveries', label: 'Deliveries', Icon: PackageCheck, count: deliveries.length },
    { key: 'overstay', label: 'Overstay & Risk', Icon: AlertTriangle, count: overstayVisitors.length },
  ];

  return (
    <section className="vis-canvas" aria-label="Visitor Management">
      <div className="vis-inner">
        {/* A. Compact Header */}
        <header className="vis-header">
          <div>
            <h1 className="vis-title">Visitor Management</h1>
            <p className="vis-subtitle">
              Monitor visitor entries, gate passes, deliveries and security activities.
            </p>
          </div>
          <div className="vis-header-actions">
            <button type="button" onClick={openWalkInModal} className="vis-btn vis-btn--outline">
              <UserPlus size={14} strokeWidth={2.1} aria-hidden="true" />
              <span>Register Walk-in</span>
            </button>
            <button type="button" onClick={() => setShowDeliveryModal(true)} className="vis-btn vis-btn--outline">
              <PackageCheck size={14} strokeWidth={2} aria-hidden="true" />
              <span>Log Delivery</span>
            </button>
            <Link href="/visitors/create" className="vis-btn vis-btn--primary">
              <QrCode size={14} strokeWidth={2.1} aria-hidden="true" />
              <span>Pre-Register Visitor</span>
            </Link>
          </div>
        </header>

        {/* B. Compact Equal-Height KPI Strip */}
        <div className="vis-kpi-grid" aria-label="Gate metrics">
          {kpiCards.map(({ label, value, sub, Icon, tone }) => (
            <div key={label} className="vis-kpi-card">
              <div className="vis-kpi-top">
                <span className="vis-kpi-label">{label}</span>
                <span className={`vis-kpi-icon is-${tone}`} aria-hidden="true">
                  <Icon size={14} strokeWidth={2} />
                </span>
              </div>
              <div className="vis-kpi-value">{value}</div>
              <div className="vis-kpi-sub">{sub}</div>
            </div>
          ))}
        </div>

        {/* C. Single-Row Underline Navigation */}
        <div className="vis-workspace">
          <nav className="vis-tabs" role="tablist" aria-label="Visitor sections">
            {tabs.map(({ key, label, Icon, count }) => {
              const active = activeTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`vis-tab ${active ? 'is-active' : ''}`}
                  onClick={() => setActiveTab(key)}
                >
                  <Icon size={14} strokeWidth={active ? 2.1 : 1.85} aria-hidden="true" />
                  <span>{label}</span>
                  {count !== undefined && (
                    <span className={`vis-tab-count ${active ? 'is-active' : ''}`}>{count}</span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* TAB 1: DIRECTORY */}
          {activeTab === 'directory' && (
            <div className="vis-panel">
              <div className="vis-toolbar">
                <div className="vis-search-wrap">
                  <Search size={14} strokeWidth={2} className="vis-search-icon" aria-hidden="true" />
                  <input
                    type="text"
                    className="vis-search-input"
                    placeholder="Search name, phone, pass code..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && loadData(true)}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      className="vis-clear-btn"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                {!isPropertyLocked && (
                  <div className="vis-filter-select">
                    <CustomSelect
                      value={propertyTypeFilter}
                      options={PORTFOLIO_OPTIONS}
                      onChange={setPropertyTypeFilter}
                      ariaLabel="Filter by portfolio"
                    />
                  </div>
                )}

                <div className="vis-filter-select">
                  <CustomSelect
                    value={statusFilter}
                    options={STATUS_OPTIONS}
                    onChange={setStatusFilter}
                    ariaLabel="Filter by status"
                  />
                </div>

                <input
                  type="date"
                  className="vis-date-input"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  aria-label="Filter by visit date"
                />

                <button
                  type="button"
                  className="vis-icon-btn"
                  onClick={() => loadData(true)}
                  disabled={refreshing}
                  title="Refresh"
                  aria-label="Refresh visitors"
                >
                  <RefreshCw size={14} className={refreshing ? 'vis-spin' : undefined} />
                </button>
              </div>

              {loading ? (
                <div className="vis-loading">Loading visitor logs...</div>
              ) : filteredVisitors.length === 0 ? (
                <div className="vis-empty">
                  <span className="vis-empty-icon">
                    <Inbox size={20} strokeWidth={1.7} />
                  </span>
                  <div className="vis-empty-title">No visitors found</div>
                  <div className="vis-empty-sub">
                    Pre-register a visitor or register a walk-in at the gate.
                  </div>
                  <button type="button" onClick={openWalkInModal} className="vis-btn vis-btn--primary">
                    <UserPlus size={14} /> <span>Register Walk-in</span>
                  </button>
                </div>
              ) : (
                <div className="vis-table-wrap">
                  <table className="vis-table">
                    <thead>
                      <tr>
                        <th>Visitor</th>
                        <th>Type</th>
                        <th>Host / Unit</th>
                        <th>Entry Time</th>
                        <th>Gate Pass</th>
                        <th>Status</th>
                        <th className="vis-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredVisitors.map((v) => (
                        <tr key={v._id}>
                          <td>
                            <div className="vis-id-cell">
                              <span className="vis-avatar">{getInitials(v.visitorName)}</span>
                              <div className="vis-id-meta">
                                <span className="vis-cell-title">{v.visitorName}</span>
                                <span className="vis-cell-sub">{v.mobile}</span>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className="vis-tag">{v.visitorType}</span>
                          </td>
                          <td>
                            <div className="vis-cell-title">{v.hostName || 'Front Desk'}</div>
                            <div className="vis-cell-sub">
                              <Building2 size={11} style={{ marginRight: 3 }} />
                              {v.buildingName ? `${v.buildingName} • ` : ''}Unit {v.unitNumber || 'N/A'}
                            </div>
                          </td>
                          <td>
                            <div className="vis-cell-title">{v.expectedTime || '—'}</div>
                            <div className="vis-cell-sub">
                              {v.checkInTime
                                ? `In ${new Date(v.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                                : `Exit ${v.expectedExitTime || 'N/A'}`}
                            </div>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="vis-pass-btn"
                              onClick={() => {
                                setSelectedVisitor(v);
                                setShowQRModal(true);
                              }}
                            >
                              <QrCode size={13} />
                              <span>{v.passCode}</span>
                            </button>
                            <div className="vis-cell-sub">{v.gatePassType}</div>
                          </td>
                          <td>{renderStatusPill(v.status, v.isOverstay)}</td>
                          <td className="vis-right">
                            <div className="vis-row-actions">
                              <button
                                type="button"
                                className="vis-act-icon"
                                title="View Details"
                                onClick={() => {
                                  setSelectedVisitor(v);
                                  setShowDetailsModal(true);
                                }}
                              >
                                <Eye size={14} />
                              </button>
                              <Link href={`/visitors/pass/${v._id}`} className="vis-act-icon" title="Print Pass">
                                <Printer size={14} />
                              </Link>
                              {v.status === 'EXPECTED' && v.hostApprovalStatus === 'APPROVED' && (
                                <button
                                  type="button"
                                  className="vis-act-btn is-success"
                                  onClick={() => handleCheckIn(v._id)}
                                >
                                  <LogIn size={12} /> <span>In</span>
                                </button>
                              )}
                              {v.status === 'CHECKED_IN' && (
                                <button
                                  type="button"
                                  className="vis-act-btn is-warning"
                                  onClick={() => handleCheckOut(v._id)}
                                >
                                  <LogOut size={12} /> <span>Out</span>
                                </button>
                              )}
                              {v.hostApprovalStatus === 'PENDING' && (
                                <>
                                  <button
                                    type="button"
                                    className="vis-act-icon is-success"
                                    title="Approve"
                                    onClick={() => handleApprove(v._id)}
                                  >
                                    <Check size={14} />
                                  </button>
                                  <button
                                    type="button"
                                    className="vis-act-icon is-danger"
                                    title="Reject"
                                    onClick={() => {
                                      setSelectedVisitor(v);
                                      setReasonText('');
                                      setReasonModalMode('reject');
                                    }}
                                  >
                                    <X size={14} />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: GATE CHECK-IN SCANNER */}
          {activeTab === 'security' && (
            <div className="vis-panel vis-scanner-grid">
              <div className="vis-scan-card">
                <h2 className="vis-card-title">Security Gate Scanner</h2>
                <p className="vis-card-sub">
                  Enter or scan a visitor pass code for instant verification and gate admission.
                </p>

                <form onSubmit={handleVerifyPass} className="vis-scan-form">
                  <div className="vm-field">
                    <label className="vm-label">Current Gate Station</label>
                    <CustomSelect value={selectedGate} options={GATE_OPTIONS} onChange={setSelectedGate} />
                  </div>

                  <div className="vm-field">
                    <label className="vm-label">Pass Code / Barcode</label>
                    <div className="vis-scan-row">
                      <input
                        type="text"
                        className="vis-search-input vis-scan-input"
                        placeholder="e.g. VP-AB12C"
                        value={scanCodeInput}
                        onChange={(e) => setScanCodeInput(e.target.value.toUpperCase())}
                      />
                      <button type="submit" className="vis-btn vis-btn--primary" disabled={scanLoading}>
                        {scanLoading ? 'Checking...' : 'Verify'}
                      </button>
                    </div>
                  </div>
                </form>

                {visitors.length > 0 && (
                  <div className="vis-quick-codes">
                    <span className="vis-cell-sub">Recent pass codes:</span>
                    <div className="vis-quick-list">
                      {visitors.slice(0, 4).map((v) => (
                        <button
                          key={v._id}
                          type="button"
                          className="vis-code-chip"
                          onClick={() => setScanCodeInput(v.passCode)}
                        >
                          {v.passCode}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="vis-scan-card">
                {scanResult ? (
                  <div className="vis-verify-result">
                    <div className="vis-verify-head">
                      <span
                        className={`vis-status ${
                          scanResult.validationResult === 'VALID' ? 'is-success' : 'is-warning'
                        }`}
                      >
                        <span className="vis-dot" /> {scanResult.validationResult}
                      </span>
                      <span className="vis-cell-sub">Pass #{scanResult.visitor.passCode}</span>
                    </div>

                    <div className="vis-verify-grid">
                      <div>
                        <span className="vis-cell-sub">Visitor</span>
                        <div className="vis-verify-name">{scanResult.visitor.visitorName}</div>
                        <div className="vis-cell-sub">{scanResult.visitor.mobile}</div>
                      </div>
                      <div>
                        <span className="vis-cell-sub">Host &amp; Unit</span>
                        <div className="vis-verify-name">{scanResult.visitor.hostName}</div>
                        <div className="vis-cell-sub">Unit {scanResult.visitor.unitNumber}</div>
                      </div>
                      <div>
                        <span className="vis-cell-sub">Purpose</span>
                        <div className="vis-cell-title">{scanResult.visitor.purpose}</div>
                      </div>
                      <div>
                        <span className="vis-cell-sub">Vehicle</span>
                        <div className="vis-cell-title">
                          {scanResult.visitor.vehicleNumber ? (
                            <>
                              <Car size={12} /> {scanResult.visitor.vehicleNumber}
                            </>
                          ) : (
                            'Pedestrian'
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="vis-verify-actions">
                      {scanResult.visitor.status === 'EXPECTED' && (
                        <button
                          type="button"
                          onClick={() => handleCheckIn(scanResult.visitor._id)}
                          className="vis-btn vis-btn--primary"
                        >
                          <CheckCircle2 size={14} /> <span>Confirm &amp; Admit</span>
                        </button>
                      )}
                      {scanResult.visitor.status === 'CHECKED_IN' && (
                        <button
                          type="button"
                          onClick={() => handleCheckOut(scanResult.visitor._id)}
                          className="vis-btn vis-btn--outline"
                        >
                          <LogOut size={14} /> <span>Check Out</span>
                        </button>
                      )}
                      <button
                        type="button"
                        className="vis-btn vis-btn--danger-outline"
                        onClick={() => {
                          setSelectedVisitor(scanResult.visitor);
                          setReasonText('');
                          setReasonModalMode('deny');
                        }}
                      >
                        <ShieldX size={14} /> <span>Deny Entry</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="vis-empty vis-empty--compact">
                    <span className="vis-empty-icon">
                      <QrCode size={22} strokeWidth={1.6} />
                    </span>
                    <div className="vis-empty-title">No pass code verified yet</div>
                    <div className="vis-empty-sub">Enter a pass code on the left to inspect authorization.</div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: APPROVALS */}
          {activeTab === 'approvals' && (
            <div className="vis-panel">
              {pendingApprovals.length === 0 ? (
                <div className="vis-empty">
                  <span className="vis-empty-icon is-success">
                    <CheckCircle2 size={20} strokeWidth={1.8} />
                  </span>
                  <div className="vis-empty-title">All requests approved</div>
                  <div className="vis-empty-sub">No pending visitor approvals in the queue.</div>
                </div>
              ) : (
                <div className="vis-table-wrap">
                  <table className="vis-table">
                    <thead>
                      <tr>
                        <th>Pass</th>
                        <th>Visitor</th>
                        <th>Host &amp; Unit</th>
                        <th>Schedule</th>
                        <th>Purpose</th>
                        <th className="vis-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pendingApprovals.map((v) => (
                        <tr key={v._id}>
                          <td>
                            <span className="vis-pass-code">{v.passCode}</span>
                          </td>
                          <td>
                            <div className="vis-cell-title">{v.visitorName}</div>
                            <div className="vis-cell-sub">{v.mobile}</div>
                          </td>
                          <td>
                            <div className="vis-cell-title">{v.hostName}</div>
                            <div className="vis-cell-sub">Unit {v.unitNumber}</div>
                          </td>
                          <td>
                            <div className="vis-cell-title">
                              {new Date(v.expectedDate).toLocaleDateString()}
                            </div>
                            <div className="vis-cell-sub">{v.expectedTime}</div>
                          </td>
                          <td>
                            <span className="vis-cell-sub">{v.purpose}</span>
                          </td>
                          <td className="vis-right">
                            <div className="vis-row-actions">
                              <button
                                type="button"
                                className="vis-act-btn is-success"
                                onClick={() => handleApprove(v._id)}
                              >
                                <Check size={12} /> <span>Approve</span>
                              </button>
                              <button
                                type="button"
                                className="vis-act-btn is-danger"
                                onClick={() => {
                                  setSelectedVisitor(v);
                                  setReasonText('');
                                  setReasonModalMode('reject');
                                }}
                              >
                                <X size={12} /> <span>Reject</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: DELIVERIES */}
          {activeTab === 'deliveries' && (
            <div className="vis-panel">
              {deliveries.length === 0 ? (
                <div className="vis-empty">
                  <span className="vis-empty-icon">
                    <PackageCheck size={20} strokeWidth={1.7} />
                  </span>
                  <div className="vis-empty-title">No deliveries logged</div>
                  <div className="vis-empty-sub">
                    Record parcels, food, and courier arrivals at the gate.
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowDeliveryModal(true)}
                    className="vis-btn vis-btn--primary"
                  >
                    <PackageCheck size={14} /> <span>Log Delivery</span>
                  </button>
                </div>
              ) : (
                <div className="vis-table-wrap">
                  <table className="vis-table">
                    <thead>
                      <tr>
                        <th>Delivery #</th>
                        <th>Service</th>
                        <th>Executive</th>
                        <th>Destination</th>
                        <th>Host</th>
                        <th>OTP</th>
                        <th>Status</th>
                        <th className="vis-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {deliveries.map((del) => (
                        <tr key={del._id}>
                          <td>
                            <span className="vis-pass-code">{del.deliveryNumber}</span>
                          </td>
                          <td>
                            <span className="vis-tag">{del.deliveryCompany}</span>
                          </td>
                          <td>
                            <div className="vis-cell-title">{del.deliveryPersonName}</div>
                            <div className="vis-cell-sub">{del.mobile}</div>
                          </td>
                          <td>
                            <span className="vis-cell-title">Unit {del.unitNumber}</span>
                          </td>
                          <td>
                            <span className="vis-cell-sub">{del.hostName}</span>
                          </td>
                          <td>
                            {del.isOtpVerified ? (
                              <span className="vis-status is-success">
                                <Check size={11} /> Verified
                              </span>
                            ) : (
                              <span className="vis-status is-warning">
                                <KeyRound size={11} /> {del.otpCode}
                              </span>
                            )}
                          </td>
                          <td>
                            <span
                              className={`vis-status ${
                                del.deliveryStatus === 'HANDED_OVER' ? 'is-success' : 'is-primary'
                              }`}
                            >
                              <span className="vis-dot" />
                              {del.deliveryStatus.replace(/_/g, ' ')}
                            </span>
                          </td>
                          <td className="vis-right">
                            {del.deliveryStatus === 'ARRIVED' && (
                              <button
                                type="button"
                                className="vis-act-btn is-success"
                                onClick={() => {
                                  setOtpDelivery(del);
                                  setOtpInput('');
                                }}
                              >
                                <KeyRound size={12} /> <span>Handover</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: OVERSTAY & RISK */}
          {activeTab === 'overstay' && (
            <div className="vis-panel">
              {overstayVisitors.length === 0 ? (
                <div className="vis-empty">
                  <span className="vis-empty-icon is-success">
                    <ShieldCheck size={20} strokeWidth={1.8} />
                  </span>
                  <div className="vis-empty-title">No overstay alerts</div>
                  <div className="vis-empty-sub">
                    All active visitors are within their permitted entry window.
                  </div>
                </div>
              ) : (
                <div className="vis-table-wrap">
                  <table className="vis-table">
                    <thead>
                      <tr>
                        <th>Pass</th>
                        <th>Visitor</th>
                        <th>Host &amp; Unit</th>
                        <th>Expected Exit</th>
                        <th>Overstay</th>
                        <th className="vis-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {overstayVisitors.map((v) => (
                        <tr key={v._id}>
                          <td>
                            <span className="vis-pass-code">{v.passCode}</span>
                          </td>
                          <td>
                            <div className="vis-cell-title">{v.visitorName}</div>
                            <div className="vis-cell-sub">{v.mobile}</div>
                          </td>
                          <td>
                            <div className="vis-cell-title">{v.hostName}</div>
                            <div className="vis-cell-sub">Unit {v.unitNumber}</div>
                          </td>
                          <td>
                            <span className="vis-cell-title">{v.expectedExitTime || 'Overdue'}</span>
                          </td>
                          <td>
                            <span className="vis-status is-danger">
                              {v.overstayDuration || 'Overstayed'}
                            </span>
                          </td>
                          <td className="vis-right">
                            <button
                              type="button"
                              className="vis-act-btn is-warning"
                              onClick={() => handleCheckOut(v._id)}
                            >
                              <LogOut size={12} /> <span>Force Check-out</span>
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
        </div>
      </div>

      {/* Portal Modals */}
      <WalkInVisitorModal
        isOpen={showWalkInModal}
        data={walkInData}
        setData={setWalkInData}
        properties={hierarchyProperties}
        buildings={hierarchyBuildings}
        floors={hierarchyFloors}
        units={hierarchyUnits}
        loadingBuildings={loadingBuildings}
        loadingFloors={loadingFloors}
        loadingUnits={loadingUnits}
        manualUnitEntry={manualUnitEntry}
        setManualUnitEntry={setManualUnitEntry}
        isPropertyLocked={isPropertyLocked}
        submitting={submittingWalkIn}
        onPortfolioChange={handleWalkInPortfolioChange}
        onPropertySelect={handleWalkInPropertySelect}
        onBuildingSelect={handleWalkInBuildingSelect}
        onFloorSelect={handleWalkInFloorSelect}
        onUnitSelect={handleWalkInUnitSelect}
        onReloadUnitsByBuilding={(bId) => loadHierarchyUnits(undefined, bId)}
        onClose={() => setShowWalkInModal(false)}
        onSubmit={handleWalkInSubmit}
      />

      <LogDeliveryModal
        isOpen={showDeliveryModal}
        data={deliveryData}
        setData={setDeliveryData}
        submitting={submittingDelivery}
        onClose={() => setShowDeliveryModal(false)}
        onSubmit={handleDeliverySubmit}
      />

      <VisitorDetailsModal
        isOpen={showDetailsModal}
        visitor={selectedVisitor}
        onClose={() => setShowDetailsModal(false)}
      />

      <VisitorQRModal
        isOpen={showQRModal}
        visitor={selectedVisitor}
        onClose={() => setShowQRModal(false)}
      />

      <ReasonModal
        isOpen={Boolean(reasonModalMode)}
        title={reasonModalMode === 'deny' ? 'Deny Gate Entry' : 'Reject Entry Request'}
        description={
          selectedVisitor
            ? `Provide a reason for ${reasonModalMode === 'deny' ? 'denying' : 'rejecting'} ${selectedVisitor.visitorName}:`
            : 'Provide a reason for the security log:'
        }
        confirmLabel={reasonModalMode === 'deny' ? 'Confirm Denial' : 'Confirm Rejection'}
        reason={reasonText}
        onReasonChange={setReasonText}
        onClose={() => setReasonModalMode(null)}
        onConfirm={handleConfirmReason}
      />

      <OtpHandoverModal
        isOpen={Boolean(otpDelivery)}
        deliveryNumber={otpDelivery?.deliveryNumber}
        otpInput={otpInput}
        onOtpChange={setOtpInput}
        onClose={() => setOtpDelivery(null)}
        onConfirm={handleDeliveryHandoverConfirm}
      />

      <style jsx global>{`
        .vis-canvas {
          margin: -1.5rem -2rem -3rem;
          padding: 1.35rem 1.75rem 2.25rem;
          min-height: calc(100vh - 60px);
          background-color: color-mix(in srgb, var(--pms-border) 28%, var(--pms-bg));
        }

        .vis-inner {
          width: 100%;
          max-width: 1480px;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .vis-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
          padding-bottom: 12px;
          border-bottom: 1px solid var(--pms-border);
        }

        .vis-title {
          margin: 0;
          font-family: 'Poppins', sans-serif;
          font-size: clamp(1.375rem, 1.8vw, 1.5625rem);
          font-weight: 600;
          line-height: 1.2;
          color: var(--pms-text-main);
        }

        .vis-subtitle {
          margin: 2px 0 0;
          font-size: 0.8rem;
          color: var(--pms-text-muted);
        }

        .vis-header-actions {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 8px;
        }

        .vis-btn {
          height: 35px;
          padding: 0 13px;
          border-radius: 8px;
          font-size: 0.78rem;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          text-decoration: none;
          cursor: pointer;
          white-space: nowrap;
          transition: all 0.14s ease;
        }

        .vis-btn--outline {
          background-color: var(--pms-card-bg);
          border: 1px solid var(--pms-border);
          color: var(--pms-text-main);
        }
        .vis-btn--outline:hover { border-color: var(--pms-primary); color: var(--pms-primary); }

        .vis-btn--primary {
          background-color: var(--pms-primary);
          border: 1px solid var(--pms-primary);
          color: var(--pms-card-bg);
        }
        .vis-btn--primary:hover { background-color: var(--pms-primary-hover); color: var(--pms-card-bg); }

        .vis-btn--danger-outline {
          background-color: var(--pms-card-bg);
          border: 1px solid color-mix(in srgb, var(--pms-danger) 35%, var(--pms-border));
          color: var(--pms-danger);
        }

        /* 6-KPI Strip */
        .vis-kpi-grid {
          display: grid;
          grid-template-columns: repeat(6, minmax(0, 1fr));
          gap: 10px;
        }

        .vis-kpi-card {
          background-color: var(--pms-card-bg);
          border: 1px solid var(--pms-border);
          border-radius: 11px;
          padding: 12px 14px;
          display: flex;
          flex-direction: column;
          gap: 4px;
          box-shadow: 0 1px 2px color-mix(in srgb, var(--pms-text-main) 4%, transparent);
        }

        .vis-kpi-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
        }

        .vis-kpi-label {
          font-size: 0.72rem;
          font-weight: 500;
          color: var(--pms-text-muted);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .vis-kpi-icon {
          width: 26px;
          height: 26px;
          border-radius: 7px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .vis-kpi-icon.is-primary { background-color: color-mix(in srgb, var(--pms-primary) 11%, var(--pms-card-bg)); color: var(--pms-primary); }
        .vis-kpi-icon.is-success { background-color: color-mix(in srgb, var(--pms-success) 12%, var(--pms-card-bg)); color: var(--pms-success); }
        .vis-kpi-icon.is-warning { background-color: color-mix(in srgb, var(--pms-warning) 16%, var(--pms-card-bg)); color: var(--pms-text-main); }
        .vis-kpi-icon.is-danger { background-color: color-mix(in srgb, var(--pms-danger) 11%, var(--pms-card-bg)); color: var(--pms-danger); }
        .vis-kpi-icon.is-neutral { background-color: var(--pms-bg); color: var(--pms-secondary); }

        .vis-kpi-value {
          font-family: 'Poppins', sans-serif;
          font-size: 1.5rem;
          font-weight: 600;
          line-height: 1.1;
          color: var(--pms-text-main);
          font-variant-numeric: tabular-nums;
        }

        .vis-kpi-sub { font-size: 0.69rem; color: var(--pms-text-muted); }

        /* Workspace */
        .vis-workspace {
          background-color: var(--pms-card-bg);
          border: 1px solid var(--pms-border);
          border-radius: 12px;
          overflow: visible;
        }

        .vis-tabs {
          display: flex;
          align-items: center;
          gap: 2px;
          padding: 0 12px;
          border-bottom: 1px solid var(--pms-border);
          overflow-x: auto;
          scrollbar-width: none;
        }
        .vis-tabs::-webkit-scrollbar { display: none; }

        .vis-tab {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 11px 12px;
          border: none;
          border-bottom: 2px solid transparent;
          background: transparent;
          color: var(--pms-secondary);
          font-size: 0.79rem;
          font-weight: 500;
          white-space: nowrap;
          cursor: pointer;
          flex-shrink: 0;
          transition: color 0.14s ease, border-color 0.14s ease;
        }
        .vis-tab:hover { color: var(--pms-text-main); }
        .vis-tab.is-active { color: var(--pms-primary); font-weight: 600; border-bottom-color: var(--pms-primary); }

        .vis-tab-count {
          font-size: 0.64rem;
          font-weight: 600;
          padding: 1px 6px;
          border-radius: 999px;
          background-color: var(--pms-bg);
          color: var(--pms-text-muted);
        }
        .vis-tab-count.is-active {
          background-color: color-mix(in srgb, var(--pms-primary) 12%, var(--pms-card-bg));
          color: var(--pms-primary);
        }

        .vis-panel { padding: 14px 16px; }

        .vis-toolbar {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
          margin-bottom: 12px;
        }

        .vis-search-wrap {
          position: relative;
          flex: 1 1 220px;
          min-width: 180px;
          display: flex;
          align-items: center;
        }
        .vis-search-icon { position: absolute; left: 10px; color: var(--pms-text-muted); pointer-events: none; }
        .vis-search-input {
          width: 100%;
          height: 36px;
          padding: 0 30px 0 32px;
          border-radius: 8px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-bg);
          color: var(--pms-text-main);
          font-size: 0.8rem;
          outline: none;
        }
        .vis-search-input:focus { background-color: var(--pms-card-bg); border-color: var(--pms-primary); }
        .vis-clear-btn { position: absolute; right: 7px; border: none; background: transparent; color: var(--pms-text-muted); cursor: pointer; }

        .vis-filter-select { width: 160px; flex-shrink: 0; }
        .vis-date-input {
          height: 36px;
          padding: 0 10px;
          border-radius: 8px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-card-bg);
          color: var(--pms-text-main);
          font-size: 0.78rem;
          outline: none;
        }
        .vis-icon-btn {
          width: 36px;
          height: 36px;
          border-radius: 8px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-card-bg);
          color: var(--pms-secondary);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }
        .vis-icon-btn:hover { color: var(--pms-text-main); border-color: var(--pms-secondary); }

        .vis-loading { padding: 36px; text-align: center; font-size: 0.82rem; color: var(--pms-text-muted); }

        .vis-empty {
          padding: 36px 16px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          gap: 6px;
          border-radius: 10px;
          border: 1px dashed var(--pms-border);
          background-color: var(--pms-bg);
        }
        .vis-empty--compact { height: 100%; min-height: 220px; }
        .vis-empty-icon {
          width: 40px;
          height: 40px;
          border-radius: 10px;
          background-color: var(--pms-card-bg);
          border: 1px solid var(--pms-border);
          color: var(--pms-text-muted);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 2px;
        }
        .vis-empty-icon.is-success { color: var(--pms-success); }
        .vis-empty-title { font-size: 0.88rem; font-weight: 600; color: var(--pms-text-main); }
        .vis-empty-sub { font-size: 0.76rem; color: var(--pms-text-muted); margin-bottom: 6px; }

        .vis-table-wrap { width: 100%; overflow-x: auto; border: 1px solid var(--pms-border); border-radius: 10px; }
        .vis-table { width: 100%; border-collapse: collapse; min-width: 720px; }
        .vis-table thead th {
          padding: 10px 14px;
          background-color: var(--pms-bg);
          border-bottom: 1px solid var(--pms-border);
          font-size: 0.68rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          color: var(--pms-text-muted);
          text-align: left;
          white-space: nowrap;
        }
        .vis-table tbody td { padding: 11px 14px; border-bottom: 1px solid var(--pms-border); vertical-align: middle; }
        .vis-table tbody tr:last-child td { border-bottom: none; }
        .vis-table tbody tr:hover { background-color: color-mix(in srgb, var(--pms-bg) 70%, var(--pms-card-bg)); }
        .vis-right { text-align: right !important; }

        .vis-id-cell { display: flex; align-items: center; gap: 10px; }
        .vis-avatar {
          width: 32px; height: 32px; border-radius: 50%;
          background-color: color-mix(in srgb, var(--pms-primary) 12%, var(--pms-card-bg));
          color: var(--pms-primary);
          font-size: 0.7rem; font-weight: 700;
          display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
        }
        .vis-id-meta { display: flex; flex-direction: column; min-width: 0; }
        .vis-cell-title { font-size: 0.8rem; font-weight: 600; color: var(--pms-text-main); line-height: 1.25; }
        .vis-cell-sub { font-size: 0.7rem; color: var(--pms-text-muted); display: flex; align-items: center; }

        .vis-tag {
          display: inline-flex; padding: 2px 7px; border-radius: 5px;
          border: 1px solid var(--pms-border); background-color: var(--pms-bg);
          color: var(--pms-secondary); font-size: 0.66rem; font-weight: 600; white-space: nowrap;
        }

        .vis-pass-btn {
          border: none; background: transparent; padding: 0;
          display: inline-flex; align-items: center; gap: 4px;
          font-family: monospace; font-size: 0.76rem; font-weight: 700;
          color: var(--pms-primary); cursor: pointer;
        }
        .vis-pass-code { font-family: monospace; font-size: 0.76rem; font-weight: 700; color: var(--pms-primary); }

        .vis-status {
          display: inline-flex; align-items: center; gap: 5px;
          padding: 3px 8px; border-radius: 999px;
          font-size: 0.67rem; font-weight: 600; white-space: nowrap;
        }
        .vis-dot { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; }
        .vis-status.is-success { background-color: color-mix(in srgb, var(--pms-success) 12%, var(--pms-card-bg)); color: var(--pms-success); }
        .vis-status.is-success .vis-dot { background-color: var(--pms-success); }
        .vis-status.is-primary { background-color: color-mix(in srgb, var(--pms-primary) 11%, var(--pms-card-bg)); color: var(--pms-primary); }
        .vis-status.is-primary .vis-dot { background-color: var(--pms-primary); }
        .vis-status.is-warning { background-color: color-mix(in srgb, var(--pms-warning) 16%, var(--pms-card-bg)); color: var(--pms-text-main); }
        .vis-status.is-warning .vis-dot { background-color: var(--pms-warning); }
        .vis-status.is-danger { background-color: color-mix(in srgb, var(--pms-danger) 11%, var(--pms-card-bg)); color: var(--pms-danger); }
        .vis-status.is-danger .vis-dot { background-color: var(--pms-danger); }
        .vis-status.is-neutral { background-color: var(--pms-bg); color: var(--pms-secondary); }
        .vis-status.is-neutral .vis-dot { background-color: var(--pms-secondary); }

        .vis-row-actions { display: inline-flex; align-items: center; gap: 5px; justify-content: flex-end; }
        .vis-act-icon {
          width: 28px; height: 28px; border-radius: 7px;
          border: 1px solid var(--pms-border); background-color: var(--pms-card-bg);
          color: var(--pms-secondary); display: inline-flex; align-items: center; justify-content: center;
          cursor: pointer; text-decoration: none;
        }
        .vis-act-icon:hover { color: var(--pms-primary); border-color: var(--pms-primary); }
        .vis-act-icon.is-success { color: var(--pms-success); border-color: color-mix(in srgb, var(--pms-success) 30%, var(--pms-border)); }
        .vis-act-icon.is-danger { color: var(--pms-danger); border-color: color-mix(in srgb, var(--pms-danger) 30%, var(--pms-border)); }

        .vis-act-btn {
          height: 28px; padding: 0 9px; border-radius: 7px;
          border: 1px solid var(--pms-border); background-color: var(--pms-card-bg);
          font-size: 0.7rem; font-weight: 600;
          display: inline-flex; align-items: center; gap: 4px; cursor: pointer; white-space: nowrap;
        }
        .vis-act-btn.is-success { color: var(--pms-success); border-color: color-mix(in srgb, var(--pms-success) 35%, var(--pms-border)); }
        .vis-act-btn.is-warning { color: var(--pms-text-main); border-color: color-mix(in srgb, var(--pms-warning) 45%, var(--pms-border)); background-color: color-mix(in srgb, var(--pms-warning) 10%, var(--pms-card-bg)); }
        .vis-act-btn.is-danger { color: var(--pms-danger); border-color: color-mix(in srgb, var(--pms-danger) 35%, var(--pms-border)); }

        /* Scanner */
        .vis-scanner-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
        .vis-scan-card { padding: 16px; border: 1px solid var(--pms-border); border-radius: 10px; background-color: var(--pms-bg); display: flex; flex-direction: column; gap: 10px; }
        .vis-card-title { margin: 0; font-family: 'Poppins', sans-serif; font-size: 0.94rem; font-weight: 600; color: var(--pms-text-main); }
        .vis-card-sub { margin: 0; font-size: 0.76rem; color: var(--pms-text-muted); }
        .vis-scan-form { display: flex; flex-direction: column; gap: 10px; }
        .vis-scan-row { display: flex; gap: 8px; }
        .vis-scan-input { padding-left: 12px; background-color: var(--pms-card-bg); text-transform: uppercase; font-weight: 600; }
        .vis-quick-codes { display: flex; flex-direction: column; gap: 5px; margin-top: 4px; }
        .vis-quick-list { display: flex; flex-wrap: wrap; gap: 5px; }
        .vis-code-chip { border: 1px solid var(--pms-border); background-color: var(--pms-card-bg); color: var(--pms-primary); font-family: monospace; font-size: 0.7rem; font-weight: 600; padding: 3px 8px; border-radius: 6px; cursor: pointer; }

        .vis-verify-result { display: flex; flex-direction: column; gap: 12px; }
        .vis-verify-head { display: flex; align-items: center; justify-content: space-between; }
        .vis-verify-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; padding: 12px; border-radius: 9px; border: 1px solid var(--pms-border); background-color: var(--pms-card-bg); }
        .vis-verify-name { font-size: 0.88rem; font-weight: 600; color: var(--pms-text-main); }
        .vis-verify-actions { display: flex; flex-wrap: wrap; gap: 8px; }

        .vis-spin { animation: visSpin 0.8s linear infinite; }
        @keyframes visSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

        @media (min-width: 1400px) {
          .vis-canvas { margin: -1.75rem calc(-1 * clamp(1.75rem, 2.5vw, 3.5rem)) -3.5rem; padding: 1.5rem clamp(1.75rem, 2.5vw, 3rem) 2.5rem; }
        }
        @media (min-width: 1920px) {
          .vis-canvas { margin: -2.25rem calc(-1 * clamp(2.25rem, 3vw, 4.5rem)) -4.5rem; padding: 1.75rem clamp(2rem, 3vw, 3.5rem) 3rem; }
          .vis-inner { max-width: 100%; }
        }
        @media (max-width: 1199.98px) {
          .vis-kpi-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        }
        @media (max-width: 991.98px) {
          .vis-canvas { margin: -1.125rem -1rem -2.5rem; padding: 1rem 1rem 2rem; }
          .vis-scanner-grid { grid-template-columns: 1fr; }
        }
        @media (max-width: 767.98px) {
          .vis-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .vis-header-actions { width: 100%; }
          .vis-header-actions .vis-btn { flex: 1 1 auto; }
          .vis-filter-select, .vis-date-input { flex: 1 1 140px; width: auto; }
        }
      `}</style>
    </section>
  );
}
