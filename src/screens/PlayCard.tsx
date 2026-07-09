import type { PlayEntry } from '../types';

interface Props {
  entry: PlayEntry;
  onOpen: () => void;
  onDelete: () => void;
  onRenameCommit: (name: string) => void;
}

export default function PlayCard({ entry, onOpen, onDelete, onRenameCommit }: Props) {
  const pieceCount = entry.data.points.length + entry.data.blockers.length;
  const linkCount = entry.data.links.length;
  const meta =
    pieceCount + (pieceCount === 1 ? ' piece' : ' pieces') + ' · ' + linkCount + (linkCount === 1 ? ' link' : ' links');
  const date = new Date(entry.updatedAt);
  const updatedLabel =
    'Edited ' + date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <div
      onClick={onOpen}
      style={{
        background: 'rgba(255,255,255,0.04)',
        border: '1px solid rgba(255,255,255,0.12)',
        borderRadius: 16,
        padding: 20,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        cursor: 'pointer',
        position: 'relative',
      }}
    >
      <div
        onClick={(e) => {
          e.stopPropagation();
          onDelete();
        }}
        style={{
          position: 'absolute',
          top: 12,
          right: 12,
          width: 26,
          height: 26,
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          background: 'rgba(255,255,255,0.08)',
          fontSize: 13,
          color: 'rgba(255,255,255,0.55)',
        }}
      >
        &#10005;
      </div>
      <input
        defaultValue={entry.name}
        onBlur={(e) => onRenameCommit(e.target.value)}
        onClick={(e) => e.stopPropagation()}
        style={{
          background: 'transparent',
          border: 'none',
          outline: 'none',
          fontSize: 17,
          fontWeight: 700,
          color: '#fff',
          width: '82%',
          padding: 0,
          fontFamily: 'inherit',
        }}
      />
      <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)' }}>{meta}</div>
      <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.28)' }}>{updatedLabel}</div>
    </div>
  );
}
