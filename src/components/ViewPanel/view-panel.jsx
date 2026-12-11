import React from 'react';
import PropTypes from 'prop-types';
import styles from './view-panel.css';

const propTypes = {
  title: PropTypes.string.isRequired,
  children: PropTypes.node,
};

/**
 * White content panel with a heading, used as the frame of each mock-EHR hook view
 */
export default function ViewPanel({ title, children }) {
  return (
    <section className={styles.panel}>
      <h1 className={styles.title}>{title}</h1>
      {children}
    </section>
  );
}

ViewPanel.propTypes = propTypes;
