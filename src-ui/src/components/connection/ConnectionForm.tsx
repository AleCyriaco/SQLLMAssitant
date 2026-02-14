import React, { useState } from 'react';
import { Check, Loader2, AlertTriangle } from 'lucide-react';
import Button from '../ui/Button';
import Input from '../ui/Input';
import { testConnection } from '../../services/sidecarApi';

export interface ConnectionFormValues {
  name: string;
  host: string;
  port: number;
  serviceName: string;
  username: string;
  password: string;
}

export interface ConnectionFormProps {
  initial?: Partial<ConnectionFormValues>;
  onSave: (values: ConnectionFormValues) => void;
  onCancel: () => void;
}

const defaults: ConnectionFormValues = {
  name: '',
  host: 'localhost',
  port: 1521,
  serviceName: 'ORCL',
  username: '',
  password: '',
};

const ConnectionForm: React.FC<ConnectionFormProps> = ({ initial, onSave, onCancel }) => {
  const [form, setForm] = useState<ConnectionFormValues>({ ...defaults, ...initial });
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  const set = (field: keyof ConnectionFormValues) => (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const val = field === 'port' ? Number(e.target.value) : e.target.value;
    setForm((f) => ({ ...f, [field]: val }));
    setTestResult(null);
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const result = await testConnection({
        host: form.host,
        port: form.port,
        serviceName: form.serviceName,
        username: form.username,
        password: form.password,
      });
      setTestResult(result);
    } catch (err: unknown) {
      setTestResult({ ok: false, message: err instanceof Error ? err.message : 'Connection failed' });
    } finally {
      setTesting(false);
    }
  };

  const canSave = form.name.trim() && form.host.trim() && form.username.trim();

  return (
    <div className="space-y-4">
      <Input label="Connection Name" placeholder="Production EBS" value={form.name} onChange={set('name')} />

      <div className="grid grid-cols-2 gap-3">
        <Input label="Host" placeholder="db.example.com" value={form.host} onChange={set('host')} />
        <Input label="Port" type="number" value={String(form.port)} onChange={set('port')} />
      </div>

      <Input label="Service Name" placeholder="ORCL" value={form.serviceName} onChange={set('serviceName')} />

      <div className="grid grid-cols-2 gap-3">
        <Input label="Username" placeholder="APPS" value={form.username} onChange={set('username')} />
        <Input label="Password" type="password" placeholder="********" value={form.password} onChange={set('password')} />
      </div>

      {/* Test result */}
      {testResult && (
        <div
          className={`flex items-center gap-2 rounded-md border px-3 py-2 text-sm ${
            testResult.ok
              ? 'border-safe/30 bg-safe/10 text-safe'
              : 'border-risky/30 bg-risky/10 text-risky'
          }`}
        >
          {testResult.ok ? <Check className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
          {testResult.message}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-between pt-2">
        <Button variant="secondary" size="sm" onClick={handleTest} loading={testing}>
          {testing ? 'Testing\u2026' : 'Test Connection'}
        </Button>

        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={onCancel}>
            Cancel
          </Button>
          <Button size="sm" disabled={!canSave} onClick={() => onSave(form)}>
            Save
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ConnectionForm;
