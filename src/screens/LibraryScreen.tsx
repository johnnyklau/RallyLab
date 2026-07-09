import { useRef } from 'react';
import type { Library } from '../types';
import PlayCard from './PlayCard';

interface Props {
  library: Library;
  importMessage: string | null;
  onCreatePlay: () => void;
  onDeletePlay: (id: string) => void;
  onRenamePlay: (id: string, name: string) => void;
  onOpenPlay: (id: string) => void;
  onExportLibrary: () => void;
  onImportFile: (file: File) => void;
}

const pillButtonStyle: React.CSSProperties = {
  padding: '13px 20px',
  borderRadius: 999,
  cursor: 'pointer',
  background: 'rgba(255,255,255,0.06)',
  border: '1px solid rgba(255,255,255,0.16)',
  fontSize: 14,
  fontWeight: 600,
  color: 'rgba(255,255,255,0.8)',
};

export default function LibraryScreen({
  library,
  importMessage,
  onCreatePlay,
  onDeletePlay,
  onRenamePlay,
  onOpenPlay,
  onExportLibrary,
  onImportFile,
}: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const plays = Object.values(library).sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <div style={{ position: 'absolute', inset: 0, overflowY: 'auto', padding: '56px 40px 60px', background: '#000' }}>
      <div style={{ maxWidth: 960, margin: '0 auto' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 16,
            flexWrap: 'wrap',
            gap: 16,
          }}
        >
          <div style={{ fontSize: 30, fontWeight: 700, color: '#fff', letterSpacing: '-0.01em' }}>Play Library</div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) onImportFile(file);
              }}
              style={{ display: 'none' }}
            />
            <div onClick={() => fileInputRef.current?.click()} style={pillButtonStyle}>
              Import
            </div>
            <div onClick={onExportLibrary} style={pillButtonStyle}>
              Export All
            </div>
            <div
              onClick={onCreatePlay}
              style={{
                padding: '13px 24px',
                borderRadius: 999,
                cursor: 'pointer',
                background: 'rgba(63,200,255,0.16)',
                border: '1px solid rgba(63,200,255,0.45)',
                fontSize: 14,
                fontWeight: 700,
                color: '#3fc8ff',
              }}
            >
              + New Play
            </div>
          </div>
        </div>

        {importMessage && (
          <div
            style={{
              marginBottom: 20,
              padding: '12px 16px',
              borderRadius: 10,
              background: 'rgba(63,200,255,0.1)',
              border: '1px solid rgba(63,200,255,0.3)',
              fontSize: 13,
              color: '#3fc8ff',
            }}
          >
            {importMessage}
          </div>
        )}

        {plays.length === 0 && (
          <div style={{ padding: '60px 20px', textAlign: 'center', color: 'rgba(255,255,255,0.4)', fontSize: 15 }}>
            No plays yet — create one to get started.
          </div>
        )}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
            gap: 18,
          }}
        >
          {plays.map((entry) => (
            <PlayCard
              key={entry.id}
              entry={entry}
              onOpen={() => onOpenPlay(entry.id)}
              onDelete={() => onDeletePlay(entry.id)}
              onRenameCommit={(name) => onRenamePlay(entry.id, name)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
