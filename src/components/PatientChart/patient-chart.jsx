import React from 'react';
import PropTypes from 'prop-types';
import { connect } from 'react-redux';
import moment from 'moment';
import usePatientChart from './use-patient-chart';
import styles from './patient-chart.css';

const propTypes = {
  fhirServer: PropTypes.string,
  patientId: PropTypes.string,
  accessToken: PropTypes.object,
};

const PLACEHOLDER_VITALS = ['Blood pressure', 'Heart rate', 'Temperature', 'Weight', 'BMI']
  .map((label) => ({ key: label, label }));

function VitalValue({ value }) {
  if (!value) {return <span className={styles['vital-value']}>-</span>;}
  const [number, ...unit] = value.split(' ');
  return (
    <span className={styles['vital-value']}>
      {number}
      {unit.length > 0 && <span className={styles['vital-unit']}>{unit.join(' ')}</span>}
    </span>
  );
}

VitalValue.propTypes = { value: PropTypes.string };

export function formatDate(date) {
  return date ? moment(date).format('D MMM YYYY') : '';
}

function Section({
  title, items, empty, wide, children,
}) {
  let body = children;
  if (items === undefined) {body = <p className={styles.empty}>Loading…</p>;}
  else if (items === null) {body = <p className={styles.empty}>Not available from this FHIR server</p>;}
  else if (!items.length) {body = <p className={styles.empty}>{empty}</p>;}
  return (
    <section className={wide ? `${styles.section} ${styles['section-wide']}` : styles.section}>
      <h2 className={styles['section-title']}>{title}</h2>
      {body}
    </section>
  );
}

Section.propTypes = {
  title: PropTypes.string.isRequired,
  items: PropTypes.array,
  empty: PropTypes.string.isRequired,
  wide: PropTypes.bool,
  children: PropTypes.node,
};

/**
 * Read-only chart summary for the patient in context, so the mock EHR looks like a chart a clinician would recognise
 */
export function PatientChart({ fhirServer, patientId, accessToken }) {
  const chart = usePatientChart(fhirServer, patientId, accessToken);
  const pick = (key) => (chart ? chart[key] : undefined);
  const vitals = pick('vitals');
  const labs = pick('labs');
  const medications = pick('medications');
  const encounters = pick('encounters');

  return (
    <div className={styles.chart} aria-label="Patient chart">
      <ul className={styles.vitals} aria-label="Latest vital signs">
        {(vitals ? vitals.filter((vital) => vital.value) : PLACEHOLDER_VITALS)
          .map((vital) => (
            <li key={vital.key} className={styles.vital}>
              <span className={styles['vital-label']}>{vital.label}</span>
              <VitalValue value={vital.value} />
              <span className={styles['vital-date']}>{formatDate(vital.date)}</span>
            </li>
          ))}
      </ul>

      <div className={styles.grid}>
        <Section title="Active medications" items={medications} empty="No active medications">
          <ul className={styles.rows}>
            {(medications || []).map((med) => (
              <li key={med.id} className={styles.row}>
                <span className={styles['row-main']}>
                  {med.label}
                  {med.dosage && <span className={styles['row-sub']}>{med.dosage}</span>}
                </span>
                <span className={styles['row-meta']}>{med.date && `since ${formatDate(med.date)}`}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Recent encounters" items={encounters} empty="No encounters">
          <ul className={styles.rows}>
            {(encounters || []).map((encounter) => (
              <li key={encounter.id} className={styles.row}>
                <span className={styles['row-main']}>
                  {encounter.label}
                  {encounter.reason && <span className={styles['row-sub']}>{encounter.reason}</span>}
                </span>
                <span className={styles['row-meta']}>{formatDate(encounter.date)}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Latest results" items={labs} empty="No laboratory results" wide>
          <table className={styles.labs}>
            <tbody>
              {(labs || []).map((lab) => (
                <tr key={lab.id}>
                  <th scope="row">{lab.label}</th>
                  <td className={styles['lab-value']}>
                    {lab.value}
                    {lab.flag && <span className={styles['lab-flag']}>{lab.flag}</span>}
                  </td>
                  <td className={styles['row-meta']}>{formatDate(lab.date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>
      </div>
    </div>
  );
}

PatientChart.propTypes = propTypes;

const mapStateToProps = (store) => ({
  fhirServer: store.fhirServerState.currentFhirServer,
  accessToken: store.fhirServerState.accessToken,
  patientId: store.patientState.currentPatient.id,
});

export default connect(mapStateToProps)(PatientChart);
