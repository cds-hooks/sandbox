import React from 'react';
import { render, screen } from '@testing-library/react';

import * as pc from '../../../src/components/PatientCard/patient-card';

describe('PatientCard component', () => {
  const patient = {
    id: '123',
    name: 'Morris Smith',
    birthDate: '1980-06-15',
    patientResource: { gender: 'male' },
    conditionsResources: [
      { resource: { code: { text: 'Hypertension', coding: [{ code: '38341003' }] } } },
      { resource: { code: { coding: [{ code: '44054006', display: 'Diabetes' }] } } },
    ],
  };

  it('shows defaults when no patient is in context', () => {
    const { container } = render(<pc.PatientCard patient={{}} />);
    expect(container.textContent).toContain(pc.defaultName);
    expect(container.textContent).toContain(pc.defaultId);
    expect(container.textContent).toContain(pc.defaultDob);
    expect(container.textContent).toContain('No entries');
  });

  it('shows the name, demographics and conditions of the patient', () => {
    render(<pc.PatientCard patient={patient} />);
    expect(screen.getByRole('heading', { name: 'Morris Smith' })).toBeInTheDocument();
    expect(screen.getByText('123')).toBeInTheDocument();
    expect(screen.getByText('1980-06-15')).toBeInTheDocument();
    expect(screen.getByText('male')).toBeInTheDocument();
    expect(screen.getByText(/^\d+ years$/)).toBeInTheDocument();
    expect(screen.getByText('MS')).toBeInTheDocument();
    expect(screen.getByText('Hypertension')).toBeInTheDocument();
    expect(screen.getByText('Diabetes')).toBeInTheDocument();
  });
});
