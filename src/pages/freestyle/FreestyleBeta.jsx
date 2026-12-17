import React from 'react';
import {Link, Navigate} from 'react-router-dom';
import {isAdminUser} from '../../lib/userRole';
import footprintPrototype from './footprintPrototype.json';

export default function FreestyleBeta() {
  if (!isAdminUser()) return <Navigate to="/quote" replace />;
  return <main>
    <div style={{padding: '12px 24px'}}><Link to="/quote">Back to Home</Link></div>
    <iframe
      title="Freestyle beta footprint designer"
      sandbox="allow-scripts"
      srcDoc={footprintPrototype}
      style={{display: 'block', width: '100%', height: 'calc(100vh - 52px)', border: 0}}
    />
  </main>;
}
