import React from 'react'

const Icon = ({ children, size = 24, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    {children}
  </svg>
)

export const CarIcon = (p) => (
  <Icon {...p}>
    <path d="M5 17H3.5a.5.5 0 0 1-.5-.5V13l2.2-5.1A1.5 1.5 0 0 1 6.6 7h10.8a1.5 1.5 0 0 1 1.4.9L21 13v3.5a.5.5 0 0 1-.5.5H19" />
    <path d="M3 13h18M9 17h6" />
    <circle cx="7" cy="17" r="2" />
    <circle cx="17" cy="17" r="2" />
  </Icon>
)

export const MotorbikeIcon = (p) => (
  <Icon {...p}>
    <circle cx="5" cy="16" r="3" />
    <circle cx="19" cy="16" r="3" />
    <path d="M5 16l4-5h5l2.5 5" />
    <path d="M14 11l-1.2-3.5H16M9 11l3 5h4.5" />
  </Icon>
)

export const BicycleIcon = (p) => (
  <Icon {...p}>
    <circle cx="5.5" cy="16.5" r="3.5" />
    <circle cx="18.5" cy="16.5" r="3.5" />
    <path d="M5.5 16.5L9 9.5h7l2.5 7M9 9.5l3.5 7L16 9.5M8 6.5h3M15 6.5h2l-1 3" />
  </Icon>
)

export const HelmetIcon = (p) => (
  <Icon {...p}>
    <path d="M3 16a9 9 0 0 1 18 0v1.5a.5.5 0 0 1-.5.5h-17a.5.5 0 0 1-.5-.5z" />
    <path d="M12 7v5h9M7 18v2" />
  </Icon>
)

export const TruckIcon = (p) => (
  <Icon {...p}>
    <path d="M2 6.5h11.5V17H2zM13.5 10H18l3.5 3.5V17h-8" />
    <circle cx="6.5" cy="17.5" r="2" />
    <circle cx="17" cy="17.5" r="2" />
  </Icon>
)

export const BagIcon = (p) => (
  <Icon {...p}>
    <rect x="4" y="8" width="16" height="12" rx="2" />
    <path d="M9 8V6.5a3 3 0 0 1 6 0V8M4 13h16" />
  </Icon>
)

export const LockIcon = (p) => (
  <Icon {...p}>
    <rect x="5" y="11" width="14" height="9" rx="1.5" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3M12 15v2" />
  </Icon>
)

export const ConsentIcon = (p) => (
  <Icon {...p}>
    <path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6z" />
    <path d="M9 12l2 2 4-4" />
  </Icon>
)

export const BellIcon = (p) => (
  <Icon {...p}>
    <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" />
    <path d="M10 20.5a2 2 0 0 0 4 0" />
  </Icon>
)

export const OfflineIcon = (p) => (
  <Icon {...p}>
    <path d="M2 8.5a15 15 0 0 1 20 0M5.5 12a10 10 0 0 1 13 0M9 15.5a5 5 0 0 1 6 0" />
    <circle cx="12" cy="19" r="1" />
  </Icon>
)

export const CheckIcon = (p) => (
  <Icon {...p}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Icon>
)

export const ArrowRightIcon = (p) => (
  <Icon {...p}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </Icon>
)

export const UserIcon = (p) => (
  <Icon {...p}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21a8 8 0 0 1 16 0" />
  </Icon>
)

export const QrIcon = (p) => (
  <Icon {...p}>
    <rect x="3" y="3" width="7" height="7" rx="1" />
    <rect x="14" y="3" width="7" height="7" rx="1" />
    <rect x="3" y="14" width="7" height="7" rx="1" />
    <path d="M14 14h3v3h-3zM20 14v.01M14 20.5h.01M17.5 20.5H21V17" />
  </Icon>
)

export const ScanIcon = (p) => (
  <Icon {...p}>
    <path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3M7 12h10" />
  </Icon>
)
