import React from 'react';
import { render, screen } from '@testing-library/react';

const mockRetrieve = jest.fn();
jest.mock('../../../src/retrieve-data-helpers/patient-chart-retrieval', () => ({
  __esModule: true,
  default: (...args) => mockRetrieve(...args),
}));

import { PatientChart } from '../../../src/components/PatientChart/patient-chart';
import { PatientCard } from '../../../src/components/PatientCard/patient-card';

describe('PatientChart component', () => {
  beforeEach(() => mockRetrieve.mockReset());

  it('renders vitals, medications, encounters and results for the patient', async () => {
    mockRetrieve.mockResolvedValue({
      vitals: [
        { key: 'bp', label: 'Blood pressure', value: '128/82 mmHg', date: '2020-07-10' },
        { key: 'hr', label: 'Heart rate', value: '', date: '' },
      ],
      labs: [{ id: 'l', label: 'Potassium', value: '5.9 mmol/L', flag: 'High', date: '2020-07-10' }],
      medications: [{ id: 'm', label: 'Lisinopril 10 MG', dosage: '', date: '2019-03-01' }],
      encounters: [],
      allergies: [],
    });
    render(<PatientChart fhirServer="http://fhir.test" patientId="p1" />);

    expect(await screen.findByText('128/82')).toBeInTheDocument();
    expect(screen.getByText('mmHg')).toBeInTheDocument();
    expect(mockRetrieve).toHaveBeenCalledWith('http://fhir.test', 'p1', undefined);
    expect(screen.queryByText('Heart rate')).not.toBeInTheDocument();
    expect(screen.getByText('10 Jul 2020', { selector: 'span' })).toBeInTheDocument();
    expect(screen.getByText('Lisinopril 10 MG')).toBeInTheDocument();
    expect(screen.getByText('since 1 Mar 2019')).toBeInTheDocument();
    expect(screen.getByText('No encounters')).toBeInTheDocument();
    expect(screen.getByText('High')).toBeInTheDocument();
  });

  it('says when a section is not available from the server', async () => {
    mockRetrieve.mockResolvedValue({
      vitals: [], labs: null, medications: null, encounters: null, allergies: null,
    });
    render(<PatientChart fhirServer="http://fhir.test" patientId="p1" />);
    expect(await screen.findAllByText('Not available from this FHIR server')).toHaveLength(3);
  });

  it('does not fetch without a patient', () => {
    render(<PatientChart fhirServer="http://fhir.test" />);
    expect(mockRetrieve).not.toHaveBeenCalled();
    expect(screen.getAllByText('Loading…')).toHaveLength(3);
  });

  it('shows allergies and only active problems in the patient card', async () => {
    mockRetrieve.mockResolvedValue({
      allergies: [{ id: 'a', label: 'Penicillin', criticality: 'high' }],
    });
    const status = (code) => ({ coding: [{ code }] });
    render(<PatientCard
      fhirServer="http://fhir.test"
      patient={{
        id: 'p1',
        name: 'Ann Lee',
        conditionsResources: [
          { resource: { clinicalStatus: status('active'), code: { text: 'Asthma', coding: [{ code: '1' }] } } },
          { resource: { clinicalStatus: status('resolved'), code: { text: 'Bronchitis', coding: [{ code: '2' }] } } },
        ],
      }}
    />);
    expect(await screen.findByText('Penicillin')).toBeInTheDocument();
    expect(screen.getByText('high risk')).toBeInTheDocument();
    expect(screen.getByText('Asthma')).toBeInTheDocument();
    expect(screen.queryByText('Bronchitis')).not.toBeInTheDocument();
  });

  it('shows no known allergies when the server has none', async () => {
    mockRetrieve.mockResolvedValue({ allergies: [] });
    render(<PatientCard fhirServer="http://fhir.test" patient={{ id: 'p1' }} />);
    expect(await screen.findByText('No known allergies')).toBeInTheDocument();
  });
});
