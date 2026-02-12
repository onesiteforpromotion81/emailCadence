'use client';

import { useState } from 'react';
import CadenceManager from '../components/CadenceManager';
import EnrollmentManager from '../components/EnrollmentManager';
import { useCadences } from '../hooks/useCadences';

export default function Home() {
  const { cadences, loading, error, refetch } = useCadences();
  const [activeTab, setActiveTab] = useState<'cadences' | 'enrollments'>('cadences');

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        <header className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Email Cadence Manager</h1>
          <p className="text-gray-600 mt-2">
            Create email cadences and manage enrollments with Temporal.io workflows
          </p>
        </header>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-red-700">
            Failed to load cadences: {error.message}
          </div>
        )}

        <div className="mb-8">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              <button
                onClick={() => setActiveTab('cadences')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'cadences'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Cadences
              </button>
              <button
                onClick={() => setActiveTab('enrollments')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'enrollments'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Enrollments
              </button>
            </nav>
          </div>
        </div>

        {activeTab === 'cadences' ? (
          <CadenceManager
            cadences={cadences}
            loading={loading}
            onCadenceCreated={refetch}
            onCadenceUpdated={refetch}
            onCadenceDeleted={refetch}
          />
        ) : (
          <EnrollmentManager cadences={cadences} />
        )}
      </div>
    </div>
  );
}
