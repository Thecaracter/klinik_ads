/**
 * CONFIG RESOLVER
 * ───────────────
 * NEXT_PUBLIC_CLINIC_KEY from environment
 * and exports the corresponding clinic configuration.
 *
 * The fallback is ADA Dental Studio, not the generic template:
 * the live site (klinik-ads.vercel.app) must show ADA even when
 * the environment variable is not set on the deployment.
 *
 * Usage:
 *   import config from '@/config';
 *   // or
 *   import { getClinicConfig } from '@/config';
 */

import { clinicConfig as defaultClinic } from './clinics/default';
import { clinicConfig as smileStudio } from './clinics/smile-studio';
import { clinicConfig as adaDentalStudio } from './clinics/ada-dental-studio';

const clinics = {
  default: defaultClinic,
  'smile-studio': smileStudio,
  'ada-dental-studio': adaDentalStudio,
};

/**
 * Returns the active clinic configuration based on the
 * NEXT_PUBLIC_CLINIC_KEY environment variable.
 * Falls back to the 'default' clinic if the key is unset or unrecognized.
 */
export function getClinicConfig() {
  const key = process.env.NEXT_PUBLIC_CLINIC_KEY || 'ada-dental-studio';
  return clinics[key] || clinics['ada-dental-studio'];
}

/** The active clinic configuration */
const config = getClinicConfig();
export default config;
