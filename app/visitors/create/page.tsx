'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  ArrowRight,
  User,
  Building2,
  CalendarClock,
  Car,
  ShieldCheck,
  QrCode,
  Check,
  Save,
} from 'lucide-react';
import { apiClient } from '../../../lib/apiClient';
import { PropertyType } from '../../../lib/models/visitor.types';
import { useAuth } from '../../../context/AuthContext';
import { CustomSelect } from '../../../components/common/CustomSelect';
import type { PropertyType } from '../../../lib/models/visitor.types';

const DRAFT_STORAGE_KEY = 'mirai_visitor_prereg_draft';

const WIZARD_STEPS = [
  { id: 1, title: 'Visitor Details', desc: 'Identity & visit purpose', Icon: User },
  { id: 2, title: 'Host & Unit', desc: 'Property hierarchy & host', Icon: Building2 },
  { id: 3, title: 'Schedule', desc: 'Arrival, exit & pass type', Icon: CalendarClock },
  { id: 4, title: 'Vehicle', desc: 'Plate & parking bay', Icon: Car },
  { id: 5, title: 'Access Gates', desc: 'Permitted entry gates', Icon: ShieldCheck },
  { id: 6, title: 'Review & Issue', desc: 'Confirm & generate QR', Icon: QrCode },
];

const VISITOR_TYPES = [
  { value: 'GUEST', label: 'Guest / Friend' },
  { value: 'FAMILY_VISITOR', label: 'Family Member' },
  { value: 'SERVICE_TECHNICIAN', label: 'Service Technician' },
  { value: 'CAB_DRIVER', label: 'Cab / Taxi Driver' },
  { value: 'DOMESTIC_HELP', label: 'Domestic Help / Maid' },
  { value: 'CLIENT', label: 'Client / Customer' },
  { value: 'BUSINESS_GUEST', label: 'Business Guest' },
  { value: 'INTERVIEW_CANDIDATE', label: 'Interview Candidate' },
  { value: 'CONTRACTOR', label: 'Vendor / Contractor' },
  { value: 'MEETING_GUEST', label: 'Meeting Guest' },
  { value: 'EVENT_GUEST', label: 'Event Participant' },
  { value: 'TEMPORARY_MEMBER', label: 'Day Pass Guest' },
];

const ID_PROOF_OPTIONS = [
  { value: 'AADHAAR', label: 'National ID / Aadhaar Card' },
  { value: 'DRIVING_LICENSE', label: 'Driving License' },
  { value: 'PASSPORT', label: 'Passport' },
  { value: 'EMPLOYEE_ID', label: 'Corporate Employee ID' },
  { value: 'VOTER_ID', label: 'Voter Identity Card' },
];

const PASS_TYPE_OPTIONS = [
  { value: 'ONE_TIME', label: 'One-Time Digital Pass' },
  { value: 'DAILY', label: 'Daily Multi-entry Pass' },
  { value: 'RECURRING', label: 'Recurring (Regular Visitor)' },
  { value: 'EMPLOYEE_GUEST', label: 'Corporate Guest Pass' },
];

const VEHICLE_TYPE_OPTIONS = [
  { value: 'CAR', label: 'Car / SUV' },
  { value: 'TWO_WHEELER', label: 'Two Wheeler / Motorcycle' },
  { value: 'TAXI', label: 'Cab / Taxi (Ola/Uber)' },
  { value: 'COMMERCIAL_VEHICLE', label: 'Commercial Vehicle / Van' },
  { value: 'OTHER', label: 'Other' },
];

const GATE_OPTIONS = [
  { value: 'Main Gate 1', label: 'Main Gate 1 (North)' },
  { value: 'Visitor Gate 2', label: 'Visitor Gate 2 (East Turnstile)' },
  { value: 'Service Gate 3', label: 'Service Gate 3 (Back Entrance)' },
];

export default function CreateVisitorPage() {
  const router = useRouter();
  const { user, activeProperty, properties: authProperties } = useAuth();
  const isPropertyLocked = Boolean(user?.isPropertyLocked || authProperties.length === 1);

  const [currentStep, setCurrentStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [manualUnit, setManualUnit] = useState(false);

  // Hierarchy selections
  const [properties, setProperties] = useState<any[]>([]);
  const [buildings, setBuildings] = useState<any[]>([]);
  const [floors, setFloors] = useState<any[]>([]);
  const [units, setUnits] = useState<any[]>([]);

  // Form State
  const [formData, setFormData] = useState({
    // Step 1: Visitor details
    visitorName: '',
    mobile: '',
    email: '',
    visitorType: 'GUEST',
    numberOfVisitors: 1,
    accompanyingVisitors: '',
    idProofType: 'AADHAAR',
    idProofNumber: '',
    purpose: '',
    emergencyContact: '',

    // Step 2: Host & Location
    propertyType: 'RESIDENTIAL' as PropertyType,
    propertyId: '',
    propertyName: '',
    buildingId: '',
    buildingName: '',
    floorId: '',
    floorName: '',
    unitId: '',
    unitNumber: '',
    hostType: 'RESIDENT',
    hostName: '',
    hostMobile: '',
    companyName: '',

    // Step 3: Visit Schedule
    expectedDate: new Date().toISOString().split('T')[0],
    expectedTime: '14:00',
    expectedExitTime: '18:00',
    gatePassType: 'ONE_TIME',

    // Step 4: Vehicle Details
    visitingByVehicle: false,
    vehicleType: 'CAR',
    vehicleNumber: '',
    parkingRequired: false,
    parkingSlot: '',
    driverName: '',

    // Step 5: Additional Access
    allowedGates: ['Main Gate 1'],
    allowedAreas: 'Lobby, Elevators, Host Unit',
    securityRemarks: ''
    securityRemarks: '',
  });

  // Load properties on mount
  // Restore saved draft if present
  useEffect(() => {
    try {
      const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          setFormData((prev) => ({ ...prev, ...parsed }));
        }
      }
    } catch {
      // ignore corrupted draft
    }
  }, []);

  // Load authorised properties
  useEffect(() => {
    apiClient.get('/properties').then((res) => {
      if (res.data.success && res.data.data.length > 0) {
        setProperties(res.data.data);
        const first = res.data.data[0];
      if (res.data?.success && res.data.data?.length > 0) {
        const list = res.data.data;
        setProperties(list);
        const preferred =
          (activeProperty && list.find((p: any) => p._id === activeProperty._id)) || list[0];
        setFormData((prev) => ({
          ...prev,
          propertyId: first._id,
          propertyName: first.name,
          propertyType: first.propertyType || 'RESIDENTIAL'
          propertyId: prev.propertyId && list.some((p: any) => p._id === prev.propertyId)
            ? prev.propertyId
            : preferred._id,
          propertyName: preferred.name,
          propertyType: preferred.propertyType || 'RESIDENTIAL',
        }));
      }
    }).catch(console.error);
  }, []);
    }).catch(() => {});
  }, [activeProperty?._id]);

  // Load buildings when property changes
  // Load buildings
  useEffect(() => {
    if (!formData.propertyId) return;
    apiClient.get('/structure/buildings', { params: { propertyId: formData.propertyId } }).then((res) => {
      if (res.data.success) {
        setBuildings(res.data.data);
        if (res.data.data.length > 0) {
          const b = res.data.data[0];
          setFormData((prev) => ({ ...prev, buildingId: b._id, buildingName: b.name }));
      if (res.data?.success) {
        const list = res.data.data || [];
        setBuildings(list);
        if (list.length > 0) {
          setFormData((prev) =>
            prev.buildingId && list.some((b: any) => b._id === prev.buildingId)
              ? prev
              : { ...prev, buildingId: list[0]._id, buildingName: list[0].name }
          );
        } else {
          setFormData((prev) => ({ ...prev, buildingId: '', buildingName: '' }));
          setManualUnit(true);
        }
      }
    }).catch(console.error);
    }).catch(() => setBuildings([]));
  }, [formData.propertyId]);

  // Load floors when building changes
  // Load floors
  useEffect(() => {
    if (!formData.buildingId) return;
    if (!formData.buildingId) {
      setFloors([]);
      return;
    }
    apiClient.get('/structure/floors', { params: { buildingId: formData.buildingId } }).then((res) => {
      if (res.data.success) {
        setFloors(res.data.data);
        if (res.data.data.length > 0) {
          const f = res.data.data[0];
          setFormData((prev) => ({ ...prev, floorId: f._id, floorName: f.floorName || `Floor ${f.floorNumber}` }));
      if (res.data?.success) {
        const list = res.data.data || [];
        setFloors(list);
        if (list.length > 0) {
          setFormData((prev) =>
            prev.floorId && list.some((f: any) => f._id === prev.floorId)
              ? prev
              : { ...prev, floorId: list[0]._id, floorName: list[0].floorName || `Floor ${list[0].floorNumber}` }
          );
        } else {
          setFormData((prev) => ({ ...prev, floorId: '', floorName: '' }));
        }
      }
    }).catch(console.error);
    }).catch(() => setFloors([]));
  }, [formData.buildingId]);

  // Load units when floor changes
  // Load units
  useEffect(() => {
    if (!formData.floorId) return;
    if (!formData.floorId) {
      setUnits([]);
      return;
    }
    apiClient.get('/structure/units', { params: { floorId: formData.floorId } }).then((res) => {
      if (res.data.success) {
        setUnits(res.data.data);
        if (res.data.data.length > 0) {
          const u = res.data.data[0];
          setFormData((prev) => ({ ...prev, unitId: u._id, unitNumber: u.unitNumber }));
      if (res.data?.success) {
        const list = res.data.data || [];
        setUnits(list);
        if (list.length > 0) {
          setManualUnit(false);
          setFormData((prev) =>
            prev.unitId && list.some((u: any) => u._id === prev.unitId)
              ? prev
              : { ...prev, unitId: list[0]._id, unitNumber: list[0].unitNumber }
          );
        } else {
          setFormData((prev) => ({ ...prev, unitId: '', unitNumber: '' }));
          setManualUnit(true);
        }
      }
    }).catch(console.error);
    }).catch(() => setUnits([]));
  }, [formData.floorId]);

  const handlePropertySelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selected = properties.find((p) => p._id === e.target.value);
    if (selected) {
      setFormData((prev) => ({
        ...prev,
        propertyId: selected._id,
        propertyName: selected.name,
        propertyType: selected.propertyType || 'RESIDENTIAL',
        hostType: selected.propertyType === 'COMMERCIAL' ? 'TENANT_EMPLOYEE' : selected.propertyType === 'COWORKING' ? 'COWORKING_MEMBER' : 'RESIDENT'
      }));
  const handleSaveDraft = () => {
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(formData));
      toast.success('Draft saved locally.');
    } catch {
      toast.error('Unable to save draft.');
    }
  };

  const validateCurrentStep = (): boolean => {
    if (currentStep === 1) {
      if (!formData.visitorName.trim() || !formData.mobile.trim() || !formData.purpose.trim()) {
        toast.error('Please enter visitor name, mobile number, and purpose.');
        return false;
      }
    } else if (currentStep === 2) {
      if (!formData.propertyId || !formData.unitNumber.trim() || !formData.hostName.trim()) {
        toast.error('Please provide property, unit number, and host name.');
        return false;
      }
    } else if (currentStep === 3) {
      if (!formData.expectedDate || !formData.expectedTime || !formData.expectedExitTime) {
        toast.error('Please select visit date, arrival, and exit times.');
        return false;
      }
    } else if (currentStep === 4 && formData.visitingByVehicle && !formData.vehicleNumber.trim()) {
      toast.error('Please enter the vehicle plate number.');
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (validateCurrentStep()) {
      setCurrentStep((prev) => Math.min(6, prev + 1));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (currentStep < 6) {
      handleNext();
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        accompanyingVisitors: formData.accompanyingVisitors
          ? formData.accompanyingVisitors.split(',').map((s) => s.trim())
          ? formData.accompanyingVisitors.split(',').map((s) => s.trim()).filter(Boolean)
          : [],
        vehicleType: formData.visitingByVehicle ? formData.vehicleType : 'NONE',
        vehicleNumber: formData.visitingByVehicle ? formData.vehicleNumber : '',
        allowedAreas: formData.allowedAreas.split(',').map((s) => s.trim())
        vehicleNumber: formData.visitingByVehicle ? formData.vehicleNumber.toUpperCase() : '',
        allowedAreas: formData.allowedAreas.split(',').map((s) => s.trim()).filter(Boolean),
      };

      const res = await apiClient.post('/visitors', payload);
      if (res.data.success) {
        alert('Visitor pre-registration successful! Gate Pass code generated.');
      if (res.data?.success) {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
        toast.success('Digital gate pass generated!');
        router.push(`/visitors/pass/${res.data.data._id}`);
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to create visitor pass');
      toast.error(err?.response?.data?.message || 'Failed to create visitor pass');
    } finally {
      setSubmitting(false);
    }
  };

  const activeMeta = WIZARD_STEPS[currentStep - 1];

  return (
    <div className="container py-4" style={{ maxWidth: '820px' }}>
      {/* Breadcrumb Header */}
      <div className="d-flex justify-content-between align-items-center mb-4 pb-2 border-bottom">
        <div>
          <Link href="/visitors" className="text-decoration-none text-secondary small d-flex align-items-center gap-1 mb-1">
            <i className="bi bi-arrow-left"></i> Back to Visitor Management
          </Link>
          <h3 className="fw-bold mb-0">Pre-Register Visitor & Gate Pass</h3>
        </div>
        <span className="badge bg-primary px-3 py-2">Step {currentStep} of 6</span>
      </div>

      {/* Step Indicators */}
      <div className="d-flex justify-content-between mb-4 px-2 position-relative">
        {['Visitor Details', 'Host & Unit', 'Schedule', 'Vehicle', 'Access Gates', 'Review & Issue'].map((label, idx) => (
          <div key={label} className="text-center" style={{ zIndex: 2 }}>
            <div
              className={`rounded-circle d-flex align-items-center justify-content-center mx-auto mb-1 ${currentStep === idx + 1 ? 'bg-primary text-white fw-bold shadow' : currentStep > idx + 1 ? 'bg-success text-white' : 'bg-light text-secondary border'}`}
              style={{ width: '32px', height: '32px', fontSize: '13px' }}
            >
              {currentStep > idx + 1 ? <i className="bi bi-check-lg"></i> : idx + 1}
            </div>
            <span className="extra-small d-none d-md-block text-secondary">{label}</span>
    <section className="vz-canvas" aria-label="Pre-Register Visitor">
      <div className="vz-inner">
        <header className="vz-header">
          <div>
            <Link href="/visitors" className="vz-back-link">
              <ArrowLeft size={13} strokeWidth={2.1} aria-hidden="true" />
              <span>Back to Visitor Management</span>
            </Link>
            <h1 className="vz-title">Pre-Register Visitor &amp; Gate Pass</h1>
          </div>
        ))}
      </div>
          <span className="vz-step-badge">Step {currentStep} of 6</span>
        </header>

      <div className="pms-card p-4 shadow-sm">
        <form onSubmit={currentStep === 6 ? handleSubmit : (e) => { e.preventDefault(); setCurrentStep(prev => prev + 1); }}>
          {/* STEP 1: VISITOR DETAILS */}
          {currentStep === 1 && (
            <div>
              <h5 className="fw-bold mb-3 text-primary">Step 1 — Visitor Identity & Purpose</h5>
              <div className="row g-3">
                <div className="col-12 col-md-6">
                  <label className="form-label small fw-semibold">Visitor Full Name *</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    required
                    placeholder="e.g. Ramesh Kulkarni"
                    value={formData.visitorName}
                    onChange={(e) => setFormData({ ...formData, visitorName: e.target.value })}
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label small fw-semibold">Mobile Number *</label>
                  <input
                    type="tel"
                    className="form-control form-control-sm"
                    required
                    placeholder="+91 9876543210"
                    value={formData.mobile}
                    onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label small fw-semibold">Email Address (Optional)</label>
                  <input
                    type="email"
                    className="form-control form-control-sm"
                    placeholder="visitor@example.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label small fw-semibold">Visitor Type *</label>
                  <select
                    className="form-select form-select-sm"
                    value={formData.visitorType}
                    onChange={(e) => setFormData({ ...formData, visitorType: e.target.value })}
                  >
                    <optgroup label="Apartment / Residential">
                      <option value="GUEST">Guest / Friend</option>
                      <option value="FAMILY_VISITOR">Family Member</option>
                      <option value="SERVICE_TECHNICIAN">Service Technician / AC / Plumbing</option>
                      <option value="CAB_DRIVER">Cab / Taxi Driver</option>
                      <option value="DOMESTIC_HELP">Domestic Help / Maid / Cook</option>
                    </optgroup>
                    <optgroup label="Commercial Property">
                      <option value="CLIENT">Client / Customer</option>
                      <option value="BUSINESS_GUEST">Business Guest</option>
                      <option value="INTERVIEW_CANDIDATE">Job Interview Candidate</option>
                      <option value="CONTRACTOR">Vendor / Contractor</option>
                    </optgroup>
                    <optgroup label="Co-working Space">
                      <option value="MEETING_GUEST">Meeting Guest</option>
                      <option value="EVENT_GUEST">Workshop / Event Participant</option>
                      <option value="TEMPORARY_MEMBER">Day Pass Guest</option>
                    </optgroup>
                  </select>
                </div>
                <div className="col-12 col-md-4">
                  <label className="form-label small fw-semibold">No. of Visitors</label>
                  <input
                    type="number"
                    min="1"
                    className="form-control form-control-sm"
                    value={formData.numberOfVisitors}
                    onChange={(e) => setFormData({ ...formData, numberOfVisitors: parseInt(e.target.value) || 1 })}
                  />
                </div>
                <div className="col-12 col-md-8">
                  <label className="form-label small fw-semibold">Accompanying Persons (Names separated by comma)</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="e.g. Sunita Chawla, Aman Chawla"
                    value={formData.accompanyingVisitors}
                    onChange={(e) => setFormData({ ...formData, accompanyingVisitors: e.target.value })}
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label small fw-semibold">ID Proof Type</label>
                  <select
                    className="form-select form-select-sm"
                    value={formData.idProofType}
                    onChange={(e) => setFormData({ ...formData, idProofType: e.target.value })}
                  >
                    <option value="AADHAAR">National ID / Aadhaar Card</option>
                    <option value="DRIVING_LICENSE">Driving License</option>
                    <option value="PASSPORT">Passport</option>
                    <option value="EMPLOYEE_ID">Corporate Employee ID</option>
                    <option value="VOTER_ID">Voter Identity Card</option>
                  </select>
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label small fw-semibold">ID Number (Last 4 Digits)</label>
                  <input
                    type="text"
                    maxLength={4}
                    className="form-control form-control-sm"
                    placeholder="e.g. 8832"
                    value={formData.idProofNumber}
                    onChange={(e) => setFormData({ ...formData, idProofNumber: e.target.value })}
                  />
                </div>
                <div className="col-12">
                  <label className="form-label small fw-semibold">Purpose of Visit *</label>
                  <textarea
                    className="form-control form-control-sm"
                    rows={2}
                    required
                    placeholder="Provide a clear brief reason for visit..."
                    value={formData.purpose}
                    onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                  />
                </div>
              </div>
        <div className="vz-layout">
          {/* LEFT: Connected Progress Navigation */}
          <aside className="vz-stepper" aria-label="Registration progress">
            {WIZARD_STEPS.map((step, idx) => {
              const Icon = step.Icon;
              const isDone = currentStep > step.id;
              const isCurrent = currentStep === step.id;
              const canClick = step.id <= currentStep;
              return (
                <button
                  key={step.id}
                  type="button"
                  disabled={!canClick}
                  className={`vz-step-item ${isCurrent ? 'is-current' : ''} ${isDone ? 'is-done' : ''}`}
                  onClick={() => canClick && setCurrentStep(step.id)}
                >
                  <div className="vz-step-track">
                    <span className="vz-step-node">
                      {isDone ? <Check size={13} strokeWidth={2.5} /> : <Icon size={13} strokeWidth={2} />}
                    </span>
                    {idx < WIZARD_STEPS.length - 1 && <span className="vz-step-line" />}
                  </div>
                  <div className="vz-step-meta">
                    <span className="vz-step-title">{step.title}</span>
                    <span className="vz-step-desc">{step.desc}</span>
                  </div>
                </button>
              );
            })}
          </aside>

          {/* RIGHT: Main Step Surface */}
          <form onSubmit={handleSubmit} className="vz-card">
            <div className="vz-card-head">
              <h2 className="vz-card-title">{activeMeta.title}</h2>
              <p className="vz-card-sub">{activeMeta.desc}</p>
            </div>
          )}

          {/* STEP 2: HOST AND LOCATION */}
          {currentStep === 2 && (
            <div>
              <h5 className="fw-bold mb-3 text-primary">Step 2 — Host, Property & Location Hierarchy</h5>
              <div className="row g-3">
                <div className="col-12 col-md-6">
                  <label className="form-label small fw-semibold">Property *</label>
                  <select
                    className="form-select form-select-sm"
                    value={formData.propertyId}
                    onChange={handlePropertySelect}
                    required
                  >
                    {properties.map((p) => (
                      <option key={p._id} value={p._id}>{p.name} ({p.propertyType})</option>
                    ))}
                  </select>
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label small fw-semibold">
                    {formData.propertyType === 'RESIDENTIAL' ? 'Tower / Block *' : formData.propertyType === 'COMMERCIAL' ? 'Building / Wing *' : 'Hub / Building *'}
                  </label>
                  <select
                    className="form-select form-select-sm"
                    value={formData.buildingId}
                    onChange={(e) => {
                      const b = buildings.find(x => x._id === e.target.value);
                      setFormData({ ...formData, buildingId: e.target.value, buildingName: b?.name || '' });
                    }}
                    required
                  >
                    {buildings.map((b) => (
                      <option key={b._id} value={b._id}>{b.name}</option>
                    ))}
                  </select>
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label small fw-semibold">Floor *</label>
                  <select
                    className="form-select form-select-sm"
                    value={formData.floorId}
                    onChange={(e) => {
                      const f = floors.find(x => x._id === e.target.value);
                      setFormData({ ...formData, floorId: e.target.value, floorName: f?.floorName || `Floor ${f?.floorNumber}` });
                    }}
                    required
                  >
                    {floors.map((f) => (
                      <option key={f._id} value={f._id}>{f.floorName || `Floor ${f.floorNumber}`}</option>
                    ))}
                  </select>
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label small fw-semibold">
                    {formData.propertyType === 'RESIDENTIAL' ? 'Flat / Apartment Number *' : formData.propertyType === 'COMMERCIAL' ? 'Office / Suite Number *' : 'Desk / Cabin / Room *'}
                  </label>
                  <select
                    className="form-select form-select-sm"
                    value={formData.unitId}
                    onChange={(e) => {
                      const u = units.find(x => x._id === e.target.value);
                      setFormData({ ...formData, unitId: e.target.value, unitNumber: u?.unitNumber || '' });
                    }}
                    required
                  >
                    {units.map((u) => (
                      <option key={u._id} value={u._id}>{u.unitNumber} ({u.unitType})</option>
                    ))}
                  </select>
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label small fw-semibold">
                    {formData.propertyType === 'RESIDENTIAL' ? 'Host Resident Name *' : formData.propertyType === 'COMMERCIAL' ? 'Host Employee / Contact Person *' : 'Host Member / Community Desk *'}
                  </label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    required
                    placeholder="Full name of host"
                    value={formData.hostName}
                    onChange={(e) => setFormData({ ...formData, hostName: e.target.value })}
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label small fw-semibold">Host Mobile Number</label>
                  <input
                    type="tel"
                    className="form-control form-control-sm"
                    placeholder="+91 98..."
                    value={formData.hostMobile}
                    onChange={(e) => setFormData({ ...formData, hostMobile: e.target.value })}
                  />
                </div>
                {formData.propertyType !== 'RESIDENTIAL' && (
                  <div className="col-12">
                    <label className="form-label small fw-semibold">Host Company / Organisation Name</label>
            <div className="vz-card-body">
              {/* STEP 1 */}
              {currentStep === 1 && (
                <div className="vz-grid">
                  <div className="vz-field vz-span-6">
                    <label className="vz-label">Visitor Full Name <span className="vz-req">*</span></label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="e.g. Mirai Cloud Technologies"
                      value={formData.companyName}
                      onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                      className="vz-input"
                      required
                      placeholder="e.g. Ramesh Kulkarni"
                      value={formData.visitorName}
                      onChange={(e) => setFormData({ ...formData, visitorName: e.target.value })}
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 3: VISIT SCHEDULE */}
          {currentStep === 3 && (
            <div>
              <h5 className="fw-bold mb-3 text-primary">Step 3 — Visit Schedule & Pass Type</h5>
              <div className="row g-3">
                <div className="col-12 col-md-4">
                  <label className="form-label small fw-semibold">Visit Date *</label>
                  <input
                    type="date"
                    className="form-control form-control-sm"
                    required
                    value={formData.expectedDate}
                    onChange={(e) => setFormData({ ...formData, expectedDate: e.target.value })}
                  />
                </div>
                <div className="col-12 col-md-4">
                  <label className="form-label small fw-semibold">Expected Arrival Time *</label>
                  <input
                    type="time"
                    className="form-control form-control-sm"
                    required
                    value={formData.expectedTime}
                    onChange={(e) => setFormData({ ...formData, expectedTime: e.target.value })}
                  />
                </div>
                <div className="col-12 col-md-4">
                  <label className="form-label small fw-semibold">Expected Exit Time *</label>
                  <input
                    type="time"
                    className="form-control form-control-sm"
                    required
                    value={formData.expectedExitTime}
                    onChange={(e) => setFormData({ ...formData, expectedExitTime: e.target.value })}
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label small fw-semibold">Gate Pass Type</label>
                  <select
                    className="form-select form-select-sm"
                    value={formData.gatePassType}
                    onChange={(e) => setFormData({ ...formData, gatePassType: e.target.value })}
                  >
                    <option value="ONE_TIME">One-Time Digital Pass</option>
                    <option value="DAILY">Daily Multi-entry Pass</option>
                    <option value="RECURRING">Recurring (Regular Visitor)</option>
                    <option value="EMPLOYEE_GUEST">Corporate Guest Pass</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: VEHICLE DETAILS */}
          {currentStep === 4 && (
            <div>
              <h5 className="fw-bold mb-3 text-primary">Step 4 — Vehicle & Parking Allocation</h5>
              <div className="form-check form-switch mb-3">
                <input
                  className="form-check-input"
                  type="checkbox"
                  id="visitingByVehicle"
                  checked={formData.visitingByVehicle}
                  onChange={(e) => setFormData({ ...formData, visitingByVehicle: e.target.checked })}
                />
                <label className="form-check-label fw-semibold small" htmlFor="visitingByVehicle">
                  Visitor arriving by vehicle (Car / Bike / Taxi)
                </label>
              </div>

              {formData.visitingByVehicle && (
                <div className="row g-3 p-3 bg-light rounded border">
                  <div className="col-12 col-md-6">
                    <label className="form-label small fw-semibold">Vehicle Type *</label>
                    <select
                      className="form-select form-select-sm"
                      value={formData.vehicleType}
                      onChange={(e) => setFormData({ ...formData, vehicleType: e.target.value })}
                    >
                      <option value="CAR">Car / SUV</option>
                      <option value="TWO_WHEELER">Two Wheeler / Motorcycle</option>
                      <option value="TAXI">Cab / Taxi (Ola/Uber)</option>
                      <option value="COMMERCIAL_VEHICLE">Commercial Vehicle / Van</option>
                      <option value="OTHER">Other</option>
                    </select>
                  <div className="vz-field vz-span-6">
                    <label className="vz-label">Mobile Number <span className="vz-req">*</span></label>
                    <input
                      type="tel"
                      className="vz-input"
                      required
                      placeholder="+91 9876543210"
                      value={formData.mobile}
                      onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                    />
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label small fw-semibold">Vehicle Plate Number *</label>
                  <div className="vz-field vz-span-6">
                    <label className="vz-label">Email Address (Optional)</label>
                    <input
                      type="email"
                      className="vz-input"
                      placeholder="visitor@example.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>
                  <div className="vz-field vz-span-6">
                    <label className="vz-label">Visitor Type <span className="vz-req">*</span></label>
                    <CustomSelect
                      value={formData.visitorType}
                      options={VISITOR_TYPES}
                      onChange={(val) => setFormData({ ...formData, visitorType: val })}
                    />
                  </div>
                  <div className="vz-field vz-span-4">
                    <label className="vz-label">No. of Visitors</label>
                    <input
                      type="number"
                      min={1}
                      className="vz-input"
                      value={formData.numberOfVisitors}
                      onChange={(e) => setFormData({ ...formData, numberOfVisitors: parseInt(e.target.value, 10) || 1 })}
                    />
                  </div>
                  <div className="vz-field vz-span-8">
                    <label className="vz-label">Accompanying Persons (comma separated)</label>
                    <input
                      type="text"
                      className="form-control form-control-sm text-uppercase fw-bold"
                      placeholder="e.g. MH 02 BG 4421"
                      required={formData.visitingByVehicle}
                      value={formData.vehicleNumber}
                      onChange={(e) => setFormData({ ...formData, vehicleNumber: e.target.value })}
                      className="vz-input"
                      placeholder="e.g. Sunita Chawla, Aman Chawla"
                      value={formData.accompanyingVisitors}
                      onChange={(e) => setFormData({ ...formData, accompanyingVisitors: e.target.value })}
                    />
                  </div>
                  <div className="col-12 col-md-6">
                    <div className="form-check mt-3">
                  <div className="vz-field vz-span-6">
                    <label className="vz-label">ID Proof Type</label>
                    <CustomSelect
                      value={formData.idProofType}
                      options={ID_PROOF_OPTIONS}
                      onChange={(val) => setFormData({ ...formData, idProofType: val })}
                    />
                  </div>
                  <div className="vz-field vz-span-6">
                    <label className="vz-label">ID Number (Last 4 Digits)</label>
                    <input
                      type="text"
                      maxLength={4}
                      className="vz-input"
                      placeholder="e.g. 8832"
                      value={formData.idProofNumber}
                      onChange={(e) => setFormData({ ...formData, idProofNumber: e.target.value })}
                    />
                  </div>
                  <div className="vz-field vz-span-12">
                    <label className="vz-label">Purpose of Visit <span className="vz-req">*</span></label>
                    <textarea
                      rows={2}
                      className="vz-input vz-textarea"
                      required
                      placeholder="Brief reason for visit..."
                      value={formData.purpose}
                      onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                    />
                  </div>
                </div>
              )}

              {/* STEP 2 */}
              {currentStep === 2 && (
                <div className="vz-grid">
                  <div className="vz-field vz-span-6">
                    <label className="vz-label">Property <span className="vz-req">*</span></label>
                    <CustomSelect
                      value={formData.propertyId}
                      disabled={isPropertyLocked}
                      options={properties.map((p) => ({ value: p._id, label: `${p.name} (${p.propertyType})` }))}
                      onChange={(val) => {
                        const sel = properties.find((p) => p._id === val);
                        if (sel) {
                          setFormData({
                            ...formData,
                            propertyId: sel._id,
                            propertyName: sel.name,
                            propertyType: sel.propertyType || 'RESIDENTIAL',
                            buildingId: '',
                            floorId: '',
                            unitId: '',
                            unitNumber: '',
                            hostType: sel.propertyType === 'COMMERCIAL' ? 'TENANT_EMPLOYEE' : sel.propertyType === 'COWORKING' ? 'COWORKING_MEMBER' : 'RESIDENT',
                          });
                        }
                      }}
                    />
                  </div>
                  <div className="vz-field vz-span-6">
                    <label className="vz-label">Tower / Block / Hub</label>
                    <CustomSelect
                      value={formData.buildingId}
                      disabled={buildings.length === 0}
                      options={buildings.map((b) => ({ value: b._id, label: b.name }))}
                      onChange={(val) => {
                        const b = buildings.find((x) => x._id === val);
                        setFormData({ ...formData, buildingId: val, buildingName: b?.name || '', floorId: '', unitId: '' });
                      }}
                      placeholder={buildings.length === 0 ? 'No buildings configured' : 'Select building'}
                    />
                  </div>
                  <div className="vz-field vz-span-6">
                    <label className="vz-label">Floor / Level</label>
                    <CustomSelect
                      value={formData.floorId}
                      disabled={floors.length === 0}
                      options={floors.map((f) => ({ value: f._id, label: f.floorName || `Floor ${f.floorNumber}` }))}
                      onChange={(val) => {
                        const f = floors.find((x) => x._id === val);
                        setFormData({ ...formData, floorId: val, floorName: f?.floorName || `Floor ${f?.floorNumber}`, unitId: '' });
                      }}
                      placeholder={floors.length === 0 ? 'No floors configured' : 'Select floor'}
                    />
                  </div>
                  <div className="vz-field vz-span-6">
                    <div className="vz-label-row">
                      <label className="vz-label">Unit / Flat / Suite <span className="vz-req">*</span></label>
                      <button type="button" className="vz-link-btn" onClick={() => setManualUnit(!manualUnit)}>
                        {manualUnit ? 'Select list' : 'Type manually'}
                      </button>
                    </div>
                    {manualUnit || units.length === 0 ? (
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id="parkingRequired"
                        checked={formData.parkingRequired}
                        onChange={(e) => setFormData({ ...formData, parkingRequired: e.target.checked })}
                        type="text"
                        className="vz-input"
                        required
                        placeholder="e.g. A-101"
                        value={formData.unitNumber}
                        onChange={(e) => setFormData({ ...formData, unitId: '', unitNumber: e.target.value })}
                      />
                      <label className="form-check-label small fw-semibold" htmlFor="parkingRequired">
                        Allocate Visitor Parking Slot
                      </label>
                    </div>
                    ) : (
                      <CustomSelect
                        value={formData.unitId}
                        options={units.map((u) => ({ value: u._id, label: `${u.unitNumber} (${u.unitType})` }))}
                        onChange={(val) => {
                          const u = units.find((x) => x._id === val);
                          setFormData({ ...formData, unitId: val, unitNumber: u?.unitNumber || '' });
                        }}
                      />
                    )}
                  </div>
                  {formData.parkingRequired && (
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-semibold">Preferred Parking Slot / Bay</label>
                  <div className="vz-field vz-span-6">
                    <label className="vz-label">Host Name <span className="vz-req">*</span></label>
                    <input
                      type="text"
                      className="vz-input"
                      required
                      placeholder="Full name of host"
                      value={formData.hostName}
                      onChange={(e) => setFormData({ ...formData, hostName: e.target.value })}
                    />
                  </div>
                  <div className="vz-field vz-span-6">
                    <label className="vz-label">Host Mobile Number</label>
                    <input
                      type="tel"
                      className="vz-input"
                      placeholder="+91 98..."
                      value={formData.hostMobile}
                      onChange={(e) => setFormData({ ...formData, hostMobile: e.target.value })}
                    />
                  </div>
                  {formData.propertyType !== 'RESIDENTIAL' && (
                    <div className="vz-field vz-span-12">
                      <label className="vz-label">Host Company / Organisation</label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="e.g. V-Slot-05 or Basement-2"
                        value={formData.parkingSlot}
                        onChange={(e) => setFormData({ ...formData, parkingSlot: e.target.value })}
                        className="vz-input"
                        placeholder="e.g. Mirai Cloud Technologies"
                        value={formData.companyName}
                        onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* STEP 5: ADDITIONAL ACCESS & GATES */}
          {currentStep === 5 && (
            <div>
              <h5 className="fw-bold mb-3 text-primary">Step 5 — Entry Gates & Permitted Access</h5>
              <div className="row g-3">
                <div className="col-12 col-md-6">
                  <label className="form-label small fw-semibold">Designated Entry Gates</label>
                  <select
                    className="form-select form-select-sm"
                    value={formData.allowedGates[0]}
                    onChange={(e) => setFormData({ ...formData, allowedGates: [e.target.value] })}
                  >
                    <option value="Main Gate 1">Main Gate 1 (North)</option>
                    <option value="Visitor Gate 2">Visitor Gate 2 (East Turnstile)</option>
                    <option value="Service Gate 3">Service Gate 3 (Back Entrance)</option>
                  </select>
              {/* STEP 3 */}
              {currentStep === 3 && (
                <div className="vz-grid">
                  <div className="vz-field vz-span-4">
                    <label className="vz-label">Visit Date <span className="vz-req">*</span></label>
                    <input
                      type="date"
                      className="vz-input"
                      required
                      value={formData.expectedDate}
                      onChange={(e) => setFormData({ ...formData, expectedDate: e.target.value })}
                    />
                  </div>
                  <div className="vz-field vz-span-4">
                    <label className="vz-label">Arrival Time <span className="vz-req">*</span></label>
                    <input
                      type="time"
                      className="vz-input"
                      required
                      value={formData.expectedTime}
                      onChange={(e) => setFormData({ ...formData, expectedTime: e.target.value })}
                    />
                  </div>
                  <div className="vz-field vz-span-4">
                    <label className="vz-label">Expected Exit <span className="vz-req">*</span></label>
                    <input
                      type="time"
                      className="vz-input"
                      required
                      value={formData.expectedExitTime}
                      onChange={(e) => setFormData({ ...formData, expectedExitTime: e.target.value })}
                    />
                  </div>
                  <div className="vz-field vz-span-6">
                    <label className="vz-label">Gate Pass Type</label>
                    <CustomSelect
                      value={formData.gatePassType}
                      options={PASS_TYPE_OPTIONS}
                      onChange={(val) => setFormData({ ...formData, gatePassType: val })}
                    />
                  </div>
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label small fw-semibold">Allowed Access Areas</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    value={formData.allowedAreas}
                    onChange={(e) => setFormData({ ...formData, allowedAreas: e.target.value })}
                  />
              )}

              {/* STEP 4 */}
              {currentStep === 4 && (
                <div className="vz-vehicle-wrap">
                  <label className="vz-switch-card" htmlFor="vz-vehicle-toggle">
                    <div>
                      <div className="vz-switch-title">Visitor arriving by vehicle</div>
                      <div className="vz-switch-sub">Capture plate number and optionally assign a parking bay.</div>
                    </div>
                    <span className="form-check form-switch mb-0">
                      <input
                        id="vz-vehicle-toggle"
                        className="form-check-input"
                        type="checkbox"
                        checked={formData.visitingByVehicle}
                        onChange={(e) => setFormData({ ...formData, visitingByVehicle: e.target.checked })}
                      />
                    </span>
                  </label>

                  {formData.visitingByVehicle && (
                    <div className="vz-grid">
                      <div className="vz-field vz-span-6">
                        <label className="vz-label">Vehicle Type <span className="vz-req">*</span></label>
                        <CustomSelect
                          value={formData.vehicleType}
                          options={VEHICLE_TYPE_OPTIONS}
                          onChange={(val) => setFormData({ ...formData, vehicleType: val })}
                        />
                      </div>
                      <div className="vz-field vz-span-6">
                        <label className="vz-label">Vehicle Plate Number <span className="vz-req">*</span></label>
                        <input
                          type="text"
                          className="vz-input vz-input--upper"
                          placeholder="e.g. TS 09 BG 4421"
                          value={formData.vehicleNumber}
                          onChange={(e) => setFormData({ ...formData, vehicleNumber: e.target.value.toUpperCase() })}
                        />
                      </div>
                      <div className="vz-field vz-span-6">
                        <label className="vz-switch-card" htmlFor="vz-parking-toggle">
                          <span className="vz-switch-title">Allocate Visitor Parking Slot</span>
                          <span className="form-check form-switch mb-0">
                            <input
                              id="vz-parking-toggle"
                              className="form-check-input"
                              type="checkbox"
                              checked={formData.parkingRequired}
                              onChange={(e) => setFormData({ ...formData, parkingRequired: e.target.checked })}
                            />
                          </span>
                        </label>
                      </div>
                      {formData.parkingRequired && (
                        <div className="vz-field vz-span-6">
                          <label className="vz-label">Preferred Parking Bay</label>
                          <input
                            type="text"
                            className="vz-input"
                            placeholder="e.g. V-Slot-05"
                            value={formData.parkingSlot}
                            onChange={(e) => setFormData({ ...formData, parkingSlot: e.target.value })}
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
                <div className="col-12">
                  <label className="form-label small fw-semibold">Special Instructions for Gate Security Staff</label>
                  <textarea
                    className="form-control form-control-sm"
                    rows={2}
                    placeholder="e.g. Verified guest, allowed with laptop backpack..."
                    value={formData.securityRemarks}
                    onChange={(e) => setFormData({ ...formData, securityRemarks: e.target.value })}
                  />
                </div>
              </div>
            </div>
          )}
              )}

          {/* STEP 6: REVIEW & SUBMIT */}
          {currentStep === 6 && (
            <div>
              <h5 className="fw-bold mb-3 text-success">Step 6 — Review & Issue Gate Pass</h5>
              <div className="p-3 bg-light rounded border mb-3">
                <div className="row g-3">
                  <div className="col-6">
                    <span className="text-muted extra-small">Visitor Name</span>
                    <div className="fw-bold fs-6">{formData.visitorName} ({formData.mobile})</div>
                    <span className="badge bg-secondary-subtle text-secondary extra-small">{formData.visitorType}</span>
              {/* STEP 5 */}
              {currentStep === 5 && (
                <div className="vz-grid">
                  <div className="vz-field vz-span-6">
                    <label className="vz-label">Designated Entry Gate</label>
                    <CustomSelect
                      value={formData.allowedGates[0]}
                      options={GATE_OPTIONS}
                      onChange={(val) => setFormData({ ...formData, allowedGates: [val] })}
                    />
                  </div>
                  <div className="col-6">
                    <span className="text-muted extra-small">Host & Destination</span>
                    <div className="fw-bold fs-6">{formData.hostName} (Unit {formData.unitNumber})</div>
                    <div className="text-secondary small">{formData.propertyName} ({formData.buildingName})</div>
                  <div className="vz-field vz-span-6">
                    <label className="vz-label">Allowed Access Areas</label>
                    <input
                      type="text"
                      className="vz-input"
                      value={formData.allowedAreas}
                      onChange={(e) => setFormData({ ...formData, allowedAreas: e.target.value })}
                    />
                  </div>
                  <div className="col-6">
                    <span className="text-muted extra-small">Scheduled Window</span>
                    <div className="small fw-semibold">{formData.expectedDate} from {formData.expectedTime} to {formData.expectedExitTime}</div>
                  <div className="vz-field vz-span-12">
                    <label className="vz-label">Instructions for Gate Security</label>
                    <textarea
                      rows={3}
                      className="vz-input vz-textarea"
                      placeholder="e.g. Verified guest, permitted with laptop bag..."
                      value={formData.securityRemarks}
                      onChange={(e) => setFormData({ ...formData, securityRemarks: e.target.value })}
                    />
                  </div>
                  <div className="col-6">
                    <span className="text-muted extra-small">Vehicle</span>
                    <div className="small fw-semibold">{formData.visitingByVehicle ? `${formData.vehicleNumber} (${formData.vehicleType})` : 'Pedestrian'}</div>
                </div>
              )}

              {/* STEP 6: REVIEW */}
              {currentStep === 6 && (
                <div className="vz-review">
                  <div className="vz-review-grid">
                    <div className="vz-review-card">
                      <span className="vz-review-k">Visitor</span>
                      <span className="vz-review-v">{formData.visitorName || '—'}</span>
                      <span className="vz-review-s">{formData.mobile} • {formData.visitorType}</span>
                    </div>
                    <div className="vz-review-card">
                      <span className="vz-review-k">Host &amp; Destination</span>
                      <span className="vz-review-v">{formData.hostName || '—'}</span>
                      <span className="vz-review-s">Unit {formData.unitNumber} • {formData.propertyName}</span>
                    </div>
                    <div className="vz-review-card">
                      <span className="vz-review-k">Schedule</span>
                      <span className="vz-review-v">{formData.expectedDate}</span>
                      <span className="vz-review-s">{formData.expectedTime} – {formData.expectedExitTime} ({formData.gatePassType})</span>
                    </div>
                    <div className="vz-review-card">
                      <span className="vz-review-k">Vehicle &amp; Gate</span>
                      <span className="vz-review-v">{formData.visitingByVehicle ? formData.vehicleNumber : 'Pedestrian'}</span>
                      <span className="vz-review-s">{formData.allowedGates[0]}</span>
                    </div>
                  </div>
                  <p className="vz-review-note">
                    Issuing this pass generates a unique QR code stored in the database and notifies the host immediately.
                  </p>
                </div>
              </div>
              <p className="text-secondary small">
                Upon submitting, a unique QR Gate Pass code will be generated and saved to MongoDB. The host will be notified immediately.
              </p>
              )}
            </div>
          )}

          {/* Navigation Controls */}
          <div className="d-flex justify-content-between align-items-center mt-4 pt-3 border-top">
            {currentStep > 1 ? (
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={() => setCurrentStep(prev => prev - 1)}
              >
                <i className="bi bi-arrow-left me-1"></i> Previous
              </button>
            ) : <div />}
            <footer className="vz-footer">
              <div>
                {currentStep > 1 && (
                  <button type="button" className="vz-btn vz-btn--outline" onClick={() => setCurrentStep((s) => s - 1)}>
                    <ArrowLeft size={14} /> <span>Back</span>
                  </button>
                )}
              </div>

            {currentStep < 6 ? (
              <button type="submit" className="btn btn-primary btn-sm">
                Next <i className="bi bi-arrow-right ms-1"></i>
              </button>
            ) : (
              <button type="submit" className="btn btn-success btn-sm px-4 shadow" disabled={submitting}>
                {submitting ? 'Generating Pass...' : <><i className="bi bi-qr-code me-1"></i> Issue Digital Gate Pass</>}
              </button>
            )}
          </div>
        </form>
              <div className="vz-footer-right">
                <button type="button" className="vz-btn vz-btn--ghost" onClick={handleSaveDraft}>
                  <Save size={14} /> <span>Save Draft</span>
                </button>
                {currentStep < 6 ? (
                  <button type="submit" className="vz-btn vz-btn--primary">
                    <span>Next</span> <ArrowRight size={14} />
                  </button>
                ) : (
                  <button type="submit" className="vz-btn vz-btn--primary" disabled={submitting}>
                    <QrCode size={14} /> <span>{submitting ? 'Issuing Pass...' : 'Issue Digital Gate Pass'}</span>
                  </button>
                )}
              </div>
            </footer>
          </form>
        </div>
      </div>
    </div>

      <style jsx global>{`
        .vz-canvas {
          margin: -1.5rem -2rem -3rem;
          padding: 1.35rem 1.75rem 2.5rem;
          min-height: calc(100vh - 60px);
          background-color: color-mix(in srgb, var(--pms-border) 28%, var(--pms-bg));
        }

        .vz-inner { width: 100%; max-width: 1120px; margin: 0 auto; display: flex; flex-direction: column; gap: 16px; }

        .vz-header { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; flex-wrap: wrap; padding-bottom: 12px; border-bottom: 1px solid var(--pms-border); }
        .vz-back-link { display: inline-flex; align-items: center; gap: 5px; font-size: 0.76rem; font-weight: 500; color: var(--pms-secondary); text-decoration: none; margin-bottom: 4px; }
        .vz-back-link:hover { color: var(--pms-primary); }
        .vz-title { margin: 0; font-family: 'Poppins', sans-serif; font-size: clamp(1.3rem, 1.7vw, 1.5rem); font-weight: 600; color: var(--pms-text-main); }
        .vz-step-badge { font-size: 0.72rem; font-weight: 600; padding: 4px 11px; border-radius: 999px; background-color: color-mix(in srgb, var(--pms-primary) 11%, var(--pms-card-bg)); border: 1px solid color-mix(in srgb, var(--pms-primary) 24%, var(--pms-border)); color: var(--pms-primary); }

        .vz-layout { display: grid; grid-template-columns: 250px minmax(0, 1fr); gap: 16px; align-items: start; }

        .vz-stepper { background-color: var(--pms-card-bg); border: 1px solid var(--pms-border); border-radius: 12px; padding: 14px 12px; display: flex; flex-direction: column; }
        .vz-step-item { display: flex; align-items: flex-start; gap: 10px; border: none; background: transparent; padding: 0; text-align: left; cursor: pointer; }
        .vz-step-item:disabled { cursor: default; }
        .vz-step-track { display: flex; flex-direction: column; align-items: center; }
        .vz-step-node { width: 28px; height: 28px; border-radius: 50%; border: 1px solid var(--pms-border); background-color: var(--pms-bg); color: var(--pms-secondary); display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; transition: all 0.14s ease; }
        .vz-step-item.is-current .vz-step-node { background-color: var(--pms-primary); border-color: var(--pms-primary); color: var(--pms-card-bg); }
        .vz-step-item.is-done .vz-step-node { background-color: color-mix(in srgb, var(--pms-success) 13%, var(--pms-card-bg)); border-color: var(--pms-success); color: var(--pms-success); }
        .vz-step-line { width: 2px; height: 22px; background-color: var(--pms-border); margin: 3px 0; }
        .vz-step-item.is-done .vz-step-line { background-color: var(--pms-success); }
        .vz-step-meta { display: flex; flex-direction: column; padding-top: 3px; }
        .vz-step-title { font-size: 0.78rem; font-weight: 600; color: var(--pms-secondary); line-height: 1.2; }
        .vz-step-item.is-current .vz-step-title, .vz-step-item.is-done .vz-step-title { color: var(--pms-text-main); }
        .vz-step-desc { font-size: 0.68rem; color: var(--pms-text-muted); margin-top: 1px; }

        .vz-card { background-color: var(--pms-card-bg); border: 1px solid var(--pms-border); border-radius: 12px; display: flex; flex-direction: column; overflow: visible; }
        .vz-card-head { padding: 16px 20px; border-bottom: 1px solid var(--pms-border); }
        .vz-card-title { margin: 0; font-family: 'Poppins', sans-serif; font-size: 1rem; font-weight: 600; color: var(--pms-text-main); }
        .vz-card-sub { margin: 2px 0 0; font-size: 0.76rem; color: var(--pms-text-muted); }
        .vz-card-body { padding: 18px 20px; }

        .vz-grid { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 13px 12px; }
        .vz-field { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
        .vz-span-4 { grid-column: span 4; }
        .vz-span-6 { grid-column: span 6; }
        .vz-span-8 { grid-column: span 8; }
        .vz-span-12 { grid-column: span 12; }
        .vz-label-row { display: flex; align-items: center; justify-content: space-between; }
        .vz-label { font-size: 0.74rem; font-weight: 600; color: var(--pms-text-main); }
        .vz-req { color: var(--pms-danger); }
        .vz-link-btn { border: none; background: transparent; padding: 0; font-size: 0.69rem; font-weight: 600; color: var(--pms-primary); cursor: pointer; }
        .vz-input { width: 100%; height: 38px; padding: 0 12px; border-radius: 8px; border: 1px solid var(--pms-border); background-color: var(--pms-card-bg); color: var(--pms-text-main); font-size: 0.82rem; outline: none; }
        .vz-input:focus { border-color: var(--pms-primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--pms-primary) 13%, transparent); }
        .vz-input--upper { text-transform: uppercase; font-weight: 600; }
        .vz-textarea { height: auto; padding: 9px 12px; resize: vertical; }

        .vz-vehicle-wrap { display: flex; flex-direction: column; gap: 14px; }
        .vz-switch-card { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 14px; border-radius: 10px; border: 1px solid var(--pms-border); background-color: var(--pms-bg); cursor: pointer; margin: 0; }
        .vz-switch-title { font-size: 0.82rem; font-weight: 600; color: var(--pms-text-main); }
        .vz-switch-sub { font-size: 0.72rem; color: var(--pms-text-muted); }

        .vz-review { display: flex; flex-direction: column; gap: 12px; }
        .vz-review-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .vz-review-card { padding: 12px 14px; border-radius: 10px; border: 1px solid var(--pms-border); background-color: var(--pms-bg); display: flex; flex-direction: column; gap: 2px; }
        .vz-review-k { font-size: 0.68rem; font-weight: 700; text-transform: uppercase; color: var(--pms-text-muted); }
        .vz-review-v { font-size: 0.9rem; font-weight: 600; color: var(--pms-text-main); }
        .vz-review-s { font-size: 0.74rem; color: var(--pms-text-muted); }
        .vz-review-note { margin: 0; font-size: 0.76rem; color: var(--pms-text-muted); }

        .vz-footer { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 20px; border-top: 1px solid var(--pms-border); background-color: var(--pms-bg); border-bottom-left-radius: 12px; border-bottom-right-radius: 12px; flex-wrap: wrap; }
        .vz-footer-right { display: flex; align-items: center; gap: 8px; }
        .vz-btn { height: 36px; padding: 0 15px; border-radius: 8px; font-size: 0.8rem; font-weight: 600; display: inline-flex; align-items: center; gap: 6px; cursor: pointer; }
        .vz-btn:disabled { opacity: 0.65; cursor: not-allowed; }
        .vz-btn--outline { background-color: var(--pms-card-bg); border: 1px solid var(--pms-border); color: var(--pms-text-main); }
        .vz-btn--ghost { background: transparent; border: 1px solid var(--pms-border); color: var(--pms-secondary); }
        .vz-btn--primary { background-color: var(--pms-primary); border: 1px solid var(--pms-primary); color: var(--pms-card-bg); }
        .vz-btn--primary:hover:not(:disabled) { background-color: var(--pms-primary-hover); }

        @media (min-width: 1400px) {
          .vz-canvas { margin: -1.75rem calc(-1 * clamp(1.75rem, 2.5vw, 3.5rem)) -3.5rem; padding: 1.5rem clamp(1.75rem, 2.5vw, 3rem) 2.75rem; }
        }
        @media (max-width: 991.98px) {
          .vz-canvas { margin: -1.125rem -1rem -2.5rem; padding: 1rem 1rem 2rem; }
          .vz-layout { grid-template-columns: 1fr; }
          .vz-stepper { flex-direction: row; overflow-x: auto; gap: 14px; padding: 12px; }
          .vz-step-line { display: none; }
          .vz-step-desc { display: none; }
          .vz-step-title { white-space: nowrap; }
        }
        @media (max-width: 639.98px) {
          .vz-span-4, .vz-span-6, .vz-span-8 { grid-column: span 12; }
          .vz-review-grid { grid-template-columns: 1fr; }
        }
      `}</style>
    </section>
  );
}
