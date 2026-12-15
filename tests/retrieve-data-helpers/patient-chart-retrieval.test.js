import MockAdapter from 'axios-mock-adapter';
import axios from 'axios';
import retrievePatientChart, {
  summarizeVitals, summarizeLabs, summarizeMedications, summarizeEncounters, summarizeAllergies,
} from '../../src/retrieve-data-helpers/patient-chart-retrieval';

const bundle = (...resources) => ({ resourceType: 'Bundle', entry: resources.map((resource) => ({ resource })) });
const coded = (code, display) => ({ coding: [{ system: 'http://loinc.org', code, display }] });

describe('patient chart summaries', () => {
  it('picks the latest reading for each vital sign and formats blood pressure and units', () => {
    const vitals = summarizeVitals(bundle(
      {
        code: coded('85354-9', 'Blood pressure panel'),
        effectiveDateTime: '2020-07-10',
        component: [
          { code: coded('8480-6'), valueQuantity: { value: 128.4 } },
          { code: coded('8462-4'), valueQuantity: { value: 82.2 } },
        ],
      },
      { code: coded('8310-5'), effectiveDateTime: '2020-07-10', valueQuantity: { value: 37.25, unit: 'Cel' } },
      { code: coded('8310-5'), effectiveDateTime: '2019-01-01', valueQuantity: { value: 39, unit: 'Cel' } },
    ));
    const byKey = Object.fromEntries(vitals.map((vital) => [vital.key, vital]));
    expect(byKey.bp.value).toBe('128/82 mmHg');
    expect(byKey.temp).toMatchObject({ value: '37.3 °C', date: '2020-07-10' });
    expect(byKey.hr.value).toBe('');
  });

  it('keeps only the newest result per lab code, up to the limit', () => {
    const labs = summarizeLabs(bundle(
      { id: 'a', code: coded('2823-3', 'Potassium'), valueQuantity: { value: 5.9, unit: 'mmol/L' }, interpretation: [{ text: 'High' }] },
      { id: 'b', code: coded('2823-3', 'Potassium'), valueQuantity: { value: 4.1, unit: 'mmol/L' } },
      { id: 'c', code: coded('2345-7', 'Glucose'), valueQuantity: { value: 112.21, unit: 'mg/dL' } },
      { id: 'd', code: coded('2093-3', 'Cholesterol'), valueString: 'pending' },
    ), 2);
    expect(labs).toEqual([
      expect.objectContaining({ id: 'a', value: '5.9 mmol/L', flag: 'High' }),
      expect.objectContaining({ id: 'c', value: '112.2 mg/dL' }),
    ]);
  });

  it('sorts medications newest first and falls back to the reference display', () => {
    const meds = summarizeMedications(bundle(
      { resourceType: 'MedicationRequest', id: 'old', authoredOn: '2016-01-01', medicationCodeableConcept: { text: 'Metformin' } },
      {
        resourceType: 'MedicationRequest', id: 'new', authoredOn: '2020-01-01', medicationReference: { display: 'Lisinopril' }, dosageInstruction: [{ text: '10 mg daily' }],
      },
      { resourceType: 'OperationOutcome' },
    ));
    expect(meds.map((m) => m.label)).toEqual(['Lisinopril', 'Metformin']);
    expect(meds[0].dosage).toBe('10 mg daily');
  });

  it('summarizes encounters and allergies', () => {
    expect(summarizeEncounters(bundle({
      id: 'e1', type: [{ text: 'Check up' }], reasonCode: [coded('1', 'Hypertension')], period: { start: '2020-07-10' },
    }))).toEqual([{
      id: 'e1', label: 'Check up', reason: 'Hypertension', date: '2020-07-10',
    }]);
    expect(summarizeAllergies(bundle({
      resourceType: 'AllergyIntolerance', id: 'al', code: { text: 'Penicillin' }, criticality: 'high',
    }))).toEqual([{ id: 'al', label: 'Penicillin', criticality: 'high' }]);
    expect(summarizeAllergies({ resourceType: 'Bundle' })).toEqual([]);
  });
});

describe('retrievePatientChart', () => {
  let mockAxios;
  beforeEach(() => { mockAxios = new MockAdapter(axios); });
  afterEach(() => mockAxios.restore());

  it('loads every section, sends the access token, and marks failed sections as null', async () => {
    const server = 'http://fhir.test/r4';
    mockAxios.onGet(/Observation\?patient=p1&category=vital-signs/).reply(200, bundle());
    mockAxios.onGet(/Observation\?patient=p1&category=laboratory/).reply(200, bundle());
    mockAxios.onGet(/MedicationRequest/).reply((config) => [200, bundle({
      resourceType: 'MedicationRequest', id: 'm', medicationCodeableConcept: { text: config.headers.Authorization },
    })]);
    mockAxios.onGet(/Encounter/).reply(200, bundle());
    mockAxios.onGet(/AllergyIntolerance/).reply(500);

    const chart = await retrievePatientChart(server, 'p1', { access_token: 'tok' });
    expect(chart.medications[0].label).toBe('Bearer tok');
    expect(chart.allergies).toBeNull();
    expect(chart.encounters).toEqual([]);
    expect(await retrievePatientChart(server, 'p1')).toBe(chart);
    expect(mockAxios.history.get).toHaveLength(5);
  });
});
