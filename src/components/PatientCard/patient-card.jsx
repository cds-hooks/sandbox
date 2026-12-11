import React from 'react';
import PropTypes from 'prop-types';
import { connect } from 'react-redux';
import moment from 'moment';
import styles from './patient-card.css';

export const defaultName = 'Missing Name';
export const defaultId = 'Missing Patient ID';
export const defaultDob = 'Missing DOB';

const propTypes = {
  /**
   * The Patient in context, as stored by the patient reducer
   */
  patient: PropTypes.object.isRequired,
};

function initials(name) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('');
}

/**
 * Patient summary shown in the left rail of the mock EHR: name, demographics and active conditions
 */
export function PatientCard({ patient }) {
  const name = patient.name || defaultName;
  const pid = patient.id || defaultId;
  const dob = patient.birthDate || defaultDob;
  const gender = patient.patientResource && patient.patientResource.gender;
  const age = patient.birthDate ? moment().diff(moment(patient.birthDate, 'YYYY-MM-DD'), 'years') : null;
  const conditions = (patient.conditionsResources || [])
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
        <h3 className={styles['section-title']}>Conditions</h3>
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
});

export default connect(mapStateToProps)(PatientCard);
