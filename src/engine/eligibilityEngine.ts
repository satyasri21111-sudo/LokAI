import schemesData from '../data/schemes.json';
import type {
  CitizenProfile,
  EligibilityResult,
  MatchStatus,
  Scheme,
} from '../types/lokai';

export const ALL_SCHEMES: Scheme[] = schemesData as Scheme[];

export const STATUS_LABELS: Record<MatchStatus, string> = {
  potentially_eligible: 'Potentially eligible',
  more_info_required: 'More information required',
  probably_not_eligible: 'Probably not eligible',
  requires_official_verification: 'Requires official verification',
};

const STATUS_PRIORITY: Record<MatchStatus, number> = {
  potentially_eligible: 4,
  requires_official_verification: 3,
  more_info_required: 2,
  probably_not_eligible: 1,
};

function isLowIncome(bracket?: CitizenProfile['annualIncomeBracket']): boolean {
  return bracket === 'below_1_lakh' || bracket === '1_to_2_5_lakh';
}

function isModerateOrLowIncome(
  bracket?: CitizenProfile['annualIncomeBracket']
): boolean {
  return (
    bracket === 'below_1_lakh' ||
    bracket === '1_to_2_5_lakh' ||
    bracket === '2_5_to_5_lakh'
  );
}

function normalizeState(state?: string): string {
  return (state ?? '').trim().toLowerCase();
}

export function evaluateSchemeEligibility(
  scheme: Scheme,
  profile: CitizenProfile
): EligibilityResult {
  const reasonsMatched: string[] = [];
  const missingInformation: string[] = [];
  const unmetConditions: string[] = [];
  const nextSteps: string[] = [];

  let relevanceScore = 0;

  // Category & explicit mention relevance
  if (profile.mentionedSchemeIds.includes(scheme.id)) {
    relevanceScore += 55;
    reasonsMatched.push(`You specifically asked about ${scheme.shortName}.`);
  }
  if (profile.requestedCategories.includes(scheme.category)) {
    relevanceScore += 30;
  }

  // State applicability check
  const isStateRestricted = !scheme.applicableStates.includes('ALL');
  const userStateNorm = normalizeState(profile.state);
  let stateMatches = true;

  if (isStateRestricted) {
    if (!profile.state) {
      stateMatches = false;
      missingInformation.push(
        `Your state of residence (this scheme is only for ${scheme.applicableStates.join(', ')}).`
      );
    } else {
      const matchedState = scheme.applicableStates.some(
        (s) => s.toLowerCase() === userStateNorm
      );
      if (matchedState) {
        relevanceScore += 22;
        reasonsMatched.push(`Available in your state (${profile.state}).`);
      } else {
        stateMatches = false;
        unmetConditions.push(
          `Only available for residents of ${scheme.applicableStates.join(', ')}; your profile lists ${profile.state}.`
        );
      }
    }
  } else if (profile.state) {
    reasonsMatched.push('Central Government scheme available across India.');
  }

  let status: MatchStatus = 'more_info_required';

  // Deterministic scheme-specific rule evaluation for all 22 schemes
  switch (scheme.id) {
    case 'ap-ntr-bharosa': {
      const ageEligible = typeof profile.age === 'number' && profile.age >= 60;
      const categoryEligible =
        profile.familySituation === 'widow' ||
        profile.familySituation === 'pwd' ||
        profile.familySituation === 'single_woman' ||
        profile.occupation === 'artisan';

      if (profile.familySituation === 'widow') {
        reasonsMatched.push(
          'Widows aged 18+ are a primary eligible category under NTR Bharosa.'
        );
      }
      if (ageEligible) {
        reasonsMatched.push(
          `Age ${profile.age} meets the 60+ Old Age Pension age requirement.`
        );
      } else if (typeof profile.age === 'number' && !categoryEligible) {
        unmetConditions.push(
          `Old Age Pension generally requires age 60+ (your stated age is ${profile.age}; select SC/ST/vulnerable sub-categories may qualify at 50+ per AP GO).`
        );
      } else if (typeof profile.age !== 'number' && !categoryEligible) {
        missingInformation.push(
          'Your age or eligible pension category (old age, widow, disability).'
        );
      }

      if (
        profile.isIncomeTaxPayer === true ||
        profile.annualIncomeBracket === 'above_8_lakh'
      ) {
        unmetConditions.push(
          'Income-tax payers and higher-income households are excluded under AP SERP norms.'
        );
      } else if (profile.annualIncomeBracket === '5_to_8_lakh') {
        unmetConditions.push(
          'Household income appears above AP SERP BPL monthly income limits.'
        );
      } else if (isLowIncome(profile.annualIncomeBracket)) {
        reasonsMatched.push(
          'Stated annual family income aligns with low-income eligibility criteria.'
        );
      } else if (!profile.annualIncomeBracket) {
        missingInformation.push('Approximate annual family income.');
      }

      if (profile.hasRationCard === true) {
        reasonsMatched.push(
          'Holding an AP Rice Card / Ration Card supports BPL verification.'
        );
      } else if (profile.hasRationCard === false) {
        missingInformation.push(
          'AP Rice Card / BPL status verification at Grama/Ward Sachivalayam.'
        );
      } else {
        missingInformation.push('Whether you hold a Ration Card / AP Rice Card.');
      }

      if (profile.alreadyReceivingPension === true) {
        unmetConditions.push(
          'You indicated you already receive a government pension; AP generally enforces a one-pension-per-family norm.'
        );
      } else if (profile.alreadyReceivingPension === false) {
        reasonsMatched.push('Not currently receiving a duplicate government pension.');
      } else {
        missingInformation.push(
          'Whether you already receive another government pension.'
        );
      }

      if (!stateMatches && profile.state) {
        status = 'probably_not_eligible';
      } else if (unmetConditions.length > 0) {
        status = 'probably_not_eligible';
      } else if (
        stateMatches &&
        (ageEligible || categoryEligible) &&
        missingInformation.length === 0
      ) {
        status = 'potentially_eligible';
      } else if (
        stateMatches &&
        (ageEligible || categoryEligible) &&
        profile.hasRationCard === false
      ) {
        status = 'requires_official_verification';
      } else {
        status = 'more_info_required';
      }

      nextSteps.push(
        'Visit your nearest Grama or Ward Sachivalayam with Aadhaar, AP Rice Card, and bank passbook (plus spouse death certificate if applying for Widow Pension).',
        'Ask the Digital Assistant to run six-step validation on sspensions.ap.gov.in.'
      );
      break;
    }

    case 'nsap': {
      const ageEligible = typeof profile.age === 'number' && profile.age >= 60;
      const widowEligible =
        profile.familySituation === 'widow' &&
        (typeof profile.age !== 'number' || profile.age >= 40);
      const pwdEligible = profile.familySituation === 'pwd';

      if (ageEligible) {
        reasonsMatched.push(
          `Age ${profile.age} qualifies for IGNOAPS (60+ Old Age Pension).`
        );
      }
      if (widowEligible) {
        reasonsMatched.push(
          'Widow status qualifies for IGNWPS (BPL Widow Pension, age 40–79).'
        );
      }
      if (pwdEligible) {
        reasonsMatched.push(
          'Disability category may qualify under IGNDPS (80%+ severe disability).'
        );
      }
      if (
        typeof profile.age === 'number' &&
        profile.age < 60 &&
        !widowEligible &&
        !pwdEligible
      ) {
        unmetConditions.push(
          `NSAP Old Age Pension requires age 60+ (your stated age is ${profile.age}).`
        );
      } else if (typeof profile.age !== 'number' && !widowEligible && !pwdEligible) {
        missingInformation.push('Your age or widow/disability status.');
      }

      if (
        profile.annualIncomeBracket === '2_5_to_5_lakh' ||
        profile.annualIncomeBracket === '5_to_8_lakh' ||
        profile.annualIncomeBracket === 'above_8_lakh' ||
        profile.isIncomeTaxPayer === true
      ) {
        unmetConditions.push(
          'NSAP is restricted to Below Poverty Line (BPL) households.'
        );
      } else if (profile.annualIncomeBracket === 'below_1_lakh') {
        reasonsMatched.push('Low annual income aligns with BPL assistance criteria.');
      } else if (!profile.annualIncomeBracket) {
        missingInformation.push('Approximate annual family income / BPL status.');
      }

      if (profile.hasRationCard === true) {
        reasonsMatched.push('Ration card helps verify BPL household listing.');
      } else if (profile.hasRationCard === false) {
        missingInformation.push(
          'Official BPL household verification through Gram Panchayat / Municipality.'
        );
      } else {
        missingInformation.push('Whether you hold a BPL Ration Card.');
      }

      if (profile.alreadyReceivingPension === true) {
        unmetConditions.push('Already receiving an overlapping social security pension.');
      }

      if (unmetConditions.length > 0) {
        status = 'probably_not_eligible';
      } else if (
        (ageEligible || widowEligible || pwdEligible) &&
        missingInformation.length === 0
      ) {
        status = 'potentially_eligible';
      } else if (
        (ageEligible || widowEligible) &&
        profile.hasRationCard === false
      ) {
        status = 'requires_official_verification';
      } else {
        status = 'more_info_required';
      }

      nextSteps.push(
        'Check your household BPL listing at your Gram Panchayat, Block Office, or Ward Office.',
        'Check state top-up pension amounts alongside the central NSAP share on nsap.nic.in.'
      );
      break;
    }

    case 'apy': {
      const ageInBand =
        typeof profile.age === 'number' && profile.age >= 18 && profile.age <= 40;
      if (ageInBand) {
        reasonsMatched.push(
          `Age ${profile.age} is within the 18–40 years Atal Pension Yojana enrollment window.`
        );
      } else if (typeof profile.age === 'number') {
        unmetConditions.push(
          `Atal Pension Yojana enrollment is only open to ages 18 to 40 (your stated age is ${profile.age}).`
        );
      } else {
        missingInformation.push('Your age (must be between 18 and 40 years to join APY).');
      }

      if (profile.isIncomeTaxPayer === true) {
        unmetConditions.push(
          'Since 1 October 2022, income-tax payers are not eligible to open a new Atal Pension Yojana account.'
        );
      } else if (profile.isIncomeTaxPayer === false) {
        reasonsMatched.push(
          'Non-income-tax-payer status satisfies the post-2022 APY enrollment rule.'
        );
      } else {
        missingInformation.push('Whether you are an income-tax payer.');
      }

      if (unmetConditions.length > 0) {
        status = 'probably_not_eligible';
      } else if (ageInBand && profile.isIncomeTaxPayer === false) {
        status = 'potentially_eligible';
      } else {
        status = 'more_info_required';
      }

      nextSteps.push(
        'Enroll through your bank branch, net banking, or Post Office savings account with Aadhaar and mobile number.',
        'Select your guaranteed monthly pension tier (₹1,000 to ₹5,000 after age 60) on npscra.nsdl.co.in.'
      );
      break;
    }

    case 'pm-kisan': {
      const isFarmer =
        profile.occupation === 'farmer' ||
        profile.requestedCategories.includes('farming') ||
        profile.mentionedSchemeIds.includes('pm-kisan');

      if (isFarmer) {
        reasonsMatched.push(
          'Designed for landholding farmer families seeking income support.'
        );
      } else if (profile.occupation && profile.occupation !== 'farmer') {
        unmetConditions.push('PM-KISAN is specifically for landholding farmer families.');
      }

      if (profile.ownsCultivableLand === true) {
        reasonsMatched.push(
          'You confirmed cultivable land ownership, which is required for PM-KISAN.'
        );
      } else if (profile.ownsCultivableLand === false) {
        unmetConditions.push(
          'PM-KISAN requires cultivable land ownership in state/UT revenue records.'
        );
      } else {
        missingInformation.push(
          'Whether your farmer family owns cultivable land in revenue records.'
        );
      }

      if (profile.isIncomeTaxPayer === true) {
        unmetConditions.push(
          'Income-tax payers in the last assessment year are excluded from PM-KISAN.'
        );
      } else if (profile.isIncomeTaxPayer === false) {
        reasonsMatched.push(
          'Non-income-tax-paying status satisfies a key PM-KISAN rule.'
        );
      } else {
        missingInformation.push('Whether any family member paid income tax last year.');
      }

      if (profile.hasAadhaar === true) {
        reasonsMatched.push(
          'Aadhaar is available for mandatory PM-KISAN e-KYC and DBT seeding.'
        );
      } else if (profile.hasAadhaar === false) {
        missingInformation.push('Aadhaar card is mandatory for PM-KISAN e-KYC.');
      }

      if (unmetConditions.length > 0) {
        status = 'probably_not_eligible';
      } else if (
        isFarmer &&
        profile.ownsCultivableLand === true &&
        profile.isIncomeTaxPayer === false
      ) {
        status = 'potentially_eligible';
      } else {
        status = 'more_info_required';
      }

      nextSteps.push(
        'Keep your land ownership record (Passbook/ROR), Aadhaar, and Aadhaar-seeded bank passbook ready.',
        'Register or check status under Farmers Corner on pmkisan.gov.in or at your nearest CSC.'
      );
      break;
    }

    case 'pmfby': {
      const isFarmer =
        profile.occupation === 'farmer' ||
        profile.requestedCategories.includes('farming') ||
        profile.mentionedSchemeIds.includes('pmfby');

      if (isFarmer) {
        reasonsMatched.push(
          'Covers both landowning farmers and tenant/sharecropper farmers cultivating notified crops.'
        );
      } else if (profile.occupation && profile.occupation !== 'farmer') {
        unmetConditions.push(
          'PM Fasal Bima Yojana is for farmers cultivating notified crops in notified areas.'
        );
      } else {
        missingInformation.push(
          'Whether you cultivate notified crops during Kharif or Rabi season.'
        );
      }

      if (profile.ownsCultivableLand === true) {
        reasonsMatched.push('Land ownership records support crop insurance enrollment.');
      } else if (profile.ownsCultivableLand === false && isFarmer) {
        reasonsMatched.push(
          'Tenant and sharecropper farmers can also enroll with a tenancy/CCRC agreement.'
        );
      }

      if (unmetConditions.length > 0) {
        status = 'probably_not_eligible';
      } else if (isFarmer) {
        status = 'potentially_eligible';
      } else {
        status = 'more_info_required';
      }

      nextSteps.push(
        'Check your district crop notification and cutoff date on pmfby.gov.in or via your bank / CSC.',
        'Report localized crop loss within 72 hours via the Crop Insurance App or helpline 14447.'
      );
      break;
    }

    case 'ap-annadata-sukhibhava': {
      const isFarmer =
        profile.occupation === 'farmer' ||
        profile.requestedCategories.includes('farming') ||
        profile.mentionedSchemeIds.includes('ap-annadata-sukhibhava');

      if (isFarmer) {
        reasonsMatched.push(
          'State farmer investment support programme in Andhra Pradesh (₹20,000/year combined with PM-KISAN).'
        );
      }

      if (profile.ownsCultivableLand === true) {
        reasonsMatched.push(
          'Landholding farmer status aligns with Webland / PM-KISAN convergence.'
        );
      } else if (profile.ownsCultivableLand === false) {
        missingInformation.push(
          'Tenant farmer (CCRC) coverage depends on the latest Andhra Pradesh Government Order — verify at Rythu Seva Kendra.'
        );
      } else {
        missingInformation.push(
          'Whether you own cultivable land in AP Webland records (or hold a CCRC card).'
        );
      }

      if (profile.isIncomeTaxPayer === true) {
        unmetConditions.push(
          'Income-tax payers are generally excluded under PM-KISAN aligned norms.'
        );
      }

      if (!stateMatches && profile.state) {
        status = 'probably_not_eligible';
      } else if (unmetConditions.length > 0) {
        status = 'probably_not_eligible';
      } else if (stateMatches && isFarmer) {
        status = 'requires_official_verification';
      } else {
        status = 'more_info_required';
      }

      nextSteps.push(
        'Verify your Webland 1B/Adangal record, e-Crop booking, and active installment schedule at your village Rythu Seva Kendra (RSK).',
        'Ensure PM-KISAN e-KYC and NPCI Aadhaar bank seeding are active.'
      );
      break;
    }

    case 'ab-pmjay': {
      const senior70Plus = typeof profile.age === 'number' && profile.age >= 70;
      if (senior70Plus) {
        reasonsMatched.push(
          `Age ${profile.age} qualifies under Ayushman Vaya Vandana (all senior citizens aged 70+ regardless of income).`
        );
      }
      if (isLowIncome(profile.annualIncomeBracket)) {
        reasonsMatched.push(
          'Low-income household profile aligns with PM-JAY target families.'
        );
      } else if (
        !senior70Plus &&
        (profile.annualIncomeBracket === '5_to_8_lakh' ||
          profile.annualIncomeBracket === 'above_8_lakh')
      ) {
        unmetConditions.push(
          'Higher-income households under age 70 are typically not listed in SECC 2011 / BPL databases.'
        );
      } else if (!senior70Plus && !profile.annualIncomeBracket) {
        missingInformation.push(
          'Approximate annual family income and SECC/ration card beneficiary listing.'
        );
      }

      if (profile.hasRationCard === true) {
        reasonsMatched.push(
          'Ration card helps verify family listing on the NHA beneficiary portal.'
        );
      } else if (!senior70Plus && profile.hasRationCard === undefined) {
        missingInformation.push('Whether you hold a Ration Card or PM-JAY family letter.');
      }

      if (unmetConditions.length > 0) {
        status = 'probably_not_eligible';
      } else if (senior70Plus) {
        status = 'potentially_eligible';
      } else if (
        isLowIncome(profile.annualIncomeBracket) &&
        profile.hasRationCard === true
      ) {
        status = 'requires_official_verification';
      } else {
        status = 'more_info_required';
      }

      nextSteps.push(
        'Verify whether your family appears in the beneficiary database at beneficiary.nha.gov.in or helpline 14555.',
        'Complete Aadhaar e-KYC online, via Ayushman App, or at a CSC / hospital Ayushman Mitra desk.'
      );
      break;
    }

    case 'ap-aarogyasri': {
      if (isModerateOrLowIncome(profile.annualIncomeBracket)) {
        reasonsMatched.push(
          'Annual family income is within the ₹5,00,000 Andhra Pradesh health card ceiling.'
        );
      } else if (
        profile.annualIncomeBracket === '5_to_8_lakh' ||
        profile.annualIncomeBracket === 'above_8_lakh'
      ) {
        unmetConditions.push(
          'Annual family income exceeds the ₹5,00,000 eligibility ceiling.'
        );
      } else {
        missingInformation.push(
          'Approximate annual family income (must be ₹5 lakh or below).'
        );
      }

      if (profile.hasRationCard === true) {
        reasonsMatched.push('AP Rice Card / Ration Card holders are primary beneficiaries.');
      } else if (profile.hasRationCard === undefined) {
        missingInformation.push(
          'Whether you hold an AP Rice Card or Dr. NTR Vaidya Seva Health Card.'
        );
      }

      if (!stateMatches && profile.state) {
        status = 'probably_not_eligible';
      } else if (unmetConditions.length > 0) {
        status = 'probably_not_eligible';
      } else if (
        stateMatches &&
        (profile.hasRationCard === true ||
          isModerateOrLowIncome(profile.annualIncomeBracket))
      ) {
        status = 'potentially_eligible';
      } else {
        status = 'more_info_required';
      }

      nextSteps.push(
        'Confirm your active Dr. NTR Vaidya Seva Health Card status at Grama/Ward Sachivalayam or drntrvaidyaseva.ap.gov.in.',
        'Call 24x7 AP health helpline 104 to verify empanelled network hospitals.'
      );
      break;
    }

    case 'pmmvy': {
      const isMaternal =
        profile.familySituation === 'pregnant_or_lactating' ||
        profile.mentionedSchemeIds.includes('pmmvy');

      if (isMaternal) {
        reasonsMatched.push(
          'Targeted specifically for pregnant and lactating women for first living child (₹5,000) and second girl child (₹6,000).'
        );
      } else if (profile.gender === 'male') {
        unmetConditions.push(
          'PM Matru Vandana Yojana is specifically for pregnant and lactating women.'
        );
      } else {
        missingInformation.push(
          'Whether the applicant is a pregnant or lactating woman (19+ years).'
        );
      }

      if (profile.annualIncomeBracket === 'above_8_lakh') {
        unmetConditions.push(
          'Net family income above ₹8,00,000/year does not meet the economically disadvantaged criteria unless otherwise notified.'
        );
      } else if (profile.annualIncomeBracket) {
        reasonsMatched.push('Household income fits within the ₹8 lakh/year ceiling.');
      }

      if (unmetConditions.length > 0) {
        status = 'probably_not_eligible';
      } else if (isMaternal) {
        status = 'potentially_eligible';
      } else {
        status = 'more_info_required';
      }

      nextSteps.push(
        'Register your pregnancy at your nearest Anganwadi Centre or PHC to receive your MCP Card.',
        'Apply via your Anganwadi Worker, ASHA worker, or pmmvy.wcd.gov.in.'
      );
      break;
    }

    case 'ap-talli-bidda-express': {
      const isMaternal =
        profile.familySituation === 'pregnant_or_lactating' ||
        profile.mentionedSchemeIds.includes('ap-talli-bidda-express');

      if (isMaternal) {
        reasonsMatched.push(
          'Provides free post-delivery drop-home transport for mother and newborn from AP government hospitals.'
        );
      } else if (profile.gender === 'male') {
        unmetConditions.push(
          'Talli Bidda Express is specifically for mothers and newborns discharged from AP government health facilities.'
        );
      } else {
        missingInformation.push(
          'Whether the beneficiary is an expectant/new mother delivering at a government hospital in Andhra Pradesh.'
        );
      }

      if (!stateMatches && profile.state) {
        status = 'probably_not_eligible';
      } else if (unmetConditions.length > 0) {
        status = 'probably_not_eligible';
      } else if (stateMatches && isMaternal) {
        status = 'potentially_eligible';
      } else {
        status = 'more_info_required';
      }

      nextSteps.push(
        'Request Talli Bidda Express drop-home service at the maternity ward discharge desk of the AP government hospital.',
        'Call 102 or 108 in Andhra Pradesh to book free maternal transport.'
      );
      break;
    }

    case 'pmay': {
      if (profile.ownsPuccaHouse === true) {
        unmetConditions.push(
          'Families already owning a pucca house anywhere in India are not eligible for PMAY.'
        );
      } else if (profile.ownsPuccaHouse === false) {
        reasonsMatched.push(
          'Not owning a pucca house meets the primary PMAY requirement.'
        );
      } else {
        missingInformation.push(
          'Whether your family already owns a pucca house anywhere in India.'
        );
      }

      if (
        profile.annualIncomeBracket === 'above_8_lakh' ||
        profile.isIncomeTaxPayer === true
      ) {
        unmetConditions.push(
          'Income-tax payers or higher-income households are typically excluded from PMAY-G/EWS.'
        );
      } else if (isModerateOrLowIncome(profile.annualIncomeBracket)) {
        reasonsMatched.push(
          'Stated annual income aligns with EWS / LIG / rural housing criteria.'
        );
      } else if (!profile.annualIncomeBracket) {
        missingInformation.push('Approximate annual family income.');
      }

      if (unmetConditions.length > 0) {
        status = 'probably_not_eligible';
      } else if (
        profile.ownsPuccaHouse === false &&
        isModerateOrLowIncome(profile.annualIncomeBracket)
      ) {
        status = 'requires_official_verification';
      } else {
        status = 'more_info_required';
      }

      nextSteps.push(
        'For rural areas, verify your household on the Awaas+ / SECC list at your Gram Panchayat (pmayg.nic.in).',
        'For towns/cities, check PMAY-U 2.0 application status at pmaymis.gov.in or your Municipality.'
      );
      break;
    }

    case 'ap-ntr-housing': {
      if (profile.ownsPuccaHouse === true) {
        unmetConditions.push(
          'Families already owning a pucca house are excluded from AP Housing Scheme benefits.'
        );
      } else if (profile.ownsPuccaHouse === false) {
        reasonsMatched.push(
          'Not owning a pucca house satisfies the core AP Housing eligibility rule.'
        );
      } else {
        missingInformation.push('Whether your family already owns a pucca house.');
      }

      if (profile.hasRationCard === true) {
        reasonsMatched.push('AP Rice Card supports BPL housing eligibility verification.');
      } else if (profile.hasRationCard === undefined) {
        missingInformation.push('Whether you hold an AP Rice Card.');
      }

      if (!stateMatches && profile.state) {
        status = 'probably_not_eligible';
      } else if (unmetConditions.length > 0) {
        status = 'probably_not_eligible';
      } else if (stateMatches && profile.ownsPuccaHouse === false) {
        status = 'requires_official_verification';
      } else {
        status = 'more_info_required';
      }

      nextSteps.push(
        'Visit your Grama or Ward Sachivalayam with Aadhaar, AP Rice Card, and house-site patta (if owned) to verify AP Housing sanction.',
        'Check beneficiary status on housing.ap.gov.in.'
      );
      break;
    }

    case 'nsp-scholarships': {
      const isStudent =
        profile.occupation === 'student' ||
        profile.requestedCategories.includes('education') ||
        profile.mentionedSchemeIds.includes('nsp-scholarships');

      if (isStudent) {
        reasonsMatched.push(
          'Open to bonafide school, college, and university students across India.'
        );
      } else if (
        typeof profile.age === 'number' &&
        profile.age > 45 &&
        !profile.requestedCategories.includes('education')
      ) {
        unmetConditions.push(
          'NSP scholarships are primarily for currently enrolled school/college students.'
        );
      }

      if (isModerateOrLowIncome(profile.annualIncomeBracket)) {
        reasonsMatched.push(
          'Family annual income fits within major Central Sector and ministry scholarship ceilings.'
        );
      } else if (profile.annualIncomeBracket === '5_to_8_lakh') {
        reasonsMatched.push(
          'May fit higher-ceiling schemes (up to ₹4.5L–₹8L depending on ministry); confirm exact scheme cap on NSP.'
        );
      } else if (profile.annualIncomeBracket === 'above_8_lakh') {
        unmetConditions.push(
          'Exceeds the typical income ceiling for most need-based NSP scholarships.'
        );
      } else {
        missingInformation.push(
          'Approximate annual family income (required for almost all NSP scholarships).'
        );
      }

      if (profile.hasAadhaar === true) {
        reasonsMatched.push(
          'Student Aadhaar is available for mandatory One-Time Registration (OTR).'
        );
      } else if (profile.hasAadhaar === false) {
        missingInformation.push(
          'Student Aadhaar card is needed for NSP One-Time Registration (OTR).'
        );
      }

      if (unmetConditions.length > 0) {
        status = 'probably_not_eligible';
      } else if (
        isStudent &&
        profile.annualIncomeBracket &&
        profile.annualIncomeBracket !== 'above_8_lakh'
      ) {
        status = 'potentially_eligible';
      } else {
        status = 'more_info_required';
      }

      nextSteps.push(
        'Complete One-Time Registration (OTR) using Aadhaar Face Authentication on scholarships.gov.in.',
        'Verify your college AISHE/UDISE code with your institution scholarship desk.'
      );
      break;
    }

    case 'post-matric-scholarship': {
      const isStudent =
        profile.occupation === 'student' ||
        profile.requestedCategories.includes('education') ||
        profile.mentionedSchemeIds.includes('post-matric-scholarship');

      if (isStudent) {
        reasonsMatched.push(
          'Supports Class 11, 12, diploma, undergraduate, and postgraduate SC/ST/OBC/EBC students.'
        );
      } else if (typeof profile.age === 'number' && profile.age > 45) {
        unmetConditions.push(
          'Post-Matric Scholarships require enrollment in a recognized post-Class 10 course.'
        );
      }

      if (isLowIncome(profile.annualIncomeBracket)) {
        reasonsMatched.push(
          'Family annual income fits within the standard ₹2.5 lakh Post-Matric income ceiling.'
        );
      } else if (
        profile.annualIncomeBracket === '2_5_to_5_lakh' ||
        profile.annualIncomeBracket === '5_to_8_lakh' ||
        profile.annualIncomeBracket === 'above_8_lakh'
      ) {
        unmetConditions.push(
          'Most Central Post-Matric SC/ST/OBC scholarships cap annual parental income at ₹2,50,000.'
        );
      } else {
        missingInformation.push(
          'Approximate annual family income (standard limit is ₹2.5 lakh/year).'
        );
      }

      if (unmetConditions.length > 0) {
        status = 'probably_not_eligible';
      } else if (isStudent && isLowIncome(profile.annualIncomeBracket)) {
        status = 'requires_official_verification';
      } else {
        status = 'more_info_required';
      }

      nextSteps.push(
        'Keep your Caste/Category Certificate, valid Income Certificate, and previous marksheet ready.',
        'Apply via scholarships.gov.in or your State Scholarship Portal (e.g., Jnanabhumi in AP).'
      );
      break;
    }

    case 'ssy': {
      const isGirlParent =
        profile.familySituation === 'girl_child_parent' ||
        profile.mentionedSchemeIds.includes('ssy') ||
        (typeof profile.age === 'number' && profile.age < 10 && profile.gender === 'female');

      if (isGirlParent) {
        reasonsMatched.push(
          'High-interest (8.2% p.a. notified) tax-free savings account for a girl child below age 10.'
        );
      } else {
        missingInformation.push(
          'Whether the account is being opened for a girl child under 10 years of age.'
        );
      }

      if (isGirlParent) {
        status = 'potentially_eligible';
      } else {
        status = 'more_info_required';
      }

      nextSteps.push(
        'Visit any Post Office or authorized bank branch with the girl child’s birth certificate and parent/guardian KYC.',
        'Deposit at least ₹250 per year (up to ₹1.5 lakh/year) to keep the account active.'
      );
      break;
    }

    case 'ap-vidya-deevena':
    case 'ap-vasathi-deevena': {
      const isStudent =
        profile.occupation === 'student' ||
        profile.requestedCategories.includes('education') ||
        profile.mentionedSchemeIds.includes(scheme.id);

      if (isStudent) {
        reasonsMatched.push(
          scheme.id === 'ap-vidya-deevena'
            ? 'Reimburses eligible college tuition fees (RTF) in Andhra Pradesh.'
            : 'Provides annual hostel and mess maintenance support (MTF) for AP college students.'
        );
      }

      if (isLowIncome(profile.annualIncomeBracket)) {
        reasonsMatched.push(
          'Family annual income is within the ₹2,50,000 Andhra Pradesh Jnanabhumi ceiling.'
        );
      } else if (
        profile.annualIncomeBracket === '2_5_to_5_lakh' ||
        profile.annualIncomeBracket === '5_to_8_lakh' ||
        profile.annualIncomeBracket === 'above_8_lakh' ||
        profile.isIncomeTaxPayer === true
      ) {
        unmetConditions.push(
          'AP Post-Matric Scholarship schemes require annual family income below ₹2,50,000 and exclude income-tax payers.'
        );
      } else {
        missingInformation.push(
          'Approximate annual family income (must be below ₹2.5 lakh/year).'
        );
      }

      if (!stateMatches && profile.state) {
        status = 'probably_not_eligible';
      } else if (unmetConditions.length > 0) {
        status = 'probably_not_eligible';
      } else if (stateMatches && isStudent && isLowIncome(profile.annualIncomeBracket)) {
        status = 'requires_official_verification';
      } else {
        status = 'more_info_required';
      }

      nextSteps.push(
        'Check your college enrollment, biometric attendance (75%+), and Jnanabhumi registration at jnanabhumi.ap.gov.in.',
        'Confirm the current payment mode (college-direct vs DBT) with your college scholarship officer.'
      );
      break;
    }

    case 'ap-thalliki-vandanam': {
      const relevant =
        profile.requestedCategories.includes('education') ||
        profile.mentionedSchemeIds.includes('ap-thalliki-vandanam') ||
        profile.occupation === 'student';

      if (relevant) {
        reasonsMatched.push(
          'Provides ₹15,000/year per eligible school-going child (Classes 1–12) to the mother in Andhra Pradesh.'
        );
      }

      if (profile.hasRationCard === true) {
        reasonsMatched.push(
          'AP Rice Card / White Ration Card supports household eligibility verification.'
        );
      } else if (profile.hasRationCard === undefined) {
        missingInformation.push(
          'Whether the family holds an AP Rice Card and has children enrolled in Classes 1–12 with 75%+ attendance.'
        );
      }

      if (profile.isIncomeTaxPayer === true) {
        unmetConditions.push(
          'Income-tax payers are generally excluded under AP household welfare validation rules.'
        );
      }

      if (!stateMatches && profile.state) {
        status = 'probably_not_eligible';
      } else if (unmetConditions.length > 0) {
        status = 'probably_not_eligible';
      } else if (stateMatches && profile.hasRationCard === true) {
        status = 'requires_official_verification';
      } else {
        status = 'more_info_required';
      }

      nextSteps.push(
        'Verify your child’s UDISE school enrollment, 75%+ attendance, and mother’s NPCI Aadhaar-seeded bank account at your school or Grama/Ward Sachivalayam.',
        'Check beneficiary lists on gsws-nbm.ap.gov.in.'
      );
      break;
    }

    case 'pmuy': {
      if (profile.gender === 'female') {
        reasonsMatched.push(
          'PM Ujjwala Yojana issues deposit-free LPG connections in the name of an adult woman (18+).'
        );
      } else if (profile.gender === 'male') {
        missingInformation.push(
          'Connection must be applied for in the name of an adult woman member of the household.'
        );
      }

      if (isLowIncome(profile.annualIncomeBracket)) {
        reasonsMatched.push('Low-income household fits Ujjwala 2.0 priority categories.');
      } else if (
        profile.annualIncomeBracket === '5_to_8_lakh' ||
        profile.annualIncomeBracket === 'above_8_lakh'
      ) {
        unmetConditions.push(
          'Ujjwala 2.0 is targeted at economically disadvantaged households without an existing LPG connection.'
        );
      } else {
        missingInformation.push('Household BPL / Ration Card / priority category status.');
      }

      if (profile.hasRationCard === true) {
        reasonsMatched.push('Ration card serves as household composition proof.');
      }

      if (unmetConditions.length > 0) {
        status = 'probably_not_eligible';
      } else if (
        isLowIncome(profile.annualIncomeBracket) ||
        profile.hasRationCard === true
      ) {
        status = 'potentially_eligible';
      } else {
        status = 'more_info_required';
      }

      nextSteps.push(
        'Apply online at pmuy.gov.in or visit your nearest Indane, Bharatgas, or HP Gas distributor.',
        'Carry adult woman applicant’s Aadhaar, ration card, and Aadhaar-linked bank passbook.'
      );
      break;
    }

    case 'ap-deepam-2': {
      if (profile.hasRationCard === true) {
        reasonsMatched.push(
          'AP Rice Card holders with an active domestic LPG connection qualify for 3 free cylinders per year.'
        );
      } else if (profile.hasRationCard === false) {
        unmetConditions.push(
          'Deepam 2.0 requires an eligible Andhra Pradesh Rice Card (White Ration Card).'
        );
      } else {
        missingInformation.push(
          'Whether your household holds an AP Rice Card and an active domestic LPG connection.'
        );
      }

      if (!stateMatches && profile.state) {
        status = 'probably_not_eligible';
      } else if (unmetConditions.length > 0) {
        status = 'probably_not_eligible';
      } else if (stateMatches && profile.hasRationCard === true) {
        status = 'potentially_eligible';
      } else {
        status = 'more_info_required';
      }

      nextSteps.push(
        'Complete LPG e-KYC and ensure your bank account is NPCI Aadhaar-seeded.',
        'Book your refill through your gas agency; the subsidy is credited back within ~48 hours of delivery.'
      );
      break;
    }

    case 'pm-vishwakarma': {
      const isArtisan =
        profile.occupation === 'artisan' ||
        profile.mentionedSchemeIds.includes('pm-vishwakarma');
      const ageOk = typeof profile.age !== 'number' || profile.age >= 18;

      if (isArtisan) {
        reasonsMatched.push(
          'Designed for traditional artisans and craftspeople across 18 notified trades (carpenter, tailor, blacksmith, potter, weaver, etc.).'
        );
      } else if (
        profile.occupation &&
        profile.occupation !== 'artisan' &&
        profile.occupation !== 'daily_wage'
      ) {
        unmetConditions.push(
          'PM Vishwakarma is specifically for self-employed artisans in 18 traditional family-based trades.'
        );
      } else {
        missingInformation.push(
          'Whether you work in one of the 18 notified traditional artisan trades.'
        );
      }

      if (!ageOk) {
        unmetConditions.push(
          `Minimum age for PM Vishwakarma is 18 years (stated age: ${profile.age}).`
        );
      }

      if (unmetConditions.length > 0) {
        status = 'probably_not_eligible';
      } else if (isArtisan && ageOk) {
        status = 'potentially_eligible';
      } else {
        status = 'more_info_required';
      }

      nextSteps.push(
        'Visit your nearest Common Service Centre (CSC) with Aadhaar, mobile number, and bank passbook to register on pmvishwakarma.gov.in.',
        'Complete Gram Panchayat / ULB verification to unlock training, ₹15,000 toolkit voucher, and 5% collateral-free loan.'
      );
      break;
    }

    case 'pm-svanidhi': {
      const isVendor =
        profile.occupation === 'street_vendor' ||
        profile.mentionedSchemeIds.includes('pm-svanidhi');

      if (isVendor) {
        reasonsMatched.push(
          'Provides collateral-free working capital loans (₹10,000 → ₹20,000 → ₹50,000) with 7% interest subsidy for urban street vendors.'
        );
      } else if (
        profile.occupation &&
        profile.occupation !== 'street_vendor' &&
        profile.occupation !== 'daily_wage'
      ) {
        unmetConditions.push(
          'PM SVANidhi is specifically for urban and peri-urban street vendors / hawkers.'
        );
      } else {
        missingInformation.push(
          'Whether you operate as an urban street vendor with a Certificate of Vending or ULB Letter of Recommendation.'
        );
      }

      if (unmetConditions.length > 0) {
        status = 'probably_not_eligible';
      } else if (isVendor) {
        status = 'potentially_eligible';
      } else {
        status = 'more_info_required';
      }

      nextSteps.push(
        'Apply online on pmsvanidhi.mohua.gov.in or at your nearest CSC with Aadhaar and Vending Certificate / ULB Letter of Recommendation.',
        'Enable UPI QR digital payments to earn up to ₹1,200/year cashback.'
      );
      break;
    }
  }

  // Boost relevance for status and profile alignment
  relevanceScore += STATUS_PRIORITY[status] * 8;
  if (
    profile.familySituation === 'widow' &&
    scheme.category === 'pension' &&
    status !== 'probably_not_eligible'
  ) {
    relevanceScore += 18;
  }
  if (
    typeof profile.age === 'number' &&
    profile.age >= 60 &&
    (scheme.category === 'pension' || scheme.category === 'healthcare') &&
    status !== 'probably_not_eligible'
  ) {
    relevanceScore += 12;
  }
  if (
    profile.familySituation === 'pregnant_or_lactating' &&
    (scheme.id === 'pmmvy' || scheme.id === 'ap-talli-bidda-express')
  ) {
    relevanceScore += 28;
  }
  if (profile.occupation === 'artisan' && scheme.id === 'pm-vishwakarma') {
    relevanceScore += 28;
  }
  if (profile.occupation === 'street_vendor' && scheme.id === 'pm-svanidhi') {
    relevanceScore += 28;
  }

  return {
    scheme,
    status,
    statusLabel: STATUS_LABELS[status],
    reasonsMatched,
    missingInformation,
    unmetConditions,
    nextSteps,
    relevanceScore,
  };
}

export function matchSchemesForProfile(
  profile: CitizenProfile
): EligibilityResult[] {
  const results = ALL_SCHEMES.map((scheme) =>
    evaluateSchemeEligibility(scheme, profile)
  );

  return results.sort((a, b) => {
    if (b.relevanceScore !== a.relevanceScore) {
      return b.relevanceScore - a.relevanceScore;
    }
    return STATUS_PRIORITY[b.status] - STATUS_PRIORITY[a.status];
  });
}

export function getRelevantMatches(profile: CitizenProfile): EligibilityResult[] {
  const all = matchSchemesForProfile(profile);
  const hasExplicitFocus =
    profile.requestedCategories.length > 0 ||
    profile.mentionedSchemeIds.length > 0;

  if (!hasExplicitFocus) {
    return all.filter((r) => r.status !== 'probably_not_eligible').slice(0, 6);
  }

  const focused = all.filter(
    (r) =>
      profile.requestedCategories.includes(r.scheme.category) ||
      profile.mentionedSchemeIds.includes(r.scheme.id)
  );

  return focused.length > 0 ? focused : all.slice(0, 5);
}
