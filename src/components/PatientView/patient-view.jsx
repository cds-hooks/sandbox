import React from 'react';
import PropTypes from 'prop-types';
import { connect } from 'react-redux';
import cx from 'classnames';

import CardList from '../CardList/card-list';
import ViewPanel from '../ViewPanel/view-panel';
import PatientChart from '../PatientChart/patient-chart';
import styles from './patient-view.css';
import cdsExecution from '../../middleware/cds-execution';

const propTypes = {
  /**
   * Flag to determine if the CDS Developer Panel is displayed or not
   */
  isContextVisible: PropTypes.bool.isRequired,
};

cdsExecution.registerTriggerHandler('face-sheet/patient-view', {
  needExplicitTrigger: false,
  onSystemActions: () => { },
  onMessage: () => { },
  generateContext: () => ({ }), // no special context
});

/**
 * Left-hand side on the mock-EHR view that displays the cards and relevant UI for the patient-view hook
 */
export const PatientView = (props) => {
  const isHalfView = props.isContextVisible ? styles['half-view'] : '';

  return (
    <div className={cx(styles['patient-view'], isHalfView)}>
      <ViewPanel title="Patient View">
        <CardList
          takeSuggestion={() => { }}
        />
        <PatientChart />
      </ViewPanel>
    </div>
  );
};

PatientView.propTypes = propTypes;

const mapStateToProps = (state) => ({
  isContextVisible: state.hookState.isContextVisible,
});

export default connect(mapStateToProps)(PatientView);
