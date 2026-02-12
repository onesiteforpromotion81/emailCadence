'use client';

import { useState } from 'react';
import type { Cadence } from '@emailcadence/shared';
import { validateStepsJson } from '../lib/validateSteps';
import { api } from '../lib/api';

function getErrorMessage(err: unknown): string {
  if (err && typeof err === 'object' && 'message' in err && typeof (err as Error).message === 'string') {
    return (err as Error).message;
  }
  return String(err);
}

interface CadenceManagerProps {
  cadences: Cadence[];
  loading?: boolean;
  onCadenceCreated: () => void;
  onCadenceUpdated: () => void;
  onCadenceDeleted?: () => void;
}

export default function CadenceManager({
  cadences,
  loading = false,
  onCadenceCreated,
  onCadenceUpdated,
  onCadenceDeleted,
}: CadenceManagerProps) {
  const [name, setName] = useState('');
  const [stepsJson, setStepsJson] = useState('');
  const [error, setError] = useState('');

  const handleCreate = async () => {
    try {
      setError('');
      const steps = validateStepsJson(stepsJson);
      await api.cadences.create({ name, steps });
      onCadenceCreated();
      setName('');
      setStepsJson('');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleUpdate = async (cadenceId: string) => {
    try {
      const newSteps = prompt('Enter new steps JSON:');
      if (!newSteps) return;
      const steps = validateStepsJson(newSteps);
      await api.cadences.update(cadenceId, { steps });
      onCadenceUpdated();
    } catch (err) {
      alert(`Error: ${getErrorMessage(err)}`);
    }
  };

  const handleDelete = async (cadenceId: string, cadenceName: string) => {
    if (!confirm(`Delete cadence "${cadenceName}"? This cannot be undone.`)) return;
    try {
      await api.cadences.delete(cadenceId);
      onCadenceDeleted?.();
    } catch (err: unknown) {
      const e = err as Error & { status?: number; response?: { message?: string } };
      const msg = e.status === 404 ? 'Cadence not found' : e.response?.message ?? e.message;
      alert(`Error: ${msg}`);
    }
  };

  const exampleSteps = [
    { id: '1', type: 'SEND_EMAIL', subject: 'Welcome to our service!', body: 'Hi there, welcome to our platform!' },
    { id: '2', type: 'WAIT', seconds: 10 },
    { id: '3', type: 'SEND_EMAIL', subject: 'Getting started guide', body: "Here's how to get the most out of our service..." },
  ];

  return (
    <div className="space-y-8">
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-xl font-semibold mb-4">Create New Cadence</h2>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-red-700">
            {error}
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Cadence Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
              placeholder="Welcome Flow"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-sm font-medium text-gray-700">Steps (JSON format)</label>
              <button
                type="button"
                onClick={() => setStepsJson(JSON.stringify(exampleSteps, null, 2))}
                className="text-sm text-blue-600 hover:text-blue-800 underline"
              >
                Use example
              </button>
            </div>
            <textarea
              value={stepsJson}
              onChange={(e) => setStepsJson(e.target.value)}
              className="w-full h-48 px-3 py-2 border border-gray-300 rounded-md font-mono text-sm"
              placeholder='[{"id": "1", "type": "SEND_EMAIL", "subject": "...", "body": "..."}, ...]'
            />
            <p className="mt-1 text-sm text-gray-500">
              Each step needs <code className="bg-gray-100 px-1 rounded">id</code> (string) and{' '}
              <code className="bg-gray-100 px-1 rounded">type</code> (
              <code className="bg-gray-100 px-1 rounded">SEND_EMAIL</code> or{' '}
              <code className="bg-gray-100 px-1 rounded">WAIT</code>). SEND_EMAIL also needs{' '}
              <code className="bg-gray-100 px-1 rounded">subject</code> and{' '}
              <code className="bg-gray-100 px-1 rounded">body</code>; WAIT needs{' '}
              <code className="bg-gray-100 px-1 rounded">seconds</code> (number).
            </p>
          </div>

          <button
            onClick={handleCreate}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Create Cadence
          </button>
        </div>
      </div>

      <div>
        <h2 className="text-xl font-semibold mb-4">Existing Cadences</h2>

        {loading ? (
          <p className="text-gray-500">Loading cadences…</p>
        ) : cadences.length === 0 ? (
          <p className="text-gray-500">No cadences created yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {cadences.map((cadence) => (
              <div key={cadence.id} className="bg-white p-4 rounded-lg shadow">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-medium">{cadence.name}</h3>
                  <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">
                    v{cadence.version}
                  </span>
                </div>

                <div className="text-sm text-gray-600 mb-3">
                  <p>Steps: {cadence.steps.length}</p>
                  <p>Created: {new Date(cadence.createdAt).toLocaleDateString()}</p>
                </div>

                <div className="space-y-2">
                  <button
                    onClick={() => handleUpdate(cadence.id)}
                    className="w-full px-3 py-1 text-sm bg-yellow-100 text-yellow-800 rounded hover:bg-yellow-200"
                  >
                    Update Steps
                  </button>
                  <button
                    onClick={() => handleDelete(cadence.id, cadence.name)}
                    className="w-full px-3 py-1 text-sm bg-red-100 text-red-800 rounded hover:bg-red-200"
                  >
                    Delete
                  </button>
                </div>

                <div className="mt-4 pt-3 border-t">
                  <details>
                    <summary className="text-sm text-gray-500 cursor-pointer">
                      View Steps ({cadence.steps.length})
                    </summary>
                    <pre className="mt-2 p-2 bg-gray-50 rounded text-xs overflow-auto">
                      {JSON.stringify(cadence.steps, null, 2)}
                    </pre>
                  </details>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
