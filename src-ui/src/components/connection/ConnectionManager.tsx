import React, { useEffect, useState } from 'react';
import { Database, Plus, Trash2, Check } from 'lucide-react';
import Dialog from '../ui/Dialog';
import Button from '../ui/Button';
import ConnectionForm, { type ConnectionFormValues } from './ConnectionForm';
import { useConnectionStore } from '../../stores/connectionStore';

export interface ConnectionManagerProps {
  open: boolean;
  onClose: () => void;
}

const ConnectionManager: React.FC<ConnectionManagerProps> = ({ open, onClose }) => {
  const {
    connections,
    activeConnection,
    loadConnections,
    addConnection,
    removeConnection,
    setActive,
    setConnected,
  } = useConnectionStore();

  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    if (open) {
      loadConnections();
    }
  }, [open, loadConnections]);

  const handleSave = async (values: ConnectionFormValues) => {
    const id = crypto.randomUUID?.() ?? `conn_${Date.now()}`;
    await addConnection({
      id,
      name: values.name,
      host: values.host,
      port: values.port,
      serviceName: values.serviceName,
      username: values.username,
      password: values.password,
    });
    setShowForm(false);
  };

  const handleSelect = (conn: (typeof connections)[number]) => {
    setActive(conn);
    setConnected(true);
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} title="Manage Connections" width="max-w-md">
      {showForm ? (
        <ConnectionForm onSave={handleSave} onCancel={() => setShowForm(false)} />
      ) : (
        <div className="space-y-3">
          {/* Connection list */}
          {connections.length === 0 && (
            <p className="text-sm text-muted text-center py-6">No saved connections yet.</p>
          )}

          {connections.map((conn) => {
            const isActive = activeConnection?.id === conn.id;
            return (
              <div
                key={conn.id}
                className={`flex items-center justify-between rounded-lg border px-4 py-3 transition-colors cursor-pointer ${
                  isActive
                    ? 'border-accent/50 bg-accent/10'
                    : 'border bg-surface-2 hover:border-surface-3'
                }`}
                onClick={() => handleSelect(conn)}
              >
                <div className="flex items-center gap-3">
                  <Database className="h-4 w-4 text-secondary" />
                  <div>
                    <p className="text-sm font-medium text-primary">{conn.name}</p>
                    <p className="text-xs text-muted">
                      {conn.username}@{conn.host}:{conn.port}/{conn.serviceName}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {isActive && <Check className="h-4 w-4 text-accent" />}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      removeConnection(conn.id);
                    }}
                    className="rounded p-1 text-muted hover:bg-surface-3 hover:text-risky transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}

          {/* Add button */}
          <Button variant="secondary" size="sm" className="w-full" onClick={() => setShowForm(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Connection
          </Button>
        </div>
      )}
    </Dialog>
  );
};

export default ConnectionManager;
