import axios from 'axios';

const VITALS = [
  { key: 'bp', label: 'Blood pressure', codes: ['85354-9', '55284-4'] },
  { key: 'hr', label: 'Heart rate', codes: ['8867-4'] },
  { key: 'temp', label: 'Temperature', codes: ['8310-5', '8331-1'] },
  { key: 'weight', label: 'Weight', codes: ['29463-7'] },
  { key: 'bmi', label: 'BMI', codes: ['39156-5'] },
];

const UNITS = {
  Cel: '°C', '[degF]': '°F', 'kg/m2': 'kg/m²', '/min': 'bpm', 'mL/min/{1.73_m2}': 'mL/min/1.73 m²',
};

const cache = new Map();

function entries(bundle) {
  return ((bundle && bundle.entry) || []).map((entry) => entry.resource).filter(Boolean);
}

function conceptText(concept) {
  if (!concept) {return '';}
  return concept.text || (concept.coding || []).map((coding) => coding.display).find(Boolean) || '';
}

function codesOf(concept) {
  return ((concept && concept.coding) || []).map((coding) => coding.code);
}

function round(value) {
  return Math.round(value * 10) / 10;
}

function quantity(q) {
  if (!q || typeof q.value !== 'number') {return '';}
  const unit = UNITS[q.unit || q.code] || q.unit || '';
  return unit ? `${round(q.value)} ${unit}` : `${round(q.value)}`;
}

function componentValue(observation, code) {
  const match = (observation.component || []).find((c) => codesOf(c.code).includes(code));
  return match && match.valueQuantity ? Math.round(match.valueQuantity.value) : null;
}

function observationValue(observation) {
  if (observation.valueQuantity) {return quantity(observation.valueQuantity);}
  if (observation.valueCodeableConcept) {return conceptText(observation.valueCodeableConcept);}
  if (typeof observation.valueString === 'string') {return observation.valueString;}
  return '';
}

export function summarizeVitals(bundle) {
  const observations = entries(bundle);
  return VITALS.map(({ key, label, codes }) => {
    const latest = observations.find((o) => codesOf(o.code).some((code) => codes.includes(code)));
    if (!latest) {return { key, label, value: '', date: '' };}
    let value = observationValue(latest);
    if (key === 'bp') {
      const systolic = componentValue(latest, '8480-6');
      const diastolic = componentValue(latest, '8462-4');
      value = systolic !== null && diastolic !== null ? `${systolic}/${diastolic} mmHg` : '';
    }
    return {
      key, label, value, date: latest.effectiveDateTime || '',
    };
  });
}

export function summarizeLabs(bundle, limit = 8) {
  const seen = new Set();
  return entries(bundle)
    .filter((o) => {
      const code = codesOf(o.code)[0] || conceptText(o.code);
      if (seen.has(code)) {return false;}
      seen.add(code);
      return true;
    })
    .slice(0, limit)
    .map((o) => ({
      id: o.id,
      label: conceptText(o.code),
      value: observationValue(o),
      flag: conceptText((o.interpretation || [])[0]),
      date: o.effectiveDateTime || o.issued || '',
    }));
}

export function summarizeMedications(bundle) {
  return entries(bundle)
    .filter((m) => m.resourceType === 'MedicationRequest')
    .map((m) => ({
      id: m.id,
      label: conceptText(m.medicationCodeableConcept)
        || (m.medicationReference && m.medicationReference.display) || 'Unnamed medication',
      dosage: ((m.dosageInstruction || [])[0] || {}).text || '',
      date: m.authoredOn || '',
    }))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function summarizeEncounters(bundle) {
  return entries(bundle).map((e) => ({
    id: e.id,
    label: conceptText((e.type || [])[0]) || conceptText({ coding: e.class ? [e.class] : [] }) || 'Encounter',
    reason: conceptText((e.reasonCode || [])[0]),
    date: (e.period && e.period.start) || '',
  }));
}

export function summarizeAllergies(bundle) {
  return entries(bundle)
    .filter((a) => a.resourceType === 'AllergyIntolerance')
    .map((a) => ({
      id: a.id,
      label: conceptText(a.code) || 'Unnamed allergy',
      criticality: a.criticality || '',
    }));
}

/**
 * Fetch the chart summary shown in the mock EHR (vitals, labs, medications, encounters, allergies) for a patient.
 * Display only: none of this is sent to CDS services. Results are cached per server and patient, and each section
 * resolves to null if its query fails, so one unsupported search does not blank the whole chart.
 */
function retrievePatientChart(fhirServer, patientId, accessToken) {
  const key = `${fhirServer}|${patientId}`;
  if (cache.has(key)) {return cache.get(key);}

  const headers = { Accept: 'application/fhir+json' };
  if (accessToken && accessToken.access_token) {
    headers.Authorization = `Bearer ${accessToken.access_token}`;
  }
  const search = (query, summarize) => axios({ method: 'get', url: `${fhirServer}/${query}`, headers })
    .then((result) => summarize(result.data))
    .catch(() => null);
  const patient = encodeURIComponent(patientId);

  const promise = Promise.all([
    search(`Observation?patient=${patient}&category=vital-signs&_sort=-date&_count=50`, summarizeVitals),
    search(`Observation?patient=${patient}&category=laboratory&_sort=-date&_count=40`, summarizeLabs),
    search(`MedicationRequest?patient=${patient}&status=active&_count=50`, summarizeMedications),
    search(`Encounter?patient=${patient}&_sort=-date&_count=5`, summarizeEncounters),
    search(`AllergyIntolerance?patient=${patient}`, summarizeAllergies),
  ]).then(([vitals, labs, medications, encounters, allergies]) => ({
    vitals, labs, medications, encounters, allergies,
  }));
  cache.set(key, promise);
  return promise;
}

export default retrievePatientChart;
