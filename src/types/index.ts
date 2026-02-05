export interface Vendor {
  id: string;
  name: string;
  coverImage: Array<{ url: string; thumbnails?: { large?: { url: string } } }> | null;
  blurb: string;
}

export interface ExperienceVendor extends Vendor {
  viableDinnerVendors: string[];
}

export interface Claim {
  id: string;
  precinct: string;
  selectedDinner?: string[];
  selectedExperience?: string[];
}

export interface ClaimData {
  claim: Claim;
  dinnerVendors: Vendor[];
  experienceVendors: ExperienceVendor[];
}
