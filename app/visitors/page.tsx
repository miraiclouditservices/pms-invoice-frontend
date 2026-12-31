'use client';

import React, { useEffect, useState } from 'react';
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
import { Visitor, Delivery, VisitorAnalyticsSummary, PropertyType } from '../../lib/models/visitor.types';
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
  const [activeTab, setActiveTab] = useState<'analytics' | 'directory' | 'security' | 'approvals' | 'deliveries' | 'overstay'>('directory');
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

  // Modals & Active actions
  // Modal states
  const [selectedVisitor, setSelectedVisitor] = useState<Visitor | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);
  const [showWalkInModal, setShowWalkInModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [showQRModal, setShowQRModal] = useState(false);
  const [showDeliveryModal, setShowDeliveryModal] = useState(false);
  const [submittingWalkIn, setSubmittingWalkIn] = useState(false);
  const [submittingDelivery, setSubmittingDelivery] = useState(false);

  // Security gate scan state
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

  // Walk-in form state
  const [walkInData, setWalkInData] = useState({
    visitorName: '',
    mobile: '',
    propertyType: 'RESIDENTIAL' as PropertyType,
    propertyId: '',
    propertyName: '',
    buildingId: '',
    buildingName: '',
    floorId: '',
    floorName: '',
    unitId: '',
    unitNumber: '',
    visitorType: 'GUEST',
    hostType: 'RESIDENT',
    hostName: '',
    hostMobile: '',
    companyName: '',
    purpose: 'Walk-in Visit',
    vehicleNumber: '',
    idProofType: 'AADHAAR',
    idProofNumber: '',
    autoCheckIn: true
  });

  // Hierarchy state for Walk-in Modal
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

  // Delivery creation form state
  const [showDeliveryModal, setShowDeliveryModal] = useState(false);
  const [deliveryData, setDeliveryData] = useState({
    deliveryPersonName: '',
    mobile: '',
    deliveryCompany: 'Swiggy',
    deliveryType: 'FOOD_DELIVERY',
    hostName: '',
    unitNumber: '',
    packageCount: 1,
    packageDescription: ''
  });
  // Delivery form state
  const [deliveryData, setDeliveryData] = useState(createInitialDelivery);

  const loadData = async () => {
    setLoading(true);
  const loadData = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);

    try {
      // Build query params
      const params: any = {};
      if (propertyTypeFilter !== 'ALL') params.propertyType = propertyTypeFilter;
      if (statusFilter !== 'ALL') params.status = statusFilter;
      if (searchQuery.trim()) params.search = searchQuery.trim();
      const bypass = isManual ? { headers: { 'x-bypass-cache': '1' } } : undefined;

      const [visRes, anaRes, delRes] = await Promise.all([
        apiClient.get('/visitors', { params }),
        apiClient.get('/visitors/analytics'),
        apiClient.get('/visitors/deliveries')
        apiClient.get('/visitors', { params, ...(bypass || {}) }),
        apiClient.get('/visitors/analytics', bypass),
        apiClient.get('/visitors/deliveries', bypass),
      ]);

      if (visRes.data.success) setVisitors(visRes.data.data);
      if (anaRes.data.success) setAnalytics(anaRes.data.data);
      if (delRes.data.success) setDeliveries(delRes.data.data);
    } catch (err) {
      console.error('Error fetching visitor records:', err);
      if (visRes.data?.success) setVisitors(visRes.data.data || []);
      if (anaRes.data?.success) setAnalytics(anaRes.data.data);
      if (delRes.data?.success) setDeliveries(delRes.data.data || []);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to load visitor records');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };
  }, [propertyTypeFilter, statusFilter, searchQuery]);

  useEffect(() => {
    loadData();
  }, [propertyTypeFilter, statusFilter]);
  }, [propertyTypeFilter, statusFilter, activeProperty?._id]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadData();
  };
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

  // Actions
  const handleApprove = async (id: string) => {
    try {
      const res = await apiClient.put(`/visitors/${id}/approve`);
      if (res.data.success) {
        alert('Visitor entry request approved successfully!');
        loadData();
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Approval failed');
    }
  };

  const handleRejectSubmit = async () => {
    if (!selectedVisitor) return;
    try {
      const res = await apiClient.put(`/visitors/${selectedVisitor._id}/reject`, { reason: rejectionReason });
      if (res.data.success) {
        alert('Visitor request rejected.');
        setShowRejectModal(false);
        setRejectionReason('');
        loadData();
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Rejection failed');
    }
  };

  const handleCheckIn = async (id: string) => {
    try {
      const res = await apiClient.put(`/visitors/${id}/checkin`, { gate: selectedGate });
      if (res.data.success) {
        alert('Visitor checked in and marked INSIDE property!');
        if (scanResult) setScanResult(null);
        loadData();
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Check-in failed');
    }
  };

  const handleCheckOut = async (id: string) => {
    try {
      const res = await apiClient.put(`/visitors/${id}/checkout`, { gate: selectedGate });
      if (res.data.success) {
        alert('Visitor checked out successfully. Pass closed.');
        loadData();
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Check-out failed');
    }
  };

  // QR Pass Scanner
  const handleVerifyPass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scanCodeInput.trim()) return;
    setScanLoading(true);
    try {
      const res = await apiClient.get(`/visitors/verify-pass/${scanCodeInput.trim().toUpperCase()}`);
      if (res.data.success) {
        setScanResult(res.data.data);
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Invalid or unrecognized Pass Code');
      setScanResult(null);
    } finally {
      setScanLoading(false);
    }
  };

  // Load Hierarchy for Walk-in Registration
  const loadHierarchyProperties = async () => {
    try {
      const res = await apiClient.get('/properties');
      if (res.data.success && res.data.data) {
        setHierarchyProperties(res.data.data);
        return res.data.data;
      }
    } catch (err) {
      console.error('Failed to load properties for walk-in:', err);
    }
    return [];
  };

  // Hierarchy loaders
  const loadHierarchyBuildings = async (propertyId: string) => {
    if (!propertyId) {
      setHierarchyBuildings([]);
      return [];
      return;
    }
    setLoadingBuildings(true);
    try {
      const res = await apiClient.get('/structure/buildings', { params: { propertyId } });
      if (res.data.success) {
        setHierarchyBuildings(res.data.data || []);
        return res.data.data || [];
      }
    } catch (err) {
      console.error('Failed to load buildings:', err);
      if (res.data?.success) setHierarchyBuildings(res.data.data || []);
    } catch {
      setHierarchyBuildings([]);
    } finally {
      setLoadingBuildings(false);
    }
    return [];
  };

  const loadHierarchyFloors = async (buildingId: string) => {
    if (!buildingId) {
      setHierarchyFloors([]);
      return [];
      return;
    }
    setLoadingFloors(true);
    try {
      const res = await apiClient.get('/structure/floors', { params: { buildingId } });
      if (res.data.success) {
        setHierarchyFloors(res.data.data || []);
        return res.data.data || [];
      }
    } catch (err) {
      console.error('Failed to load floors:', err);
      if (res.data?.success) setHierarchyFloors(res.data.data || []);
    } catch {
      setHierarchyFloors([]);
    } finally {
      setLoadingFloors(false);
    }
    return [];
  };

  const loadHierarchyUnits = async (floorId?: string, buildingId?: string) => {
    setLoadingUnits(true);
    try {
      const params: any = {};
      if (floorId) params.floorId = floorId;
      if (buildingId) params.buildingId = buildingId;
      const res = await apiClient.get('/structure/units', { params });
      if (res.data.success) {
        setHierarchyUnits(res.data.data || []);
        return res.data.data || [];
      if (res.data?.success) {
        const list = res.data.data || [];
        setHierarchyUnits(list);
        if (list.length === 0) setManualUnitEntry(true);
      }
    } catch (err) {
      console.error('Failed to load units:', err);
    } catch {
      setHierarchyUnits([]);
    } finally {
      setLoadingUnits(false);
    }
    return [];
  };

  const openWalkInModal = async () => {
    setShowWalkInModal(true);
    const props = hierarchyProperties.length > 0 ? hierarchyProperties : await loadHierarchyProperties();
    if (props && props.length > 0) {
      const match = props.find((p: any) => p.propertyType === walkInData.propertyType) || props[0];
      if (match) {
        handleWalkInPropertySelect(match._id, match.name, match.propertyType || 'RESIDENTIAL');
      }
    }
  const handleWalkInPropertySelect = (propId: string, propName: string, propType: PropertyType) => {
    const defaultHost = propType === 'COMMERCIAL' ? 'TENANT_EMPLOYEE' : propType === 'COWORKING' ? 'COWORKING_MEMBER' : 'RESIDENT';
    const defaultVisitor = propType === 'COMMERCIAL' ? 'CLIENT' : propType === 'COWORKING' ? 'MEETING_GUEST' : 'GUEST';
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

  const handleWalkInPortfolioChange = async (pType: PropertyType) => {
    const defaultHost = pType === 'COMMERCIAL' ? 'TENANT_EMPLOYEE' : pType === 'COWORKING' ? 'COWORKING_MEMBER' : 'RESIDENT';
    const defaultVisitor = pType === 'COMMERCIAL' ? 'CLIENT' : pType === 'COWORKING' ? 'MEETING_GUEST' : 'GUEST';

  const handleWalkInPortfolioChange = (pType: PropertyType) => {
    const match = hierarchyProperties.find((p: any) => p.propertyType === pType);
    if (match) {
      setWalkInData(prev => ({
        ...prev,
        propertyType: pType,
        hostType: defaultHost,
        visitorType: defaultVisitor,
        propertyId: match._id,
        propertyName: match.name,
        buildingId: '',
        buildingName: '',
        floorId: '',
        floorName: '',
        unitId: '',
        unitNumber: '',
        hostName: '',
        hostMobile: '',
        companyName: ''
      }));
      setHierarchyFloors([]);
      setHierarchyUnits([]);
      loadHierarchyBuildings(match._id);
      handleWalkInPropertySelect(match._id, match.name, pType);
    } else {
      setWalkInData(prev => ({
      const defaultHost = pType === 'COMMERCIAL' ? 'TENANT_EMPLOYEE' : pType === 'COWORKING' ? 'COWORKING_MEMBER' : 'RESIDENT';
      const defaultVisitor = pType === 'COMMERCIAL' ? 'CLIENT' : pType === 'COWORKING' ? 'MEETING_GUEST' : 'GUEST';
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
        companyName: ''
        hostMobile: '',
        companyName: '',
      }));
      setHierarchyBuildings([]);
      setHierarchyFloors([]);
      setHierarchyUnits([]);
    }
  };

  const handleWalkInPropertySelect = async (propId: string, propName: string, propType: PropertyType) => {
    const defaultHost = propType === 'COMMERCIAL' ? 'TENANT_EMPLOYEE' : propType === 'COWORKING' ? 'COWORKING_MEMBER' : 'RESIDENT';
    const defaultVisitor = propType === 'COMMERCIAL' ? 'CLIENT' : propType === 'COWORKING' ? 'MEETING_GUEST' : 'GUEST';

    setWalkInData(prev => ({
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
      companyName: ''
    }));
    setHierarchyFloors([]);
    setHierarchyUnits([]);
    loadHierarchyBuildings(propId);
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
        (activeProperty && props.find((p: any) => p._id === activeProperty._id)) ||
        props[0];
      if (match) {
        handleWalkInPropertySelect(match._id, match.name, match.propertyType || 'RESIDENTIAL');
      }
    }
  };

  const handleWalkInBuildingSelect = async (bldgId: string, bldgName: string) => {
    setWalkInData(prev => ({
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
      companyName: ''
      companyName: '',
    }));
    setHierarchyUnits([]);
    loadHierarchyFloors(bldgId);
    loadHierarchyUnits(undefined, bldgId);
  };

  const handleWalkInFloorSelect = async (flrId: string, flrName: string) => {
    setWalkInData(prev => ({
  const handleWalkInFloorSelect = (flrId: string, flrName: string) => {
    setWalkInData((prev) => ({
      ...prev,
      floorId: flrId,
      floorName: flrName,
      unitId: '',
      unitNumber: '',
      hostName: '',
      hostMobile: '',
      companyName: ''
      companyName: '',
    }));
    loadHierarchyUnits(flrId, walkInData.buildingId);
  };

  const handleWalkInUnitSelect = (selectedUnitId: string) => {
    if (selectedUnitId === 'MANUAL') {
      setManualUnitEntry(true);
      setWalkInData(prev => ({ ...prev, unitId: '', unitNumber: '' }));
      setWalkInData((prev) => ({ ...prev, unitId: '', unitNumber: '' }));
      return;
    }
    setManualUnitEntry(false);
    const unit = hierarchyUnits.find(u => u._id === selectedUnitId);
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
      hName = unit.currentTenantCompanyId.contactPerson || unit.currentTenantCompanyId.companyName || hName;
      hMobile = unit.currentTenantCompanyId.mobile || unit.currentTenantCompanyId.phone || hMobile;
    } else if (walkInData.propertyType === 'COWORKING' && unit.currentMemberId) {
      hName = unit.currentMemberId.memberName || hName;
      cName = unit.currentMemberId.companyName || cName;
      hMobile = unit.currentMemberId.mobile || hMobile;
    }

    setWalkInData(prev => ({
    setWalkInData((prev) => ({
      ...prev,
      unitId: unit._id,
      unitNumber: unit.unitNumber || unit.spaceNumber || unit.flatNumber || '',
      hostName: hName,
      hostMobile: hMobile,
      companyName: cName
      companyName: cName,
    }));
  };

  // Walk-in Registration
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
        const res = await apiClient.put(`/visitors/${selectedVisitor._id}/reject`, { reason: reasonText });
        if (res.data?.success) toast.success('Visitor request rejected.');
      } else {
        const res = await apiClient.put(`/visitors/${selectedVisitor._id}/deny`, { reason: reasonText });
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
      const res = await apiClient.get(`/visitors/verify-pass/${scanCodeInput.trim().toUpperCase()}`, {
        headers: { 'x-bypass-cache': '1' },
      });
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
      if (res.data.success) {
        alert('Walk-in visitor successfully registered & checked in!');
      if (res.data?.success) {
        toast.success('Walk-in visitor registered & admitted.');
        setShowWalkInModal(false);
        loadData();
        setWalkInData(createInitialWalkIn(activeProperty));
        loadData(true);
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error registering walk-in visitor');
      toast.error(err?.response?.data?.message || 'Error registering walk-in visitor');
    } finally {
      setSubmittingWalkIn(false);
    }
  };

  // Delivery Submission
  const handleDeliverySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingDelivery(true);
    try {
      const res = await apiClient.post('/visitors/deliveries', deliveryData);
      if (res.data.success) {
        alert('Delivery logged at gate! Resident notified with OTP.');
      if (res.data?.success) {
        toast.success('Delivery logged! Recipient notified with OTP.');
        setShowDeliveryModal(false);
        loadData();
        setDeliveryData(createInitialDelivery());
        loadData(true);
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error logging delivery');
      toast.error(err?.response?.data?.message || 'Error logging delivery');
    } finally {
      setSubmittingDelivery(false);
    }
  };

  const handleDeliveryHandover = async (delId: string) => {
    const inputOtp = prompt('Enter 4-Digit OTP provided by host/recipient to verify handover:');
    if (!inputOtp) return;
  const handleDeliveryHandoverConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpDelivery || !otpInput.trim()) return;
    try {
      const res = await apiClient.put(`/visitors/deliveries/${delId}/status`, {
      const res = await apiClient.put(`/visitors/deliveries/${otpDelivery._id}/status`, {
        deliveryStatus: 'HANDED_OVER',
        isOtpVerified: true,
        recipientConfirmation: true
        recipientConfirmation: true,
      });
      if (res.data.success) {
        alert('Delivery marked as Handed Over successfully!');
        loadData();
      if (res.data?.success) {
        toast.success('Delivery marked as handed over.');
        setOtpDelivery(null);
        setOtpInput('');
        loadData(true);
      }
    } catch (err: any) {
      alert('Failed to update delivery');
      toast.error(err?.response?.data?.message || 'Failed to update delivery');
    }
  };

  // Status badge helper
  const renderStatusBadge = (status: string, isOverstay?: boolean) => {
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
      return <span className="badge bg-danger text-white"><i className="bi bi-exclamation-triangle-fill me-1"></i>OVERSTAY</span>;
      return <span className="vis-status is-danger"><span className="vis-dot" />OVERSTAY</span>;
    }
    switch (status) {
      case 'CHECKED_IN':
        return <span className="badge bg-success"><i className="bi bi-check-circle-fill me-1"></i>Inside Property</span>;
        return <span className="vis-status is-success"><span className="vis-dot" />Inside</span>;
      case 'EXPECTED':
        return <span className="badge bg-primary"><i className="bi bi-clock-history me-1"></i>Expected</span>;
        return <span className="vis-status is-primary"><span className="vis-dot" />Expected</span>;
      case 'CHECKED_OUT':
        return <span className="badge bg-secondary"><i className="bi bi-door-closed me-1"></i>Checked Out</span>;
        return <span className="vis-status is-neutral"><span className="vis-dot" />Checked Out</span>;
      case 'DENIED':
        return <span className="badge bg-dark"><i className="bi bi-shield-x me-1"></i>Denied Entry</span>;
        return <span className="vis-status is-danger"><span className="vis-dot" />Denied</span>;
      default:
        return <span className="badge bg-light text-dark">{status}</span>;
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
    <div className="container-fluid py-3 px-4">
      {/* Header Banner */}
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 pb-2 border-bottom gap-3">
        <div>
          <div className="d-flex align-items-center gap-2">
            <h2 className="fw-bold mb-0">Visitor Management & Gate Pass Access Control</h2>
            <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-2 py-1">
              Multi-Tenant Live API
            </span>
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
          <p className="text-secondary mb-0 small mt-1">
            Real-time security gate verification, QR gate passes, walk-ins, deliveries, overstay tracking across Residential, Commercial & Co-working
          </p>
        </div>
        <div className="d-flex align-items-center gap-2">
          <button onClick={openWalkInModal} className="btn btn-outline-primary btn-sm d-flex align-items-center gap-1 shadow-sm">
            <i className="bi bi-person-walking"></i> Register Walk-In
          </button>
          <button onClick={() => setShowDeliveryModal(true)} className="btn btn-outline-info btn-sm d-flex align-items-center gap-1 shadow-sm">
            <i className="bi bi-box-seam"></i> Log Delivery
          </button>
          <Link href="/visitors/create" className="btn btn-primary btn-sm d-flex align-items-center gap-1 shadow-sm">
            <i className="bi bi-qr-code"></i> Pre-Register Visitor
          </Link>
        </div>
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

      {/* Analytics KPI Widgets */}
      {analytics && (
        <div className="row g-3 mb-4">
          <div className="col-6 col-md-4 col-lg-2">
            <div className="pms-card p-3 h-100 border-start border-4 border-primary shadow-sm">
              <span className="text-muted small fw-semibold">Expected Today</span>
              <div className="fs-3 fw-bold text-primary mt-1">{analytics.expectedToday}</div>
              <div className="small text-secondary">Pre-approved visitors</div>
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
          </div>
          <div className="col-6 col-md-4 col-lg-2">
            <div className="pms-card p-3 h-100 border-start border-4 border-success shadow-sm">
              <span className="text-muted small fw-semibold">Currently Inside</span>
              <div className="fs-3 fw-bold text-success mt-1">{analytics.currentlyInside}</div>
              <div className="small text-secondary">Active on premises</div>
            </div>
          </div>
          <div className="col-6 col-md-4 col-lg-2">
            <div className="pms-card p-3 h-100 border-start border-4 border-warning shadow-sm">
              <span className="text-muted small fw-semibold">Pending Approvals</span>
              <div className="fs-3 fw-bold text-warning mt-1">{analytics.pendingApprovals}</div>
              <div className="small text-secondary">Awaiting host action</div>
            </div>
          </div>
          <div className="col-6 col-md-4 col-lg-2">
            <div className="pms-card p-3 h-100 border-start border-4 border-danger shadow-sm">
              <span className="text-muted small fw-semibold">Overstay Alerts</span>
              <div className="fs-3 fw-bold text-danger mt-1">{analytics.overstayCount}</div>
              <div className="small text-danger fw-semibold">Time limit exceeded</div>
            </div>
          </div>
          <div className="col-6 col-md-4 col-lg-2">
            <div className="pms-card p-3 h-100 border-start border-4 border-info shadow-sm">
              <span className="text-muted small fw-semibold">Deliveries</span>
              <div className="fs-3 fw-bold text-info mt-1">{analytics.deliveriesCount}</div>
              <div className="small text-secondary">Parcels & Food</div>
            </div>
          </div>
          <div className="col-6 col-md-4 col-lg-2">
            <div className="pms-card p-3 h-100 border-start border-4 border-secondary shadow-sm">
              <span className="text-muted small fw-semibold">Checked Out</span>
              <div className="fs-3 fw-bold text-secondary mt-1">{analytics.checkedOutToday}</div>
              <div className="small text-secondary">Departed today</div>
            </div>
          </div>
          ))}
        </div>
      )}

      {/* Tab Navigation */}
      <div className="pms-card mb-4">
        <div className="d-flex flex-wrap border-bottom px-3 pt-2 gap-2 bg-light rounded-top">
          <button
            className={`btn btn-sm ${activeTab === 'directory' ? 'btn-primary active' : 'btn-light'} fw-semibold`}
            onClick={() => setActiveTab('directory')}
          >
            <i className="bi bi-list-check me-1"></i> Visitor Directory ({visitors.length})
          </button>
          <button
            className={`btn btn-sm ${activeTab === 'security' ? 'btn-primary active' : 'btn-light'} fw-semibold`}
            onClick={() => setActiveTab('security')}
          >
            <i className="bi bi-shield-lock me-1"></i> Security Gate Station (QR Verify & Check-in)
          </button>
          <button
            className={`btn btn-sm ${activeTab === 'approvals' ? 'btn-primary active' : 'btn-light'} fw-semibold`}
            onClick={() => setActiveTab('approvals')}
          >
            <i className="bi bi-clock-history me-1"></i> Approvals Queue ({analytics?.pendingApprovals || 0})
          </button>
          <button
            className={`btn btn-sm ${activeTab === 'deliveries' ? 'btn-primary active' : 'btn-light'} fw-semibold`}
            onClick={() => setActiveTab('deliveries')}
          >
            <i className="bi bi-box-seam me-1"></i> Deliveries ({deliveries.length})
          </button>
          <button
            className={`btn btn-sm ${activeTab === 'overstay' ? 'btn-primary active' : 'btn-light'} fw-semibold`}
            onClick={() => setActiveTab('overstay')}
          >
            <i className="bi bi-exclamation-octagon me-1"></i> Overstay & Risk Monitoring ({analytics?.overstayCount || 0})
          </button>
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

        {/* TAB 1: VISITOR DIRECTORY */}
        {activeTab === 'directory' && (
          <div className="p-3">
            {/* Filter Bar */}
            <div className="row g-2 mb-3 align-items-center">
              <div className="col-12 col-md-3">
                <div className="input-group input-group-sm">
                  <span className="input-group-text bg-white"><i className="bi bi-search"></i></span>
          {/* TAB 1: DIRECTORY */}
          {activeTab === 'directory' && (
            <div className="vis-panel">
              <div className="vis-toolbar">
                <div className="vis-search-wrap">
                  <Search size={14} strokeWidth={2} className="vis-search-icon" aria-hidden="true" />
                  <input
                    type="text"
                    className="form-control"
                    className="vis-search-input"
                    placeholder="Search name, phone, pass code..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && loadData()}
                    onKeyDown={(e) => e.key === 'Enter' && loadData(true)}
                  />
                  <button className="btn btn-outline-secondary" onClick={loadData}>Search</button>
                  {searchQuery && (
                    <button type="button" className="vis-clear-btn" onClick={() => setSearchQuery('')} aria-label="Clear search">
                      <X size={13} />
                    </button>
                  )}
                </div>
              </div>
              <div className="col-6 col-md-3">
                <select
                  className="form-select form-select-sm"
                  value={propertyTypeFilter}
                  onChange={(e) => setPropertyTypeFilter(e.target.value)}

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
                  <option value="ALL">All Portfolios</option>
                  <option value="RESIDENTIAL">🏢 Residential (Apartments)</option>
                  <option value="COMMERCIAL">💼 Commercial (Tech Parks)</option>
                  <option value="COWORKING">☕ Co-working (Workspaces)</option>
                </select>
              </div>
              <div className="col-6 col-md-3">
                <select
                  className="form-select form-select-sm"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="ALL">All Statuses</option>
                  <option value="EXPECTED">Expected</option>
                  <option value="CHECKED_IN">Inside Property</option>
                  <option value="CHECKED_OUT">Checked Out</option>
                  <option value="DENIED">Denied</option>
                </select>
              </div>
              <div className="col-12 col-md-3 text-end">
                <button onClick={loadData} className="btn btn-light btn-sm text-secondary border">
                  <i className="bi bi-arrow-clockwise me-1"></i> Refresh
                  <RefreshCw size={14} className={refreshing ? 'vis-spin' : undefined} />
                </button>
              </div>
            </div>

            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-primary" role="status"></div>
                <div className="text-secondary small mt-2">Loading live MongoDB visitor logs...</div>
              </div>
            ) : visitors.length === 0 ? (
              <div className="text-center py-5 text-secondary">
                <i className="bi bi-person-badge fs-1 d-block mb-2"></i>
                <h6>No visitors found matching current criteria</h6>
                <p className="small">Pre-register a visitor or register a walk-in at the gate to get started.</p>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light small text-uppercase">
                    <tr>
                      <th>Pass Code</th>
                      <th>Visitor & Mobile</th>
                      <th>Portfolio & Location</th>
                      <th>Host / Target</th>
                      <th>Schedule / Times</th>
                      <th>Vehicle</th>
                      <th>Status</th>
                      <th className="text-end">Gate Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visitors.map((v) => (
                      <tr key={v._id}>
                        <td>
                          <button
                            onClick={() => { setSelectedVisitor(v); setShowQRModal(true); }}
                            className="btn btn-link p-0 text-decoration-none fw-bold d-flex align-items-center gap-1"
                          >
                            <i className="bi bi-qr-code-scan text-primary"></i>
                            <span>{v.passCode}</span>
                          </button>
                          <span className="badge bg-light text-dark border extra-small mt-1">{v.gatePassType}</span>
                        </td>
                        <td>
                          <div className="fw-bold">{v.visitorName}</div>
                          <div className="text-secondary small">{v.mobile}</div>
                          <span className="badge bg-secondary-subtle text-secondary extra-small">{v.visitorType}</span>
                        </td>
                        <td>
                          <div className="small fw-semibold">{v.propertyName || 'Property'}</div>
                          <div className="text-secondary extra-small">
                            {v.buildingName ? `${v.buildingName} • ` : ''}Unit {v.unitNumber || 'N/A'}
                          </div>
                          <span className={`badge extra-small ${v.propertyType === 'RESIDENTIAL' ? 'bg-primary-subtle text-primary' : v.propertyType === 'COMMERCIAL' ? 'bg-info-subtle text-info' : 'bg-warning-subtle text-warning'}`}>
                            {v.propertyType}
                          </span>
                        </td>
                        <td>
                          <div className="small fw-semibold">{v.hostName || 'Front Desk'}</div>
                          {v.companyName && <div className="text-secondary extra-small">{v.companyName}</div>}
                          <span className={`badge extra-small ${v.hostApprovalStatus === 'APPROVED' ? 'bg-success-subtle text-success' : v.hostApprovalStatus === 'PENDING' ? 'bg-warning-subtle text-warning' : 'bg-danger-subtle text-danger'}`}>
                            {v.hostApprovalStatus}
                          </span>
                        </td>
                        <td>
                          <div className="small">Arr: {v.expectedTime}</div>
                          <div className="text-secondary extra-small">Exit: {v.expectedExitTime || 'N/A'}</div>
                          {v.checkInTime && (
                            <div className="text-success extra-small">In: {new Date(v.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                          )}
                          {v.checkOutTime && (
                            <div className="text-secondary extra-small">Out: {new Date(v.checkOutTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                          )}
                        </td>
                        <td>
                          {v.vehicleNumber ? (
                            <div>
                              <div className="small fw-semibold">{v.vehicleNumber}</div>
                              <span className="badge bg-light text-secondary border extra-small">{v.vehicleType}</span>
                              {v.parkingSlot && <div className="text-info extra-small fw-semibold">Bay: {v.parkingSlot}</div>}
              {loading ? (
                <div className="vis-loading">Loading visitor logs...</div>
              ) : filteredVisitors.length === 0 ? (
                <div className="vis-empty">
                  <span className="vis-empty-icon"><Inbox size={20} strokeWidth={1.7} /></span>
                  <div className="vis-empty-title">No visitors found</div>
                  <div className="vis-empty-sub">Pre-register a visitor or register a walk-in at the gate.</div>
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
                          ) : (
                            <span className="text-muted small">No Vehicle</span>
                          )}
                        </td>
                        <td>
                          {renderStatusBadge(v.status, v.isOverstay)}
                        </td>
                        <td className="text-end">
                          <div className="btn-group btn-group-sm">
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
                              onClick={() => { setSelectedVisitor(v); setShowDetailsModal(true); }}
                              className="btn btn-outline-secondary"
                              title="View Details"
                              type="button"
                              className="vis-pass-btn"
                              onClick={() => { setSelectedVisitor(v); setShowQRModal(true); }}
                            >
                              <i className="bi bi-eye"></i>
                              <QrCode size={13} />
                              <span>{v.passCode}</span>
                            </button>
                            <Link
                              href={`/visitors/pass/${v._id}`}
                              className="btn btn-outline-primary"
                              title="Print / Share Digital Pass"
                            >
                              <i className="bi bi-printer"></i>
                            </Link>

                            {/* Gate Check-in Action */}
                            {v.status === 'EXPECTED' && v.hostApprovalStatus === 'APPROVED' && (
                            <div className="vis-cell-sub">{v.gatePassType}</div>
                          </td>
                          <td>{renderStatusPill(v.status, v.isOverstay)}</td>
                          <td className="vis-right">
                            <div className="vis-row-actions">
                              <button
                                onClick={() => handleCheckIn(v._id)}
                                className="btn btn-success"
                                title="Check In to Property"
                                type="button"
                                className="vis-act-icon"
                                title="View Details"
                                onClick={() => { setSelectedVisitor(v); setShowDetailsModal(true); }}
                              >
                                <i className="bi bi-door-open-fill me-1"></i> Check In
                                <Eye size={14} />
                              </button>
                            )}

                            {/* Gate Check-out Action */}
                            {v.status === 'CHECKED_IN' && (
                              <button
                                onClick={() => handleCheckOut(v._id)}
                                className="btn btn-warning"
                                title="Check Out from Property"
                              >
                                <i className="bi bi-door-closed-fill me-1"></i> Check Out
                              </button>
                            )}

                            {/* Approval Action */}
                            {v.hostApprovalStatus === 'PENDING' && (
                              <>
                                <button
                                  onClick={() => handleApprove(v._id)}
                                  className="btn btn-outline-success"
                                  title="Approve Visitor"
                                >
                                  <i className="bi bi-check-lg"></i>
                              <Link href={`/visitors/pass/${v._id}`} className="vis-act-icon" title="Print Pass">
                                <Printer size={14} />
                              </Link>
                              {v.status === 'EXPECTED' && v.hostApprovalStatus === 'APPROVED' && (
                                <button type="button" className="vis-act-btn is-success" onClick={() => handleCheckIn(v._id)}>
                                  <LogIn size={12} /> <span>In</span>
                                </button>
                                <button
                                  onClick={() => { setSelectedVisitor(v); setShowRejectModal(true); }}
                                  className="btn btn-outline-danger"
                                  title="Reject Visitor"
                                >
                                  <i className="bi bi-x-lg"></i>
                              )}
                              {v.status === 'CHECKED_IN' && (
                                <button type="button" className="vis-act-btn is-warning" onClick={() => handleCheckOut(v._id)}>
                                  <LogOut size={12} /> <span>Out</span>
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
                              )}
                              {v.hostApprovalStatus === 'PENDING' && (
                                <>
                                  <button type="button" className="vis-act-icon is-success" title="Approve" onClick={() => handleApprove(v._id)}>
                                    <Check size={14} />
                                  </button>
                                  <button
                                    type="button"
                                    className="vis-act-icon is-danger"
                                    title="Reject"
                                    onClick={() => { setSelectedVisitor(v); setReasonText(''); setReasonModalMode('reject'); }}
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

        {/* TAB 2: SECURITY GATE STATION */}
        {activeTab === 'security' && (
          <div className="p-4">
            <div className="row g-4">
              {/* Left Scanner & Fast Lookup Panel */}
              <div className="col-12 col-md-5">
                <div className="card shadow-sm border-0 bg-light p-4 h-100">
                  <h5 className="fw-bold mb-3 d-flex align-items-center gap-2">
                    <i className="bi bi-qr-code-scan text-primary"></i> Security Gate Scanner
                  </h5>
                  <p className="text-secondary small mb-3">
                    Type or scan the Pass Code / QR Code on visitor device for instant verification and automated check-in.
                  </p>
          {/* TAB 2: GATE CHECK-IN SCANNER */}
          {activeTab === 'security' && (
            <div className="vis-panel vis-scanner-grid">
              <div className="vis-scan-card">
                <h2 className="vis-card-title">Security Gate Scanner</h2>
                <p className="vis-card-sub">
                  Enter or scan a visitor pass code for instant verification and gate admission.
                </p>

                  <form onSubmit={handleVerifyPass}>
                    <div className="mb-3">
                      <label className="form-label small fw-semibold">Current Gate Station</label>
                      <select
                        className="form-select form-select-sm"
                        value={selectedGate}
                        onChange={(e) => setSelectedGate(e.target.value)}
                      >
                        <option value="Main Gate 1">Main Gate 1 (North Entrance)</option>
                        <option value="Visitor Gate 2">Visitor Gate 2 (East Turnstile)</option>
                        <option value="Service Gate 3">Service Gate 3 (Goods / Delivery)</option>
                        <option value="Emergency Gate">Emergency Gate (Bypass)</option>
                      </select>
                    </div>
                <form onSubmit={handleVerifyPass} className="vis-scan-form">
                  <div className="vm-field">
                    <label className="vm-label">Current Gate Station</label>
                    <CustomSelect value={selectedGate} options={GATE_OPTIONS} onChange={setSelectedGate} />
                  </div>

                    <div className="mb-3">
                      <label className="form-label small fw-semibold">Pass Code / Barcode Value</label>
                      <div className="input-group">
                        <input
                          type="text"
                          className="form-control text-uppercase fw-bold"
                          placeholder="e.g. VP-RPR01 or VP-AHCP1"
                          value={scanCodeInput}
                          onChange={(e) => setScanCodeInput(e.target.value)}
                        />
                        <button type="submit" className="btn btn-primary" disabled={scanLoading}>
                          {scanLoading ? <span className="spinner-border spinner-border-sm"></span> : 'Verify Code'}
                        </button>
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
                  </form>
                  </div>
                </form>

                  {/* Quick Code shortcuts */}
                  <div className="mt-3">
                    <span className="text-muted extra-small fw-semibold d-block mb-1">Quick Sample Codes:</span>
                    <div className="d-flex flex-wrap gap-1">
                {visitors.length > 0 && (
                  <div className="vis-quick-codes">
                    <span className="vis-cell-sub">Recent pass codes:</span>
                    <div className="vis-quick-list">
                      {visitors.slice(0, 4).map((v) => (
                        <button
                          key={v._id}
                          className="btn btn-outline-secondary btn-sm extra-small py-0"
                          onClick={() => {
                            setScanCodeInput(v.passCode);
                          }}
                          type="button"
                          className="vis-code-chip"
                          onClick={() => setScanCodeInput(v.passCode)}
                        >
                          {v.passCode} ({v.visitorName.split(' ')[0]})
                          {v.passCode}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                )}
              </div>

              {/* Right Verification Result Panel */}
              <div className="col-12 col-md-7">
              <div className="vis-scan-card">
                {scanResult ? (
                  <div className={`card p-4 shadow-sm border-2 ${scanResult.validationResult === 'VALID' ? 'border-success' : 'border-warning'}`}>
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <span className={`badge fs-6 ${scanResult.validationResult === 'VALID' ? 'bg-success' : 'bg-warning text-dark'}`}>
                        <i className={`bi ${scanResult.validationResult === 'VALID' ? 'bi-check-circle-fill' : 'bi-exclamation-triangle-fill'} me-1`}></i>
                        Status: {scanResult.validationResult}
                  <div className="vis-verify-result">
                    <div className="vis-verify-head">
                      <span className={`vis-status ${scanResult.validationResult === 'VALID' ? 'is-success' : 'is-warning'}`}>
                        <span className="vis-dot" /> {scanResult.validationResult}
                      </span>
                      <span className="text-secondary small fw-semibold">Pass: {scanResult.visitor.passCode}</span>
                      <span className="vis-cell-sub">Pass #{scanResult.visitor.passCode}</span>
                    </div>

                    {scanResult.warning && (
                      <div className="alert alert-warning py-2 px-3 small mb-3">
                        <i className="bi bi-info-circle me-1"></i> {scanResult.warning}
                    <div className="vis-verify-grid">
                      <div>
                        <span className="vis-cell-sub">Visitor</span>
                        <div className="vis-verify-name">{scanResult.visitor.visitorName}</div>
                        <div className="vis-cell-sub">{scanResult.visitor.mobile}</div>
                      </div>
                    )}

                    <div className="row g-3 mb-3">
                      <div className="col-6">
                        <div className="text-muted extra-small">Visitor Name</div>
                        <div className="fw-bold fs-5">{scanResult.visitor.visitorName}</div>
                        <div className="text-secondary small">{scanResult.visitor.mobile}</div>
                      <div>
                        <span className="vis-cell-sub">Host &amp; Unit</span>
                        <div className="vis-verify-name">{scanResult.visitor.hostName}</div>
                        <div className="vis-cell-sub">Unit {scanResult.visitor.unitNumber}</div>
                      </div>
                      <div className="col-6">
                        <div className="text-muted extra-small">Host & Destination</div>
                        <div className="fw-bold">{scanResult.visitor.hostName}</div>
                        <div className="text-secondary small">Unit {scanResult.visitor.unitNumber} ({scanResult.visitor.propertyName})</div>
                      <div>
                        <span className="vis-cell-sub">Purpose</span>
                        <div className="vis-cell-title">{scanResult.visitor.purpose}</div>
                      </div>
                      <div className="col-6">
                        <div className="text-muted extra-small">Visit Purpose & Type</div>
                        <div className="small fw-semibold">{scanResult.visitor.purpose}</div>
                        <span className="badge bg-light text-dark border extra-small">{scanResult.visitor.visitorType}</span>
                      <div>
                        <span className="vis-cell-sub">Vehicle</span>
                        <div className="vis-cell-title">
                          {scanResult.visitor.vehicleNumber ? <><Car size={12} /> {scanResult.visitor.vehicleNumber}</> : 'Pedestrian'}
                        </div>
                      </div>
                      <div className="col-6">
                        <div className="text-muted extra-small">Vehicle Details</div>
                        <div className="small fw-semibold">{scanResult.visitor.vehicleNumber || 'Pedestrian / No Vehicle'}</div>
                        {scanResult.visitor.parkingSlot && (
                          <div className="text-success extra-small">Parking: {scanResult.visitor.parkingSlot}</div>
                        )}
                      </div>
                    </div>

                    {/* Gate Action Buttons */}
                    <div className="d-flex gap-2 pt-2 border-top">
                    <div className="vis-verify-actions">
                      {scanResult.visitor.status === 'EXPECTED' && (
                        <button
                          onClick={() => handleCheckIn(scanResult.visitor._id)}
                          className="btn btn-success fw-semibold flex-fill py-2"
                        >
                          <i className="bi bi-check-circle me-1"></i> Confirm & Admit Visitor
                        <button type="button" onClick={() => handleCheckIn(scanResult.visitor._id)} className="vis-btn vis-btn--primary">
                          <CheckCircle2 size={14} /> <span>Confirm &amp; Admit</span>
                        </button>
                      )}
                      {scanResult.visitor.status === 'CHECKED_IN' && (
                        <button
                          onClick={() => handleCheckOut(scanResult.visitor._id)}
                          className="btn btn-warning fw-semibold flex-fill py-2"
                        >
                          <i className="bi bi-door-closed me-1"></i> Check Out & Close Pass
                        <button type="button" onClick={() => handleCheckOut(scanResult.visitor._id)} className="vis-btn vis-btn--outline">
                          <LogOut size={14} /> <span>Check Out</span>
                        </button>
                      )}
                      <button
                        type="button"
                        className="vis-btn vis-btn--danger-outline"
                        onClick={() => {
                          const reason = prompt('State denial reason for gate log:');
                          if (reason) {
                            apiClient.put(`/visitors/${scanResult.visitor._id}/deny`, { reason }).then(() => {
                              alert('Visitor denied and recorded.');
                              loadData();
                              setScanResult(null);
                            });
                          }
                          setSelectedVisitor(scanResult.visitor);
                          setReasonText('');
                          setReasonModalMode('deny');
                        }}
                        className="btn btn-outline-danger"
                      >
                        <i className="bi bi-shield-x me-1"></i> Deny Entry
                        <ShieldX size={14} /> <span>Deny Entry</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="card border-dashed p-5 text-center text-secondary h-100 d-flex justify-content-center align-items-center">
                    <i className="bi bi-upc-scan fs-1 mb-2 text-primary opacity-50"></i>
                    <h6 className="fw-semibold">No Pass Code Scanned Yet</h6>
                    <p className="small mb-0">Enter a Pass Code on the left or click a sample code to verify gate authorization.</p>
                  <div className="vis-empty vis-empty--compact">
                    <span className="vis-empty-icon"><QrCode size={22} strokeWidth={1.6} /></span>
                    <div className="vis-empty-title">No pass code verified yet</div>
                    <div className="vis-empty-sub">Enter a pass code on the left to inspect authorization.</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
          )}

        {/* TAB 3: APPROVALS QUEUE */}
        {activeTab === 'approvals' && (
          <div className="p-3">
            <h6 className="fw-bold mb-3">Pending Host & Administration Approvals</h6>
            {visitors.filter((v) => v.hostApprovalStatus === 'PENDING').length === 0 ? (
              <div className="text-center py-5 text-secondary">
                <i className="bi bi-check2-circle fs-1 text-success d-block mb-2"></i>
                <h6>All visitor requests are approved!</h6>
                <p className="small">No pending authorization items in the queue.</p>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light small">
                    <tr>
                      <th>Pass Code</th>
                      <th>Visitor Details</th>
                      <th>Host & Target</th>
                      <th>Visit Date & Time</th>
                      <th>Purpose</th>
                      <th className="text-end">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visitors
                      .filter((v) => v.hostApprovalStatus === 'PENDING')
                      .map((v) => (
          {/* TAB 3: APPROVALS */}
          {activeTab === 'approvals' && (
            <div className="vis-panel">
              {pendingApprovals.length === 0 ? (
                <div className="vis-empty">
                  <span className="vis-empty-icon is-success"><CheckCircle2 size={20} strokeWidth={1.8} /></span>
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
                          <td className="fw-bold">{v.passCode}</td>
                          <td><span className="vis-pass-code">{v.passCode}</span></td>
                          <td>
                            <div className="fw-semibold">{v.visitorName}</div>
                            <div className="text-secondary small">{v.mobile}</div>
                            <div className="vis-cell-title">{v.visitorName}</div>
                            <div className="vis-cell-sub">{v.mobile}</div>
                          </td>
                          <td>
                            <div className="fw-semibold">{v.hostName}</div>
                            <div className="text-secondary extra-small">Unit {v.unitNumber} ({v.propertyName})</div>
                            <div className="vis-cell-title">{v.hostName}</div>
                            <div className="vis-cell-sub">Unit {v.unitNumber}</div>
                          </td>
                          <td>
                            <div className="small">{new Date(v.expectedDate).toLocaleDateString()}</div>
                            <div className="text-secondary extra-small">{v.expectedTime}</div>
                            <div className="vis-cell-title">{new Date(v.expectedDate).toLocaleDateString()}</div>
                            <div className="vis-cell-sub">{v.expectedTime}</div>
                          </td>
                          <td className="small">{v.purpose}</td>
                          <td className="text-end">
                            <button
                              onClick={() => handleApprove(v._id)}
                              className="btn btn-success btn-sm me-2"
                            >
                              <i className="bi bi-check-lg me-1"></i> Approve
                            </button>
                            <button
                              onClick={() => { setSelectedVisitor(v); setShowRejectModal(true); }}
                              className="btn btn-outline-danger btn-sm"
                            >
                              <i className="bi bi-x-lg me-1"></i> Reject
                            </button>
                          <td><span className="vis-cell-sub">{v.purpose}</span></td>
                          <td className="vis-right">
                            <div className="vis-row-actions">
                              <button type="button" className="vis-act-btn is-success" onClick={() => handleApprove(v._id)}>
                                <Check size={12} /> <span>Approve</span>
                              </button>
                              <button
                                type="button"
                                className="vis-act-btn is-danger"
                                onClick={() => { setSelectedVisitor(v); setReasonText(''); setReasonModalMode('reject'); }}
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
          <div className="p-3">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="fw-bold mb-0">Parcels, Food & Courier Deliveries</h6>
              <button onClick={() => setShowDeliveryModal(true)} className="btn btn-primary btn-sm">
                <i className="bi bi-plus-circle me-1"></i> Record New Delivery
              </button>
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light small">
                  <tr>
                    <th>Delivery #</th>
                    <th>Courier / App</th>
                    <th>Delivery Person</th>
                    <th>Destination Unit</th>
                    <th>Host Name</th>
                    <th>OTP Verified?</th>
                    <th>Status</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {deliveries.map((del) => (
                    <tr key={del._id}>
                      <td className="fw-bold">{del.deliveryNumber}</td>
                      <td>
                        <span className="badge bg-info-subtle text-info fw-semibold">{del.deliveryCompany}</span>
                        <div className="text-secondary extra-small">{del.deliveryType}</div>
                      </td>
                      <td>
                        <div className="fw-semibold">{del.deliveryPersonName}</div>
                        <div className="text-secondary small">{del.mobile}</div>
                      </td>
                      <td>
                        <span className="fw-bold text-primary">Unit {del.unitNumber}</span>
                        {del.buildingName && <div className="text-secondary extra-small">{del.buildingName}</div>}
                      </td>
                      <td className="small fw-semibold">{del.hostName}</td>
                      <td>
                        {del.isOtpVerified ? (
                          <span className="badge bg-success"><i className="bi bi-shield-check me-1"></i>Verified</span>
                        ) : (
                          <span className="badge bg-warning text-dark"><i className="bi bi-key me-1"></i>OTP: {del.otpCode}</span>
                        )}
                      </td>
                      <td>
                        <span className={`badge ${del.deliveryStatus === 'HANDED_OVER' ? 'bg-success' : del.deliveryStatus === 'ARRIVED' ? 'bg-primary' : 'bg-secondary'}`}>
                          {del.deliveryStatus}
                        </span>
                      </td>
                      <td className="text-end">
                        {del.deliveryStatus === 'ARRIVED' && (
                          <button
                            onClick={() => handleDeliveryHandover(del._id)}
                            className="btn btn-outline-success btn-sm"
                          >
                            <i className="bi bi-box-arrow-right me-1"></i> Verify OTP & Handover
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: OVERSTAY & RISK MONITORING */}
        {activeTab === 'overstay' && (
          <div className="p-3">
            <h6 className="fw-bold text-danger mb-3 d-flex align-items-center gap-2">
              <i className="bi bi-exclamation-octagon-fill"></i> Active Overstaying Visitors
            </h6>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-danger small">
                  <tr>
                    <th>Pass Code</th>
                    <th>Visitor Name</th>
                    <th>Host & Unit</th>
                    <th>Expected Exit</th>
                    <th>Overstay Duration</th>
                    <th>Vehicle</th>
                    <th className="text-end">Security Action</th>
                  </tr>
                </thead>
                <tbody>
                  {visitors
                    .filter((v) => v.isOverstay || v.status === 'OVERSTAY')
                    .map((v) => (
                      <tr key={v._id}>
                        <td className="fw-bold">{v.passCode}</td>
                        <td>
                          <div className="fw-bold">{v.visitorName}</div>
                          <div className="text-secondary small">{v.mobile}</div>
                        </td>
                        <td>
                          <div className="fw-semibold">{v.hostName}</div>
                          <div className="text-secondary extra-small">Unit {v.unitNumber}</div>
                        </td>
                        <td className="text-danger fw-semibold">{v.expectedExitTime || 'Overdue'}</td>
                        <td>
                          <span className="badge bg-danger fs-6">{v.overstayDuration || 'Overstayed'}</span>
                        </td>
                        <td>{v.vehicleNumber || 'None'}</td>
                        <td className="text-end">
                          <button
                            onClick={() => handleCheckOut(v._id)}
                            className="btn btn-warning btn-sm me-2"
                          >
                            <i className="bi bi-box-arrow-right me-1"></i> Force Check-out
                          </button>
                        </td>
          {/* TAB 4: DELIVERIES */}
          {activeTab === 'deliveries' && (
            <div className="vis-panel">
              {deliveries.length === 0 ? (
                <div className="vis-empty">
                  <span className="vis-empty-icon"><PackageCheck size={20} strokeWidth={1.7} /></span>
                  <div className="vis-empty-title">No deliveries logged</div>
                  <div className="vis-empty-sub">Record parcels, food, and courier arrivals at the gate.</div>
                  <button type="button" onClick={() => setShowDeliveryModal(true)} className="vis-btn vis-btn--primary">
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
                    ))}
                </tbody>
              </table>
                    </thead>
                    <tbody>
                      {deliveries.map((del) => (
                        <tr key={del._id}>
                          <td><span className="vis-pass-code">{del.deliveryNumber}</span></td>
                          <td><span className="vis-tag">{del.deliveryCompany}</span></td>
                          <td>
                            <div className="vis-cell-title">{del.deliveryPersonName}</div>
                            <div className="vis-cell-sub">{del.mobile}</div>
                          </td>
                          <td><span className="vis-cell-title">Unit {del.unitNumber}</span></td>
                          <td><span className="vis-cell-sub">{del.hostName}</span></td>
                          <td>
                            {del.isOtpVerified ? (
                              <span className="vis-status is-success"><Check size={11} /> Verified</span>
                            ) : (
                              <span className="vis-status is-warning"><KeyRound size={11} /> {del.otpCode}</span>
                            )}
                          </td>
                          <td>
                            <span className={`vis-status ${del.deliveryStatus === 'HANDED_OVER' ? 'is-success' : 'is-primary'}`}>
                              <span className="vis-dot" />{del.deliveryStatus.replace(/_/g, ' ')}
                            </span>
                          </td>
                          <td className="vis-right">
                            {del.deliveryStatus === 'ARRIVED' && (
                              <button
                                type="button"
                                className="vis-act-btn is-success"
                                onClick={() => { setOtpDelivery(del); setOtpInput(''); }}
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
          </div>
        )}
      </div>
          )}

      {/* MODAL: VISITOR DETAILS */}
      {showDetailsModal && selectedVisitor && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header bg-light">
                <h5 className="modal-title fw-bold">Visitor Pass #{selectedVisitor.passCode}</h5>
                <button type="button" className="btn-close" onClick={() => setShowDetailsModal(false)}></button>
              </div>
              <div className="modal-body p-4">
                <div className="row g-3">
                  <div className="col-12 col-md-6">
                    <div className="text-muted extra-small">Visitor Information</div>
                    <div className="fw-bold fs-5">{selectedVisitor.visitorName}</div>
                    <div className="text-secondary small">Mobile: {selectedVisitor.mobile}</div>
                    {selectedVisitor.email && <div className="text-secondary small">Email: {selectedVisitor.email}</div>}
                    <div className="mt-2">
                      <span className="badge bg-secondary-subtle text-secondary me-1">{selectedVisitor.visitorType}</span>
                      <span className="badge bg-light text-dark border">{selectedVisitor.idProofType}: {selectedVisitor.idProofNumber || 'N/A'}</span>
                    </div>
                  </div>
                  <div className="col-12 col-md-6">
                    <div className="text-muted extra-small">Destination & Host</div>
                    <div className="fw-bold fs-5">{selectedVisitor.hostName}</div>
                    <div className="text-secondary small">Unit: {selectedVisitor.unitNumber} ({selectedVisitor.propertyName})</div>
                    {selectedVisitor.companyName && <div className="text-secondary small">Company: {selectedVisitor.companyName}</div>}
                    <div className="mt-2">
                      <span className="badge bg-primary-subtle text-primary">{selectedVisitor.propertyType}</span>
                    </div>
                  </div>
                  <div className="col-12"><hr className="my-1" /></div>
                  <div className="col-6 col-md-4">
                    <div className="text-muted extra-small">Scheduled Arrival</div>
                    <div className="fw-semibold">{selectedVisitor.expectedTime}</div>
                  </div>
                  <div className="col-6 col-md-4">
                    <div className="text-muted extra-small">Scheduled Exit</div>
                    <div className="fw-semibold">{selectedVisitor.expectedExitTime || 'N/A'}</div>
                  </div>
                  <div className="col-6 col-md-4">
                    <div className="text-muted extra-small">Vehicle & Parking</div>
                    <div className="fw-semibold">{selectedVisitor.vehicleNumber || 'No vehicle'}</div>
                    {selectedVisitor.parkingSlot && <span className="badge bg-success-subtle text-success extra-small">Bay: {selectedVisitor.parkingSlot}</span>}
                  </div>
                  <div className="col-12">
                    <div className="text-muted extra-small">Purpose of Visit</div>
                    <p className="mb-0 small bg-light p-2 rounded">{selectedVisitor.purpose}</p>
                  </div>
                  {selectedVisitor.securityRemarks && (
                    <div className="col-12">
                      <div className="text-muted extra-small">Security Staff Remarks</div>
                      <p className="mb-0 small text-secondary">{selectedVisitor.securityRemarks}</p>
                    </div>
                  )}
          {/* TAB 5: OVERSTAY & RISK */}
          {activeTab === 'overstay' && (
            <div className="vis-panel">
              {overstayVisitors.length === 0 ? (
                <div className="vis-empty">
                  <span className="vis-empty-icon is-success"><ShieldCheck size={20} strokeWidth={1.8} /></span>
                  <div className="vis-empty-title">No overstay alerts</div>
                  <div className="vis-empty-sub">All active visitors are within their permitted entry window.</div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowDetailsModal(false)}>Close</button>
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
                          <td><span className="vis-pass-code">{v.passCode}</span></td>
                          <td>
                            <div className="vis-cell-title">{v.visitorName}</div>
                            <div className="vis-cell-sub">{v.mobile}</div>
                          </td>
                          <td>
                            <div className="vis-cell-title">{v.hostName}</div>
                            <div className="vis-cell-sub">Unit {v.unitNumber}</div>
                          </td>
                          <td><span className="vis-cell-title">{v.expectedExitTime || 'Overdue'}</span></td>
                          <td><span className="vis-status is-danger">{v.overstayDuration || 'Overstayed'}</span></td>
                          <td className="vis-right">
                            <button type="button" className="vis-act-btn is-warning" onClick={() => handleCheckOut(v._id)}>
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
          </div>
          )}
        </div>
      )}
      </div>

      {/* MODAL: QR PASS PREVIEW */}
      {showQRModal && selectedVisitor && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: '420px' }}>
            <div className="modal-content text-center p-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h6 className="fw-bold mb-0">Digital Gate Pass</h6>
                <button type="button" className="btn-close" onClick={() => setShowQRModal(false)}></button>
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

              <div className="p-3 border rounded bg-light mb-3">
                <img
                  src={selectedVisitor.qrCodeUrl || `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${selectedVisitor.passCode}`}
                  alt="QR Code"
                  className="img-fluid rounded shadow-sm mb-2"
                  style={{ maxHeight: '180px' }}
                />
                <h4 className="fw-bold text-primary letter-spacing-1 mb-0">{selectedVisitor.passCode}</h4>
                <div className="text-secondary extra-small">Show at entry gate for QR scanning</div>
              </div>
      <LogDeliveryModal
        isOpen={showDeliveryModal}
        data={deliveryData}
        setData={setDeliveryData}
        submitting={submittingDelivery}
        onClose={() => setShowDeliveryModal(false)}
        onSubmit={handleDeliverySubmit}
      />

              <div className="text-start small mb-3">
                <div><strong>Visitor:</strong> {selectedVisitor.visitorName}</div>
                <div><strong>Host:</strong> {selectedVisitor.hostName} (Unit {selectedVisitor.unitNumber})</div>
                <div><strong>Valid:</strong> {new Date(selectedVisitor.expectedDate).toLocaleDateString()} ({selectedVisitor.expectedTime})</div>
                {selectedVisitor.vehicleNumber && <div><strong>Vehicle:</strong> {selectedVisitor.vehicleNumber}</div>}
              </div>
      <VisitorDetailsModal
        isOpen={showDetailsModal}
        visitor={selectedVisitor}
        onClose={() => setShowDetailsModal(false)}
      />

              <div className="d-flex gap-2">
                <Link href={`/visitors/pass/${selectedVisitor._id}`} className="btn btn-primary btn-sm flex-fill">
                  <i className="bi bi-printer me-1"></i> Open Printable Pass
                </Link>
                <button onClick={() => setShowQRModal(false)} className="btn btn-outline-secondary btn-sm">Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
      <VisitorQRModal
        isOpen={showQRModal}
        visitor={selectedVisitor}
        onClose={() => setShowQRModal(false)}
      />

      {/* MODAL: WALK-IN REGISTRATION */}
      {showWalkInModal && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(3px)' }}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content shadow-lg border-0 rounded-3">
              <div className="modal-header bg-dark text-white py-3 px-4">
                <div className="d-flex align-items-center gap-2">
                  <div className="bg-primary text-white p-2 rounded-circle d-flex align-items-center justify-content-center" style={{ width: 36, height: 36 }}>
                    <i className="bi bi-person-walking fs-5"></i>
                  </div>
                  <div>
                    <h5 className="modal-title fw-bold mb-0">Register Walk-in Visitor</h5>
                    <small className="text-light opacity-75">Fast-track gate pass with real-time portfolio & structure hierarchy</small>
                  </div>
                </div>
                <button type="button" className="btn-close btn-close-white" onClick={() => setShowWalkInModal(false)}></button>
              </div>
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

              <form onSubmit={handleWalkInSubmit}>
                <div className="modal-body p-4" style={{ maxHeight: '78vh', overflowY: 'auto' }}>
                  
                  {/* SECTION 1: PORTFOLIO & PROPERTY */}
                  <div className="p-3 mb-3 rounded-3 border bg-light">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className="fw-bold small text-uppercase text-secondary tracking-wide">
                        <i className="bi bi-building me-1 text-primary"></i> 1. Portfolio & Property Selection
                      </span>
                      <span className={`badge ${
                        walkInData.propertyType === 'RESIDENTIAL' ? 'bg-success' :
                        walkInData.propertyType === 'COMMERCIAL' ? 'bg-primary' : 'bg-warning text-dark'
                      }`}>
                        {walkInData.propertyType}
                      </span>
                    </div>
      <OtpHandoverModal
        isOpen={Boolean(otpDelivery)}
        deliveryNumber={otpDelivery?.deliveryNumber}
        otpInput={otpInput}
        onOtpChange={setOtpInput}
        onClose={() => setOtpDelivery(null)}
        onConfirm={handleDeliveryHandoverConfirm}
      />

                    {/* Portfolio Type Segmented Control */}
                    <div className="row g-2 mb-3">
                      <div className="col-4">
                        <button
                          type="button"
                          className={`btn btn-sm w-100 py-2 d-flex flex-column align-items-center justify-content-center gap-1 ${
                            walkInData.propertyType === 'RESIDENTIAL' ? 'btn-primary shadow-sm fw-bold' : 'btn-outline-secondary'
                          }`}
                          onClick={() => handleWalkInPortfolioChange('RESIDENTIAL')}
                        >
                          <i className="bi bi-house-door"></i>
                          <span>Residential</span>
                        </button>
                      </div>
                      <div className="col-4">
                        <button
                          type="button"
                          className={`btn btn-sm w-100 py-2 d-flex flex-column align-items-center justify-content-center gap-1 ${
                            walkInData.propertyType === 'COMMERCIAL' ? 'btn-primary shadow-sm fw-bold' : 'btn-outline-secondary'
                          }`}
                          onClick={() => handleWalkInPortfolioChange('COMMERCIAL')}
                        >
                          <i className="bi bi-buildings"></i>
                          <span>Commercial</span>
                        </button>
                      </div>
                      <div className="col-4">
                        <button
                          type="button"
                          className={`btn btn-sm w-100 py-2 d-flex flex-column align-items-center justify-content-center gap-1 ${
                            walkInData.propertyType === 'COWORKING' ? 'btn-primary shadow-sm fw-bold' : 'btn-outline-secondary'
                          }`}
                          onClick={() => handleWalkInPortfolioChange('COWORKING')}
                        >
                          <i className="bi bi-laptop"></i>
                          <span>Co-working</span>
                        </button>
                      </div>
                    </div>
      <style jsx global>{`
        .vis-canvas {
          margin: -1.5rem -2rem -3rem;
          padding: 1.35rem 1.75rem 2.25rem;
          min-height: calc(100vh - 60px);
          background-color: color-mix(in srgb, var(--pms-border) 28%, var(--pms-bg));
        }

                    {/* Property Selector */}
                    <div>
                      <label className="form-label small fw-semibold text-dark">
                        Select Property / Complex *
                      </label>
                      <select
                        className="form-select form-select-sm"
                        required
                        value={walkInData.propertyId}
                        onChange={(e) => {
                          const p = hierarchyProperties.find(item => item._id === e.target.value);
                          if (p) {
                            handleWalkInPropertySelect(p._id, p.name, p.propertyType || walkInData.propertyType);
                          }
                        }}
                      >
                        <option value="">-- Choose Property --</option>
                        {hierarchyProperties
                          .filter(p => !walkInData.propertyType || p.propertyType === walkInData.propertyType)
                          .map((prop) => (
                            <option key={prop._id} value={prop._id}>
                              {prop.name} ({prop.propertyType} - {prop.city || 'Campus'})
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>
        .vis-inner {
          width: 100%;
          max-width: 1480px;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

                  {/* SECTION 2: CASCADING STRUCTURE (Building -> Floor -> Unit/Space) */}
                  <div className="p-3 mb-3 rounded-3 border bg-light">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className="fw-bold small text-uppercase text-secondary tracking-wide">
                        <i className="bi bi-layers me-1 text-primary"></i> 2. Dynamic Hierarchy (Building &rarr; Floor &rarr; Space)
                      </span>
                    </div>
        .vis-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
          padding-bottom: 12px;
          border-bottom: 1px solid var(--pms-border);
        }

                    <div className="row g-3">
                      {/* Building / Tower Dropdown */}
                      <div className="col-12 col-md-4">
                        <label className="form-label small fw-semibold">
                          {walkInData.propertyType === 'COMMERCIAL'
                            ? 'Office Tower / Wing'
                            : walkInData.propertyType === 'COWORKING'
                            ? 'Hub / Centre'
                            : 'Tower / Block / Wing'} *
                        </label>
                        <select
                          className="form-select form-select-sm"
                          value={walkInData.buildingId}
                          disabled={loadingBuildings || hierarchyBuildings.length === 0}
                          onChange={(e) => {
                            const b = hierarchyBuildings.find(item => item._id === e.target.value);
                            if (b) {
                              handleWalkInBuildingSelect(b._id, b.name);
                            } else {
                              setWalkInData(prev => ({ ...prev, buildingId: '', buildingName: '' }));
                            }
                          }}
                        >
                          <option value="">
                            {loadingBuildings ? 'Loading buildings...' : hierarchyBuildings.length === 0 ? 'No buildings' : '-- Select Building --'}
                          </option>
                          {hierarchyBuildings.map((bldg) => (
                            <option key={bldg._id} value={bldg._id}>
                              {bldg.name} {bldg.code ? `(${bldg.code})` : ''}
                            </option>
                          ))}
                        </select>
                      </div>
        .vis-title {
          margin: 0;
          font-family: 'Poppins', sans-serif;
          font-size: clamp(1.375rem, 1.8vw, 1.5625rem);
          font-weight: 600;
          line-height: 1.2;
          color: var(--pms-text-main);
        }

                      {/* Floor Option Dropdown */}
                      <div className="col-12 col-md-4">
                        <label className="form-label small fw-semibold">
                          {walkInData.propertyType === 'COMMERCIAL'
                            ? 'Floor Plate / Level'
                            : walkInData.propertyType === 'COWORKING'
                            ? 'Zone / Floor'
                            : 'Floor / Level'}
                        </label>
                        <select
                          className="form-select form-select-sm"
                          value={walkInData.floorId}
                          disabled={loadingFloors || (!walkInData.buildingId && hierarchyFloors.length === 0)}
                          onChange={(e) => {
                            const f = hierarchyFloors.find(item => item._id === e.target.value);
                            if (f) {
                              handleWalkInFloorSelect(f._id, f.floorName || `Floor ${f.floorNumber}`);
                            } else {
                              setWalkInData(prev => ({ ...prev, floorId: '', floorName: '' }));
                              loadHierarchyUnits(undefined, walkInData.buildingId);
                            }
                          }}
                        >
                          <option value="">
                            {loadingFloors ? 'Loading floors...' : hierarchyFloors.length === 0 ? 'All Floors' : '-- Select Floor --'}
                          </option>
                          {hierarchyFloors.map((flr) => (
                            <option key={flr._id} value={flr._id}>
                              {flr.floorName || `Floor ${flr.floorNumber}`} {flr.floorType ? `(${flr.floorType})` : ''}
                            </option>
                          ))}
                        </select>
                      </div>
        .vis-subtitle {
          margin: 2px 0 0;
          font-size: 0.8rem;
          color: var(--pms-text-muted);
        }

                      {/* Dynamic Unit or Space Dropdown / Input */}
                      <div className="col-12 col-md-4">
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <label className="form-label small fw-semibold mb-0">
                            {walkInData.propertyType === 'COMMERCIAL'
                              ? 'Office / Suite *'
                              : walkInData.propertyType === 'COWORKING'
                              ? 'Desk / Cabin / Space *'
                              : 'Unit / Flat *'}
                          </label>
                          <button
                            type="button"
                            className="btn btn-link p-0 text-decoration-none small"
                            style={{ fontSize: '0.75rem' }}
                            onClick={() => {
                              setManualUnitEntry(!manualUnitEntry);
                              if (!manualUnitEntry) {
                                setWalkInData(prev => ({ ...prev, unitId: '' }));
                              }
                            }}
                          >
                            {manualUnitEntry ? 'Select from list' : 'Type manually'}
                          </button>
                        </div>
        .vis-header-actions {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 8px;
        }

                        {manualUnitEntry ? (
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            required
                            placeholder={
                              walkInData.propertyType === 'COMMERCIAL' ? 'e.g. Suite 402' :
                              walkInData.propertyType === 'COWORKING' ? 'e.g. Desk D-14' : 'e.g. Flat 301'
                            }
                            value={walkInData.unitNumber}
                            onChange={(e) => setWalkInData(prev => ({ ...prev, unitNumber: e.target.value }))}
                          />
                        ) : (
                          <select
                            className="form-select form-select-sm"
                            required
                            value={walkInData.unitId}
                            disabled={loadingUnits}
                            onChange={(e) => handleWalkInUnitSelect(e.target.value)}
                          >
                            <option value="">
                              {loadingUnits ? 'Loading spaces...' : hierarchyUnits.length === 0 ? '-- No units, type manually --' : '-- Choose Unit / Space --'}
                            </option>
                            {hierarchyUnits.map((u) => {
                              const occupantName =
                                walkInData.propertyType === 'RESIDENTIAL' ? u.currentResidentId?.name :
                                walkInData.propertyType === 'COMMERCIAL' ? (u.currentTenantCompanyId?.companyName || u.currentTenantCompanyId?.contactPerson) :
                                (u.currentMemberId?.memberName || u.currentMemberId?.companyName);
                              
                              return (
                                <option key={u._id} value={u._id}>
                                  {u.unitNumber} {occupantName ? `(${occupantName})` : '[Vacant]'}
                                </option>
                              );
                            })}
                            <option value="MANUAL">+ Type Custom Unit Number...</option>
                          </select>
                        )}
                      </div>
                    </div>
                  </div>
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

                  {/* SECTION 3: HOST INFORMATION (Auto-populated from Unit) */}
                  <div className="p-3 mb-3 rounded-3 border bg-white shadow-sm">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className="fw-bold small text-uppercase text-secondary tracking-wide">
                        <i className="bi bi-person-badge me-1 text-primary"></i> 3. Host Details (Auto-filled from Selected Unit)
                      </span>
                      <span className="badge bg-secondary-subtle text-dark border">
                        {walkInData.hostType}
                      </span>
                    </div>
        .vis-btn--outline {
          background-color: var(--pms-card-bg);
          border: 1px solid var(--pms-border);
          color: var(--pms-text-main);
        }
        .vis-btn--outline:hover { border-color: var(--pms-primary); color: var(--pms-primary); }

                    <div className="row g-3">
                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">
                          {walkInData.propertyType === 'COMMERCIAL'
                            ? 'Host Name / Contact Person *'
                            : walkInData.propertyType === 'COWORKING'
                            ? 'Member / Host Name *'
                            : 'Resident Host Name *'}
                        </label>
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          required
                          placeholder="e.g. John Doe"
                          value={walkInData.hostName}
                          onChange={(e) => setWalkInData({ ...walkInData, hostName: e.target.value })}
                        />
                      </div>
        .vis-btn--primary {
          background-color: var(--pms-primary);
          border: 1px solid var(--pms-primary);
          color: var(--pms-card-bg);
        }
        .vis-btn--primary:hover { background-color: var(--pms-primary-hover); color: var(--pms-card-bg); }

                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">Host Mobile / Extension</label>
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="e.g. +91 9876543210"
                          value={walkInData.hostMobile}
                          onChange={(e) => setWalkInData({ ...walkInData, hostMobile: e.target.value })}
                        />
                      </div>
        .vis-btn--danger-outline {
          background-color: var(--pms-card-bg);
          border: 1px solid color-mix(in srgb, var(--pms-danger) 35%, var(--pms-border));
          color: var(--pms-danger);
        }

                      {walkInData.propertyType !== 'RESIDENTIAL' && (
                        <div className="col-12">
                          <label className="form-label small fw-semibold">Company / Organisation Name</label>
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="e.g. Acme Technologies Ltd"
                            value={walkInData.companyName}
                            onChange={(e) => setWalkInData({ ...walkInData, companyName: e.target.value })}
                          />
                        </div>
                      )}
                    </div>
                  </div>
        /* 6-KPI Strip */
        .vis-kpi-grid {
          display: grid;
          grid-template-columns: repeat(6, minmax(0, 1fr));
          gap: 10px;
        }

                  {/* SECTION 4: VISITOR DETAILS */}
                  <div className="p-3 mb-3 rounded-3 border bg-white shadow-sm">
                    <span className="fw-bold small text-uppercase text-secondary tracking-wide d-block mb-2">
                      <i className="bi bi-person me-1 text-primary"></i> 4. Visitor Personal Information
                    </span>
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

                    <div className="row g-3">
                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">Visitor Full Name *</label>
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          required
                          placeholder="Full Name"
                          value={walkInData.visitorName}
                          onChange={(e) => setWalkInData({ ...walkInData, visitorName: e.target.value })}
                        />
                      </div>
        .vis-kpi-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
        }

                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">Mobile Number *</label>
                        <input
                          type="tel"
                          className="form-control form-control-sm"
                          required
                          placeholder="e.g. 9876543210"
                          value={walkInData.mobile}
                          onChange={(e) => setWalkInData({ ...walkInData, mobile: e.target.value })}
                        />
                      </div>
        .vis-kpi-label {
          font-size: 0.72rem;
          font-weight: 500;
          color: var(--pms-text-muted);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">Visitor Category / Type</label>
                        <select
                          className="form-select form-select-sm"
                          value={walkInData.visitorType}
                          onChange={(e) => setWalkInData({ ...walkInData, visitorType: e.target.value })}
                        >
                          {walkInData.propertyType === 'RESIDENTIAL' && (
                            <>
                              <option value="GUEST">Guest / Friend</option>
                              <option value="FAMILY_VISITOR">Family Visitor</option>
                              <option value="DELIVERY">Delivery / Courier</option>
                              <option value="DOMESTIC_HELP">Domestic Help / Maid</option>
                              <option value="CAB_DRIVER">Cab Driver (Uber/Ola)</option>
                              <option value="SERVICE_TECHNICIAN">Service Technician</option>
                              <option value="VENDOR">Vendor / Contractor</option>
                            </>
                          )}
                          {walkInData.propertyType === 'COMMERCIAL' && (
                            <>
                              <option value="CLIENT">Client / Customer</option>
                              <option value="BUSINESS_GUEST">Business Guest</option>
                              <option value="INTERVIEW_CANDIDATE">Interview Candidate</option>
                              <option value="COURIER">Courier / Parcel</option>
                              <option value="SERVICE_ENGINEER">Service Engineer</option>
                              <option value="CONTRACTOR">Contractor / Vendor</option>
                              <option value="MEETING_VISITOR">Meeting Visitor</option>
                            </>
                          )}
                          {walkInData.propertyType === 'COWORKING' && (
                            <>
                              <option value="MEETING_GUEST">Meeting Guest</option>
                              <option value="EVENT_GUEST">Event Guest</option>
                              <option value="TEMPORARY_MEMBER">Temporary Member</option>
                              <option value="SERVICE_PROVIDER">Service Provider</option>
                              <option value="TRAINING_PARTICIPANT">Training Participant</option>
                              <option value="COMPANY_GUEST">Company Guest</option>
                            </>
                          )}
                        </select>
                      </div>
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

                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">Purpose of Visit</label>
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="e.g. Official Meeting, Personal"
                          value={walkInData.purpose}
                          onChange={(e) => setWalkInData({ ...walkInData, purpose: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>
        .vis-kpi-value {
          font-family: 'Poppins', sans-serif;
          font-size: 1.5rem;
          font-weight: 600;
          line-height: 1.1;
          color: var(--pms-text-main);
          font-variant-numeric: tabular-nums;
        }

                  {/* SECTION 5: VEHICLE & SECURITY ADMISSION */}
                  <div className="p-3 rounded-3 border bg-light">
                    <span className="fw-bold small text-uppercase text-secondary tracking-wide d-block mb-2">
                      <i className="bi bi-shield-check me-1 text-primary"></i> 5. Vehicle & Gate Admission
                    </span>
        .vis-kpi-sub { font-size: 0.69rem; color: var(--pms-text-muted); }

                    <div className="row g-3">
                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">Vehicle Plate (Optional)</label>
                        <input
                          type="text"
                          className="form-control form-control-sm text-uppercase"
                          placeholder="e.g. MH 02 AB 1234"
                          value={walkInData.vehicleNumber}
                          onChange={(e) => setWalkInData({ ...walkInData, vehicleNumber: e.target.value })}
                        />
                      </div>
        /* Workspace */
        .vis-workspace {
          background-color: var(--pms-card-bg);
          border: 1px solid var(--pms-border);
          border-radius: 12px;
          overflow: visible;
        }

                      <div className="col-12 col-md-3">
                        <label className="form-label small fw-semibold">ID Proof Type</label>
                        <select
                          className="form-select form-select-sm"
                          value={walkInData.idProofType}
                          onChange={(e) => setWalkInData({ ...walkInData, idProofType: e.target.value })}
                        >
                          <option value="AADHAAR">Aadhaar Card</option>
                          <option value="DRIVING_LICENSE">Driving License</option>
                          <option value="PASSPORT">Passport</option>
                          <option value="EMPLOYEE_ID">Employee ID</option>
                          <option value="VOTER_ID">Voter ID</option>
                          <option value="OTHER">Other</option>
                        </select>
                      </div>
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

                      <div className="col-12 col-md-3">
                        <label className="form-label small fw-semibold">ID Number (Optional)</label>
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="Last 4 digits or ID"
                          value={walkInData.idProofNumber}
                          onChange={(e) => setWalkInData({ ...walkInData, idProofNumber: e.target.value })}
                        />
                      </div>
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

                      <div className="col-12">
                        <div className="form-check form-switch mt-1">
                          <input
                            className="form-check-input"
                            type="checkbox"
                            id="autoCheckInSwitch"
                            checked={walkInData.autoCheckIn}
                            onChange={(e) => setWalkInData({ ...walkInData, autoCheckIn: e.target.checked })}
                          />
                          <label className="form-check-label small fw-semibold text-dark" htmlFor="autoCheckInSwitch">
                            Admit & Check In immediately at security gate
                          </label>
                          <div className="text-secondary small" style={{ fontSize: '0.78rem' }}>
                            When checked, the visitor pass is marked CHECKED_IN right away with current timestamp.
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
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

                </div>
        .vis-panel { padding: 14px 16px; }

                <div className="modal-footer bg-light px-4 py-3 border-top">
                  <button type="button" className="btn btn-outline-secondary btn-sm px-3" onClick={() => setShowWalkInModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary btn-sm px-4 fw-bold shadow-sm d-flex align-items-center gap-2">
                    <i className="bi bi-check2-circle fs-6"></i>
                    <span>Register & Admit Visitor</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
        .vis-toolbar {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
          margin-bottom: 12px;
        }

      {/* MODAL: DELIVERY LOG */}
      {showDeliveryModal && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title fw-bold"><i className="bi bi-box-seam me-1"></i> Log Delivery at Gate</h5>
                <button type="button" className="btn-close" onClick={() => setShowDeliveryModal(false)}></button>
              </div>
              <form onSubmit={handleDeliverySubmit}>
                <div className="modal-body p-4">
                  <div className="row g-3">
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-semibold">Delivery Service / App *</label>
                      <select
                        className="form-select form-select-sm"
                        value={deliveryData.deliveryCompany}
                        onChange={(e) => setDeliveryData({ ...deliveryData, deliveryCompany: e.target.value })}
                      >
                        <option value="Swiggy">Swiggy Food / Instamart</option>
                        <option value="Zomato">Zomato / Blinkit</option>
                        <option value="Amazon">Amazon Prime</option>
                        <option value="Flipkart">Flipkart</option>
                        <option value="BlueDart">BlueDart Express</option>
                        <option value="Other Courier">Other Courier / Parcel</option>
                      </select>
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-semibold">Delivery Person Name *</label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        required
                        value={deliveryData.deliveryPersonName}
                        onChange={(e) => setDeliveryData({ ...deliveryData, deliveryPersonName: e.target.value })}
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-semibold">Mobile Number *</label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        required
                        value={deliveryData.mobile}
                        onChange={(e) => setDeliveryData({ ...deliveryData, mobile: e.target.value })}
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-semibold">Unit Number *</label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        required
                        placeholder="e.g. A-101"
                        value={deliveryData.unitNumber}
                        onChange={(e) => setDeliveryData({ ...deliveryData, unitNumber: e.target.value })}
                      />
                    </div>
                    <div className="col-12">
                      <label className="form-label small fw-semibold">Recipient / Host Name *</label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        required
                        value={deliveryData.hostName}
                        onChange={(e) => setDeliveryData({ ...deliveryData, hostName: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowDeliveryModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-info btn-sm text-white">Log & Send OTP</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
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

      {/* MODAL: REJECT CONFIRMATION */}
      {showRejectModal && selectedVisitor && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: '400px' }}>
            <div className="modal-content">
              <div className="modal-header">
                <h6 className="modal-title fw-bold">Reject Entry Request</h6>
                <button type="button" className="btn-close" onClick={() => setShowRejectModal(false)}></button>
              </div>
              <div className="modal-body p-3">
                <p className="small mb-2">Please state the reason for rejecting visitor <strong>{selectedVisitor.visitorName}</strong>:</p>
                <textarea
                  className="form-control form-control-sm"
                  rows={3}
                  placeholder="e.g. Host unavailable, unrecognized guest..."
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowRejectModal(false)}>Cancel</button>
                <button type="button" className="btn btn-danger btn-sm" onClick={handleRejectSubmit}>Confirm Rejection</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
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
