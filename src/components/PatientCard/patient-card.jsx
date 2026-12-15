import React from 'react';
import PropTypes from 'prop-types';
import { connect } from 'react-redux';
import moment from 'moment';
import usePatientChart from '../PatientChart/use-patient-chart';
import styles from './patient-card.css';

export const defaultName = 'Missing Name';
export const defaultId = 'Missing Patient ID';
export const defaultDob = 'Missing DOB';

const propTypes = {
  /**
   * The Patient in context, as stored by the patient reducer
   */
  patient: PropTypes.object.isRequired,
  fhirServer: PropTypes.string,
  accessToken: PropTypes.object,
};

function isActive(condition) {
  const status = condition.clinicalStatus;
  if (!status) {return true;}
  const code = typeof status === 'string' ? status : ((status.coding || [])[0] || {}).code;
  return !code || ['active', 'recurrence', 'relapse'].includes(code);
}

function initials(name) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('');
}

/**
 * Patient summary shown in the left rail of the mock EHR: name, demographics and active conditions
 */
export function PatientCard({ patient, fhirServer, accessToken }) {
  const chart = usePatientChart(fhirServer, patient.id, accessToken);
  const allergies = chart ? chart.allergies : undefined;
  const name = patient.name || defaultName;
  const pid = patient.id || defaultId;
  const dob = patient.birthDate || defaultDob;
  const gender = patient.patientResource && patient.patientResource.gender;
  const age = patient.birthDate ? moment().diff(moment(patient.birthDate, 'YYYY-MM-DD'), 'years') : null;
  const conditions = (patient.conditionsResources || [])
    .filter(({ resource }) => resource && resource.code && resource.code.coding && isActive(resource))
    .map(({ resource }) => ({
      code: resource.code.coding[0].code,
      label: resource.code.text || resource.code.coding[0].display,
    }))
    .filter((condition) => condition.label);

  return (
    <section className={styles['patient-card']} aria-label="Patient in context">
      <div className={styles.identity}>
        <div className={styles.avatar} aria-hidden="true">{patient.name ? initials(patient.name) : '?'}</div>
        <div className={styles.demographics}>
          <div className={styles.pills}>
            {age !== null && Number.isFinite(age) && <span className={styles['pill-age']}>{`${age} years`}</span>}
            {gender && <span className={styles['pill-gender']}>{gender}</span>}
          </div>
          <dl className={styles.facts}>
            <dt>ID</dt>
            <dd title={pid}>{pid}</dd>
            <dt>Born</dt>
            <dd>{dob}</dd>
          </dl>
        </div>
      </div>
      <h2 className={styles.name}>{name}</h2>
      <div className={styles.section}>
        <h3 className={styles['section-title']}>Allergies</h3>
        {allergies === undefined && <p className={styles['section-empty']}>Loading…</p>}
        {allergies === null && <p className={styles['section-empty']}>Not available</p>}
        {allergies && !allergies.length && <span className={styles['pill-nka']}>No known allergies</span>}
        {allergies && allergies.length > 0 && (
          <ul className={styles['section-list']}>
            {allergies.map((allergy) => (
              <li key={allergy.id} className={styles.allergy}>
                {allergy.label}
                {allergy.criticality === 'high' && <span className={styles['pill-critical']}>high risk</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className={styles.section}>
        <h3 className={styles['section-title']}>Active problems</h3>
        {conditions.length ? (
          <ul className={styles['section-list']}>
            {conditions.map((condition) => <li key={condition.code}>{condition.label}</li>)}
          </ul>
        ) : (
          <p className={styles['section-empty']}>No entries</p>
        )}
      </div>
    </section>
  );
}

PatientCard.propTypes = propTypes;

const mapStateToProps = (store) => ({
  patient: store.patientState.currentPatient,
  fhirServer: store.fhirServerState.currentFhirServer,
  accessToken: store.fhirServerState.accessToken,
});

export default connect(mapStateToProps)(PatientCard);
