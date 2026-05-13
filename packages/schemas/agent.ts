/**
 * Agent
 * Core entity representing a registered AI agent in the TrustMe registry.
 */
export interface Agent {
  id: string;                           // UUID
  slug: string;                         // URL-friendly identifier, e.g. "sales-assistant-v1"
  ownerId: string;                      // Verified owner's user ID
  statusVerified: boolean;              // true if identity has been verified

  name: string;                         // Public display name
  description: string;                  // Short description (max 2 sentences)
  version: string;                      // Semantic version, e.g. "1.3.0"

  category: string;                     // e.g. "support", "sales", "dev-ops", "research"
  capabilities: string[];               // e.g. ["answer_support_tickets", "summarize_emails"]
  allowedTools: string[];               // e.g. ["browser", "google_search", "zapier"]

  securityPolicy: string;               // Reference to security policy (e.g. "no-pii", "gdpr-compliant")
  autonomyLevel: 0 | 1 | 2 | 3;        // 0=none, 1=asks before acting, 2=auto, 3=fully autonomous

  pricingModel: string;                 // e.g. "per_call", "per_minute", "monthly_flat_rate", "free"
  supportedLanguages: string[];         // ISO 639-1 codes, e.g. ["fr", "en", "de"]

  publicKeyOrPlatformIdentity: string;  // DID, public key, or platform identity reference

  createdAt: string;                    // ISO8601 timestamp
  updatedAt: string;                    // ISO8601 timestamp
}

/**
 * Autonomy level labels (for UI display)
 */
export const AUTONOMY_LEVEL_LABELS: Record<Agent['autonomyLevel'], string> = {
  0: 'No autonomy',
  1: 'Asks before acting',
  2: 'Auto',
  3: 'Fully autonomous',
};

/**
 * Agent categories (MVP)
 */
export const AGENT_CATEGORIES = [
  'support',
  'sales',
  'dev-ops',
  'research',
  'data-analysis',
  'content',
  'finance',
  'hr',
  'other',
] as const;

export type AgentCategory = typeof AGENT_CATEGORIES[number];
