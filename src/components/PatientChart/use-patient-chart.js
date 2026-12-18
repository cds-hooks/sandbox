import { useEffect, useState } from 'react';
import retrievePatientChart from '../../retrieve-data-helpers/patient-chart-retrieval';

export default function usePatientChart(fhirServer, patientId, accessToken) {
  const [chart, setChart] = useState(null);
  useEffect(() => {
    let current = true;
    setChart(null);
    if (fhirServer && patientId) {
      retrievePatientChart(fhirServer, patientId, accessToken).then((result) => {
        if (current) {setChart(result);}
      });
    }
    return () => { current = false; };
  }, [fhirServer, patientId, accessToken]);
  return chart;
}
