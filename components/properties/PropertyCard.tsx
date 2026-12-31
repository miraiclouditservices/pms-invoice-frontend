'use client';

import React from 'react';
import Link from 'next/link';
import {
  Clock,
  Maximize2,
  MapPin,
  UserCheck,
  PhoneCall,
  Pencil,
  Trash2,
  ChevronRight,
} from 'lucide-react';

export interface PropertyItem {
  _id: string;
  name: string;
  code: string;
  propertyType: string;
  status: string;
  operatingHours?: string;
  totalBuiltUpArea?: number;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  managerName?: string;
  managerContact?: string;
  emergencyContact?: string;
  [key: string]: any;
}

interface PropertyCardProps {
  property: PropertyItem;
  onEdit: (property: PropertyItem) => void;
  onArchive: (property: PropertyItem) => void;
}

const getTypeVariant = (type?: string) => {
  switch (type?.toUpperCase()) {
    case 'RESIDENTIAL':
      return 'is-residential';
    case 'COMMERCIAL':
      return 'is-commercial';
    case 'COWORKING':
      return 'is-coworking';
    default:
      return 'is-default';
  }
};

const getStatusVariant = (status?: string) => {
  switch (status?.toUpperCase()) {
    case 'ACTIVE':
      return 'is-active';
    case 'UNDER_MAINTENANCE':
      return 'is-warning';
    case 'DRAFT':
      return 'is-draft';
    default:
      return 'is-inactive';
  }
};

export const PropertyCard: React.FC<PropertyCardProps> = ({
  property,
  onEdit,
  onArchive,
}) => {
  const locationText = [property.address, property.city, property.state]
    .filter(Boolean)
    .join(', ');
  const fullLocation = property.pincode ? `${locationText} - ${property.pincode}` : locationText;
  const formattedArea =
    property.totalBuiltUpArea && Number(property.totalBuiltUpArea) > 0
      ? `${Number(property.totalBuiltUpArea).toLocaleString()} sq.ft`
      : null;

  return (
    <article className="prop-card">
      <div className="prop-card-body">
        {/* Top Badges Row */}
        <div className="prop-card-top">
          <span className={`prop-type-badge ${getTypeVariant(property.propertyType)}`}>
            {property.propertyType}
          </span>

          <div className="prop-top-meta">
            {property.operatingHours && (
              <span className="prop-hours-chip" title={property.operatingHours}>
                <Clock size={11} strokeWidth={2} aria-hidden="true" />
                <span className="prop-hours-text">{property.operatingHours}</span>
              </span>
            )}
            <span className={`prop-status-badge ${getStatusVariant(property.status)}`}>
              {property.status?.replace(/_/g, ' ')}
            </span>
          </div>
        </div>

        {/* Title & Code / Area */}
        <h3 className="prop-card-title" title={property.name}>
          {property.name}
        </h3>

        <div className="prop-code-row">
          <span className="prop-code-badge">CODE: {property.code}</span>
          {formattedArea && (
            <span className="prop-area-text">
              <Maximize2 size={12} strokeWidth={1.9} aria-hidden="true" />
              <span>{formattedArea}</span>
            </span>
          )}
        </div>

        {/* Contact & Location Details */}
        <div className="prop-info-list">
          {fullLocation && (
            <div className="prop-info-row">
              <MapPin size={14} strokeWidth={1.85} className="prop-info-icon prop-info-icon--primary" aria-hidden="true" />
              <span className="prop-info-text">{fullLocation}</span>
            </div>
          )}

          {property.managerName && (
            <div className="prop-info-row">
              <UserCheck size={14} strokeWidth={1.85} className="prop-info-icon prop-info-icon--primary" aria-hidden="true" />
              <span className="prop-info-text">
                Manager: <strong>{property.managerName}</strong>
                {property.managerContact ? ` (${property.managerContact})` : ''}
              </span>
            </div>
          )}

          {property.emergencyContact && (
            <div className="prop-info-row prop-info-row--danger">
              <PhoneCall size={13} strokeWidth={2} className="prop-info-icon prop-info-icon--danger" aria-hidden="true" />
              <span className="prop-info-text">
                Emergency: <strong>{property.emergencyContact}</strong>
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Footer Actions (Always aligned at bottom) */}
      <div className="prop-card-footer">
        <div className="prop-icon-actions" role="group" aria-label={`Actions for ${property.name}`}>
          <button
            type="button"
            onClick={() => onEdit(property)}
            className="prop-icon-btn"
            title="Edit Property"
            aria-label={`Edit ${property.name}`}
          >
            <Pencil size={14} strokeWidth={1.9} />
          </button>
          <button
            type="button"
            onClick={() => onArchive(property)}
            className="prop-icon-btn is-danger"
            title="Delete / Archive Property"
            aria-label={`Delete ${property.name}`}
          >
            <Trash2 size={14} strokeWidth={1.9} />
          </button>
        </div>

        <Link href={`/properties/${property._id}`} className="prop-tree-btn">
          <span>Hierarchy Tree</span>
          <ChevronRight size={14} strokeWidth={2.2} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
};
