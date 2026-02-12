'use client';

import { useState, useEffect, useRef } from 'react';
import type { Cadence, EnrollmentState } from '@emailcadence/shared';
import { isValidEmail } from '../lib/email';
import { validateStepsJson } from '../lib/validateSteps';
import { api } from '../lib/api';

function getErrorMessage(err: unknown): string {
  if (err && typeof err === 'object' && 'message' in err && typeof (err as Error).message === 'string') {
    return (err as Error).message;
  }
  return String(err);
}

interface EnrollmentManagerProps {
  cadences: Cadence[];
}

type EnrollmentSummary = { id: string; cadenceId: string; contactEmail: string; status: string };

export default function EnrollmentManager({ cadences }: EnrollmentManagerProps) {
  const [cadenceId, setCadenceId] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactEmailError, setContactEmailError] = useState('');
  const [enrollments, setEnrollments] = useState<EnrollmentSummary[]>([]);
  const [pollingIntervals, setPollingIntervals] = useState<Record<string, ReturnType<typeof setInterval>>>({});
  const pollingIntervalsRef = useRef<Record<string, ReturnType<typeof setInterval>>>({});
  const [enrollmentStates, setEnrollmentStates] = useState<Record<string, EnrollmentState>>({});
  const [updateJson, setUpdateJson] = useState('');

  const fetchEnrollments = async () => {
    try {
      const data = await api.enrollments.list();
      setEnrollments(data);
    } catch (error) {
      console.error('Failed to fetch enrollments:', error);
    }
  };

  useEffect(() => {
    fetchEnrollments();
    return () => {
      Object.values(pollingIntervalsRef.current).forEach(clearInterval);
    };
  }, []);

  const fetchEnrollmentState = async (id: string): Promise<EnrollmentState | null> => {
    try {
      return await api.enrollments.get(id);
    } catch {
      return null;
    }
  };

  const startPolling = (enrollmentId: string) => {
    const updateState = (state: EnrollmentState | null) => {
      if (state) {
        setEnrollmentStates((prev) => ({ ...prev, [enrollmentId]: state }));
      }
    };

    fetchEnrollmentState(enrollmentId).then(updateState);

    const interval = setInterval(async () => {
      const state = await fetchEnrollmentState(enrollmentId);
      if (state) {
        updateState(state);
        if (state.status === 'COMPLETED' || state.status === 'FAILED') {
          clearInterval(interval);
          delete pollingIntervalsRef.current[enrollmentId];
          setPollingIntervals((prev) => {
            const next = { ...prev };
            delete next[enrollmentId];
            return next;
          });
        }
      }
    }, 2000);

    pollingIntervalsRef.current[enrollmentId] = interval;
    setPollingIntervals((prev) => ({ ...prev, [enrollmentId]: interval }));
  };

  const handleCreateEnrollment = async () => {
    const trimmed = contactEmail.trim();
    if (!isValidEmail(trimmed)) {
      setContactEmailError('Please enter a valid email address (e.g. name@example.com)');
      return;
    }
    setContactEmailError('');
    try {
      const enrollment = await api.enrollments.create({ cadenceId, contactEmail: trimmed });
      fetchEnrollments();
      startPolling(enrollment.id);
      setCadenceId('');
      setContactEmail('');
    } catch (err: unknown) {
      const e = err as Error & { status?: number; response?: { message?: string } };
      const msg = typeof e.response?.message === 'string' ? e.response.message : e.message;
      if (e.status === 400 && String(msg).toLowerCase().includes('email')) {
        setContactEmailError(String(msg));
      } else if (e.status === 404 && String(msg).toLowerCase().includes('cadence')) {
        alert('That cadence was not found. It may have been deleted. Please refresh the page and choose another cadence.');
      } else {
        alert(`Error: ${msg}`);
      }
    }
  };

  const handleDeleteEnrollment = async (enrollmentId: string) => {
    if (!confirm('Remove this enrollment and cancel its workflow? This cannot be undone.')) return;
    try {
      await api.enrollments.delete(enrollmentId);
      if (pollingIntervalsRef.current[enrollmentId]) {
        clearInterval(pollingIntervalsRef.current[enrollmentId]);
        delete pollingIntervalsRef.current[enrollmentId];
        setPollingIntervals((prev) => {
          const next = { ...prev };
          delete next[enrollmentId];
          return next;
        });
      }
      setEnrollmentStates((prev) => {
        const next = { ...prev };
        delete next[enrollmentId];
        return next;
      });
      fetchEnrollments();
    } catch (err: unknown) {
      const e = err as Error & { status?: number; response?: { message?: string } };
      const msg = e.status === 404 ? 'Enrollment not found' : e.response?.message ?? e.message;
      alert(`Error: ${msg}`);
    }
  };

  const handleUpdateCadence = async (enrollmentId: string) => {
    try {
      const steps = validateStepsJson(updateJson);
      const result = await api.enrollments.updateCadence(enrollmentId, { steps });
      if (result.success) {
        alert('Cadence updated successfully!');
        setUpdateJson('');
        const state = await api.enrollments.get(enrollmentId);
        setEnrollmentStates((prev) => ({ ...prev, [enrollmentId]: state }));
      } else {
        alert(`Failed: ${result.message}`);
      }
    } catch (err) {
      alert(`Error: ${getErrorMessage(err)}`);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'RUNNING':
        return 'bg-blue-100 text-blue-800';
      case 'COMPLETED':
        return 'bg-green-100 text-green-800';
      case 'FAILED':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-8">
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-xl font-semibold mb-4">Enroll Contact</h2>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Select Cadence</label>
            <select
              value={cadenceId}
              onChange={(e) => setCadenceId(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            >
              <option value="">Choose a cadence</option>
              {cadences.map((cadence) => (
                <option key={cadence.id} value={cadence.id}>
                  {cadence.name} ({cadence.steps.length} steps)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Contact Email</label>
            <input
              type="email"
              value={contactEmail}
              onChange={(e) => {
                setContactEmail(e.target.value);
                if (contactEmailError) setContactEmailError('');
              }}
              onBlur={() => {
                if (contactEmail.trim() && !isValidEmail(contactEmail.trim())) {
                  setContactEmailError('Please enter a valid email address (e.g. name@example.com)');
                } else {
                  setContactEmailError('');
                }
              }}
              className={`w-full px-3 py-2 border rounded-md ${
                contactEmailError ? 'border-red-500 bg-red-50' : 'border-gray-300'
              }`}
              placeholder="contact@example.com"
              aria-invalid={!!contactEmailError}
              aria-describedby={contactEmailError ? 'contact-email-error' : undefined}
            />
            {contactEmailError && (
              <p id="contact-email-error" className="mt-1 text-sm text-red-600">
                {contactEmailError}
              </p>
            )}
          </div>

          <button
            onClick={handleCreateEnrollment}
            disabled={!cadenceId || !contactEmail.trim() || !isValidEmail(contactEmail.trim())}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            Start Workflow
          </button>
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-xl font-semibold mb-4">Update Running Cadence</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">New Steps (JSON)</label>
            <textarea
              value={updateJson}
              onChange={(e) => setUpdateJson(e.target.value)}
              className="w-full h-32 px-3 py-2 border border-gray-300 rounded-md font-mono text-sm"
              placeholder='[{"id": "1", "type": "SEND_EMAIL", "subject": "Updated", "body": "Updated body"}]'
            />
          </div>
        </div>
      </div>

      <div>
        <h2 className="text-xl font-semibold mb-4">Active Enrollments</h2>

        {enrollments.length === 0 ? (
          <p className="text-gray-500">No active enrollments.</p>
        ) : (
          <div className="space-y-4">
            {enrollments.map((enrollment) => {
              const state = enrollmentStates[enrollment.id];
              const cadence = cadences.find((c) => c.id === enrollment.cadenceId);

              return (
                <div key={enrollment.id} className="bg-white p-4 rounded-lg shadow">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-medium">{cadence?.name ?? 'Unknown Cadence'}</h3>
                      <p className="text-sm text-gray-600">{enrollment.contactEmail}</p>
                    </div>

                    <div className="flex items-center space-x-2">
                      {state &&
                        (() => {
                          const totalSteps = state.steps?.length ?? 0;
                          const stepNumber = Math.min(state.currentStepIndex + 1, totalSteps || 1);
                          return (
                            <>
                              <span
                                className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(state.status)}`}
                              >
                                {state.status}
                              </span>
                              <span className="text-sm text-gray-500">
                                Step {stepNumber} of {totalSteps}
                              </span>
                              <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">
                                v{state.stepsVersion}
                              </span>
                            </>
                          );
                        })()}
                    </div>
                  </div>

                  {state &&
                    (() => {
                      const total = state.steps?.length ?? 0;
                      const stepNumber = Math.min(state.currentStepIndex + 1, total || 1);
                      return (
                        <div className="mb-4">
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div
                              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                              style={{
                                width: total ? `${(stepNumber / total) * 100}%` : '0%',
                              }}
                            />
                          </div>
                          <div className="flex justify-between text-xs text-gray-500 mt-1">
                            <span>
                              Progress: {stepNumber}/{total}
                            </span>
                            <span>Version: {state.stepsVersion}</span>
                          </div>
                        </div>
                      );
                    })()}

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => handleUpdateCadence(enrollment.id)}
                      disabled={!updateJson}
                      className="px-3 py-1 text-sm bg-yellow-600 text-white rounded hover:bg-yellow-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
                    >
                      Apply Update
                    </button>

                    {!pollingIntervals[enrollment.id] && (
                      <button
                        onClick={() => startPolling(enrollment.id)}
                        className="px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                      >
                        Resume Polling
                      </button>
                    )}

                    <button
                      onClick={() => handleDeleteEnrollment(enrollment.id)}
                      className="px-3 py-1 text-sm bg-red-100 text-red-800 rounded hover:bg-red-200"
                    >
                      Delete
                    </button>
                  </div>

                  {state && (
                    <div className="mt-4 pt-3 border-t">
                      <details>
                        <summary className="text-sm text-gray-500 cursor-pointer">
                          View Current State
                        </summary>
                        <pre className="mt-2 p-2 bg-gray-50 rounded text-xs overflow-auto">
                          {JSON.stringify(state, null, 2)}
                        </pre>
                      </details>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
