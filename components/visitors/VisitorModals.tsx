'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import {
  X,
  UserPlus,
  Building2,
  Home,
  Briefcase,
  Laptop,
  Layers,
  UserCheck,
  ShieldCheck,
  PackageCheck,
  QrCode,
  Printer,
  Check,
  AlertTriangle,
  KeyRound,
  Car,
} from 'lucide-react';
import type { Visitor, PropertyType } from '../../lib/models/visitor.types';
import { CustomSelect } from '../common/CustomSelect';

const ModalShell: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  maxWidth?: string;
  children: React.ReactNode;
}> = ({ isOpen, onClose, title, subtitle, icon, maxWidth = '720px', children }) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div
      className="vm-backdrop"
      role="dialog"
      aria-modal="true"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="vm-dialog" style={{ maxWidth }}>
        <header className="vm-header">
          <div className="vm-head-left">
            <span className="vm-head-icon" aria-hidden="true">
              {icon}
            </span>
            <div className="vm-head-text">
              <h2 className="vm-title">{title}</h2>
              {subtitle && <p className="vm-subtitle">{subtitle}</p>}
            </div>
          </div>
          <button type="button" className="vm-close-btn" onClick={onClose} aria-label="Close modal">
            <X size={17} strokeWidth={2} />
          </button>
        </header>
        {children}
      </div>
      <style jsx global>{VISITOR_MODAL_STYLES}</style>
    </div>,
    document.body
  );
};

// 1. Walk-In Visitor Modal
export interface WalkInModalProps {
  isOpen: boolean;
  data: any;
  setData: React.Dispatch<React.SetStateAction<any>>;
  properties: any[];
  buildings: any[];
  floors: any[];
  units: any[];
  loadingBuildings: boolean;
  loadingFloors: boolean;
  loadingUnits: boolean;
  manualUnitEntry: boolean;
  setManualUnitEntry: (v: boolean) => void;
  isPropertyLocked: boolean;
  submitting: boolean;
  onPortfolioChange: (pType: PropertyType) => void;
  onPropertySelect: (id: string, name: string, type: PropertyType) => void;
  onBuildingSelect: (id: string, name: string) => void;
  onFloorSelect: (id: string, name: string) => void;
  onUnitSelect: (unitId: string) => void;
  onReloadUnitsByBuilding: (buildingId: string) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const WalkInVisitorModal: React.FC<WalkInModalProps> = ({
  isOpen,
  data,
  setData,
  properties,
  buildings,
  floors,
  units,
  loadingBuildings,
  loadingFloors,
  loadingUnits,
  manualUnitEntry,
  setManualUnitEntry,
  isPropertyLocked,
  submitting,
  onPortfolioChange,
  onPropertySelect,
  onBuildingSelect,
  onFloorSelect,
  onUnitSelect,
  onReloadUnitsByBuilding,
  onClose,
  onSubmit,
}) => {
  const visitorTypeOptions =
    data.propertyType === 'COMMERCIAL'
      ? [
          { value: 'CLIENT', label: 'Client / Customer' },
          { value: 'BUSINESS_GUEST', label: 'Business Guest' },
          { value: 'INTERVIEW_CANDIDATE', label: 'Interview Candidate' },
          { value: 'COURIER', label: 'Courier / Parcel' },
          { value: 'SERVICE_ENGINEER', label: 'Service Engineer' },
          { value: 'CONTRACTOR', label: 'Contractor / Vendor' },
          { value: 'MEETING_VISITOR', label: 'Meeting Visitor' },
        ]
      : data.propertyType === 'COWORKING'
        ? [
            { value: 'MEETING_GUEST', label: 'Meeting Guest' },
            { value: 'EVENT_GUEST', label: 'Event Guest' },
            { value: 'TEMPORARY_MEMBER', label: 'Temporary Member' },
            { value: 'SERVICE_PROVIDER', label: 'Service Provider' },
            { value: 'TRAINING_PARTICIPANT', label: 'Training Participant' },
            { value: 'COMPANY_GUEST', label: 'Company Guest' },
          ]
        : [
            { value: 'GUEST', label: 'Guest / Friend' },
            { value: 'FAMILY_VISITOR', label: 'Family Visitor' },
            { value: 'DELIVERY', label: 'Delivery / Courier' },
            { value: 'DOMESTIC_HELP', label: 'Domestic Help / Maid' },
            { value: 'CAB_DRIVER', label: 'Cab Driver (Uber/Ola)' },
            { value: 'SERVICE_TECHNICIAN', label: 'Service Technician' },
            { value: 'VENDOR', label: 'Vendor / Contractor' },
          ];

  const idProofOptions = [
    { value: 'AADHAAR', label: 'Aadhaar Card' },
    { value: 'DRIVING_LICENSE', label: 'Driving License' },
    { value: 'PASSPORT', label: 'Passport' },
    { value: 'EMPLOYEE_ID', label: 'Employee ID' },
    { value: 'VOTER_ID', label: 'Voter ID' },
    { value: 'OTHER', label: 'Other' },
  ];

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Register Walk-in Visitor"
      subtitle="Fast-track gate pass with property hierarchy and instant check-in"
      icon={<UserPlus size={17} strokeWidth={2} />}
      maxWidth="760px"
    >
      <form onSubmit={onSubmit} className="vm-form">
        <div className="vm-body">
          {/* Section A: Property & Portfolio */}
          <div className="vm-section">
            <div className="vm-section-head">
              <Building2 size={14} strokeWidth={2} aria-hidden="true" />
              <span>Property &amp; Location</span>
            </div>

            {!isPropertyLocked && (
              <div className="vm-segment-grid">
                {[
                  { key: 'RESIDENTIAL' as PropertyType, label: 'Residential', Icon: Home },
                  { key: 'COMMERCIAL' as PropertyType, label: 'Commercial', Icon: Briefcase },
                  { key: 'COWORKING' as PropertyType, label: 'Co-working', Icon: Laptop },
                ].map(({ key, label, Icon }) => (
                  <button
                    key={key}
                    type="button"
                    className={`vm-seg-btn ${data.propertyType === key ? 'is-active' : ''}`}
                    onClick={() => onPortfolioChange(key)}
                  >
                    <Icon size={14} strokeWidth={2} aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="vm-field">
              <label className="vm-label">
                Property / Complex <span className="vm-req">*</span>
              </label>
              <CustomSelect
                value={data.propertyId}
                disabled={isPropertyLocked}
                options={properties
                  .filter((p) => isPropertyLocked || !data.propertyType || p.propertyType === data.propertyType)
                  .map((p) => ({
                    value: p._id,
                    label: `${p.name} (${p.propertyType})`,
                    hint: p.city || undefined,
                  }))}
                onChange={(val) => {
                  const p = properties.find((item) => item._id === val);
                  if (p) onPropertySelect(p._id, p.name, p.propertyType || data.propertyType);
                }}
                placeholder="Choose property"
                ariaLabel="Select Property"
              />
            </div>
          </div>

          {/* Section B: Hierarchy */}
          <div className="vm-section">
            <div className="vm-section-head">
              <Layers size={14} strokeWidth={2} aria-hidden="true" />
              <span>Visitor Location (Building → Floor → Unit)</span>
            </div>

            <div className="vm-grid-3">
              <div className="vm-field">
                <label className="vm-label">
                  {data.propertyType === 'COMMERCIAL' ? 'Tower / Wing' : data.propertyType === 'COWORKING' ? 'Hub / Centre' : 'Tower / Block'}
                </label>
                <CustomSelect
                  value={data.buildingId}
                  disabled={loadingBuildings || buildings.length === 0}
                  options={buildings.map((b) => ({
                    value: b._id,
                    label: b.name,
                    hint: b.code || undefined,
                  }))}
                  onChange={(val) => {
                    const b = buildings.find((item) => item._id === val);
                    if (b) onBuildingSelect(b._id, b.name);
                  }}
                  placeholder={loadingBuildings ? 'Loading...' : buildings.length === 0 ? 'No buildings' : 'Select building'}
                />
              </div>

              <div className="vm-field">
                <label className="vm-label">Floor / Level</label>
                <CustomSelect
                  value={data.floorId}
                  disabled={loadingFloors || (!data.buildingId && floors.length === 0)}
                  options={[
                    { value: '', label: 'All Floors' },
                    ...floors.map((f) => ({
                      value: f._id,
                      label: f.floorName || `Floor ${f.floorNumber}`,
                    })),
                  ]}
                  onChange={(val) => {
                    const f = floors.find((item) => item._id === val);
                    if (f) onFloorSelect(f._id, f.floorName || `Floor ${f.floorNumber}`);
                    else {
                      setData((prev: any) => ({ ...prev, floorId: '', floorName: '' }));
                      if (data.buildingId) onReloadUnitsByBuilding(data.buildingId);
                    }
                  }}
                  placeholder={loadingFloors ? 'Loading...' : 'All Floors'}
                />
              </div>

              <div className="vm-field">
                <div className="vm-label-row">
                  <label className="vm-label">
                    {data.propertyType === 'COMMERCIAL' ? 'Office / Suite' : data.propertyType === 'COWORKING' ? 'Desk / Cabin' : 'Unit / Flat'} <span className="vm-req">*</span>
                  </label>
                  <button
                    type="button"
                    className="vm-link-btn"
                    onClick={() => {
                      const next = !manualUnitEntry;
                      setManualUnitEntry(next);
                      if (next) setData((prev: any) => ({ ...prev, unitId: '' }));
                    }}
                  >
                    {manualUnitEntry ? 'Select list' : 'Type manually'}
                  </button>
                </div>

                {manualUnitEntry || units.length === 0 ? (
                  <input
                    type="text"
                    className="vm-input"
                    required
                    placeholder={data.propertyType === 'COMMERCIAL' ? 'e.g. Suite 402' : 'e.g. Flat 301'}
                    value={data.unitNumber}
                    onChange={(e) => setData((prev: any) => ({ ...prev, unitNumber: e.target.value }))}
                  />
                ) : (
                  <CustomSelect
                    value={data.unitId}
                    disabled={loadingUnits}
                    options={[
                      ...units.map((u) => {
                        const occupantName =
                          data.propertyType === 'RESIDENTIAL'
                            ? u.currentResidentId?.name
                            : data.propertyType === 'COMMERCIAL'
                              ? u.currentTenantCompanyId?.companyName || u.currentTenantCompanyId?.contactPerson
                              : u.currentMemberId?.memberName || u.currentMemberId?.companyName;
                        return {
                          value: u._id,
                          label: u.unitNumber,
                          hint: occupantName || 'Vacant',
                        };
                      }),
                      { value: 'MANUAL', label: '+ Type custom unit...' },
                    ]}
                    onChange={onUnitSelect}
                    placeholder={loadingUnits ? 'Loading...' : 'Select unit'}
                  />
                )}
              </div>
            </div>
          </div>

          {/* Section C: Host Details */}
          <div className="vm-section">
            <div className="vm-section-head-split">
              <span className="vm-section-head">
                <UserCheck size={14} strokeWidth={2} aria-hidden="true" />
                <span>Host Information</span>
              </span>
              <span className="vm-tag">{data.hostType}</span>
            </div>

            <div className="vm-grid-2">
              <div className="vm-field">
                <label className="vm-label">
                  Host Name <span className="vm-req">*</span>
                </label>
                <input
                  type="text"
                  className="vm-input"
                  required
                  placeholder="Auto-filled from unit or enter manually"
                  value={data.hostName}
                  onChange={(e) => setData((prev: any) => ({ ...prev, hostName: e.target.value }))}
                />
              </div>

              <div className="vm-field">
                <label className="vm-label">Host Mobile / Extension</label>
                <input
                  type="tel"
                  className="vm-input"
                  placeholder="+91 9876543210"
                  value={data.hostMobile}
                  onChange={(e) => setData((prev: any) => ({ ...prev, hostMobile: e.target.value }))}
                />
              </div>

              {data.propertyType !== 'RESIDENTIAL' && (
                <div className="vm-field vm-span-2">
                  <label className="vm-label">Company / Organisation Name</label>
                  <input
                    type="text"
                    className="vm-input"
                    placeholder="e.g. Acme Technologies"
                    value={data.companyName}
                    onChange={(e) => setData((prev: any) => ({ ...prev, companyName: e.target.value }))}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Section D: Visitor Information */}
          <div className="vm-section">
            <div className="vm-section-head">
              <UserPlus size={14} strokeWidth={2} aria-hidden="true" />
              <span>Visitor Information</span>
            </div>

            <div className="vm-grid-2">
              <div className="vm-field">
                <label className="vm-label">
                  Visitor Full Name <span className="vm-req">*</span>
                </label>
                <input
                  type="text"
                  className="vm-input"
                  required
                  placeholder="Full name"
                  value={data.visitorName}
                  onChange={(e) => setData((prev: any) => ({ ...prev, visitorName: e.target.value }))}
                />
              </div>

              <div className="vm-field">
                <label className="vm-label">
                  Mobile Number <span className="vm-req">*</span>
                </label>
                <input
                  type="tel"
                  className="vm-input"
                  required
                  placeholder="e.g. 9876543210"
                  value={data.mobile}
                  onChange={(e) => setData((prev: any) => ({ ...prev, mobile: e.target.value }))}
                />
              </div>

              <div className="vm-field">
                <label className="vm-label">Visitor Category</label>
                <CustomSelect
                  value={data.visitorType}
                  options={visitorTypeOptions}
                  onChange={(val) => setData((prev: any) => ({ ...prev, visitorType: val }))}
                  placement="auto"
                />
              </div>

              <div className="vm-field">
                <label className="vm-label">Purpose of Visit</label>
                <input
                  type="text"
                  className="vm-input"
                  placeholder="e.g. Official meeting, Personal"
                  value={data.purpose}
                  onChange={(e) => setData((prev: any) => ({ ...prev, purpose: e.target.value }))}
                />
              </div>
            </div>
          </div>

          {/* Section E: Vehicle & Admission */}
          <div className="vm-section vm-section--last">
            <div className="vm-section-head">
              <ShieldCheck size={14} strokeWidth={2} aria-hidden="true" />
              <span>Vehicle &amp; Gate Admission</span>
            </div>

            <div className="vm-grid-3">
              <div className="vm-field">
                <label className="vm-label">Vehicle Plate</label>
                <input
                  type="text"
                  className="vm-input vm-input--upper"
                  placeholder="e.g. TS 09 AB 1234"
                  value={data.vehicleNumber}
                  onChange={(e) => setData((prev: any) => ({ ...prev, vehicleNumber: e.target.value.toUpperCase() }))}
                />
              </div>

              <div className="vm-field">
                <label className="vm-label">ID Proof Type</label>
                <CustomSelect
                  value={data.idProofType}
                  options={idProofOptions}
                  onChange={(val) => setData((prev: any) => ({ ...prev, idProofType: val }))}
                  placement="top"
                />
              </div>

              <div className="vm-field">
                <label className="vm-label">ID Number (Optional)</label>
                <input
                  type="text"
                  className="vm-input"
                  placeholder="Last 4 digits"
                  value={data.idProofNumber}
                  onChange={(e) => setData((prev: any) => ({ ...prev, idProofNumber: e.target.value }))}
                />
              </div>
            </div>

            <label className="vm-switch-row" htmlFor="walkin-auto-checkin">
              <span>
                <span className="vm-switch-title">Admit &amp; Check In immediately at gate</span>
                <span className="vm-switch-sub">Marks pass as CHECKED_IN right away with the current timestamp.</span>
              </span>
              <span className="form-check form-switch mb-0">
                <input
                  id="walkin-auto-checkin"
                  className="form-check-input"
                  type="checkbox"
                  checked={data.autoCheckIn}
                  onChange={(e) => setData((prev: any) => ({ ...prev, autoCheckIn: e.target.checked }))}
                />
              </span>
            </label>
          </div>
        </div>

        <footer className="vm-footer">
          <button type="button" className="vm-btn vm-btn--secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" className="vm-btn vm-btn--primary" disabled={submitting}>
            <Check size={14} strokeWidth={2.4} aria-hidden="true" />
            <span>{submitting ? 'Registering...' : 'Register & Admit Visitor'}</span>
          </button>
        </footer>
      </form>
    </ModalShell>
  );
};

// 2. Log Delivery Modal
export const LogDeliveryModal: React.FC<{
  isOpen: boolean;
  data: any;
  setData: React.Dispatch<React.SetStateAction<any>>;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}> = ({ isOpen, data, setData, submitting, onClose, onSubmit }) => {
  const services = [
    { value: 'Swiggy', label: 'Swiggy / Instamart' },
    { value: 'Zomato', label: 'Zomato / Blinkit' },
    { value: 'Amazon', label: 'Amazon Prime' },
    { value: 'Flipkart', label: 'Flipkart' },
    { value: 'BlueDart', label: 'BlueDart Express' },
    { value: 'Other Courier', label: 'Other Courier / Parcel' },
  ];

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Log Delivery at Gate"
      subtitle="Record courier arrival and send OTP verification to the resident"
      icon={<PackageCheck size={17} strokeWidth={2} />}
      maxWidth="540px"
    >
      <form onSubmit={onSubmit} className="vm-form">
        <div className="vm-body">
          <div className="vm-field vm-mb">
            <label className="vm-label">
              Delivery Service / App <span className="vm-req">*</span>
            </label>
            <div className="vm-chip-grid">
              {services.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  className={`vm-chip ${data.deliveryCompany === s.value ? 'is-active' : ''}`}
                  onClick={() => setData((prev: any) => ({ ...prev, deliveryCompany: s.value }))}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="vm-grid-2">
            <div className="vm-field">
              <label className="vm-label">
                Delivery Person Name <span className="vm-req">*</span>
              </label>
              <input
                type="text"
                className="vm-input"
                required
                placeholder="Executive full name"
                value={data.deliveryPersonName}
                onChange={(e) => setData((prev: any) => ({ ...prev, deliveryPersonName: e.target.value }))}
              />
            </div>

            <div className="vm-field">
              <label className="vm-label">
                Mobile Number <span className="vm-req">*</span>
              </label>
              <input
                type="tel"
                className="vm-input"
                required
                placeholder="+91 9876543210"
                value={data.mobile}
                onChange={(e) => setData((prev: any) => ({ ...prev, mobile: e.target.value }))}
              />
            </div>

            <div className="vm-field">
              <label className="vm-label">
                Unit Number <span className="vm-req">*</span>
              </label>
              <input
                type="text"
                className="vm-input"
                required
                placeholder="e.g. A-101"
                value={data.unitNumber}
                onChange={(e) => setData((prev: any) => ({ ...prev, unitNumber: e.target.value }))}
              />
            </div>

            <div className="vm-field">
              <label className="vm-label">
                Recipient / Host Name <span className="vm-req">*</span>
              </label>
              <input
                type="text"
                className="vm-input"
                required
                placeholder="Resident or staff name"
                value={data.hostName}
                onChange={(e) => setData((prev: any) => ({ ...prev, hostName: e.target.value }))}
              />
            </div>
          </div>
        </div>

        <footer className="vm-footer">
          <button type="button" className="vm-btn vm-btn--secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" className="vm-btn vm-btn--primary" disabled={submitting}>
            <KeyRound size={14} strokeWidth={2.2} aria-hidden="true" />
            <span>{submitting ? 'Logging...' : 'Log & Send OTP'}</span>
          </button>
        </footer>
      </form>
    </ModalShell>
  );
};

// 3. Visitor Details Modal
export const VisitorDetailsModal: React.FC<{
  isOpen: boolean;
  visitor: Visitor | null;
  onClose: () => void;
}> = ({ isOpen, visitor, onClose }) => {
  if (!visitor) return null;
  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title={`Visitor Pass #${visitor.passCode}`}
      subtitle="Verified visitor profile and scheduled entry window"
      icon={<ShieldCheck size={17} strokeWidth={2} />}
      maxWidth="620px"
    >
      <div className="vm-body">
        <div className="vm-grid-2">
          <div className="vm-info-card">
            <span className="vm-info-label">Visitor Identity</span>
            <span className="vm-info-title">{visitor.visitorName}</span>
            <span className="vm-info-sub">{visitor.mobile}</span>
            {visitor.email && <span className="vm-info-sub">{visitor.email}</span>}
            <div className="vm-tags-row">
              <span className="vm-tag">{visitor.visitorType}</span>
              {visitor.idProofType && (
                <span className="vm-tag">{visitor.idProofType}: {visitor.idProofNumber || 'N/A'}</span>
              )}
            </div>
          </div>

          <div className="vm-info-card">
            <span className="vm-info-label">Destination &amp; Host</span>
            <span className="vm-info-title">{visitor.hostName || 'Front Desk'}</span>
            <span className="vm-info-sub">Unit {visitor.unitNumber || 'N/A'} • {visitor.propertyName || 'Property'}</span>
            {visitor.companyName && <span className="vm-info-sub">{visitor.companyName}</span>}
            <div className="vm-tags-row">
              <span className="vm-tag vm-tag--primary">{visitor.propertyType}</span>
            </div>
          </div>
        </div>

        <div className="vm-spec-row">
          <div>
            <span className="vm-info-label">Arrival</span>
            <span className="vm-spec-val">{visitor.expectedTime || '—'}</span>
          </div>
          <div>
            <span className="vm-info-label">Expected Exit</span>
            <span className="vm-spec-val">{visitor.expectedExitTime || 'N/A'}</span>
          </div>
          <div>
            <span className="vm-info-label">Vehicle</span>
            <span className="vm-spec-val">
              {visitor.vehicleNumber ? (
                <><Car size={12} style={{ marginRight: 4 }} />{visitor.vehicleNumber}</>
              ) : 'No vehicle'}
            </span>
          </div>
        </div>

        <div className="vm-info-card">
          <span className="vm-info-label">Purpose of Visit</span>
          <span className="vm-info-sub">{visitor.purpose || '—'}</span>
        </div>
        {visitor.securityRemarks && (
          <div className="vm-info-card" style={{ marginTop: 10 }}>
            <span className="vm-info-label">Security Remarks</span>
            <span className="vm-info-sub">{visitor.securityRemarks}</span>
          </div>
        )}
      </div>
      <footer className="vm-footer">
        <button type="button" className="vm-btn vm-btn--secondary" onClick={onClose}>
          Close
        </button>
        <Link href={`/visitors/pass/${visitor._id}`} className="vm-btn vm-btn--primary">
          <Printer size={14} strokeWidth={2} aria-hidden="true" />
          <span>Printable Pass</span>
        </Link>
      </footer>
    </ModalShell>
  );
};

// 4. QR Pass Modal
export const VisitorQRModal: React.FC<{
  isOpen: boolean;
  visitor: Visitor | null;
  onClose: () => void;
}> = ({ isOpen, visitor, onClose }) => {
  if (!visitor) return null;
  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Digital Gate Pass"
      subtitle="Present this QR code at the security gate"
      icon={<QrCode size={17} strokeWidth={2} />}
      maxWidth="400px"
    >
      <div className="vm-body vm-qr-body">
        <div className="vm-qr-box">
          <img
            src={visitor.qrCodeUrl || `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${visitor.passCode}`}
            alt={`QR pass for ${visitor.passCode}`}
            className="vm-qr-img"
          />
          <div className="vm-qr-code">{visitor.passCode}</div>
          <span className="vm-info-sub">Scan at gate entry</span>
        </div>
        <div className="vm-qr-meta">
          <div><strong>Visitor:</strong> {visitor.visitorName}</div>
          <div><strong>Host:</strong> {visitor.hostName} (Unit {visitor.unitNumber})</div>
          <div><strong>Date:</strong> {new Date(visitor.expectedDate).toLocaleDateString()} • {visitor.expectedTime}</div>
          {visitor.vehicleNumber && <div><strong>Vehicle:</strong> {visitor.vehicleNumber}</div>}
        </div>
      </div>
      <footer className="vm-footer">
        <button type="button" className="vm-btn vm-btn--secondary" onClick={onClose}>
          Close
        </button>
        <Link href={`/visitors/pass/${visitor._id}`} className="vm-btn vm-btn--primary">
          <Printer size={14} strokeWidth={2} aria-hidden="true" />
          <span>Open Printable Pass</span>
        </Link>
      </footer>
    </ModalShell>
  );
};

// 5. Reject / Deny Reason Modal (replaces browser prompt)
export const ReasonModal: React.FC<{
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  reason: string;
  onReasonChange: (v: string) => void;
  onClose: () => void;
  onConfirm: () => void;
}> = ({ isOpen, title, description, confirmLabel, reason, onReasonChange, onClose, onConfirm }) => (
  <ModalShell
    isOpen={isOpen}
    onClose={onClose}
    title={title}
    icon={<AlertTriangle size={17} strokeWidth={2} />}
    maxWidth="420px"
  >
    <div className="vm-body">
      <p className="vm-info-sub" style={{ marginBottom: 10 }}>{description}</p>
      <textarea
        rows={3}
        className="vm-input vm-textarea"
        placeholder="State a clear reason for the security log..."
        value={reason}
        onChange={(e) => onReasonChange(e.target.value)}
        autoFocus
      />
    </div>
    <footer className="vm-footer">
      <button type="button" className="vm-btn vm-btn--secondary" onClick={onClose}>
        Cancel
      </button>
      <button type="button" className="vm-btn vm-btn--danger" onClick={onConfirm}>
        {confirmLabel}
      </button>
    </footer>
  </ModalShell>
);

// 6. OTP Delivery Handover Modal (replaces browser prompt)
export const OtpHandoverModal: React.FC<{
  isOpen: boolean;
  deliveryNumber?: string;
  otpInput: string;
  onOtpChange: (v: string) => void;
  onClose: () => void;
  onConfirm: (e: React.FormEvent) => void;
}> = ({ isOpen, deliveryNumber, otpInput, onOtpChange, onClose, onConfirm }) => (
  <ModalShell
    isOpen={isOpen}
    onClose={onClose}
    title="Verify Delivery OTP"
    subtitle={deliveryNumber ? `Handover confirmation for ${deliveryNumber}` : 'Enter the 4-digit OTP from recipient'}
    icon={<KeyRound size={17} strokeWidth={2} />}
    maxWidth="400px"
  >
    <form onSubmit={onConfirm} className="vm-form">
      <div className="vm-body">
        <div className="vm-field">
          <label className="vm-label">
            4-Digit Recipient OTP <span className="vm-req">*</span>
          </label>
          <input
            type="text"
            maxLength={6}
            className="vm-input vm-otp-input"
            required
            placeholder="••••"
            value={otpInput}
            onChange={(e) => onOtpChange(e.target.value)}
            autoFocus
          />
        </div>
      </div>
      <footer className="vm-footer">
        <button type="button" className="vm-btn vm-btn--secondary" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="vm-btn vm-btn--primary" disabled={!otpInput.trim()}>
          <Check size={14} strokeWidth={2.4} aria-hidden="true" />
          <span>Confirm Handover</span>
        </button>
      </footer>
    </form>
  </ModalShell>
);

const VISITOR_MODAL_STYLES = `
  .vm-backdrop {
    position: fixed;
    inset: 0;
    z-index: 1200;
    background-color: color-mix(in srgb, var(--pms-sidebar-bg) 54%, transparent);
    backdrop-filter: blur(2px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    overflow: hidden;
    animation: vmFadeIn 0.15s ease-out;
  }

  .vm-dialog {
    width: 100%;
    max-height: calc(100vh - 32px);
    background-color: var(--pms-card-bg);
    border: 1px solid var(--pms-border);
    border-radius: 14px;
    box-shadow: 0 24px 60px -16px color-mix(in srgb, var(--pms-sidebar-bg) 32%, transparent);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    animation: vmSlideIn 0.2s cubic-bezier(0.22, 1, 0.36, 1);
  }

  .vm-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 13px 18px;
    border-bottom: 1px solid var(--pms-border);
    flex-shrink: 0;
  }

  .vm-head-left {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  .vm-head-icon {
    width: 34px;
    height: 34px;
    border-radius: 9px;
    background-color: color-mix(in srgb, var(--pms-primary) 11%, var(--pms-card-bg));
    color: var(--pms-primary);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .vm-head-text { min-width: 0; }

  .vm-title {
    margin: 0;
    font-family: 'Poppins', sans-serif;
    font-size: 0.96rem;
    font-weight: 600;
    color: var(--pms-text-main);
    line-height: 1.25;
  }

  .vm-subtitle {
    margin: 2px 0 0;
    font-size: 0.72rem;
    color: var(--pms-text-muted);
    line-height: 1.3;
  }

  .vm-close-btn {
    width: 30px;
    height: 30px;
    border: none;
    border-radius: 8px;
    background: transparent;
    color: var(--pms-secondary);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
  }

  .vm-close-btn:hover {
    background-color: var(--pms-bg);
    color: var(--pms-text-main);
  }

  .vm-form {
    display: flex;
    flex-direction: column;
    min-height: 0;
    flex: 1 1 auto;
  }

  .vm-body {
    padding: 16px 18px;
    overflow-y: auto;
    flex: 1 1 auto;
    min-height: 0;
    scrollbar-width: thin;
  }

  .vm-section {
    padding-bottom: 14px;
    margin-bottom: 14px;
    border-bottom: 1px solid var(--pms-border);
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .vm-section--last {
    border-bottom: none;
    margin-bottom: 0;
    padding-bottom: 0;
  }

  .vm-section-head-split {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .vm-section-head {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 0.72rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.045em;
    color: var(--pms-secondary);
  }

  .vm-segment-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
  }

  .vm-seg-btn {
    height: 36px;
    border-radius: 8px;
    border: 1px solid var(--pms-border);
    background-color: var(--pms-bg);
    color: var(--pms-secondary);
    font-size: 0.78rem;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    cursor: pointer;
    transition: all 0.14s ease;
  }

  .vm-seg-btn.is-active {
    background-color: color-mix(in srgb, var(--pms-primary) 11%, var(--pms-card-bg));
    border-color: var(--pms-primary);
    color: var(--pms-primary);
  }

  .vm-grid-2 {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 11px 12px;
  }

  .vm-grid-3 {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 11px 12px;
  }

  .vm-span-2 { grid-column: span 2; }
  .vm-mb { margin-bottom: 12px; }

  .vm-field {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }

  .vm-label-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }

  .vm-label {
    font-size: 0.73rem;
    font-weight: 600;
    color: var(--pms-text-main);
    line-height: 1.25;
  }

  .vm-req { color: var(--pms-danger); }

  .vm-link-btn {
    border: none;
    background: transparent;
    padding: 0;
    font-size: 0.68rem;
    font-weight: 600;
    color: var(--pms-primary);
    cursor: pointer;
  }

  .vm-input {
    width: 100%;
    height: 36px;
    padding: 0 11px;
    border-radius: 8px;
    border: 1px solid var(--pms-border);
    background-color: var(--pms-card-bg);
    color: var(--pms-text-main);
    font-size: 0.81rem;
    outline: none;
    transition: border-color 0.14s ease, box-shadow 0.14s ease;
  }

  .vm-input:focus {
    border-color: var(--pms-primary);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--pms-primary) 13%, transparent);
  }

  .vm-input--upper { text-transform: uppercase; }
  .vm-textarea { height: auto; padding: 9px 11px; resize: vertical; }
  .vm-otp-input { text-align: center; font-size: 1.15rem; font-weight: 700; letter-spacing: 0.25em; }

  .vm-switch-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 12px;
    border-radius: 9px;
    border: 1px solid var(--pms-border);
    background-color: var(--pms-bg);
    cursor: pointer;
    margin: 2px 0 0;
  }

  .vm-switch-title { display: block; font-size: 0.78rem; font-weight: 600; color: var(--pms-text-main); }
  .vm-switch-sub { display: block; font-size: 0.69rem; color: var(--pms-text-muted); }

  .vm-chip-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 7px;
  }

  .vm-chip {
    height: 34px;
    padding: 0 10px;
    border-radius: 8px;
    border: 1px solid var(--pms-border);
    background-color: var(--pms-bg);
    color: var(--pms-text-main);
    font-size: 0.76rem;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.12s ease;
  }

  .vm-chip.is-active {
    background-color: color-mix(in srgb, var(--pms-primary) 11%, var(--pms-card-bg));
    border-color: var(--pms-primary);
    color: var(--pms-primary);
    font-weight: 600;
  }

  .vm-info-card {
    padding: 11px 13px;
    border-radius: 10px;
    border: 1px solid var(--pms-border);
    background-color: var(--pms-bg);
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  .vm-info-label { font-size: 0.67rem; font-weight: 700; text-transform: uppercase; color: var(--pms-text-muted); letter-spacing: 0.04em; }
  .vm-info-title { font-size: 0.92rem; font-weight: 600; color: var(--pms-text-main); }
  .vm-info-sub { font-size: 0.76rem; color: var(--pms-text-muted); line-height: 1.4; }
  .vm-tags-row { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 4px; }
  .vm-tag { font-size: 0.65rem; font-weight: 600; padding: 2px 7px; border-radius: 5px; border: 1px solid var(--pms-border); background-color: var(--pms-card-bg); color: var(--pms-secondary); }
  .vm-tag--primary { background-color: color-mix(in srgb, var(--pms-primary) 11%, var(--pms-card-bg)); border-color: color-mix(in srgb, var(--pms-primary) 24%, var(--pms-border)); color: var(--pms-primary); }

  .vm-spec-row {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
    margin: 12px 0;
    padding: 10px 12px;
    border-radius: 10px;
    border: 1px solid var(--pms-border);
  }
  .vm-spec-val { display: flex; align-items: center; font-size: 0.8rem; font-weight: 600; color: var(--pms-text-main); margin-top: 2px; }

  .vm-qr-body { display: flex; flex-direction: column; align-items: center; gap: 12px; }
  .vm-qr-box { width: 100%; padding: 16px; border-radius: 12px; border: 1px solid var(--pms-border); background-color: var(--pms-bg); display: flex; flex-direction: column; align-items: center; gap: 6px; }
  .vm-qr-img { width: 170px; height: 170px; border-radius: 10px; border: 1px solid var(--pms-border); background-color: var(--pms-card-bg); }
  .vm-qr-code { font-family: monospace; font-size: 1.15rem; font-weight: 700; color: var(--pms-primary); letter-spacing: 0.08em; }
  .vm-qr-meta { width: 100%; font-size: 0.78rem; color: var(--pms-text-main); display: flex; flex-direction: column; gap: 4px; }

  .vm-footer {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
    padding: 11px 18px;
    border-top: 1px solid var(--pms-border);
    background-color: var(--pms-bg);
    flex-shrink: 0;
  }

  .vm-btn {
    height: 35px;
    padding: 0 15px;
    border-radius: 8px;
    font-size: 0.8rem;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    text-decoration: none;
    cursor: pointer;
    white-space: nowrap;
    transition: background-color 0.14s ease, border-color 0.14s ease, opacity 0.14s ease;
  }

  .vm-btn:disabled { opacity: 0.6; cursor: not-allowed; }
  .vm-btn--secondary { background-color: var(--pms-card-bg); border: 1px solid var(--pms-border); color: var(--pms-secondary); }
  .vm-btn--secondary:hover:not(:disabled) { color: var(--pms-text-main); border-color: var(--pms-text-main); }
  .vm-btn--primary { background-color: var(--pms-primary); border: 1px solid var(--pms-primary); color: var(--pms-card-bg); }
  .vm-btn--primary:hover:not(:disabled) { background-color: var(--pms-primary-hover); border-color: var(--pms-primary-hover); color: var(--pms-card-bg); }
  .vm-btn--danger { background-color: var(--pms-danger); border: 1px solid var(--pms-danger); color: var(--pms-card-bg); }

  @keyframes vmFadeIn { from { opacity: 0; } to { opacity: 1; } }
  @keyframes vmSlideIn { from { opacity: 0; transform: translateY(8px) scale(0.98); } to { opacity: 1; transform: translateY(0) scale(1); } }

  @media (max-width: 639.98px) {
    .vm-grid-2, .vm-grid-3, .vm-spec-row, .vm-chip-grid { grid-template-columns: 1fr; }
    .vm-span-2 { grid-column: span 1; }
    .vm-segment-grid { grid-template-columns: 1fr; }
    .vm-footer { flex-direction: column-reverse; }
    .vm-btn { width: 100%; }
  }
`;
